#!/usr/bin/env node
/**
 * Release Notes Extraction Helper for CI / GitHub Actions & Release Automation.
 *
 * Resolves release metadata deterministically from src/version.ts + merged git tags
 * (or explicit --tag / CRICKET_RELEASE_TAG) and outputs formatted Markdown release notes.
 *
 * Usage:
 *   node scripts/extract-release-notes.js [--tag <tag>] [--output <filepath>] [--get-tag] [--version-file <path>]
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { resolveReleaseMetadata, parseSemanticVersion } from "./release-metadata.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

function parseArgs() {
    const args = process.argv.slice(2);
    let tag = null;
    let hasTagFlag = false;
    let output = null;
    let getTag = false;
    let versionFile = null;

    for (let i = 0; i < args.length; i++) {
        if (args[i] === "--tag") {
            hasTagFlag = true;
            if (i + 1 >= args.length) {
                throw new Error("Missing value for --tag.");
            }
            tag = args[++i];
        } else if (args[i] === "--output") {
            if (i + 1 >= args.length) {
                throw new Error("Missing value for --output.");
            }
            output = args[++i];
        } else if (args[i] === "--version-file") {
            if (i + 1 >= args.length) {
                throw new Error("Missing value for --version-file.");
            }
            versionFile = args[++i];
        } else if (args[i] === "--get-tag") {
            getTag = true;
        }
    }

    return { tag, hasTagFlag, output, getTag, versionFile };
}

function resolveTargetPaths(versionFile) {
    if (versionFile) {
        const versionFilePath = path.resolve(process.cwd(), versionFile);
        if (!fs.existsSync(versionFilePath)) {
            throw new Error(`Version file not found: ${versionFilePath}`);
        }
        const normalized = versionFilePath.replace(/\\/g, "/");
        const repoDir = normalized.endsWith("/src/version.ts")
            ? path.resolve(versionFilePath, "..", "..")
            : path.dirname(versionFilePath);
        return { repoDir, versionFilePath };
    }
    const cwdCandidate = process.cwd();
    const repoDir = fs.existsSync(path.join(cwdCandidate, "src/version.ts")) ? cwdCandidate : rootDir;
    return { repoDir, versionFilePath: undefined };
}

function formatReleaseMarkdown(release) {
    const releaseDate = release.date || release.releaseDate || "";
    const title = releaseDate ? `Release ${release.version} (${releaseDate})` : `Release ${release.version}`;
    let markdown = `## ${title}\n\n`;

    if (release.highlights && release.highlights.length > 0) {
        markdown += `### Key Highlights\n\n`;
        for (const h of release.highlights) {
            markdown += `- ${h}\n`;
        }
        markdown += `\n`;
    }

    if (release.commits && release.commits.length > 0) {
        markdown += `### Changes & Improvements\n\n`;
        for (const c of release.commits) {
            const badge = `[${(c.category || "chore").toUpperCase()}]`;
            markdown += `- **${badge}** ${c.message} (\`${c.hash}\`)\n`;
        }
        markdown += `\n`;
    }

    return markdown;
}

function main() {
    const { tag, hasTagFlag, output, getTag, versionFile } = parseArgs();

    let explicitTag;
    if (hasTagFlag) {
        const trimmed = typeof tag === "string" ? tag.trim() : "";
        if (!trimmed || !parseSemanticVersion(trimmed)) {
            throw new Error(`Invalid semantic release tag for --tag: "${String(tag)}". Expected format v$yyyy.$mm.$nnn.`);
        }
        explicitTag = trimmed;
    }

    const { repoDir, versionFilePath } = resolveTargetPaths(versionFile);
    const meta = resolveReleaseMetadata({
        repoDir,
        versionFilePath,
        explicitTag,
        allowInFlight: !hasTagFlag
    });

    if (getTag) {
        process.stdout.write(meta.appVersion);
        return;
    }

    const targetVersion = explicitTag || meta.appVersion;
    const targetRelease = meta.releaseHistory.find((r) => r.version === targetVersion);
    if (!targetRelease) {
        throw new Error(`Release metadata for ${targetVersion} not found in resolved release history.`);
    }

    const markdown = formatReleaseMarkdown(targetRelease);

    if (output) {
        const outPath = path.isAbsolute(output) ? output : path.join(repoDir, output);
        fs.writeFileSync(outPath, markdown);
        console.log(`[SUCCESS] Release notes written to ${outPath}`);
    } else {
        process.stdout.write(markdown);
    }
}

try {
    main();
} catch (err) {
    console.error(`[ERROR] ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
}
