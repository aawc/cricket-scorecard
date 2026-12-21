/**
 * Shared Git-Tag-Derived Release Metadata Resolver & Build-Time Injection Helpers.
 *
 * Resolves the active semantic version (v$yyyy.$mm.$nnn), whole-second UTC ISO timestamp,
 * and synthesized release history from merged git tags (or explicit overrides) on top of
 * the committed src/version.ts baseline without mutating tracked files on disk.
 */

import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";

const SEMANTIC_TAG_RE = /^v(\d{4})\.(\d{2})\.(\d{3})$/;
const RELEASE_HISTORY_DECL_RE = /export const RELEASE_HISTORY(?:\s*:\s*ReleaseInfo\[\])?\s*=\s*/;
const MAX_COMMITS_PER_RELEASE = 50;

/**
 * Validate and parse a semantic timestamped tag in format v$yyyy.$mm.$nnn (e.g., v2026.09.001).
 */
export function parseSemanticVersion(tag) {
    if (typeof tag !== "string") return null;
    const match = tag.trim().match(SEMANTIC_TAG_RE);
    if (!match) return null;
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    const seq = parseInt(match[3], 10);
    if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(seq) || month < 1 || month > 12 || seq < 1) {
        return null;
    }
    return { year, month, seq };
}

/**
 * Format year, month, and sequence number into standard semantic tag string.
 */
export function formatSemanticVersion(year, month, seq) {
    const yyyy = String(year).padStart(4, "0");
    const mm = String(month).padStart(2, "0");
    const nnn = String(seq).padStart(3, "0");
    return `v${yyyy}.${mm}.${nnn}`;
}

/**
 * Compare two semantic tags numerically across year, month, and sequence number.
 */
export function compareSemanticVersions(a, b) {
    const pa = parseSemanticVersion(a);
    const pb = parseSemanticVersion(b);
    if (!pa || !pb) {
        if (!pa && !pb) return String(a ?? "").localeCompare(String(b ?? ""));
        return pa ? 1 : -1;
    }
    if (pa.year !== pb.year) return pa.year - pb.year;
    if (pa.month !== pb.month) return pa.month - pb.month;
    return pa.seq - pb.seq;
}

/**
 * Compute the next sequential semantic release tag based on UTC year/month and existing tags.
 */
export function getNextSemanticVersion(existingTags = [], referenceDate = new Date()) {
    const currentYear = referenceDate.getUTCFullYear();
    const currentMonth = referenceDate.getUTCMonth() + 1;

    let maxSeq = 0;
    for (const tag of existingTags) {
        const parsed = parseSemanticVersion(tag);
        if (parsed && parsed.year === currentYear && parsed.month === currentMonth) {
            if (parsed.seq > maxSeq) {
                maxSeq = parsed.seq;
            }
        }
    }

    return formatSemanticVersion(currentYear, currentMonth, maxSeq + 1);
}

/**
 * Categorize a git commit subject into conventional change types.
 */
export function categorizeCommitMessage(message) {
    const lower = (message || "").toLowerCase().trim();
    if (/^(chore|ci|build)(\([^)]*\))?:|^bump /.test(lower)) return "chore";
    if (/^docs(\([^)]*\))?:|^document |^update (readme|agents|claude|gemini|contributing|security|design|docs)/.test(lower)) return "docs";
    if (/^test(\([^)]*\))?:|^add (unit )?test/.test(lower)) return "test";
    if (/^feat(\([^)]*\))?:|^add |^implement |^support /.test(lower)) return "feat";
    if (/^fix(\([^)]*\))?:|^resolve |^correct |^restore |^heal /.test(lower)) return "fix";
    if (/^refactor(\([^)]*\))?:|^reorganize |^clean |^rework |^deconstruct /.test(lower)) return "refactor";
    return /^perf(\([^)]*\))?:|^optimize |^speed /.test(lower) ? "perf" : "chore";
}

/**
 * Derive user-facing release highlights from categorized commits.
 */
