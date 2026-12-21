# Commit Description Before/After Screenshots Standing Instruction Plan

**For agentic workers:** Execute this plan sequentially by phase. Every change in this plan is strictly documentation-only and MUST preserve all pre-existing staged and unstaged working-tree edits untouched. Never run git write commands (`git add`, `git commit`, `git reset`, `git checkout`, `git restore`) or bump semantic version metadata.

**Goal:** Establish a repository-local standing instruction requiring before/after screenshots in commit descriptions for UI/visual changes (and explicit `N/A` accounting for non-UI commits), synchronized across [`AGENTS.md`](../AGENTS.md#L1), [`CONTRIBUTING.md`](../CONTRIBUTING.md#L1), [`docs/DIRECTORY_STRUCTURE.md`](../docs/DIRECTORY_STRUCTURE.md#L1), [`docs/README.md`](../docs/README.md#L1), and [`docs/assets/screenshots/README.md`](../docs/assets/screenshots/README.md#L1) without breaking [`test/test_cases.ts`](../test/test_cases.ts#L2564-L2772) Test 79 or triggering a semantic version bump in [`scripts/release.js`](../scripts/release.js#L224-L274).

**Architecture:** Anchor the canonical standing rule under Mandate 3 in [`AGENTS.md`](../AGENTS.md#L83-L85), mirror the operational check inside [`CONTRIBUTING.md`](../CONTRIBUTING.md#L220-L231), codify `docs/assets/screenshots/` in [`docs/DIRECTORY_STRUCTURE.md`](../docs/DIRECTORY_STRUCTURE.md#L46-L52) and [`docs/DIRECTORY_STRUCTURE.md`](../docs/DIRECTORY_STRUCTURE.md#L136), materialize the directory cleanly with a minimal `docs/assets/screenshots/README.md`, and register it in [`docs/README.md`](../docs/README.md#L23).

**Baseline Anchor Convention:** Line anchors (`#L<line>`) cited inside the Phase 1 and Phase 2 task specifications (`### Task ...`) below correspond to the live workspace state on `2026-12-21` prior to Phase 1 execution; top-level summary and constraint anchors reflect the post-Phase-2 workspace state.

---

## Pre-Flight Check & Constraints

1. **Dirty Working Tree Safety**:
   - Pre-existing untracked `.agents/` exists in the working tree alongside Phase 1 changes (`docs/DIRECTORY_STRUCTURE.md`, `docs/README.md`, `docs/assets/screenshots/README.md`).
   - Apply surgical, additive edits ONLY. Preserve 100% of existing lines and uncommitted changes. Never run `git checkout`, `git restore`, `git reset`, `git add`, or `git commit`.
2. **Strict Doc-Only Scope (Zero Version Bump)**:
   - Do **NOT** modify `src/version.ts`, `package.json`, `public/sw.js`, `index.html`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `README.md`, or `test/test_cases.ts`.
   - All added/modified paths (`AGENTS.md`, `CONTRIBUTING.md`, `docs/DIRECTORY_STRUCTURE.md`, `docs/README.md`, `docs/assets/screenshots/README.md`, `plans/20261221-commit-screenshots-standing-instruction.md`) satisfy [`isDocOrCommunityOnlyPath()`](../scripts/release.js#L224-L249) (`docs/**` or `*.md`), so [`shouldCutRelease()`](../scripts/release.js#L251-L274) does not trigger a semantic version bump.
3. **Test 79 Governance & Anchor Safety**:
   - [`test/test_cases.ts`](../test/test_cases.ts#L2734-L2764) scans all `.md` files in the repository root, `.github/copilot-instructions.md`, `docs/**`, and `backend/**` for:
     - Zero occurrences of `PROMPT.md`.
     - Zero occurrences of the literal local-URI scheme prefix (`file:` + `//`) or workstation home-directory paths. **Important:** Do not write either literal prefix even inside negative examples in Markdown files; write `"local file-scheme URIs"` and `"workstation home-directory paths"` instead.
     - Valid in-bounds `#L<line>` anchors on all Markdown links containing `#L`.
   - [`test/test_cases.ts`](../test/test_cases.ts#L2630) bans GitHub alert blockquotes (`> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]`) in `AGENTS.md` (and [`AGENTS.md`](../AGENTS.md#L93) bans them across all documentation).
   - [`test/test_cases.ts`](../test/test_cases.ts#L2637) requires Mandate 3 in `AGENTS.md` to retain `atomic commits`, `TAG=agy`, `CONV=`, `approval`, and `git commit`.
   - Existing `#L` references in other docs to `AGENTS.md`, `CONTRIBUTING.md`, and `docs/DIRECTORY_STRUCTURE.md` all target `#L1`, except [`plans/20261220-voice-asr-robustness.md`](20261220-voice-asr-robustness.md#L30) which cites `AGENTS.md#L73`; editing `AGENTS.md` only at `#L84` preserves `#L1-L84` untouched.
4. **Verification Toolchain**:
   - Standard npm aliases: `npm test`, `npm run build`, `npm run release -- --dry-run`.
   - Direct Node/local binary equivalents (required on hosts where `npm` is not on `PATH` and only `/usr/bin/node` + `./node_modules/.bin/*` are installed):
     - Unit test suite: `node --loader ts-node/esm test/test.ts`
     - Production build: `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js`
     - Release dry-run (after running unit tests directly): `node scripts/release.js --dry-run --skip-tests`
     - Release eligibility check: `node scripts/release.js --should-release`

---

## Phase 1: Establish `docs/assets/screenshots/` & Synchronize Directory Governance

**Phase Goal:** Materialize `docs/assets/screenshots/` with a concise README documenting naming, size budget, and non-UI accounting rules, and update [`docs/DIRECTORY_STRUCTURE.md`](../docs/DIRECTORY_STRUCTURE.md#L1) and [`docs/README.md`](../docs/README.md#L1) to reflect the layout.

**Parallelizability:** Tasks 1.1, 1.2, and 1.3 touch disjoint files and can be applied independently, with Phase Gate 1 verifying all cross-file `#L1` links after all three files exist.

### Task 1.1: Create `docs/assets/screenshots/README.md`

- **Files:**
  - Create: `docs/assets/screenshots/README.md`
- **Dependencies:** None.
- **Steps:**
  - [ ] Write `docs/assets/screenshots/README.md` with exact content:
    ```markdown
    # Commit Verification Screenshots

    Lightweight, lossless-compressed PNG screenshots stored here provide before/after visual verification for UI commits. Placing PNG assets under `docs/assets/screenshots/` keeps them scoped within `docs/` so [`isDocOrCommunityOnlyPath()`](../../../scripts/release.js#L224) treats screenshot-only additions as documentation assets rather than triggering a semantic version bump.

    ---

    ## Naming & Size Convention

    - **UI / Visual Changes**: Commit paired compressed PNGs named `docs/assets/screenshots/<yyyymmdd>-<slug>-before.png` and `docs/assets/screenshots/<yyyymmdd>-<slug>-after.png` (or `docs/assets/screenshots/<yyyymmdd>-<slug>-<view>-{before,after}.png` when multiple views or themes are affected).
    - **Pack Size Discipline**: Crop or downscale captures to the relevant viewport and apply lossless PNG compression before staging so `.git` pack growth remains minimal.
    - **Commit Description Reference**: Cite repository-relative paths directly in the commit description:
      - `Before: docs/assets/screenshots/<yyyymmdd>-<slug>-before.png`
      - `After: docs/assets/screenshots/<yyyymmdd>-<slug>-after.png`
    - **Prohibited Links**: Never reference absolute workstation paths or local file-scheme URIs in commit descriptions or documentation.
    - **Non-UI Changes**: Documentation-only, pure logic, unit test, or build/tooling commits with zero visual impact MUST omit screenshot files and include `Before/After Screenshots: N/A — <reason>` in the commit description.
    ```
  - [ ] Confirm `../../../scripts/release.js#L224` resolves from `docs/assets/screenshots/README.md` to `scripts/release.js` line 224 (`export function isDocOrCommunityOnlyPath`).

### Task 1.2: Update `docs/DIRECTORY_STRUCTURE.md`

- **Files:**
  - Modify: `docs/DIRECTORY_STRUCTURE.md` (`#L46-L49` and `#L133`)
- **Dependencies:** None (logically paired with Task 1.1).
- **Steps:**
  - [ ] Edit Section 1 Directory Tree (`docs/DIRECTORY_STRUCTURE.md#L46-L49`):
    - Replace:
      ```text
      │   └── assets/                      # Media assets & icon generation notes
      │       └── FAVICON.md               # Favicon specifications and SVG design notes
      ├── plans/                           # Phased Implementation Plans (yyyymmdd-<slug>.md)
      │   └── 20261220-voice-asr-robustness.md # Voice ASR robustness phased implementation plan
      ```
    - With:
      ```text
      │   └── assets/                      # Media assets, icon specs & verification screenshots
      │       ├── FAVICON.md               # Favicon specifications and SVG design notes
      │       └── screenshots/             # Lightweight PNGs for UI commit before/after proof
      │           └── README.md            # Screenshot naming, size budget & N/A policy
      ├── plans/                           # Phased Implementation Plans (yyyymmdd-<slug>.md)
      │   ├── 20261220-voice-asr-robustness.md # Voice ASR robustness phased implementation plan
      │   └── 20261221-commit-screenshots-standing-instruction.md # Commit screenshot instruction plan
      ```
  - [ ] Edit Section 2 Rule 4 (`docs/DIRECTORY_STRUCTURE.md#L133`):
    - Replace:
      ```markdown
      - **`docs/assets/`**: Design references, icon specifications, typography rules.
      ```
    - With:
      ```markdown
      - **`docs/assets/`**: Design references, icon specifications, typography rules, and lightweight before/after commit verification PNGs under `docs/assets/screenshots/`.
      ```

### Task 1.3: Register `docs/assets/screenshots/README.md` in `docs/README.md`

- **Files:**
  - Modify: `docs/README.md` (`#L22`)
- **Dependencies:** Task 1.1 (`docs/assets/screenshots/README.md` must exist for link validation).
- **Steps:**
  - [ ] Under `## Documentation Library Map` (`docs/README.md#L22`), immediately after the `assets/FAVICON.md` row:
    - Insert:
      ```markdown
      | **Assets** | [`assets/screenshots/README.md`](assets/screenshots/README.md#L1) | Before/after UI commit verification screenshot naming, size budget & N/A rules |
      ```

### Phase 1 Gate Verification

- [ ] Run `node --loader ts-node/esm test/test.ts` (or `npm test`) and verify `[PASS]` including Test 79 link and anchor validation.
- [ ] Run `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js` (or `npm run build`) and verify exit code `0`.

---

## Phase 2: Codify Standing Instruction in `AGENTS.md` & `CONTRIBUTING.md`

**Phase Goal:** Add the canonical commit screenshot mandate to [`AGENTS.md`](../AGENTS.md#L83-L85) and mirror the pre-commit verification checklist item in [`CONTRIBUTING.md`](../CONTRIBUTING.md#L220-L231) without altering any Test 79 invariants or pre-existing line anchors (`AGENTS.md#L73`).

**Parallelizability:** Tasks 2.1 and 2.2 modify disjoint files (`AGENTS.md` vs. `CONTRIBUTING.md`) and can proceed in parallel after Phase 1.

### Task 2.1: Update `AGENTS.md` Section 4 Mandate 3

- **Files:**
  - Modify: `AGENTS.md` (`#L83-L84`)
- **Dependencies:** Task 1.1 (`docs/assets/screenshots/README.md` must exist so `#L1` resolves in Test 79).
- **Steps:**
  - [ ] Preserve `AGENTS.md#L1-L84` verbatim (keeping `AGENTS.md#L73` intact and preserving `atomic commits`, `TAG=agy`, `CONV=`, `approval`, and `git commit` in `#L84`).
  - [ ] Immediately after `AGENTS.md#L84`, append a second bullet under Mandate 3:
    ```markdown
       - **Before/After Screenshots in Commit Descriptions**: Every commit with UI or visual changes MUST include lightweight compressed PNGs under `docs/assets/screenshots/` (`docs/assets/screenshots/<yyyymmdd>-<slug>-before.png` and `docs/assets/screenshots/<yyyymmdd>-<slug>-after.png`, bounded to keep `.git` pack size small; see [`docs/assets/screenshots/README.md`](docs/assets/screenshots/README.md#L1)) and cite those repository-relative paths in the commit description (`Before: docs/assets/screenshots/...` and `After: docs/assets/screenshots/...`). Never use absolute local paths or local file-scheme URIs. Non-UI commits (documentation-only, pure logic, unit tests, or build/tooling changes with zero visual impact) MUST omit screenshot files and include an explicit `Before/After Screenshots: N/A — <reason>` line in the commit description.
    ```

### Task 2.2: Update `CONTRIBUTING.md` Section 7 Pre-Commit & Quality Checklist

- **Files:**
  - Modify: `CONTRIBUTING.md` (`#L229`)
- **Dependencies:** Task 1.1 (`docs/assets/screenshots/README.md` must exist so `#L1` resolves in Test 79).
- **Steps:**
  - [ ] Update `CONTRIBUTING.md#L229`:
    - Replace:
      ```markdown
      - [ ] Commit descriptions are structured with technical rationale and omit internal tracking tags (`TAG=agy`, `CONV=...`).
      ```
    - With:
      ```markdown
      - [ ] Commit descriptions are structured with technical rationale, omit internal tracking tags (`TAG=agy`, `CONV=...`), and account for before/after screenshots ([`docs/assets/screenshots/README.md`](docs/assets/screenshots/README.md#L1)):
        - UI/visual commits include compressed PNGs under `docs/assets/screenshots/<yyyymmdd>-<slug>-{before,after}.png` and cite `Before: docs/assets/screenshots/...` and `After: docs/assets/screenshots/...` (no absolute local paths or local file-scheme URIs).
        - Non-UI commits (docs-only, pure logic, tests, build/tooling with zero visual impact) include `Before/After Screenshots: N/A — <reason>`.
      ```

### Phase 2 Gate & Final Verification

- [ ] **Untouched File Check**: Verify via `git status --short` and `git diff --name-only` that `src/version.ts`, `package.json`, `public/sw.js`, `index.html`, `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `README.md`, and `test/test_cases.ts` were NOT modified, and that pre-existing staged edits were preserved.
- [ ] **Full Test Suite**: Run `npm test` (or `node --loader ts-node/esm test/test.ts`) and verify `[PASS]` across all tests including Test 79 (`Directory Structure Governance, Multi-Agent Hierarchy & Release Automation`).
- [ ] **Production Build**: Run `npm run build` (or `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js`) and verify clean compilation.
- [ ] **Release Dry-Run & Doc-Only Gate Check**:
  - Run `npm run release -- --dry-run` (or `node scripts/release.js --dry-run --skip-tests` after unit tests pass).
  - Run `node scripts/release.js --should-release` and confirm via `node -e "import('./scripts/release.js').then(m => console.log(m.shouldCutRelease({ changedFiles: ['AGENTS.md','CONTRIBUTING.md','docs/DIRECTORY_STRUCTURE.md','docs/README.md','docs/assets/screenshots/README.md','plans/20261221-commit-screenshots-standing-instruction.md'] })))"` that `shouldCutRelease` evaluates to `false` for all files added/edited by this plan.
- [ ] **Independent Subagent Audit**: Dispatch a read-only reviewer/verifier subagent against the final diff to confirm Test 79 compliance, colorblind/markdown hygiene, and zero unintended edits prior to requesting commit approval.
