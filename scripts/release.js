#!/usr/bin/env node
/**
 * Standardized Release Management & Semantic Tagging CLI Tool (Zero-Bot-Commit).
 *
 * Computes dynamic timestamped semantic tags (v$yyyy.$mm.$nnn), evaluates doc-only skip gates,
 * executes automated test suites and tag-injected production builds BEFORE creating annotated
 * git tags directly on HEAD, and pushes tag refs only (never mutating tracked files or committing
 * back to main).
 *
 * Usage:
 *   node scripts/release.js [options]
 *
 * Options:
 *   --ci              Run in non-interactive CI mode (evaluates shouldCutRelease gate and writes GITHUB_OUTPUT)
 *   --should-release  Evaluate whether HEAD warrants a new semantic release and exit without mutating files
 *   --dry-run         Simulate release steps without building, tagging, or pushing
 *   --no-push         Create annotated git tag locally without pushing to remote
 *   --push            Push release tag to remote (default when not in --dry-run or --no-push)
 *   --tag <tag>       Explicitly specify a semantic tag (e.g., v2026.09.002) instead of auto-incrementing
 *   --skip-tests      Skip pre-release unit test execution
 *   --notes-only      Execute tag-injected build without creating git tags or pushing
 *   --remote <name>   Explicitly specify git remote name (defaults to github-aawc > gh-aawc > origin)
 */

import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
    parseSemanticVersion,
    formatSemanticVersion,
    compareSemanticVersions,
    getNextSemanticVersion,
    categorizeCommitMessage,
    generateHighlights,
    normalizeUtcSecondsIso,
    extractBaselineMetadata,
    getMergedSemanticTags,
    getCommitsBetween
} from "./release-metadata.js";

export {
    parseSemanticVersion,
    formatSemanticVersion,
    getNextSemanticVersion,
    categorizeCommitMessage,
    generateHighlights
};

const combinedPath = [
    process.env.PATH || "",
    "/usr/local/bin",
    "/usr/bin",
    "/bin"
].filter(Boolean).join(path.delimiter);

function resolveRepoDir(explicitCwd = process.cwd()) {
    try {
        const top = execFileSync("git", ["rev-parse", "--show-toplevel"], {
            cwd: explicitCwd,
            encoding: "utf8",
            env: { ...process.env, PATH: combinedPath },
            stdio: ["ignore", "pipe", "pipe"]
        }).trim();
        if (top) return top;
    } catch (err) {
        const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
        console.warn(`[WARN] git rev-parse --show-toplevel failed in ${explicitCwd} (${detail}); falling back to cwd.`);
    }
    return path.resolve(explicitCwd);
}

function runGit(args, options = {}) {
    const cwd = options.cwd || process.cwd();
    try {
        return execFileSync("git", args, {
            cwd,
            encoding: "utf8",
            env: { ...process.env, PATH: combinedPath, ...(options.env || {}) },
            stdio: ["ignore", "pipe", "pipe"]
        }).trim();
    } catch (err) {
        if (options.ignoreError) return "";
        const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
        console.error(`[FAIL] Git command failed (git ${args.join(" ")}): ${detail}`);
        if (err && typeof err === "object" && "stdout" in err && err.stdout) console.error(String(err.stdout));
        if (err && typeof err === "object" && "stderr" in err && err.stderr) console.error(String(err.stderr));
        throw err;
    }
}

function findExecutableOnPath(binName) {
    const pathDirs = (process.env.PATH || "").split(path.delimiter).filter(Boolean);
    for (const dir of pathDirs) {
        const candidate = path.join(dir, binName);
        if (fs.existsSync(candidate)) {
            return candidate;
        }
    }
    return null;
}

function buildExecEnv(repoDir, env = process.env) {
    const localNodeBin = path.join(repoDir, "node_modules", ".bin");
    const execDir = path.dirname(process.execPath);
    const mergedPath = [localNodeBin, execDir, env.PATH || process.env.PATH || ""]
        .filter(Boolean)
        .join(path.delimiter);
    return { ...env, PATH: mergedPath };
}