export function generateHighlights(commits = []) {
    const list = Array.isArray(commits) ? commits : [];
    const resolveCategory = (c) => c?.category || c?.type || categorizeCommitMessage(c?.message || "");
    const feats = list
        .filter(c => resolveCategory(c) === "feat")
        .map(c => String(c.message || "").replace(/^feat(\([^)]*\))?:\s*/i, ""));
    const fixes = list
        .filter(c => resolveCategory(c) === "fix")
        .map(c => String(c.message || "").replace(/^fix(\([^)]*\))?:\s*/i, ""));
    const highlights = [];

    for (const f of feats.slice(0, 5)) {
        if (f) highlights.push(f.charAt(0).toUpperCase() + f.slice(1));
    }
    for (const fx of fixes.slice(0, 4)) {
        if (fx) highlights.push(`Fix: ${fx.charAt(0).toUpperCase() + fx.slice(1)}`);
    }

    if (highlights.length === 0) {
        highlights.push(
            "Performance optimizations and stability improvements",
            "Documentation synchronization and maintenance"
        );
    }

    return highlights;
}

/**
 * Normalize a Date or ISO/date string to whole-second UTC ISO (YYYY-MM-DDTHH:MM:SS.000Z).
 */
export function normalizeUtcSecondsIso(input) {
    let dateObj;
    if (input === undefined) {
        dateObj = new Date();
    } else if (input instanceof Date) {
        dateObj = input;
    } else if (typeof input === "string") {
        const trimmed = input.trim();
        if (!trimmed) {
            throw new Error("Invalid timestamp: empty string.");
        }
        dateObj = new Date(trimmed);
    } else {
        throw new Error(`Invalid timestamp input type: ${typeof input}`);
    }

    const ms = dateObj.getTime();
    if (!Number.isFinite(ms)) {
        throw new Error(`Invalid timestamp: "${String(input)}"`);
    }
    const truncatedMs = Math.floor(ms / 1000) * 1000;
    return new Date(truncatedMs).toISOString();
}

/**
 * Locate the exact balanced JSON array span for RELEASE_HISTORY without regex bracket truncation.
 */
function extractReleaseHistorySpan(source) {
    const declMatch = source.match(RELEASE_HISTORY_DECL_RE);
    if (!declMatch || declMatch.index === undefined) {
        throw new Error("Could not locate RELEASE_HISTORY declaration in src/version.ts.");
    }

    let startIdx = declMatch.index + declMatch[0].length;
    while (startIdx < source.length && /\s/.test(source[startIdx])) {
        startIdx++;
    }
    if (source[startIdx] !== "[") {
        throw new Error("RELEASE_HISTORY initializer in src/version.ts must begin with '['.");
    }

    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = startIdx; i < source.length; i++) {
        const ch = source[i];
        if (inString) {
            if (escaped) {
                escaped = false;
            } else if (ch === "\\") {
                escaped = true;
            } else if (ch === "\"") {
                inString = false;
            }
            continue;
        }
        if (ch === "\"") {
            inString = true;
        } else if (ch === "[") {
            depth++;
        } else if (ch === "]") {
            depth--;
            if (depth === 0) {
                return {
                    start: startIdx,
                    end: i + 1,
                    jsonText: source.slice(startIdx, i + 1)
                };
            }
        }
    }

    throw new Error("Unterminated RELEASE_HISTORY array in src/version.ts.");
}

/**
 * Parse baseline version constants and RELEASE_HISTORY from src/version.ts (or explicit versionFilePath) using strict JSON.parse().
 */
