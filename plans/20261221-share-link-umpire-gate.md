# Share Link Spectator-First Default & Umpire Control Gate Plan

**For agentic workers:** Execute this plan sequentially by phase using strict Red-Green-Refactor TDD. Never leave `TODO` stubs or unverified behavior. Leave [`APP_VERSION`](../src/version.ts#L25) unchanged on feature commits, and capture paired before/after screenshots under `docs/assets/screenshots/` for the UI commit while using `Before/After Screenshots: N/A — <reason>` on non-UI commits.

**Goal:** Ensure that whenever live share links are shown in [`#liveModal`](../index.html#L597), the read-only Spectator View Link is presented first and visible by default, while the Umpire Control Link (`?live=<id>&key=<writeKey>`) remains hidden and unpopulated until the user explicitly acknowledges that sharing it forfeits exclusive scoring control and transfers control to whoever opens it most recently.

**Architecture:** Isolate the disclosure gate in [`src/ui.ts`](../src/ui.ts#L1), [`index.html`](../index.html#L597-L677), and [`src/style.css`](../src/style.css#L1687-L1864). Keep [`shareMatch()`](../src/ui.ts#L2000) untouched because [`generatePermalink()`](../src/storage.ts#L528) emits offline `?s=` state snapshots with zero live `writeKey` or takeover authority. Enforce defense-in-depth across DOM state (`d-none`, `aria-hidden="true"`, empty `#umpire-url-input.value`, disabled `#copy-umpire-url-btn`), programmatic copy guard in [`handleCopyUmpireUrl()`](../src/ui.ts#L2301), spectator-role hiding (`!session.writeKey` or [`isSpectator()`](../src/ui.ts#L166)), and automatic gate resets across all modal and session transitions.

---

## Pre-Flight Constraints

1. **No Version Bump on Feature Commits**: Leave [`APP_VERSION`](../src/version.ts#L25), `package.json`, `public/sw.js`, and `#footer-version-text` unchanged; release versioning is managed exclusively via `npm run release`.
2. **Commit Screenshot & Governance Compliance**:
   - Non-UI commits (Phase 1 plan + Red regression test, Phase 3 documentation sync) omit screenshots and declare `Before/After Screenshots: N/A — <reason>` in the commit description.
   - The UI commit (Phase 2) must include lightweight compressed PNG screenshots at `docs/assets/screenshots/20261221-share-link-umpire-gate-before.png` and `docs/assets/screenshots/20261221-share-link-umpire-gate-after.png` referenced with repository-relative paths in the commit description (see [`docs/assets/screenshots/README.md`](../docs/assets/screenshots/README.md#L1)).
   - Never use local file-scheme URIs, workstation home paths, or GitHub blockquote alerts (`> [!NOTE]`, `> [!WARNING]`, etc.) in any Markdown file, and verify all `#L<line>` anchors pass Test 79 in [`test/test_cases.ts`](../test/test_cases.ts#L2565).
3. **Colorblind Accessibility & `48px` Touch Targets**:
   - Use Blue (`#0072B2`) / Orange (`#D55E00`) high-contrast palette paired with explicit text indicators (`[PUBLIC / READ-ONLY]`, `[WARN]`, `[HIDDEN]`, `[REVEALED]`).
   - Enforce `min-height: 48px` on `.live-ack-label`, `.btn-cric-copy`, and `#liveModal .btn-close` (with `min-width: 48px` on `#liveModal .btn-close`).

---

## Phase 1: Red — Implementation Plan & Failing Regression Test (Test 121)

**Phase Goal:** Capture the phased implementation plan and add failing regression **Test 121** in [`test/test_cases.ts`](../test/test_cases.ts#L7922) before modifying any production code (`index.html`, `src/style.css`, `src/ui.ts`).

### Task 1.1: Author Implementation Plan

- **Files:**
  - Create: `plans/20261221-share-link-umpire-gate.md`
- **Verification:** Confirm all relative links and `#L<line>` anchors match existing repository files.

### Task 1.2: Minimal Mock Element Defaults (if needed)

- **Files:**
  - Modify: [`test/test.ts`](../test/test.ts#L60-L76) (`createMockElement` initializes `checked: false` and `disabled: false` so newly queried mock checkboxes and buttons have deterministic boolean defaults).

### Task 1.3: Add Failing Regression Test 121

- **Files:**
  - Modify: [`test/test_cases.ts`](../test/test_cases.ts#L84) (add `declare function triggerLiveModal(): void;`) and insert **Test 121** immediately before [`runVoiceTests()`](../test/test_cases.ts#L8148-L8149).
- **Required Assertions in Test 121:**
  1. **Start Live Stream & Open Modal**: [`handleStartLiveStream()`](../src/ui.ts#L2253) + [`triggerLiveModal()`](../src/ui.ts#L2228) populate `#spectator-url-input` (`?live=` without `key=`), keep `#umpire-link-section` visible for active `UMPIRE`, keep `#umpire-link-ack-checkbox.checked === false`, keep `#umpire-url-container` hidden (`d-none` and `aria-hidden="true"`), keep `#umpire-url-input.value === ''`, keep `#copy-umpire-url-btn.disabled === true`, and set `#umpire-link-status-badge.textContent === '[HIDDEN]'`.
  2. **Pre-Acknowledgement Copy Guard**: Invoking [`handleCopyUmpireUrl()`](../src/ui.ts#L2301) while unchecked does not call `navigator.clipboard.writeText` and leaves `#live-modal-toast` hidden (`d-none`).
  3. **Explicit Acknowledgement Unlocks & Copies**: Checking `#umpire-link-ack-checkbox` and dispatching `{ type: 'change' }` reveals `#umpire-url-container` (`!d-none`, `aria-hidden="false"`), populates `#umpire-url-input` with `?live=` and `key=`, enables `#copy-umpire-url-btn`, sets `#umpire-link-status-badge` to `[REVEALED]`, allows [`handleCopyUmpireUrl()`](../src/ui.ts#L2301) to write the umpire URL to clipboard, and unchecking re-locks/re-hides/clears `#umpire-url-input`.
  4. **Lifecycle Resets**: Re-acknowledging then invoking [`closeModal('liveModal')`](../src/modal.ts#L131) resets the gate; reopening via `triggerLiveModal()`, re-acknowledging, and closing a second time verifies [`registerModalHiddenCallback()`](../src/modal.ts#L22) re-registration; [`handleStopLiveStream()`](../src/ui.ts#L2274), [`handleStartLiveStream()`](../src/ui.ts#L2253), and [`resetMatch()`](../src/ui.ts#L1946) each reset the gate to locked/hidden.
  5. **Spectator Session Lockout**: After [`joinSpectatorSession()`](../src/sync.ts#L819), `triggerLiveModal()` populates `#spectator-url-input`, hides `#umpire-link-section` (`d-none`, `aria-hidden="true"`), clears `#umpire-url-input`, disables `#copy-umpire-url-btn`, and blocks `handleCopyUmpireUrl()`.
  6. **Static HTML & CSS Audit**: Verify `index.html` places `#spectator-link-section` before `#umpire-link-section` inside `#live-active-section`, includes `#umpire-link-ack-checkbox`, `#umpire-url-container`, explicit exclusive-control transfer warning text, and `[WARN]` / `[HIDDEN]` / `[PUBLIC / READ-ONLY]` cues; verify `src/style.css` enforces `min-height: 48px` on `.live-ack-label`, `.btn-cric-copy`, and `#liveModal .btn-close`, uses `#D55E00` on `.live-umpire-warning`, and enforces `display: none !important` on `.spectator-locked #umpire-link-section`.

### Phase 1 Gate Verification

- Run `npm test` and confirm **Test 121** reports `[FAIL]` (Red) due to missing umpire gate implementation.

---

## Phase 2: Green — HTML Structure, Accessible Styling & Controller Gate

**Phase Goal:** Implement the spectator-first `#liveModal` layout, colorblind-safe warning and `48px` touch-target styles, and defense-in-depth umpire control gate in `index.html`, `src/style.css`, and `src/ui.ts` until `npm test` and `npm run build` pass cleanly.

### Task 2.1: Restructure `#live-active-section` in `index.html`

- **Files:**
  - Modify: [`index.html`](../index.html#L620-L673)
- **Changes:**
  - Wrap the spectator link block in `<div id="spectator-link-section" class="mb-3 text-start live-spectator-card">` first inside `#live-active-section`, with a `[PUBLIC / READ-ONLY]` badge and `#spectator-url-input` / `#copy-spectator-url-btn`.
  - Wrap the umpire link block in `<div id="umpire-link-section" class="mb-3 text-start live-umpire-section">`:
    - Header row with title and `<span id="umpire-link-status-badge" class="badge status-pill">[HIDDEN]</span>`.
    - Colorblind-safe warning banner (`.live-umpire-warning`) with explicit `[WARN]` prefix stating that sharing this link forfeits exclusive scoring control and transfers umpire authority to whoever opens it most recently.
    - Accessible checkbox row (`<label class="live-ack-label" for="umpire-link-ack-checkbox">`) with `<input type="checkbox" id="umpire-link-ack-checkbox" class="cric-checkbox">` and confirmation label.
    - Gated `<div id="umpire-url-container" class="d-none" aria-hidden="true">` containing `#umpire-url-input` (initially empty) and `#copy-umpire-url-btn` (`disabled`).

### Task 2.2: Add Colorblind-Safe & Touch-Target Styles in `src/style.css`

- **Files:**
  - Modify: [`src/style.css`](../src/style.css#L1052-L1058) and [`src/style.css`](../src/style.css#L1687-L1864)
- **Changes:**
  - Add `.spectator-locked #umpire-link-section { display: none !important; }` alongside existing spectator lockout selectors.
  - Enforce `min-height: 48px` on `.btn-cric-copy`, `.live-ack-label`, and `#liveModal .btn-close` (`min-width: 48px` on `#liveModal .btn-close`).
  - Style `.live-spectator-card` (Blue `#0072B2` accent) and `.live-umpire-section` / `.live-umpire-warning` (Orange `#D55E00` accent border and tinted surface).

### Task 2.3: Implement Umpire Control Gate & Lifecycle Resets in `src/ui.ts`

- **Files:**
  - Modify: [`src/ui.ts`](../src/ui.ts#L128-L144), [`src/ui.ts`](../src/ui.ts#L354-L360), [`src/ui.ts`](../src/ui.ts#L1946-L1998), and [`src/ui.ts`](../src/ui.ts#L2132-L2326)
- **Changes:**
  - Add DOM references for `#umpire-link-section`, `#umpire-link-status-badge`, `#umpire-link-ack-checkbox`, and `#umpire-url-container`.
  - Add [`ensureLiveModalGateListeners()`](../src/ui.ts#L2211) (idempotently bound on [`setupEventListeners()`](../src/ui.ts#L271), [`triggerLiveModal()`](../src/ui.ts#L2228), and [`handleStartLiveStream()`](../src/ui.ts#L2253) so direct callers and test harnesses stay synchronized) + [`resetUmpireLinkDisclosure()`](../src/ui.ts#L2132) + [`syncUmpireLinkGateVisibility()`](../src/ui.ts#L2157) + [`handleUmpireLinkAcknowledgeChange()`](../src/ui.ts#L2180).
  - [`syncUmpireLinkGateVisibility()`](../src/ui.ts#L2157) and [`handleUmpireLinkAcknowledgeChange()`](../src/ui.ts#L2180) check `session.isLive`, `session.role === 'UMPIRE'`, `session.matchId`, `session.writeKey`, and `!isSpectator()`:
    - When spectator or lacking `writeKey`, hides `#umpire-link-section` (`d-none`, `aria-hidden="true"`), forces gate locked (`checked = false`, `#umpire-url-container` hidden + `aria-hidden="true"`, `#umpire-url-input.value = ''`, `#copy-umpire-url-btn.disabled = true`, badge `[HIDDEN]`).
    - When active `UMPIRE` and unchecked, shows `#umpire-link-section` but keeps `#umpire-url-container` hidden (`d-none`, `aria-hidden="true"`), `#umpire-url-input.value = ''`, `#copy-umpire-url-btn.disabled = true`, badge `[HIDDEN]`.
    - Only when active `UMPIRE` AND `#umpire-link-ack-checkbox.checked === true`, reveals `#umpire-url-container`, populates `#umpire-url-input` via [`getUmpireUrl()`](../src/sync.ts#L1055), enables `#copy-umpire-url-btn`, and sets badge `[REVEALED]`.
  - Re-register [`registerModalHiddenCallback('liveModal', ...)`](../src/modal.ts#L22) via [`ensureLiveModalHiddenReset()`](../src/ui.ts#L2219) on every [`triggerLiveModal()`](../src/ui.ts#L2228) / [`handleStartLiveStream()`](../src/ui.ts#L2253) open because [`closeModal()`](../src/modal.ts#L163-L166) deletes registered callbacks after firing them once.
  - Call [`resetUmpireLinkDisclosure()`](../src/ui.ts#L2132) in [`handleStartLiveStream()`](../src/ui.ts#L2253), [`handleStopLiveStream()`](../src/ui.ts#L2274), and [`resetMatch()`](../src/ui.ts#L1946).
  - Guard [`handleCopyUmpireUrl()`](../src/ui.ts#L2301) so it returns early unless `umpireLinkAcknowledged`, `umpireLinkAckCheckbox?.checked === true`, `!isSpectator()`, `session.isLive`, `session.role === 'UMPIRE'`, `session.writeKey`, and `umpireUrlInput.value` is non-empty.

### Phase 2 Gate Verification

- Run `npm test` (including Test 121) and confirm 100% `[PASS]`.
- Run `npm run build` and confirm clean compilation and Service Worker bundling.

---

## Phase 3: Documentation Sync, Screenshots & Independent Verification

**Phase Goal:** Synchronize live-sync architecture documentation, capture compressed before/after UI screenshots, and complete independent subagent verification before requesting commit approval.

### Task 3.1: Update `docs/architecture/LIVE_SYNC_DESIGN.md`

- **Files:**
  - Modify: [`docs/architecture/LIVE_SYNC_DESIGN.md`](../docs/architecture/LIVE_SYNC_DESIGN.md#L175-L243) and [`docs/architecture/LIVE_SYNC_DESIGN.md`](../docs/architecture/LIVE_SYNC_DESIGN.md#L275-L286)
- **Changes:**
  - Document spectator-first ordering in `#liveModal` and the explicit acknowledgement disclosure gate for the Umpire Link (`#umpire-link-ack-checkbox`, `#umpire-url-container`, `#copy-umpire-url-btn`, `[HIDDEN]` / `[REVEALED]` / `[WARN]` cues, and automatic resets on close/stop/restart/reset/demotion) with exact verified `#L<line>` anchors.

### Task 3.2: Capture Before/After Screenshots for UI Commit

- **Files:**
  - Create: `docs/assets/screenshots/20261221-share-link-umpire-gate-before.png`
  - Create: `docs/assets/screenshots/20261221-share-link-umpire-gate-after.png`
- **Steps:**
  - Render `#liveModal` before vs. after the change in a headless browser against the built app, capture compact cropped PNGs, verify legible contrast and layout, and inspect pack size impact.

### Phase 3 Gate Verification

- Run `npm test` and `npm run build` after all edits.
- Run independent subagent review/verifier audit across all modified files, line anchors, accessibility rules, and security boundaries before presenting commit proposals.
