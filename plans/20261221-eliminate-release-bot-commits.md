# Eliminate Release Bot Commits Implementation Plan

> **For agentic workers:** Execute this plan sequentially by phase. Every phase must pass its phase-gate verification (`node --loader ts-node/esm test/test.ts`, production build, and independent subagent audit) before advancing to the next phase. Do NOT modify files outside the active task scope, and do NOT execute `git commit` without explicit user approval.

**Goal:** Eliminate automated `github-actions[bot]` release commits to `main` by replacing in-tree version mutations with deterministic, git-tag-derived build-time metadata injection across Vite, the Service Worker compiler, release notes extraction, and GitHub Actions workflows.

**Architecture:** Keep [`src/version.ts`](../src/version.ts#L1) (`APP_VERSION` at [`#L25`](../src/version.ts#L25), `RELEASE_HISTORY` at [`#L92`](../src/version.ts#L92)) as a committed baseline while a shared Node module (`scripts/release-metadata.js`) resolves the active semantic version, whole-second UTC ISO timestamp, and synthesized release history from merged `v*` git tags (or explicit `CRICKET_RELEASE_TAG` / `CRICKET_RELEASE_TIMESTAMP` overrides). [`vite.config.js`](../vite.config.js#L1), [`scripts/build-sw.js`](../scripts/build-sw.js#L1), and [`scripts/extract-release-notes.js`](../scripts/extract-release-notes.js#L1) consume this resolver ephemerally at build/packaging time, while [`scripts/release.js`](../scripts/release.js#L1) validates, builds, creates an annotated tag directly on `HEAD`, and pushes `refs/tags/<tag>` only.

---

## Pre-Flight Check & Workspace Verification

1. **Working Tree Status**: Pre-existing untracked `.agents/` exists in the workspace; preserve it untouched alongside any unrelated files.
2. **Branch & Remote**: Verify the active branch is `main` and do not run destructive git commands (`git checkout`, `git reset`, `git restore`, `git push --force`).
3. **Verification Toolchain**:
   - Standard npm aliases (CI / hosts with `npm` on `$PATH`): `npm test`, `npm run build`, `npm run release -- --dry-run`.
   - Direct Node/local binary equivalents (hosts where `npm` is absent from `$PATH` and only `/usr/bin/node` + `./node_modules/.bin/*` exist):
     - Unit test suite: `node --loader ts-node/esm test/test.ts`
     - Production build: `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js`
     - Release dry-run: `node scripts/release.js --dry-run --skip-tests`
     - Release eligibility check: `node scripts/release.js --should-release`
4. **Markdown & Test 79 Hygiene**:
   - Never use GitHub alert blockquotes, bare unanchored symbol links, workstation home-directory paths, or local file-scheme URIs.
   - Use colorblind-safe status markers (`[PASS]`, `[FAIL]`, `[ADDED]`, `[MODIFIED]`, `[REMOVED]`) in outputs and reports.

---

## Root-Cause Comparison (`cricket-scorecard-pwa` vs `LocalJam`)

1. **Previous Defect in `cricket-scorecard-pwa` (Pre-Phase-3)**:
   - Previously, [`scripts/release.js`](../scripts/release.js#L371-L469) mutated four tracked files (`src/version.ts`, `package.json`, `public/sw.js`, `index.html`), committed `chore(release): <tag> [skip ci]` directly onto `main`, and pushed `HEAD:main` alongside the semantic tag.
   - This creates recurring pull-rebase conflicts for developers pushing to `main`, pollutes history with `github-actions[bot]` commits, breaks on branch-protected `main` rulesets, and requires `[skip ci]` loop-prevention guards.
2. **Why `LocalJam` Ephemeral Stamping Cannot Be Copied Verbatim**:
   - `LocalJam` avoids bot commits via ephemeral CI stamping driven by per-workflow `github.run_number`.
   - In `cricket-scorecard-pwa`, [`.github/workflows/release.yml`](../.github/workflows/release.yml#L1) (which builds the GitHub Release zip) and [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml#L1) (which deploys GitHub Pages and can run via `workflow_call` or `workflow_dispatch`) are separate workflows with independent `github.run_number` counters. Using `github.run_number` would stamp mismatched versions and Service Worker `CACHE_NAME` values across the Release archive and live GitHub Pages site.
3. **Tag-Derived Deterministic Build-Time Injection**:
   - Using the immutable annotated semantic tag (`v$yyyy.$mm.$nnn`, pointing directly to the releasable `main` commit) plus its whole-second UTC tagger timestamp (`...Txx:xx:xx.000Z`) guarantees that `release.yml`, `deploy.yml`, and local `npm run build` produce identical `APP_VERSION`, `APP_RELEASE_DATE`, `APP_RELEASE_TIMESTAMP`, `RELEASE_HISTORY`, `#footer-version-text`, and `CACHE_NAME` without ever committing back to `main`.

---

## Architecture & Security Invariants

1. **Zero Bot Commits to `main`**:
   - [`scripts/release.js`](../scripts/release.js#L1) performs zero tracked-file mutations, zero `git add`, and zero `git commit`.
   - Annotated tags point directly to the triggering commit (`HEAD`), and CI pushes `refs/tags/<tag>` only (never `--force`, never `HEAD:main`).
2. **Preserved Code-Only Version Bump Gate**:
   - [`shouldCutRelease()`](../scripts/release.js#L268) and [`isDocOrCommunityOnlyPath()`](../scripts/release.js#L241) remain enforced. Note that `plans/*.md` is already treated as doc-only via the `/\.md$/i` check at [`scripts/release.js`](../scripts/release.js#L262), while `.github/workflows/**` remains releasable. Retain the `chore(release):`, `[skip release]`, and `[skip ci]` subject guards for backward compatibility.
3. **Preserved `src/version.ts` Baseline & Line Anchors**:
   - [`src/version.ts`](../src/version.ts#L1) stays committed and untouched at its baseline (`APP_VERSION` [`#L25`](../src/version.ts#L25), `parseSemanticVersion` [`#L46`](../src/version.ts#L46), `getNextSemanticVersion` [`#L72`](../src/version.ts#L72), `RELEASE_HISTORY` [`#L92`](../src/version.ts#L92)).
   - Tags merged into `HEAD` that are strictly newer than baseline `APP_VERSION` (queried via `git tag --merged HEAD -l v* --format=%(refname:short)|%(creatordate:iso-strict)`) are synthesized deterministically and prepended to baseline `RELEASE_HISTORY`. Older local tags (such as `v2026.11.002` when baseline is `v2026.12.002`) never downgrade `APP_VERSION` or duplicate baseline history.
4. **Hardened Parsing, Subprocess & Replacement Hygiene**:
   - Replace every `new Function(...)` evaluation of `RELEASE_HISTORY` (migrated to [`extractBaselineMetadata()`](../scripts/release-metadata.js#L153-L236), [`scripts/extract-release-notes.js`](../scripts/extract-release-notes.js#L109), and [`test/test_cases.ts`](../test/test_cases.ts#L4927-L4956)) with strict `JSON.parse()`.
   - Validate `CRICKET_RELEASE_TAG` and `--tag` with `parseSemanticVersion()` (rejecting invalid strings, shell characters, or malformed versions with a non-zero error).
   - Invoke `git`, `tsc`, `vite`, and `node` exclusively via `execFileSync` argument arrays (zero shell string interpolation).
   - Pass callback replacer functions `() => value` to all `String.prototype.replace()` calls in [`vite.config.js`](../vite.config.js#L1) and [`scripts/build-sw.js`](../scripts/build-sw.js#L1) so `$&`, `$$`, `$1`, and `$0.00` in commit messages or metadata never trigger replacement-pattern corruption.
5. **Cross-Host Build Execution in `scripts/release.js`**:
   - When `npm` (or `corepack`) is present on `PATH`, run `npm test` / `npm run build`. When `npm` is absent (such as hosts with only `/usr/bin/node` and `./node_modules/.bin/*`), invoke `./node_modules/.bin/tsc`, `./node_modules/.bin/vite build`, and `process.execPath scripts/build-sw.js` directly via `execFileSync` (and `process.execPath --loader ts-node/esm test/test.ts` for tests).
6. **Whole-Second UTC Timestamp Parity**:
   - Normalize all synthesized timestamps to whole-second UTC ISO (`YYYY-MM-DDTHH:MM:SS.000Z`) and pass matching `GIT_COMMITTER_DATE` / `GIT_AUTHOR_DATE` when creating `git tag -a`, ensuring the pre-tag build in `release.yml` (Release zip) and post-tag checkout build in `deploy.yml` (GitHub Pages) emit identical `APP_RELEASE_TIMESTAMP` values.

---

## Review Focus

- **Replacement Pattern Injection**: Commit subjects containing `$&`, `$$`, or `$0.00` could corrupt `dist/` or `dist/sw.js` if injected with string replacements; pinned by Phase 1 Task 1.2 and Phase 2 Task 2.4 `RED` tests.
- **Tag-vs-Baseline Downgrade**: Local checkouts missing recent remote tags (e.g., `v2026.12.002` in `src/version.ts` while local `git tag` stops at `v2026.11.002`) must neither downgrade `APP_VERSION` nor collide on `getNextSemanticVersion`; pinned by Phase 1 Task 1.2 `RED` test.
- **Sub-Second Timestamp Drift**: Pre-tag `dist/` build having `.213Z` while git tag `creatordate` stores whole seconds (`.000Z`) would desync Release zip vs Pages bundle; pinned by Phase 1 Task 1.2 and Phase 3 Task 3.4 `RED` tests.
- **Unsafe `new Function` Execution**: Parsing untrusted or malformed `RELEASE_HISTORY` via `new Function` creates arbitrary code execution risk; pinned by Phase 1 Task 1.2 and Phase 2 Task 2.4 `RED` assertions forbidding `new Function`.
- **Shallow Clone Tag Loss & Workflow Injection**: Missing `fetch-depth: 0` in `deploy.yml` or `${{` inside YAML `run:` blocks breaks metadata resolution or introduces script injection; pinned by Phase 3 Task 3.4 `RED` workflow checks.

---

## Atomic Commit Slicing Plan

Land changes as 4 sequential, phase-aligned atomic commits where each commit compiles cleanly and passes the full test suite independently:

| Commit | Phase | Exact Files | Before/After Screenshots |
| :--- | :--- | :--- | :--- |
| **Commit 1** | Phase 1 | `scripts/release-metadata.js` (new), `test/test_cases.ts` (Test 120) | `N/A — pure release metadata resolver and unit tests with zero UI changes` |
| **Commit 2** | Phase 2 | `vite.config.js`, `scripts/build-sw.js`, `scripts/extract-release-notes.js`, `test/test_cases.ts` (Test 79 & Test 103 build injection) | `N/A — build-time metadata injection, notes extraction, and unit tests with zero UI changes` |
| **Commit 3** | Phase 3 | `scripts/release.js`, `.github/workflows/release.yml`, `.github/workflows/deploy.yml`, `test/test_cases.ts` (Test 103 E2E & workflows) | `N/A — release CLI, GitHub Actions workflows, and E2E tests with zero UI changes` |
| **Commit 4** | Phase 4 | `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, `docs/DIRECTORY_STRUCTURE.md`, `docs/architecture/DESIGN.md`, `docs/assets/screenshots/README.md`, `docs/reports/IMPROVEMENTS_AND_ISSUES_REPORT.md` | `N/A — documentation synchronization and line-anchor updates with zero UI changes` |

---

## Phase 1: Shared Release Metadata Resolver (`scripts/release-metadata.js`)

**Phase Goal:** Build and verify the pure, deterministic git-tag-derived metadata resolver with strict `JSON.parse()` extraction, semantic version ordering, and whole-second UTC timestamp normalization.

### Task 1.1: Audit Existing Version & Tag Contracts (Implementer)

- **Files:** `src/version.ts`, `scripts/release.js`, `test/test_cases.ts` (`#L2189-L2293`, `#L4487-L4632`)
- **Dependencies:** None.
- **Steps:**
  - [ ] Confirm exact shapes of `CommitInfo` ([`src/version.ts`](../src/version.ts#L6-L12)) and `ReleaseInfo` ([`src/version.ts`](../src/version.ts#L14-L20)) and existing Test 73/74 categorization expectations ([`test/test_cases.ts`](../test/test_cases.ts#L2240-L2254)).

### Task 1.2: RED — Add Unit Tests for `scripts/release-metadata.js` (Implementer)

- **Files:**
  - Modify: `test/test_cases.ts` (append Test 120 before `runVoiceTests()` at [`test/test_cases.ts`](../test/test_cases.ts#L8307))
- **Dependencies:** Task 1.1.
- **Interfaces:**
  - Consumes from `scripts/release-metadata.js`:
    - `parseSemanticVersion(tag: string): { year: number; month: number; seq: number } | null`
    - `formatSemanticVersion(year: number, month: number, seq: number): string`
    - `compareSemanticVersions(a: string, b: string): number`
    - `getNextSemanticVersion(existingTags?: string[], referenceDate?: Date): string`
    - `categorizeCommitMessage(message: string): "feat" | "fix" | "docs" | "refactor" | "test" | "perf" | "chore"`
    - `generateHighlights(commits: CommitInfo[]): string[]`
    - `normalizeUtcSecondsIso(input?: string | Date): string`
    - `extractBaselineMetadata(repoDir: string): { appVersion: string; releaseDate: string; releaseTimestamp: string; releaseHistory: ReleaseInfo[] }`
    - `resolveReleaseMetadata(options?: { repoDir?: string; explicitTag?: string; explicitTimestamp?: string; headRef?: string }): { appVersion: string; releaseDate: string; releaseTimestamp: string; releaseHistory: ReleaseInfo[]; source: "explicit" | "git-tag" | "baseline" }`
- **Steps:**
  - [ ] Add Test 120 in `test/test_cases.ts` asserting:
    1. `scripts/release-metadata.js` contains zero occurrences of `new Function`.
    2. `normalizeUtcSecondsIso("2026-12-21T08:50:14.987Z")` returns `"2026-12-21T08:50:14.000Z"` and `normalizeUtcSecondsIso("2026-12-21T01:50:14-07:00")` returns `"2026-12-21T08:50:14.000Z"`.
    3. `resolveReleaseMetadata()` rejects invalid `explicitTag` (`"v2026.13.001"`, `"v1.0.0;echo"`, `"invalid"`) and invalid `explicitTimestamp` with thrown `Error`.
    4. `extractBaselineMetadata()` parses `src/version.ts` via strict `JSON.parse()` and returns `APP_VERSION`, `APP_RELEASE_DATE`, `APP_RELEASE_TIMESTAMP`, and `RELEASE_HISTORY`.
    5. In an isolated temp git repo with baseline `v2026.09.001` in `src/version.ts`:
       - An older tag `v2026.08.001` does not downgrade `appVersion` or duplicate `releaseHistory`.
       - A newer annotated tag `v2026.12.003` with `GIT_COMMITTER_DATE="2026-12-21T08:50:14Z"` over a commit containing `$& $$ $0.00` and `arr[0];` resolves `appVersion: "v2026.12.003"`, `releaseTimestamp: "2026-12-21T08:50:14.000Z"`, preserves commit message verbatim, and prepends `v2026.12.003` ahead of baseline `v2026.09.001`.
       - An in-flight `explicitTag: "v2026.12.004"` + `explicitTimestamp: "2026-12-21T09:00:00.789Z"` before tagging synthesizes `v2026.12.004` with `releaseTimestamp: "2026-12-21T09:00:00.000Z"` and `source: "explicit"`.
  - [ ] Run `node --loader ts-node/esm test/test.ts` and confirm expected `[FAIL]` (missing `scripts/release-metadata.js`).

### Task 1.3: GREEN — Implement `scripts/release-metadata.js` (Implementer)

- **Files:**
  - Create: `scripts/release-metadata.js`
- **Dependencies:** Task 1.2.
- **Interfaces:**
  - Produces all exports specified in Task 1.2 (`parseSemanticVersion`, `formatSemanticVersion`, `compareSemanticVersions`, `getNextSemanticVersion`, `categorizeCommitMessage`, `generateHighlights`, `normalizeUtcSecondsIso`, `extractBaselineMetadata`, `getMergedSemanticTags`, `getCommitsBetween`, `resolveReleaseMetadata`).
- **Steps:**
  - [ ] Implement pure tag parsing, sorting (`compareSemanticVersions`), `categorizeCommitMessage`, and `generateHighlights` matching [`src/version.ts`](../src/version.ts#L32-L87) semantics.
  - [ ] Implement `normalizeUtcSecondsIso(input)` truncating milliseconds (`Math.floor(date.getTime() / 1000) * 1000`) to `.000Z` and throwing on invalid dates.
  - [ ] Implement `extractBaselineMetadata(repoDir)` reading `src/version.ts` and parsing `RELEASE_HISTORY` strictly with `JSON.parse()` (string-aware bracket/line extraction + `JSON.parse()`, zero `new Function`).
  - [ ] Implement `getMergedSemanticTags(repoDir)` using `execFileSync("git", ["tag", "--merged", "HEAD", "-l", "v*", "--format=%(refname:short)|%(creatordate:iso-strict)"], ...)` and `getCommitsBetween(repoDir, previousRef, targetRef)` using `execFileSync("git", ["log", ...], ...)`.
  - [ ] Implement `resolveReleaseMetadata(options)` resolving `CRICKET_RELEASE_TAG` / `CRICKET_RELEASE_TIMESTAMP` env vars and options, validating tags via `parseSemanticVersion`, synthesizing merged tags strictly newer than baseline `appVersion` plus any in-flight `explicitTag`, and returning deduplicated newest-first `releaseHistory`.

### Phase 1 Gate Verification

- [ ] Run `node --loader ts-node/esm test/test.ts` (or `npm test`) and verify `[PASS]` across all tests including Test 120.
- [ ] Run `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js` (or `npm run build`) and verify exit code `0`.
- [ ] Run `git status --short` to verify only `scripts/release-metadata.js` and `test/test_cases.ts` were added/modified.
- [ ] Dispatch independent verifier/reviewer subagent on Phase 1 diff before advancing to Phase 2.

---

## Phase 2: Ephemeral Build-Time Injection (`vite.config.js`, `scripts/build-sw.js`, `scripts/extract-release-notes.js`)

**Phase Goal:** Inject resolved release metadata ephemerally into `dist/` during Vite build, Service Worker generation, and release notes extraction without modifying `src/version.ts`, `package.json`, `public/sw.js`, or `index.html` on disk, and harden `extract-release-notes.js` against `new Function`.

### Task 2.1: RED — Update Test 79 & Add Build-Time Injection Tests in `test/test_cases.ts` (Implementer)

- **Files:**
  - Modify: `test/test_cases.ts` (Test 79 at [`#L2569-L2599`](../test/test_cases.ts#L2569-L2599) and [`#L2769-L2796`](../test/test_cases.ts#L2769-L2796); Test 103 pre-workflow build injection checks around [`#L4804`](../test/test_cases.ts#L4804))
- **Dependencies:** Phase 1 complete.
- **Steps:**
  - [ ] Add `"scripts/release-metadata.js"` to `requiredFiles` in Test 79 ([`test/test_cases.ts`](../test/test_cases.ts#L2569-L2599)).
  - [ ] Decouple baseline vs latest in Test 79 ([`test/test_cases.ts`](../test/test_cases.ts#L2769-L2796)):
    - Verify `node scripts/extract-release-notes.js --tag <APP_VERSION>` emits baseline `APP_VERSION`, `"Key Highlights"`, and `"Changes & Improvements"`.
    - Verify `node scripts/extract-release-notes.js` (default latest) emits a valid `## Release v\d{4}\.\d{2}\.\d{3}` heading with `"Key Highlights"` and `"Changes & Improvements"`.
  - [ ] Add build-injection assertions in `test/test_cases.ts` verifying:
    1. `scripts/extract-release-notes.js` contains zero occurrences of `new Function`.
    2. Running `extract-release-notes.js` inside a temp repo where `v2026.12.003` tags a commit newer than `src/version.ts` baseline `v2026.09.001` (with `$& $$ $0.00` in the commit subject) emits `v2026.12.003` and the literal `$& $$ $0.00` text without mutating `src/version.ts`.
    3. Running `vite build` + `node scripts/build-sw.js` with `CRICKET_RELEASE_TAG=v2026.12.099` and `CRICKET_RELEASE_TIMESTAMP=2026-12-21T10:11:12.456Z` writes `v2026.12.099` into `dist/index.html` (`#footer-version-text`), `dist/sw.js` (`CACHE_NAME = 'cricket-scorecard-v2026.12.099'`), and the built `dist/assets/*.js` bundle (`"v2026.12.099"` and `"2026-12-21T10:11:12.000Z"`) while leaving `src/version.ts`, `index.html`, `package.json`, and `public/sw.js` on disk completely unchanged.
  - [ ] Run `node --loader ts-node/esm test/test.ts` and confirm `[FAIL]` (build outputs still contain baseline `v2026.12.002` and `extract-release-notes.js` still reads `src/version.ts` directly with `new Function`).

### Task 2.2: GREEN — Wire `releaseMetadataPlugin()` in `vite.config.js` (Implementer)

- **Files:**
  - Modify: `vite.config.js` ([`#L1-L37`](../vite.config.js#L1-L37))
- **Dependencies:** Task 2.1, Phase 1 `scripts/release-metadata.js`.
- **Interfaces:**
  - Consumes: `resolveReleaseMetadata({ repoDir: process.cwd() })` from `./scripts/release-metadata.js`.
  - Produces: Built `dist/assets/*.js` and `dist/index.html` with injected `APP_VERSION`, `APP_RELEASE_DATE`, `APP_RELEASE_TIMESTAMP`, `RELEASE_HISTORY`, and `#footer-version-text`.
- **Steps:**
  - [ ] Add `releaseMetadataPlugin()` to `plugins` in `vite.config.js`:
    - Resolve metadata in `buildStart` (so invalid `CRICKET_RELEASE_TAG` fails the build immediately).
    - In `transform(code, id)`, match normalized `id.endsWith('/src/version.ts')` and replace `APP_VERSION`, `APP_RELEASE_DATE`, `APP_RELEASE_TIMESTAMP`, and `RELEASE_HISTORY` declarations using callback replacer functions `() => ...` with `JSON.stringify(...)` values.
    - In `transformIndexHtml(html)`, replace `<span id="footer-version-text">[^<]*</span>` using callback replacer `() => \`<span id="footer-version-text">${meta.appVersion}</span>\``.
  - [ ] Verify `vite.config.js` never touches working-tree source files.

### Task 2.3: GREEN — Update `scripts/build-sw.js` & `scripts/extract-release-notes.js` (Implementer)

- **Files:**
  - Modify: `scripts/build-sw.js` ([`#L39-L63`](../scripts/build-sw.js#L39-L63))
  - Modify: `scripts/extract-release-notes.js` ([`#L15-L136`](../scripts/extract-release-notes.js#L15-L136))
- **Dependencies:** Task 2.1, Phase 1 `scripts/release-metadata.js`.
- **Interfaces:**
  - Consumes: `resolveReleaseMetadata`, `parseSemanticVersion` from `./release-metadata.js`.
  - Produces: `dist/sw.js` with `CACHE_NAME = 'cricket-scorecard-<activeVersion>'` and deterministic `RELEASE_NOTES.md` / stdout output.
- **Steps:**
  - [ ] Update `scripts/build-sw.js` to resolve `appVersion` via `resolveReleaseMetadata({ repoDir: process.cwd() }).appVersion` and replace `ASSETS` and `CACHE_NAME` using callback replacers `() => ...`.
  - [ ] Update `scripts/extract-release-notes.js` to remove `new Function(...)` completely, validate any explicit `--tag` via `parseSemanticVersion()`, resolve metadata via `resolveReleaseMetadata({ repoDir: resolveTargetRootDir(), explicitTag: tag || undefined })`, support `--get-tag` returning `tag || meta.appVersion`, and render the matched release (or newest release when `--tag` is omitted).

### Phase 2 Gate Verification

- [ ] Run `node --loader ts-node/esm test/test.ts` (or `npm test`) and verify `[PASS]` across all tests (including Test 79 and Phase 2 build-injection assertions).
- [ ] Run `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js` (or `npm run build`) and verify exit code `0` and clean `git status --short` for `src/version.ts`, `package.json`, `public/sw.js`, and `index.html`.
- [ ] Dispatch independent verifier/reviewer subagent on Phase 2 diff before advancing to Phase 3.

---

## Phase 3: Zero-Bot-Commit `scripts/release.js` & GitHub Actions Workflows (`release.yml`, `deploy.yml`)

**Phase Goal:** Refactor `scripts/release.js` to perform zero file writes and zero `git commit` calls (build-before-tag, tag-only push), switch `.github/workflows/release.yml` Branch B to tag-before-build ordering with `release_tag` handoff, split `.github/workflows/deploy.yml` into `build` -> `deploy` with `fetch-depth: 0` and `release_tag`, and update Test 103 end-to-end verification.

### Task 3.1: RED — Update Test 103 E2E Release & Workflow Contract Checks (Implementer)

- **Files:**
  - Modify: `test/test_cases.ts` ([`#L4634-L4956`](../test/test_cases.ts#L4634-L4956) and [`#L4958-L5637`](../test/test_cases.ts#L4958-L5637))
- **Dependencies:** Phase 2 complete.
- **Steps:**
  - [ ] Update Test 103 Section 4 (isolated temporary git repo E2E) in `test/test_cases.ts`:
    - Symlink/wire `node_modules` (or `vite.config.js`, `tsconfig.json`, `scripts/build-sw.js`, `scripts/release-metadata.js`) so the temp repo executes a real `vite build` + `build-sw.js` during `scripts/release.js` without requiring `npm` on `$PATH`.
    - Replace `chore(release):` bot-commit assertions with zero-bot-commit assertions:
      1. `runGit(["rev-parse", "HEAD"])` after `--ci --skip-tests --no-push` equals `headShaBefore` (no new commit created).
      2. Working tree is clean and `src/version.ts`, `package.json`, `public/sw.js`, and `index.html` remain byte-identical to pre-release contents.
      3. `runGit(["rev-parse", `${newTag}^{commit}`])` equals `headShaBefore`.
      4. `outMap1["release_timestamp"]` matches `...Txx:xx:xx.000Z` and equals the annotated tag's normalized `creatordate`, and `dist/index.html` / `dist/sw.js` contain `newTag`.
      5. Remote push check (`--ci --skip-tests` against bare `origin` remote) pushes `refs/tags/${newTag}` while `origin/main` remains untouched at `headShaBefore`.
      6. Replace `new Function(...)` with `JSON.parse(...)` and `resolveReleaseMetadata()` / `extract-release-notes.js` checks across consecutive releases at [`test/test_cases.ts`](../test/test_cases.ts#L4927-L4956) (including `arr[0];` and `$& $$ $0.00` commit subjects).
  - [ ] Update Test 103 Section 5 (workflow YAML contract assertions):
    - Assert `.github/workflows/deploy.yml` specifies `fetch-depth: 0`, `release_tag` input on `workflow_call` and `workflow_dispatch`, `CRICKET_RELEASE_TAG`, and two-job `build` -> `deploy` (`needs: build`).
    - Assert `.github/workflows/release.yml` resolves `manual_release` BEFORE `Build Production Assets` in Branch B, passes `CRICKET_RELEASE_TAG` to build/extract steps, emits `release_tag` from `finalize_outputs` to `deploy-pages`, and preserves all zero-`${{`-in-`run:` and concurrency/permission invariants.
  - [ ] Run `node --loader ts-node/esm test/test.ts` and confirm `[FAIL]` against the pre-Phase-3 `scripts/release.js` and workflow files.

### Task 3.2: GREEN — Refactor `scripts/release.js` for Tag-Only Releases & Host-Resilient Builds (Implementer)

- **Files:**
  - Modify: `scripts/release.js` ([`#L1-L493`](../scripts/release.js#L1-L493))
- **Dependencies:** Task 3.1, Phase 1 `scripts/release-metadata.js`.
- **Interfaces:**
  - Consumes: `parseSemanticVersion`, `formatSemanticVersion`, `getNextSemanticVersion`, `categorizeCommitMessage`, `generateHighlights`, `normalizeUtcSecondsIso`, `extractBaselineMetadata` from `./release-metadata.js`.
  - Produces: Existing exports (`parseArgs`, `resolvePreferredRemote`, `isDocOrCommunityOnlyPath`, `shouldCutRelease`, `categorizeCommitMessage`) and CLI `isMainModule` entry point writing `GITHUB_OUTPUT` keys `should_release`, `skipped`, `tag`, `release_sha`, `release_timestamp`.
- **Steps:**
  - [ ] Re-export shared pure helpers from `./release-metadata.js` while keeping `parseArgs`, `resolvePreferredRemote`, `isDocOrCommunityOnlyPath`, `shouldCutRelease`, and `isMainModule` guard intact.
  - [ ] Replace `resolveNpmCommand()` + `runNpm()` with `runProjectTests(repoDir)` and `runProjectBuild(repoDir, env)`:
    - Prefer `npm` or `/bin/corepack`/`/usr/bin/corepack` if present on disk (`fs.existsSync`).
    - Otherwise fall back directly to `execFileSync` on local binaries (`node_modules/.bin/tsc`, `node_modules/.bin/vite build`, `process.execPath scripts/build-sw.js` for build; `process.execPath --loader ts-node/esm test/test.ts` for tests).
  - [ ] Remove `buildVersionTsContent()`, `new Function(...)`, tracked-file writes (`src/version.ts`, `package.json`, `public/sw.js`, `index.html`), `git add`, and `git commit`.
  - [ ] Compute `targetTag` using `options.tag || getNextSemanticVersion([...existingTags, baseline.appVersion], now)` and validate with `parseSemanticVersion(targetTag)`.
  - [ ] Compute whole-second UTC timestamp `releaseTimestamp = normalizeUtcSecondsIso(now)`.
  - [ ] Execute `runProjectBuild(repoDir, { ...process.env, CRICKET_RELEASE_TAG: targetTag, CRICKET_RELEASE_TIMESTAMP: releaseTimestamp })` BEFORE creating the annotated git tag (unless `--dry-run`).
  - [ ] Create annotated tag directly on `HEAD` with `GIT_COMMITTER_DATE: releaseTimestamp` and `GIT_AUTHOR_DATE: releaseTimestamp` (unless `--dry-run` or `--notes-only`).
  - [ ] Push tag ref ONLY (`["push", remote, `refs/tags/${targetTag}`]`), never `HEAD:main` and never `--force`.
  - [ ] Write `GITHUB_OUTPUT`:
    - When release skipped under `--ci`: `skipped="true"`, `tag=latestTagOrBaseline`, `release_sha=headSha`, `release_timestamp=""`.
    - When release created: `skipped="false"`, `tag=targetTag`, `release_sha=headSha`, `release_timestamp=releaseTimestamp`.

### Task 3.3: GREEN — Update `.github/workflows/release.yml` & `.github/workflows/deploy.yml` (Implementer)

- **Files:**
  - Modify: `.github/workflows/release.yml` ([`#L1-L187`](../.github/workflows/release.yml#L1-L187))
  - Modify: `.github/workflows/deploy.yml` ([`#L1-L92`](../.github/workflows/deploy.yml#L1-L92))
- **Dependencies:** Task 3.1, Task 3.2.
- **Interfaces:**
  - `release.yml` passes `checkout_ref: ${{ needs.release.outputs.deploy_ref }}` and `release_tag: ${{ needs.release.outputs.release_tag }}` to `./.github/workflows/deploy.yml`.
  - `deploy.yml` accepts `checkout_ref` and `release_tag` on `workflow_call` and `workflow_dispatch`, runs `build` (`fetch-depth: 0`, `CRICKET_RELEASE_TAG` env var, `/v2/` mirror, `actions/upload-pages-artifact@v3`) followed by `deploy` (`needs: build`, `actions/deploy-pages@v4`).
- **Steps:**
  - [ ] Update `.github/workflows/release.yml`:
    - Add `release_tag: ${{ steps.finalize_outputs.outputs.release_tag }}` to `release` job outputs.
    - Branch A (`push` to `refs/heads/main`): run `node scripts/release.js --ci --skip-tests`; pass `CRICKET_RELEASE_TAG` and `CRICKET_RELEASE_TIMESTAMP` from `steps.auto_release.outputs` to `extract-release-notes.js`; zip `dist/` built by `release.js` and publish GitHub Release.
    - Branch B (`workflow_dispatch` or `refs/tags/v*`): execute `Resolve Release Tag` (`id: manual_release`) FIRST, then `Build Production Assets` with `CRICKET_RELEASE_TAG: ${{ steps.manual_release.outputs.tag }}`, then package `RELEASE_NOTES.md` and `dist/` zip, then publish GitHub Release.
    - Update `finalize_outputs` to emit `should_deploy`, `deploy_ref`, and `release_tag` across all 5 event/ref cases (keeping all `${{` expressions strictly in `env:`, never inside `run:` blocks).
    - Pass `release_tag: ${{ needs.release.outputs.release_tag }}` in `deploy-pages` `with:`.
  - [ ] Update `.github/workflows/deploy.yml`:
    - Add `release_tag` input (`type: string`, `required: false`, `default: ''`) under both `workflow_call` and `workflow_dispatch`.
    - Split into `build` job (`permissions: contents: read`, `actions/checkout@v4` with `ref: ${{ inputs.checkout_ref || github.ref }}` and `fetch-depth: 0`, `npm ci`, `npm run build` with `env: CRICKET_RELEASE_TAG: ${{ inputs.release_tag }}`, `/v2/` mirror, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`) and `deploy` job (`needs: build`, `environment: github-pages`, `permissions: { pages: write, id-token: write }`, `actions/deploy-pages@v4`).

### Phase 3 Gate Verification

- [ ] Run `node --loader ts-node/esm test/test.ts` (or `npm test`) and verify `[PASS]` across all tests (including updated Test 103 E2E and workflow YAML checks).
- [ ] Run `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js` (or `npm run build`) and verify exit code `0`.
- [ ] Run `node scripts/release.js --dry-run --skip-tests` and `node scripts/release.js --should-release` and verify zero tracked-file changes (`git status --short`).
- [ ] Dispatch independent verifier/reviewer subagent on Phase 3 diff before advancing to Phase 4.

---

## Phase 4: Documentation Synchronization & Final Verification Gate

**Phase Goal:** Synchronize all canonical, contributor, architecture, directory, and report documentation with verified `#L<line>` anchors reflecting tag-derived build-time release injection, without incrementing `src/version.ts` metadata.

### Task 4.1: Update Root & Architectural Documentation (Implementer)

- **Files:**
  - Modify: `AGENTS.md` ([`#L12`](../AGENTS.md#L12), [`#L32`](../AGENTS.md#L32), [`#L70-L73`](../AGENTS.md#L70-L73))
  - Modify: `CONTRIBUTING.md` ([`#L41`](../CONTRIBUTING.md#L41), [`#L151-L152`](../CONTRIBUTING.md#L151-L152), [`#L168-L209`](../CONTRIBUTING.md#L168-L209))
  - Modify: `README.md` ([`#L16`](../README.md#L16))
  - Modify: `docs/DIRECTORY_STRUCTURE.md` ([`#L50-L64`](../docs/DIRECTORY_STRUCTURE.md#L50-L64))
  - Modify: `docs/architecture/DESIGN.md` ([`#L20`](../docs/architecture/DESIGN.md#L20), [`#L28-L29`](../docs/architecture/DESIGN.md#L28-L29), [`#L343-L347`](../docs/architecture/DESIGN.md#L343-L347), [`#L378-L379`](../docs/architecture/DESIGN.md#L378-L379))
  - Modify: `docs/assets/screenshots/README.md` ([`#L3`](../docs/assets/screenshots/README.md#L3))
  - Modify: `docs/reports/IMPROVEMENTS_AND_ISSUES_REPORT.md` ([`#L521`](../docs/reports/IMPROVEMENTS_AND_ISSUES_REPORT.md#L521) and Milestone 24 entry at [`#L538-L550`](../docs/reports/IMPROVEMENTS_AND_ISSUES_REPORT.md#L538-L550))
- **Dependencies:** Phase 3 complete (all line numbers in `scripts/*.js`, `.github/workflows/*.yml`, and `test/test_cases.ts` finalized).
- **Steps:**
  - [ ] Update `AGENTS.md` (`#L12`, `#L32`, `#L70-L73`) to document `src/version.ts` as the committed semantic baseline, `scripts/release-metadata.js` as the tag-derived build-time resolver, ephemeral injection into `dist/`, and tag-only releases (`refs/tags/<tag>`), preserving all Test 79 checks (`#L2620-L2641`).
  - [ ] Update `CONTRIBUTING.md` (`#L41`, `#L151-L152`, `#L168-L209`) to document `scripts/release-metadata.js`, the `121` total automated tests, zero-bot-commit build-before-tag execution in `scripts/release.js`, Branch B tag-before-build ordering in `release.yml`, and the two-job `build` -> `deploy` split with `fetch-depth: 0` in `deploy.yml`.
  - [ ] Update `README.md` (`#L16`) to describe tag-derived build-time injection and tag-only release publishing while preserving `0` agent rules / `0` AI instruction file references.
  - [ ] Update `docs/DIRECTORY_STRUCTURE.md` (`#L50-L64`) to list `scripts/release-metadata.js` and `plans/20261221-eliminate-release-bot-commits.md`.
  - [ ] Update `docs/architecture/DESIGN.md` (`#L20`, `#L28-L29`, `#L343-L347`, `#L378-L379`) to document `scripts/release-metadata.js` and ephemeral build-time stamping.
  - [ ] Update `docs/assets/screenshots/README.md` (`#L3`) so its `#L<line>` link to `isDocOrCommunityOnlyPath()` in `scripts/release.js` resolves to the exact post-Phase-3 line number (`#L241`).
  - [ ] Update `docs/reports/IMPROVEMENTS_AND_ISSUES_REPORT.md` to record elimination of release bot commits, `JSON.parse()` hardening, `deploy.yml` two-job split, and Test 120 coverage with verified `#L` anchors.

### Phase 4 Final Verification Gate

- [ ] Run `node --loader ts-node/esm test/test.ts` (or `npm test`) and verify `[PASS]` across all 121 tests (including Test 79 `#L` anchor validation across every Markdown file in root, `docs/`, and `backend/`).
- [ ] Run `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js` (or `npm run build`) and verify exit code `0`.
- [ ] Run `node scripts/release.js --dry-run --skip-tests` and verify clean dry-run execution with zero tracked file modifications.
- [ ] Verify `git status --short` shows only intended files (`src/version.ts` baseline untouched) and verify via `node -e "import('./scripts/release.js').then(m => console.log(m.shouldCutRelease({ changedFiles: ['AGENTS.md','CONTRIBUTING.md','README.md','docs/DIRECTORY_STRUCTURE.md','docs/architecture/DESIGN.md','docs/assets/screenshots/README.md','docs/reports/IMPROVEMENTS_AND_ISSUES_REPORT.md','plans/20261221-eliminate-release-bot-commits.md'] })))"` that the Phase 4 documentation slice evaluates to `false`.
- [ ] Dispatch final independent reviewer/verifier subagent across the full diff prior to requesting explicit commit approval per atomic slice.

---

## Out-of-Scope Findings (Follow-Up Only — Do Not Mutate in This Plan)

1. **Shared-Origin Service Worker Cache Eviction ([`public/sw.js`](../public/sw.js#L35-L44))**: On activation, `caches.keys().filter(key => !PRESERVED_CACHES.has(key) && key.startsWith('cricket-scorecard-v') && key !== CACHE_NAME).map(key => caches.delete(key))` already scopes deletion to `cricket-scorecard-v*` while preserving sibling subpath caches unless they share the exact prefix; follow-up can consider path-scoped cache keys for `/v2/`.
2. **Production Host Offline Bypass ([`public/sw.js`](../public/sw.js#L61))**: The fetch handler bypasses Service Worker cache lookup whenever `url.hostname.includes('khaneja.org')`, which prevents offline shell caching on the live deployment domain (`varun.khaneja.org/cricket-scorecard/`). Follow-up should restrict network-only bypasses to live-sync API origins/routes without bypassing static assets on `khaneja.org`.