function runProjectTests(repoDir, env = process.env) {
    const execEnv = buildExecEnv(repoDir, env);
    const npmBinName = process.platform === "win32" ? "npm.cmd" : "npm";
    const npmPath = findExecutableOnPath(npmBinName);
    if (npmPath) {
        return execFileSync(npmPath, ["test"], {
            cwd: repoDir,
            encoding: "utf8",
            env: execEnv,
            shell: process.platform === "win32",
            stdio: ["ignore", "pipe", "pipe"]
        }).trim();
    }
    const testEntry = path.join(repoDir, "test", "test.ts");
    return execFileSync(process.execPath, ["--loader", "ts-node/esm", testEntry], {
        cwd: repoDir,
        encoding: "utf8",
        env: execEnv,
        stdio: ["ignore", "pipe", "pipe"]
    }).trim();
}

function runProjectBuild(repoDir, env = process.env) {
    const execEnv = buildExecEnv(repoDir, env);
    const npmBinName = process.platform === "win32" ? "npm.cmd" : "npm";
    const npmPath = findExecutableOnPath(npmBinName);
    if (npmPath) {
        return execFileSync(npmPath, ["run", "build"], {
            cwd: repoDir,
            encoding: "utf8",
            env: execEnv,
            shell: process.platform === "win32",
            stdio: ["ignore", "pipe", "pipe"]
        }).trim();
    }
    const tscScript = path.join(repoDir, "node_modules", "typescript", "bin", "tsc");
    const viteScript = path.join(repoDir, "node_modules", "vite", "bin", "vite.js");
    const buildSwScript = path.join(repoDir, "scripts", "build-sw.js");
    execFileSync(process.execPath, [tscScript], {
        cwd: repoDir,
        encoding: "utf8",
        env: execEnv,
        shell: false,
        stdio: ["ignore", "pipe", "pipe"]
    });
    execFileSync(process.execPath, [viteScript, "build"], {
        cwd: repoDir,
        encoding: "utf8",
        env: execEnv,
        shell: false,
        stdio: ["ignore", "pipe", "pipe"]
    });
    return execFileSync(process.execPath, [buildSwScript], {
        cwd: repoDir,
        encoding: "utf8",
        env: execEnv,
        shell: false,
        stdio: ["ignore", "pipe", "pipe"]
    }).trim();
}

function writeGithubOutputs(entries) {
    const outputPath = process.env.GITHUB_OUTPUT;
    if (!outputPath) return;
    const payload = Object.entries(entries)
        .map(([key, value]) => `${key}=${value ?? ""}`)
        .join("\n") + "\n";
    fs.appendFileSync(outputPath, payload, "utf8");
}

export function parseArgs(argv = process.argv.slice(2)) {
    const options = {
        ci: false,
        shouldRelease: false,
        dryRun: false,
        noPush: false,
        push: true,
        tag: null,
        skipTests: false,
        notesOnly: false,
        remote: null
    };

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === "--ci") options.ci = true;
        else if (arg === "--should-release") options.shouldRelease = true;
        else if (arg === "--dry-run") options.dryRun = true;
        else if (arg === "--no-push") { options.noPush = true; options.push = false; }
        else if (arg === "--push") { options.push = true; options.noPush = false; }
        else if (arg === "--skip-tests") options.skipTests = true;
        else if (arg === "--notes-only") options.notesOnly = true;
        else if (arg === "--tag" && argv[i + 1]) { options.tag = argv[++i]; }
        else if (arg.startsWith("--tag=")) { options.tag = arg.slice("--tag=".length); }
        else if (arg === "--remote" && argv[i + 1]) { options.remote = argv[++i]; }
        else if (arg.startsWith("--remote=")) { options.remote = arg.slice("--remote=".length); }
    }

    if (options.dryRun || options.noPush) {
        options.push = false;
    }

    return options;
}