export function extractBaselineMetadata(repoDir = process.cwd(), versionFilePath) {
    const versionTsPath = versionFilePath ? path.resolve(versionFilePath) : path.join(repoDir, "src/version.ts");
    if (!fs.existsSync(versionTsPath)) {
        throw new Error(`Missing baseline version file: ${versionTsPath}`);
    }
    const source = fs.readFileSync(versionTsPath, "utf8");

    const versionMatch = source.match(/export const APP_VERSION\s*=\s*(["'])([^"']+)\1;/);
    const dateMatch = source.match(/export const APP_RELEASE_DATE\s*=\s*(["'])([^"']+)\1;/);
    const timestampMatch = source.match(/export const APP_RELEASE_TIMESTAMP\s*=\s*(["'])([^"']+)\1;/);

    if (!versionMatch || !dateMatch || !timestampMatch) {
        throw new Error("src/version.ts is missing required APP_VERSION, APP_RELEASE_DATE, or APP_RELEASE_TIMESTAMP constants.");
    }

    const appVersion = versionMatch[2].trim();
    if (!parseSemanticVersion(appVersion)) {
        throw new Error(`Invalid baseline APP_VERSION in src/version.ts: "${appVersion}"`);
    }

    const span = extractReleaseHistorySpan(source);
    const releaseHistory = JSON.parse(span.jsonText);
    if (!Array.isArray(releaseHistory)) {
        throw new Error("RELEASE_HISTORY in src/version.ts must be a JSON array.");
    }

    return {
        appVersion,
        releaseDate: dateMatch[2].trim(),
        releaseTimestamp: timestampMatch[2].trim(),
        releaseHistory
    };
}

/**
 * Validate a git ref argument so option-like values starting with '-' are rejected.
 */
function assertSafeGitRef(ref, label) {
    if (typeof ref !== "string" || !ref.trim() || ref.trim().startsWith("-")) {
        throw new Error(`Invalid git ${label}: ${JSON.stringify(ref)}`);
    }
    return ref.trim();
}

/**
 * Query semantic v* tags merged into headRef, sorted ascending by semantic version.
 */
export function getMergedSemanticTags(repoDir = process.cwd(), headRef = "HEAD") {
    const safeHeadRef = assertSafeGitRef(headRef, "headRef");
    let raw = "";
    try {
        raw = execFileSync(
            "git",
            ["tag", "--merged", safeHeadRef, "-l", "v*", "--format=%(refname:short)|%(creatordate:iso-strict)"],
            {
                cwd: repoDir,
                encoding: "utf8",
                stdio: ["pipe", "pipe", "pipe"]
            }
        ).trim();
    } catch {
        return [];
    }

    if (!raw) return [];

    const byTag = new Map();
    for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const sepIdx = trimmed.indexOf("|");
        if (sepIdx <= 0) continue;
        const tag = trimmed.slice(0, sepIdx).trim();
        const rawCreatorDate = trimmed.slice(sepIdx + 1).trim();
        if (!parseSemanticVersion(tag) || !rawCreatorDate) continue;
        const timestamp = normalizeUtcSecondsIso(rawCreatorDate);
        byTag.set(tag, {
            tag,
            timestamp,
            date: timestamp.slice(0, 10)
        });
    }

    return Array.from(byTag.values()).sort((a, b) => compareSemanticVersions(a.tag, b.tag));
}

/**
 * Read commit records in previousRef..targetRef (or targetRef when previousRef is null).
 */
export function getCommitsBetween(repoDir, previousRef, targetRef = "HEAD") {
    const safeTargetRef = assertSafeGitRef(targetRef, "targetRef");
    const safePrevRef =
        previousRef !== null && previousRef !== undefined && previousRef !== ""
            ? assertSafeGitRef(previousRef, "previousRef")
            : null;
    const range = safePrevRef ? `${safePrevRef}..${safeTargetRef}` : safeTargetRef;
    let raw = "";
    try {
        raw = execFileSync(
            "git",
            ["log", range, "--pretty=format:%h%x1f%an%x1f%aI%x1f%s"],
            {
                cwd: repoDir,
                encoding: "utf8",
                stdio: ["pipe", "pipe", "pipe"]
            }
        ).trim();
    } catch {
        return [];
    }

    if (!raw) return [];

    const commits = [];
    for (const line of raw.split(/\r?\n/)) {
        if (!line) continue;
        const parts = line.split("\x1f");
        if (parts.length < 4) continue;
        const [hash, author, authorIso, ...subjectParts] = parts;
        const message = subjectParts.join("\x1f").trim();
        if (!message || /^chore\(release\):/i.test(message)) {
            continue;
        }
        commits.push({
            hash: hash.trim(),
            author: author.trim(),
            date: authorIso.trim().slice(0, 10),
            message,
            category: categorizeCommitMessage(message)
        });
        if (commits.length >= MAX_COMMITS_PER_RELEASE) {
            break;
        }
    }

    return commits;
}

/**
 * Resolve active release metadata and release history from baseline + merged git tags + explicit overrides.
 */
export function resolveReleaseMetadata({
    repoDir = process.cwd(),
    versionFilePath,
    explicitTag,
    explicitTimestamp,
    headRef = "HEAD",
    allowInFlight = true
} = {}) {
    const rawTag = explicitTag !== undefined ? explicitTag : process.env.CRICKET_RELEASE_TAG;
    if (rawTag !== undefined && rawTag !== null && typeof rawTag !== "string") {
        throw new Error(`Invalid explicitTag type: ${typeof rawTag}`);
    }
    const trimmedTag = typeof rawTag === "string" ? rawTag.trim() : "";
    if (trimmedTag && !parseSemanticVersion(trimmedTag)) {
        throw new Error(`Invalid semantic release tag: "${trimmedTag}". Expected format v$yyyy.$mm.$nnn.`);
    }

    const rawTs = explicitTimestamp !== undefined ? explicitTimestamp : process.env.CRICKET_RELEASE_TIMESTAMP;
    let normalizedExplicitTs = null;
    if (rawTs !== undefined && rawTs !== null) {
        if (rawTs instanceof Date) {
            normalizedExplicitTs = normalizeUtcSecondsIso(rawTs);
        } else if (typeof rawTs === "string") {
            if (rawTs.trim() !== "") {
                normalizedExplicitTs = normalizeUtcSecondsIso(rawTs.trim());
            }
        } else {
            throw new Error(`Invalid explicitTimestamp type: ${typeof rawTs}`);
        }
    }

    const baseline = extractBaselineMetadata(repoDir, versionFilePath);
    const mergedTags = getMergedSemanticTags(repoDir, headRef);

    let prevRef = null;
    for (const t of mergedTags) {
        if (compareSemanticVersions(t.tag, baseline.appVersion) <= 0) {
            prevRef = t.tag;
        }
    }

    const byVersion = new Map();
    for (const entry of baseline.releaseHistory) {
        if (entry && typeof entry.version === "string" && !byVersion.has(entry.version)) {
            byVersion.set(entry.version, entry);
        }
    }

    const tagsToSynthesize = mergedTags.filter((t) => {
        if (compareSemanticVersions(t.tag, baseline.appVersion) <= 0) return false;
        if (trimmedTag && compareSemanticVersions(t.tag, trimmedTag) > 0) return false;
        return true;
    });

    const synthesizedTags = new Set();
    for (const t of tagsToSynthesize) {
        if (!byVersion.has(t.tag)) {
            const commits = getCommitsBetween(repoDir, prevRef, t.tag);
            const highlights = generateHighlights(commits);
            byVersion.set(t.tag, {
                version: t.tag,
                date: t.date,
                timestamp: t.timestamp,
                highlights,
                commits
            });
            synthesizedTags.add(t.tag);
        }
        prevRef = t.tag;
    }

    let source;
    if (trimmedTag) {
        if (!byVersion.has(trimmedTag)) {
            if (!allowInFlight) {
                throw new Error(`Release ${trimmedTag} not found in git tags or baseline RELEASE_HISTORY.`);
            }
            const ts = normalizedExplicitTs || normalizeUtcSecondsIso(new Date());
            const commits = getCommitsBetween(repoDir, prevRef, headRef);
            const highlights = generateHighlights(commits);
            byVersion.set(trimmedTag, {
                version: trimmedTag,
                date: ts.slice(0, 10),
                timestamp: ts,
                highlights,
                commits
            });
            source = "explicit";
        } else if (normalizedExplicitTs) {
            const existing = byVersion.get(trimmedTag);
            byVersion.set(trimmedTag, {
                ...existing,
                date: normalizedExplicitTs.slice(0, 10),
                timestamp: normalizedExplicitTs
            });
            source = "explicit";
        } else {
            source = synthesizedTags.has(trimmedTag) ? "git-tag" : "baseline";
        }
    } else {
        source = synthesizedTags.size > 0 ? "git-tag" : "baseline";
    }

    const releaseHistory = Array.from(byVersion.values())
        .filter((entry) => !trimmedTag || compareSemanticVersions(entry.version, trimmedTag) <= 0)
        .sort((a, b) => compareSemanticVersions(b.version, a.version));

    if (trimmedTag || synthesizedTags.size > 0) {
        const latest = releaseHistory[0];
        return {
            appVersion: latest.version,
            releaseDate: latest.date,
            releaseTimestamp: latest.timestamp,
            releaseHistory,
            source
        };
    }

    return {
        appVersion: baseline.appVersion,
        releaseDate: baseline.releaseDate,
        releaseTimestamp: baseline.releaseTimestamp,
        releaseHistory,
        source
    };
}

/**
 * Ephemerally replace version constants and RELEASE_HISTORY in src/version.ts source text.
 */
export function injectVersionTsSource(source, meta) {
    if (typeof source !== "string") {
        throw new Error("injectVersionTsSource requires a string source.");
    }
    const replaceChecked = (text, regex, replacement, label) => {
        if (!regex.test(text)) {
            throw new Error(`Could not locate ${label} anchor in src/version.ts.`);
        }
        return text.replace(regex, () => replacement);
    };

    let out = source;
    out = replaceChecked(
        out,
        /export const APP_VERSION\s*=\s*["'][^"']+["'];/,
        `export const APP_VERSION = ${JSON.stringify(meta.appVersion)};`,
        "APP_VERSION"
    );
    out = replaceChecked(
        out,
        /export const APP_RELEASE_DATE\s*=\s*["'][^"']+["'];/,
        `export const APP_RELEASE_DATE = ${JSON.stringify(meta.releaseDate)};`,
        "APP_RELEASE_DATE"
    );
    out = replaceChecked(
        out,
        /export const APP_RELEASE_TIMESTAMP\s*=\s*["'][^"']+["'];/,
        `export const APP_RELEASE_TIMESTAMP = ${JSON.stringify(meta.releaseTimestamp)};`,
        "APP_RELEASE_TIMESTAMP"
    );

    const span = extractReleaseHistorySpan(out);
    return out.slice(0, span.start) + JSON.stringify(meta.releaseHistory, null, 4) + out.slice(span.end);
}

/**
 * Ephemerally inject appVersion into the index.html footer badge.
 */
export function injectIndexHtmlVersion(html, appVersion) {
    if (typeof html !== "string") {
        throw new Error("injectIndexHtmlVersion requires a string html.");
    }
    const footerRe = /<span id="footer-version-text">[^<]*<\/span>/;
    if (!footerRe.test(html)) {
        throw new Error('Could not locate <span id="footer-version-text"> anchor in index.html.');
    }
    return html.replace(footerRe, () => `<span id="footer-version-text">${appVersion}</span>`);
}

/**
 * Ephemerally inject appVersion into Service Worker CACHE_NAME.
 */
export function injectServiceWorkerCacheName(swSource, appVersion) {
    if (typeof swSource !== "string") {
        throw new Error("injectServiceWorkerCacheName requires a string swSource.");
    }
    const cacheRe = /const CACHE_NAME = ['"][^'"]+['"];/;
    if (!cacheRe.test(swSource)) {
        throw new Error("Could not locate CACHE_NAME anchor in sw.js.");
    }
    return swSource.replace(cacheRe, () => `const CACHE_NAME = 'cricket-scorecard-${appVersion}';`);
}