export function resolvePreferredRemote(remotes = [], preferredRemote = null) {
    if (preferredRemote && typeof preferredRemote === "string" && preferredRemote.trim()) {
        const trimmedPreferred = preferredRemote.trim();
        if (trimmedPreferred.startsWith("-")) {
            throw new Error(`Invalid git remote name: ${JSON.stringify(trimmedPreferred)}`);
        }
        return trimmedPreferred;
    }
    const list = Array.isArray(remotes)
        ? remotes.map(r => String(r).trim()).filter(Boolean)
        : [];
    for (const remote of list) {
        if (remote.startsWith("-")) {
            throw new Error(`Invalid git remote name: ${JSON.stringify(remote)}`);
        }
    }
    for (const candidate of ["github-aawc", "gh-aawc", "origin"]) {
        if (list.includes(candidate)) {
            return candidate;
        }
    }
    return list[0] || null;
}

export function isDocOrCommunityOnlyPath(filePath) {
    if (typeof filePath !== "string") return false;
    const normalized = filePath.trim().replace(/\\/g, "/").replace(/^\.\//, "");
    if (!normalized) return false;

    if (normalized.startsWith(".github/workflows/")) return false;
    if (normalized.startsWith("docs/")) return true;

    if (
        normalized === ".github/copilot-instructions.md" ||
        normalized.startsWith(".github/ISSUE_TEMPLATE/") ||
        normalized.startsWith(".github/DISCUSSION_TEMPLATE/") ||
        normalized.startsWith(".github/PULL_REQUEST_TEMPLATE") ||
        normalized === ".github/CODEOWNERS" ||
        normalized === ".github/FUNDING.yml" ||
        normalized === ".github/SECURITY.md" ||
        normalized === ".github/CONTRIBUTING.md"
    ) {
        return true;
    }

    if (/\.md$/i.test(normalized)) return true;
    if (/^(LICENSE|NOTICE)(\.[a-z0-9]+)?$/i.test(normalized)) return true;

    return false;
}

export function shouldCutRelease({ changedFiles = [], headMessage = "", tagsAtHead = [] } = {}) {
    const subject = String(headMessage || "").split(/\r?\n/)[0].trim();
    const lowerSubject = subject.toLowerCase();
    if (
        lowerSubject.startsWith("chore(release):") ||
        lowerSubject.includes("[skip release]") ||
        lowerSubject.includes("[skip ci]")
    ) {
        return false;
    }

    if (Array.isArray(tagsAtHead) && tagsAtHead.some(t => parseSemanticVersion(t) !== null)) {
        return false;
    }

    const files = Array.isArray(changedFiles)
        ? changedFiles.map(f => String(f).trim()).filter(Boolean)
        : [];
    if (files.length === 0) {
        return false;
    }

    return files.some(file => !isDocOrCommunityOnlyPath(file));
}

function getExistingTags(cwd) {
    const output = runGit(["tag", "-l", "v*"], { cwd, ignoreError: true });
    if (!output) return [];
    return output.split(/\r?\n/).map(t => t.trim()).filter(Boolean);
}

function getGitRemote(preferredRemote, cwd) {
    const remotesOutput = runGit(["remote"], { cwd, ignoreError: true });
    const remotes = remotesOutput ? remotesOutput.split(/\r?\n/).map(r => r.trim()).filter(Boolean) : [];
    return resolvePreferredRemote(remotes, preferredRemote);
}

async function main() {
    const options = parseArgs();
    const repoDir = resolveRepoDir();

    console.log("=======================================================");
    console.log("[INFO] Standardized Release Management & Semantic Tagging");
    console.log("=======================================================\n");

    const baseline = extractBaselineMetadata(repoDir);
    const existingTags = getExistingTags(repoDir);
    const mergedTags = getMergedSemanticTags(repoDir, "HEAD");
    const previousTag = mergedTags.length > 0 ? mergedTags[mergedTags.length - 1].tag : null;
    const latestTagOrBaseline =
        previousTag && compareSemanticVersions(previousTag, baseline.appVersion) > 0
            ? previousTag
            : baseline.appVersion;
    const headSha = runGit(["rev-parse", "HEAD"], { cwd: repoDir, ignoreError: true });
    const headMessage = runGit(["log", "-n", "1", "--pretty=%B", "HEAD"], { cwd: repoDir, ignoreError: true });
    const tagsAtHeadRaw = runGit(["tag", "--points-at", "HEAD"], { cwd: repoDir, ignoreError: true });
    const tagsAtHead = tagsAtHeadRaw ? tagsAtHeadRaw.split(/\r?\n/).map(t => t.trim()).filter(Boolean) : [];

    const diffRaw = previousTag
        ? runGit(["diff", "--name-only", `${previousTag}..HEAD`], { cwd: repoDir, ignoreError: true })
        : runGit(["ls-files"], { cwd: repoDir, ignoreError: true });
    const changedFiles = diffRaw ? diffRaw.split(/\r?\n/).map(f => f.trim()).filter(Boolean) : [];

    const trimmedOptionTag = typeof options.tag === "string" ? options.tag.trim() : "";
    const releasable = trimmedOptionTag
        ? true
        : shouldCutRelease({ changedFiles, headMessage, tagsAtHead });

    if (options.shouldRelease) {
        console.log(`[INFO] should_release=${releasable}`);
        writeGithubOutputs({
            should_release: String(releasable),
            skipped: String(!releasable),
            tag: latestTagOrBaseline || "",
            release_sha: headSha,
            release_timestamp: ""
        });
        return;
    }

    if (options.ci && !releasable) {
        writeGithubOutputs({
            skipped: "true",
            tag: latestTagOrBaseline || "",
            release_sha: headSha,
            release_timestamp: ""
        });
        console.log("[INFO] Skipping semantic release (no releasable code changes or already tagged/release commit).");
        return;
    }

    // 1. Check Working Directory Cleanliness
    const status = runGit(["status", "--porcelain"], { cwd: repoDir, ignoreError: true });
    if (status && !options.dryRun && !options.notesOnly) {
        console.warn("[WARN] Working tree has uncommitted local modifications:");
        console.warn(status);
        console.warn("[INFO] Proceeding with tag-only release preparation...\n");
    }

    // 2. Pre-release Test Execution
    if (!options.skipTests) {
        console.log("[RUN] Executing automated unit test suite...");
        try {
            runProjectTests(repoDir);
            console.log("[PASS] All automated unit tests passed successfully.\n");
        } catch (err) {
            const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
            console.error(`[FAIL] Unit tests failed (${detail}). Aborting release.`);
            if (err && typeof err === "object" && "stdout" in err && err.stdout) console.error(String(err.stdout));
            if (err && typeof err === "object" && "stderr" in err && err.stderr) console.error(String(err.stderr));
            process.exit(1);
        }
    }

    // 3. Compute & Validate Semantic Version and Whole-Second UTC Timestamp
    const now = new Date();
    const targetTag = (typeof options.tag === "string" ? options.tag.trim() : "") || getNextSemanticVersion([...existingTags, baseline.appVersion], now);
    if (!parseSemanticVersion(targetTag)) {
        console.error(`[FAIL] Invalid target semantic tag "${targetTag}". Expected format v$yyyy.$mm.$nnn.`);
        process.exit(1);
    }
    const releaseTimestamp = normalizeUtcSecondsIso(now);
    const releaseDate = releaseTimestamp.slice(0, 10);

    console.log(`[INFO] Target Release Tag:  ${targetTag}`);
    console.log(`[INFO] Previous Tag:        ${previousTag || "None (Initial Release)"}`);
    console.log(`[INFO] Release Date:        ${releaseDate}`);
    console.log(`[INFO] Release Timestamp:   ${releaseTimestamp}\n`);

    // 4. Gather Commit History & Highlights
    const commits = getCommitsBetween(repoDir, previousTag, "HEAD");
    const highlights = generateHighlights(commits);
    console.log(`[INFO] Found ${commits.length} commits since previous release.\n`);

    // 5. Execute Production Build BEFORE Tagging (fail-safe: abort without tagging on build failure)
    if (!options.dryRun) {
        console.log("[RUN] Building production assets with tag-derived metadata...");
        try {
            runProjectBuild(repoDir, {
                ...process.env,
                CRICKET_RELEASE_TAG: targetTag,
                CRICKET_RELEASE_TIMESTAMP: releaseTimestamp
            });
            console.log("[PASS] Production build and service worker injection succeeded.\n");
        } catch (err) {
            const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
            console.error(`[FAIL] Production build failed (${detail}). Aborting release without tagging.`);
            if (err && typeof err === "object" && "stdout" in err && err.stdout) console.error(String(err.stdout));
            if (err && typeof err === "object" && "stderr" in err && err.stderr) console.error(String(err.stderr));
            process.exit(1);
        }
    } else {
        console.log("[DRY-RUN] Skipped production build, git tagging, and remote push.");
    }

    // 6. Annotated Tagging directly on HEAD & Tag-Only Remote Push
    if (!options.dryRun && !options.notesOnly) {
        if (options.ci) {
            const configuredName = runGit(["config", "user.name"], { cwd: repoDir, ignoreError: true });
            const configuredEmail = runGit(["config", "user.email"], { cwd: repoDir, ignoreError: true });
            if (!configuredName) {
                runGit(["config", "user.name", "github-actions[bot]"], { cwd: repoDir });
            }
            if (!configuredEmail) {
                runGit(["config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"], { cwd: repoDir });
            }
        }

        const tagMessage = `Release ${targetTag}: ${highlights[0] || "Cricket Scorecard PWA Release"}`;
        console.log(`[RUN] Creating git annotated tag ${targetTag} on HEAD...`);
        runGit(["tag", "-a", targetTag, "-m", tagMessage, "HEAD"], {
            cwd: repoDir,
            env: {
                GIT_COMMITTER_DATE: releaseTimestamp,
                GIT_AUTHOR_DATE: releaseTimestamp
            }
        });
        console.log(`[PASS] Successfully created git tag ${targetTag}.\n`);

        const releaseSha = runGit(["rev-parse", "HEAD"], { cwd: repoDir });

        if (options.push && !options.noPush) {
            const remote = getGitRemote(options.remote, repoDir);
            if (remote) {
                console.log(`[RUN] Pushing tag refs/tags/${targetTag} to remote "${remote}"...`);
                try {
                    runGit(["push", remote, `refs/tags/${targetTag}`], { cwd: repoDir });
                    console.log(`[PASS] Release tag ${targetTag} pushed to ${remote}.\n`);
                } catch (pushErr) {
                    const detail = pushErr instanceof Error ? `${pushErr.name}: ${pushErr.message}` : String(pushErr);
                    if (options.ci) {
                        console.error(`[FAIL] Failed to push release tag to remote ${remote}: ${detail}`);
                        process.exit(1);
                    }
                    console.warn(`[WARN] Could not push to remote ${remote} (${detail}). Push manually with: git push ${remote} refs/tags/${targetTag}`);
                }
            } else if (options.ci) {
                console.error("[FAIL] Push requested in --ci mode, but no git remote is configured.");
                process.exit(1);
            } else {
                console.warn("[WARN] No git remote found. Tag created locally.");
            }
        } else {
            console.log("[INFO] Remote push skipped (--no-push or --dry-run active).\n");
        }

        writeGithubOutputs({
            skipped: "false",
            tag: targetTag,
            release_sha: releaseSha,
            release_timestamp: releaseTimestamp
        });
    }

    console.log("=======================================================");
    console.log(`[PASS] Release ${targetTag} Completed Successfully!`);
    console.log("=======================================================");
}

const isMainModule = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMainModule) {
    main().catch(err => {
        console.error("[FAIL] Release script encountered fatal exception:", err);
        process.exit(1);
    });
}
