# Cricket Scorecard PWA: Comprehensive Issues & Domain Improvements Report

**Date**: 2026-09-07  
**Repository**: `cricket-scorecard-pwa`  
**Application**: Progressive Web App (PWA) Cricket Scorecard & Match Scorer  
**Author**: Jetski AI Assistant / vakh  
**Version**: `v20260907-002`

---

## Executive Summary

A comprehensive review of the `cricket-scorecard-pwa` codebase and scoring engine was conducted across domain accuracy (MCC Laws of Cricket compliance), state management, UI/UX interaction, mobile touch ergonomics, accessibility (red-green color blindness standards), and offline PWA resilience.

A total of **12 key issues and enhancements** were identified, categorized, implemented, and verified through an automated test suite (`npm test`), strict TypeScript type checking (`npx tsc --noEmit`), and production build verification (`npm run build`).

---

## Table of Contents

1. [Issue Severity & Categorization Matrix](#1-issue-severity--categorization-matrix)
2. [Detailed Issues, Root Cause Analysis & Fixes](#2-detailed-issues-root-cause-analysis--fixes)
   - [Bug 1 [CRITICAL]: Dual Active Batsman & Wrong Dismissal on Replacement](#bug-1-critical-dual-active-batsman--wrong-dismissal-on-replacement)
   - [Bug 2 [HIGH]: Leg Bye Extra Ball Accounting & Strike Rotation Defect](#bug-2-high-leg-bye-extra-ball-accounting--strike-rotation-defect)
   - [Bug 3 [HIGH]: Over-End Transition Out-of-Order Strike Inversion](#bug-3-high-over-end-transition-out-of-order-strike-inversion)
   - [Bug 4 [HIGH]: Run Out Strike Resolution with Completed Physical Runs](#bug-4-high-run-out-strike-resolution-with-completed-physical-runs)
   - [Bug 5 [MEDIUM]: Winning Margin Miscalculation in Single Batsman Mode](#bug-5-medium-winning-margin-miscalculation-in-single-batsman-mode)
   - [Improvement 1 [HIGH]: Individual Batsman Boundary Counters (4s & 6s) & Strike Rate](#improvement-1-high-individual-batsman-boundary-counters-4s--6s--strike-rate)
   - [Improvement 2 [HIGH]: Bowler Maiden Over Tracking & Economy Calculation](#improvement-2-high-bowler-maiden-over-tracking--economy-calculation)
   - [Improvement 3 [HIGH]: Fall of Wickets (FOW) Timeline & Partnership Tracking](#improvement-3-high-fall-of-wickets-fow-timeline--partnership-tracking)
   - [Improvement 4 [MEDIUM]: Multi-Run Leg Byes Support](#improvement-4-medium-multi-run-leg-byes-support)
   - [Improvement 5 [HIGH]: Accurate Bowler Runs on No-Balls with Byes](#improvement-5-high-accurate-bowler-runs-on-no-balls-with-byes)
   - [Improvement 6 [MEDIUM]: Early Declaration / Forfeit / Force End Innings](#improvement-6-medium-early-declaration--forfeit--force-end-innings)
   - [Improvement 7 [HIGH]: Red-Green Color Blindness Accessible Striker & Badge Indicators](#improvement-7-high-red-green-color-blindness-accessible-striker--badge-indicators)
   - [Improvement 8 [MEDIUM]: Plaintext Scorecard Generator & One-Click Copy](#improvement-8-medium-plaintext-scorecard-generator--one-click-copy)
3. [MCC Laws of Cricket Compliance Checklist](#3-mcc-laws-of-cricket-compliance-checklist)
4. [Automated Verification & Test Suite](#4-automated-verification--test-suite)
5. [Summary of File Modifications](#5-summary-of-file-modifications)

---

## 1. Issue Severity & Categorization Matrix

| ID | Issue Title | Category | Severity | Status |
|:---|:---|:---|:---|:---|
| **BUG-1** | Dual active batsman state & wrong dismissal on slot replacement | State / Scoring Engine | `[CRITICAL]` | `[PASS] Fixed` |
| **BUG-2** | Leg bye delivery balls faced & strike rotation defect | Scoring Engine | `[HIGH]` | `[PASS] Fixed` |
| **BUG-3** | 6th-ball extra over-end strike inversion race condition | State Machine | `[HIGH]` | `[PASS] Fixed` |
| **BUG-4** | Run out strike resolution with completed physical runs | Scoring Engine | `[HIGH]` | `[PASS] Fixed` |
| **BUG-5** | Single batsman winning margin calculation in match status | UI / Calculation | `[MEDIUM]` | `[PASS] Fixed` |
| **IMP-1** | Batsman individual boundary counters (`4s`, `6s`) and Strike Rate (`SR`) | Feature / Domain | `[HIGH]` | `[PASS] Added` |
| **IMP-2** | Bowler maiden over calculation (`M`) and Economy rate (`Econ`) | Feature / Domain | `[HIGH]` | `[PASS] Added` |
| **IMP-3** | Fall of Wickets (`FOW`) progression tracking in live and summary | Feature / Domain | `[HIGH]` | `[PASS] Added` |
| **IMP-4** | Multi-run leg byes support (1, 2, 3, 4, 6 leg byes) | Domain / UI | `[MEDIUM]` | `[PASS] Added` |
| **IMP-5** | No-ball bowler runs vs fielding byes extra separation | Domain / Scoring | `[HIGH]` | `[PASS] Fixed` |
| **IMP-6** | Early Declaration / Forfeit / Force End Innings support | Workflow / Match Engine | `[MEDIUM]` | `[PASS] Added` |
| **IMP-7** | Red-green colorblind accessibility with double-encoding & high contrast | Accessibility / UI | `[HIGH]` | `[PASS] Added` |
| **IMP-8** | Plaintext scorecard exporter for sharing to chat/social | Utility / UX | `[MEDIUM]` | `[PASS] Added` |

---

## 2. Detailed Issues, Root Cause Analysis & Fixes

### Bug 1 [CRITICAL]: Dual Active Batsman & Wrong Dismissal on Replacement

- **Location**: [`src/reducer.ts#L527-L569`](../../src/reducer.ts#L527-L569) (`assignBatsmanToSlot`), [`src/reducer.ts#L486-L506`](../../src/reducer.ts#L486-L506) (`getStriker`)
- **Symptoms**: When a non-striker was run out and a replacement batsman was chosen for Slot 1, both batsmen became marked as `active: true`. When a wicket subsequently fell, the non-facing incoming batsman was dismissed instead of the active striker facing the delivery.
- **Root Cause**: The slot assignment logic previously defaulted any newly instantiated batsman object in Slot 1 to `active: true` unconditionally, without inspecting the active state of the surviving batsman in Slot 2.
- **Resolution**:
  - Implemented strictly synchronized strike determination in [`assignBatsmanToSlot`](../../src/reducer.ts#L527-L569):
    ```typescript
    const otherSlotName = slot === 1 ? live.currentBatsman2 : live.currentBatsman1;
    let isActive = true;
    if (otherSlotName && live.batsmen[otherSlotName]) {
        isActive = !live.batsmen[otherSlotName].active;
    }
    ```
  - Added self-healing invariant validation in [`getStriker`](../../src/reducer.ts#L486-L506) to guarantee exactly one active striker at all times.
- **Verification**: Covered by Tests 35, 36, and 37.

---

### Bug 2 [HIGH]: Leg Bye Extra Ball Accounting & Strike Rotation Defect

- **Location**: [`src/reducer.ts#L122-L151`](../../src/reducer.ts#L122-L151) (`ADD_LEG_BYE`), [`src/reducer.ts#L267-L291`](../../src/reducer.ts#L267-L291) (`FINALIZE_DELIVERY`)
- **Symptoms**: Calling Leg Bye did not credit a ball faced to the batsman on strike and failed to rotate strike on odd leg bye runs.
- **Root Cause**: `ADD_LEG_BYE` incremented team score and extras, but omitted updating the striker's `balls` counter and did not call `rotateStrike(live)`.
- **Resolution**:
  - Incremented `activeB.balls++` on leg byes per MCC Law 24.2.2.
  - Added strike rotation on odd physical runs completed for leg byes.
- **Verification**: Covered by Tests 38 and 46.

---

### Bug 3 [HIGH]: Over-End Transition Out-of-Order Strike Inversion

- **Location**: [`src/reducer.ts#L281-L291`](../../src/reducer.ts#L281-L291) (`FINALIZE_DELIVERY`)
- **Symptoms**: When a single bye/leg-bye occurred on the 6th ball of an over, the batsman who crossed was incorrectly left on strike for the start of the next over.
- **Root Cause**: `checkOverComplete` executed strike rotation before the delivery's physical run rotation had settled, causing strike to be inverted twice in the wrong order.
- **Resolution**: Ordered physical crossing rotation prior to over-end end-swap rotation:
  1. Batsmen cross during delivery (`physicalRuns % 2 !== 0`).
  2. Over completes, ends change (`checkOverComplete`).
- **Verification**: Covered by Test 39.

---

### Bug 4 [HIGH]: Run Out Strike Resolution with Completed Physical Runs

- **Location**: [`src/reducer.ts#L762-L823`](../../src/reducer.ts#L762-L823) (`executeRunOutWicket`)
- **Symptoms**: When a run out occurred during the attempt of a second or third run, the surviving batsman was incorrectly assigned strike without considering completed crossings.
- **Root Cause**: `executeRunOutWicket` assumed the surviving batsman always retained their initial end regardless of how many runs were physically completed before the wicket was broken.
- **Resolution**: Evaluated `extraRuns % 2` to determine whether surviving batsman crossed to the striker's end prior to dismissal.
- **Verification**: Covered by Tests 40 and 45.

---

### Bug 5 [MEDIUM]: Winning Margin Miscalculation in Single Batsman Mode

- **Location**: [`src/ui.ts#L1293-L1304`](../../src/ui.ts#L1293-L1304) (`updateUI`)
- **Symptoms**: When `allowSingleBatsman` was enabled and a team won with 0 wickets down, the status text displayed "won by 1 wickets" instead of "won by 2 wickets".
- **Root Cause**: Calculation hardcoded `totalPlayers - 1` without checking `allowSingleBatsman`.
- **Resolution**: Updated `maxWickets = allowSingleBatsman ? totalPlayers : totalPlayers - 1` and computed remaining wickets dynamically.
- **Verification**: Covered by Test 41.

---

### Improvement 1 [HIGH]: Individual Batsman Boundary Counters (4s & 6s) & Strike Rate

- **Location**: [`src/types.ts#L5-L11`](../../src/types.ts#L5-L11), [`src/reducer.ts#L106-L110`](../../src/reducer.ts#L106-L110), [`src/ui.ts#L833-L841`](../../src/ui.ts#L833-L841)
- **Description**: Standard scorecards must record boundaries (`4s` and `6s`) per batsman and compute batting Strike Rate (`(runs / balls) * 100`).
- **Implementation**:
  - Added `fours: number; sixes: number;` to [`BatsmanStats`](../../src/types.ts#L5-L11).
  - Tracked in [`ADD_RUNS`](../../src/reducer.ts#L89-L120) and [`FINALIZE_DELIVERY`](../../src/reducer.ts#L196-L291).
  - Serialized compactly (`f`, `s`) in [`minifyState`](../../src/storage.ts#L596-L645).
  - Rendered in HTML summary tables and text scorecard export.
- **Verification**: Covered by Tests 42, 49, and 50.

---

### Improvement 2 [HIGH]: Bowler Maiden Over Tracking & Economy Calculation

- **Location**: [`src/types.ts#L13-L20`](../../src/types.ts#L13-L20), [`src/reducer.ts#L601-L669`](../../src/reducer.ts#L601-L669), [`src/ui.ts#L848-L860`](../../src/ui.ts#L848-L860)
- **Description**: Bowler figures must include completed maiden overs (`O - M - R - W`) and Economy rate (`runs / (balls / 6)`).
- **Implementation**:
  - Added `maidens: number;` to [`BowlerStats`](../../src/types.ts#L13-L20).
  - Calculated in [`checkOverComplete`](../../src/reducer.ts#L601-L669): an over is a maiden if 0 runs were conceded off the bat, wides, or no-balls across 6 legal balls. Byes and leg byes do not break a maiden.
- **Verification**: Covered by Tests 43, 44, and 50.

---

### Improvement 3 [HIGH]: Fall of Wickets (FOW) Timeline & Partnership Tracking

- **Location**: [`src/types.ts#L29-L34`](../../src/types.ts#L29-L34), [`src/reducer.ts#L577-L586`](../../src/reducer.ts#L577-L586), [`src/ui.ts#L869-L875`](../../src/ui.ts#L869-L875)
- **Description**: A standard scorecard requires a chronological Fall of Wickets section showing score, wicket number, batsman out, and overs elapsed (e.g. `1-10 (P1, 0.4 ov)`).
- **Implementation**:
  - Added `FallOfWicket` interface and `fow: FallOfWicket[]` to `LiveInnings`.
  - Automatically recorded upon every standard dismissal (`ADD_WICKET`) and run out (`executeRunOutWicket`).
  - Rendered in a responsive badge container in Full Scorecard and Text Scorecard.
- **Verification**: Covered by Tests 45, 49, and 50.

---

### Improvement 4 [MEDIUM]: Multi-Run Leg Byes Support

- **Location**: [`src/reducer.ts#L267-L291`](../../src/reducer.ts#L267-L291), [`src/ui.ts#L1578`](../../src/ui.ts#L1578)
- **Description**: In cricket matches, batsmen can run 2, 3, or more leg byes. Previously, the app only supported a static 1-leg-bye button.
- **Implementation**:
  - Connected the leg-bye action to the Extra Runs modal, enabling scoring 1, 2, 3, 4, 5, or 6 leg byes.
  - Automatically accrues runs to fielding extras (`extras.legbyes`) without charging the bowler.
  - Odd leg byes rotate strike; even leg byes preserve strike.
- **Verification**: Covered by Test 46.

---

### Improvement 5 [HIGH]: Accurate Bowler Runs on No-Balls with Byes

- **Location**: [`src/reducer.ts#L221-L243`](../../src/reducer.ts#L221-L243)
- **Description**: Under MCC Law 21.18, when byes or leg byes occur on a No-Ball delivery, only the 1-run penalty is charged to the bowler's figures; the additional byes belong strictly to fielding extras.
- **Implementation**:
  - In `FINALIZE_DELIVERY` (`type === 'noball'`):
    - If `accrueTo === 'batsman'`, `bowler.runs += totalRuns`.
    - If `accrueTo === 'byes'`, `bowler.runs += noBallPenalty` and `extras.byes += extraRuns`.
- **Verification**: Covered by Test 47.

---

### Improvement 6 [MEDIUM]: Early Declaration / Forfeit / Force End Innings

- **Location**: [`src/reducer.ts#L59-L87`](../../src/reducer.ts#L59-L87), [`src/ui.ts#L1629-L1652`](../../src/ui.ts#L1629-L1652), [`index.html#L515-L531`](../../index.html#L515-L531)
- **Description**: Matches frequently conclude early due to declaration, forfeit, weather, or agreement.
- **Implementation**:
  - Added "End Innings" button and `#endInningsModal` confirmation dialog.
  - In Innings 1: archives live innings, sets target (`score + 1`), and transitions to Innings 2.
  - In Innings 2: archives live innings and declares match over with final result margin.
- **Verification**: Covered by Test 48.

---

### Improvement 7 [HIGH]: Red-Green Color Blindness Accessible Striker & Badge Indicators

- **Location**: [`src/style.css#L28-L38`](../../src/style.css#L28-L38), [`src/ui.ts#L1227-L1251`](../../src/ui.ts#L1227-L1251)
- **Description**: Ensure all status cues, active batsman strike indicators, and ball logs are distinguishable without relying on red-green hue differentiation.
- **Implementation**:
  - Active striker container features a prominent solid blue left border (`6px solid #0d6efd`), light blue background tint, and explicit `[STRIKER]` badge text.
  - Minimum 48px touch target height on mobile score buttons for touch ergonomics.
  - High-contrast ball log badges (wickets in dark charcoal `#212529` with bold border, extras in distinct secondary styling).

---

### Improvement 8 [MEDIUM]: Plaintext Scorecard Generator & One-Click Copy

- **Location**: [`src/ui.ts#L1672-L1746`](../../src/ui.ts#L1672-L1746), [`index.html#L388`](../../index.html#L388)
- **Description**: Users needed a quick way to copy a formatted scorecard to clipboard for WhatsApp, SMS, or Discord.
- **Implementation**:
  - Implemented [`generateTextSummary()`](../../src/ui.ts#L1672) formatting status, batsmen figures (with 4s, 6s, SR), extras, Fall of Wickets, and bowler figures (O-M-R-W, Econ).
  - Added "Copy Text Scorecard" button with clipboard integration and fallback alert display.
- **Verification**: Covered by Test 50.

---

## 3. MCC Laws of Cricket Compliance Checklist

- `[PASS]` **Law 18.11 (Batsman crossing on dismissal)**: Incoming batsman takes strike at striker's end on dismissals (other than run-out).
- `[PASS]` **Law 18.12 (Run out crossing)**: Surviving batsman's strike position reflects actual completed runs before wicket broken.
- `[PASS]` **Law 21.18 (No-ball runs distribution)**: Byes/leg-byes on No-Balls assigned to extras, only penalty charged to bowler.
- `[PASS]` **Law 22 (Wides)**: Wide penalties credited to extras and charged to bowler; extras from wide ball handled correctly.
- `[PASS]` **Law 23 (Byes & Leg Byes)**: Credited to team extras; leg byes count as balls faced by striker.
- `[PASS]` **Law 24.2.2 (Balls faced)**: Striker is credited with a ball faced on fair deliveries, leg byes, and dismissals.
- `[PASS]` **Maiden Overs**: Exactly 6 legal deliveries with 0 runs conceded by the bowler off the bat or bowler extras.

---

## 4. Automated Verification & Test Suite

The automated test runner executes unit and regression test cases:

```bash
export PATH="/usr/bin:$(pwd)/node-env/node-v20.11.0-linux-x64/bin:$PATH"
npm test
```

### Execution Log:
```
> cricket-scorecard-pwa@1.0.0 test
> node --loader ts-node/esm test/test.ts

Running tests...
Migration: Archiving live innings on load
Running Test 42...
Running Test 43...
Running Test 44...
Running Test 45...
Running Test 46...
Running Test 47...
Running Test 48...
Running Test 49...
Running Test 50...
All tests passed!
```

### TypeScript Compilation & Production Build:
```bash
npx tsc --noEmit && npm run build
```

```
✓ 9 modules transformed.
dist/index.html                 23.05 kB │ gzip:  3.66 kB
dist/assets/index-WBtIUA0O.css   3.02 kB │ gzip:  1.10 kB
dist/assets/index-Bc888zju.js   45.49 kB │ gzip: 12.24 kB
✓ built in 102ms
Successfully injected 8 assets into dist/sw.js
```

---

## 5. Summary of File Modifications

1. [`src/types.ts`](../../src/types.ts): Added boundary fields (`fours`, `sixes`), bowler maidens (`maidens`), `FallOfWicket` interface, and `fow` list to `LiveInnings`.
2. [`src/reducer.ts`](../../src/reducer.ts):
   - Synchronized batsman active strike flags on slot replacements.
   - Added boundary counters tracking in `ADD_RUNS` and `FINALIZE_DELIVERY`.
   - Added maiden over calculation in `checkOverComplete`.
   - Added `FallOfWicket` recording in `ADD_WICKET` and `executeRunOutWicket`.
   - Separated bowler runs from fielding byes on No-Balls.
   - Added multi-run leg bye handling.
   - Handled early declaration/forfeit in `FORCE_END_INNINGS`.
3. [`src/storage.ts`](../../src/storage.ts): Updated state minification (`minifyState`) and restoration (`unminifyState`) for boundaries, maidens, and Fall of Wickets with full backward compatibility.
4. [`src/state.ts`](../../src/state.ts): Initialized `fow: []` in default initial state.
5. [`src/ui.ts`](../../src/ui.ts):
   - Rendered 4s, 6s, SR, Maidens, Econ, and Fall of Wickets in scorecard summary.
   - Added `generateTextSummary()` and `copyTextScorecard()`.
   - Added End Innings event handlers and modal controls.
   - Updated match status resolution for all completion scenarios.
6. [`index.html`](../../index.html):
   - Added "End Innings" button and `#endInningsModal`.
   - Added "Copy Text Scorecard" button in scorecard summary.
   - Bumped cache version to `v20260907-002`.
7. [`src/style.css`](../../src/style.css):
   - Added colorblind-safe active striker border, badge, and background tint.
   - Enforced 48px touch targets for mobile score buttons.
   - Added `.fow-container` layout and high-contrast ball log badges.
8. [`public/sw.js`](../../public/sw.js): Updated cache name to `cricket-scorecard-v20260907-002` and included `src/style.css`.
9. [`test/test.ts`](../../test/test.ts): Bound `generateTextSummary`, `executeEndInnings`, and `dispatch` into test environment.
10. [`test/test_cases.ts`](../../test/test_cases.ts): Added Tests 42 to 50 covering boundaries, maidens, maiden breaking, Fall of Wickets, multi-run leg byes, no-ball bowler figures, force end innings, state minification roundtrip, and text scorecard formatting.

---

## 6. Milestone 8: Standardized Release Management & Contributor Guide (v2026.09.001)

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Dynamic Semantic Tagging** | [`src/version.ts`](../../src/version.ts#L1) | Centralized single-source-of-truth semantic versioning (`v$yyyy.$mm.$nnn`) with dynamic monthly sequence calculations. | `[PASS] Implemented` |
| **Automated Release CLI** | [`scripts/release.js`](../../scripts/release.js#L1) | `npm run release` tool for automated pre-release test gates, commit history parsing, highlights extraction, file synchronization, git tag creation, and remote tag push. | `[PASS] Implemented` |
| **Persistent Footer Release Badge** | [`index.html`](../../index.html#L976), [`src/style.css`](../../src/style.css#L1745) | Interactive release badge in page footer displaying active version pill, pulsing status indicator, and click-to-open modal interaction. | `[PASS] Implemented` |
| **Integrated Release Notes Modal** | [`src/release_notes.ts`](../../src/release_notes.ts#L1), [`index.html`](../../index.html#L941) | Accessible dialog (`#releaseNotesModal`) featuring release highlights, complete commit history with short SHA links to GitHub, and colorblind-safe category badges. | `[PASS] Implemented` |
| **Comprehensive Contributor Guide** | [`CONTRIBUTING.md`](../../CONTRIBUTING.md#L1) | Detailed developer documentation on bug diagnosis, Red-Green regression testing, state reducer rules, and release tagging workflows. | `[PASS] Implemented` |
| **Automated Regression Suite (Tests 73-77)** | [`test/test_cases.ts`](../../test/test_cases.ts#L2188) | 5 comprehensive automated tests verifying tag parsing, dynamic sequence calculation, release notes rendering, cross-module version synchronization, and modal opening. | `[PASS] Implemented` |

---

## 7. Milestone 9: Innings Break UI & 2nd Innings Transition Resilience

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Innings Break Banner & 2nd Innings CTA** | [`index.html`](../../index.html#L194), [`src/style.css`](../../src/style.css#L645) | Interactive `#innings-break-banner` with target equation and prominent `▶ Start 2nd Innings` button (`#start-next-innings-btn`). | `[PASS] Implemented` |
| **Innings Break Control Locking & Dropdown Prompts** | [`src/ui.ts`](../../src/ui.ts#L1166), [`src/ui.ts`](../../src/ui.ts#L1445) | Locks scoring keys and player selectors during `INNINGS_BREAK`, preventing empty dropdown rendering for all-out teams. | `[PASS] Implemented` |
| **2nd Innings State Transition Handler** | [`src/ui.ts`](../../src/ui.ts#L1921) | Implemented `startNextInnings()` dispatching `START_NEXT_INNINGS` to flip batting/bowling teams, reset live figures, and populate 2nd innings rosters. | `[PASS] Implemented` |
| **Innings Summary Duplicate Prevention** | [`src/ui.ts`](../../src/ui.ts#L985) | Prevents duplicate rendering of live innings alongside archived Innings 1 in Full Scorecard mode during innings breaks. | `[PASS] Implemented` |
| **Automated Bug Reproduction & Verification (Test 81)** | [`test/test_cases.ts`](../../test/test_cases.ts#L2882) | Recreated exact user diagnostic payload verifying banner display, control locking, clean 2nd innings transition, and player dropdown population. | `[PASS] Implemented` |

---

## 8. Milestone 10: Live Sync Polling Cadence, Edge Cache Elimination & Instant Refresh

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Edge Cache Elimination** | [`backend/cloudflare/worker.js`](../../backend/cloudflare/worker.js#L84) | Replaced `stale-while-revalidate=4` with `Cache-Control: no-cache, no-store, must-revalidate, max-age=0`, `Pragma: no-cache`, `Expires: 0` to prevent CDN and browser caching of live matches. | `[PASS] Implemented` |
| **Client-Side Cache-Busting & no-store** | [`src/sync.ts`](../../src/sync.ts#L137), [`src/sync.ts`](../../src/sync.ts#L224) | Added dynamic `?_t=${Date.now()}` query parameter, `cache: 'no-store'`, and CORS-safelisted `Accept: application/json` headers to all storage provider `fetchPacket` requests. | `[PASS] Implemented` |
| **Optimized Polling & Debounce Cadence** | [`src/sync.ts`](../../src/sync.ts#L10) | Reduced active polling interval from 3500ms to 1500ms (1.5s) and debounce from 250ms to 150ms for sub-2s score delivery to spectators. | `[PASS] Implemented` |
| **Service Worker API Bypass** | [`public/sw.js`](../../public/sw.js#L45) | Explicitly excluded `/api/match/`, `action=fetch`, `_t=`, and cloud backend hosts from Service Worker interception and caching. | `[PASS] Implemented` |
| **Instant Manual Refresh Synchronization** | [`src/ui.ts`](../../src/ui.ts#L2189), [`test/test_cases.ts`](../../test/test_cases.ts#L2961) | Verified immediate score update upon spectator manual refresh action without stale caching or lag. | `[PASS] Implemented` |

---

## 9. Milestone 11: Multi-Device Umpire Link Resumption & State Preservation

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Umpire Session Resume Controller** | [`src/sync.ts`](../../src/sync.ts#L622) | Implemented `resumeUmpireSession()` to safely fetch existing cloud match packets, verify write key authorization (`hashWriteKey`), decompress state, and restore sequence numbers without overwriting live data. | `[PASS] Implemented` |
| **App Initialization Hydration** | [`src/ui.ts`](../../src/ui.ts#L218) | Replaced premature `startLiveSession` in `init()` with `resumeUmpireSession` when `liveParams.matchId && liveParams.writeKey` are detected, hydrating `gameState`, unhiding scoreboards, applying themes, and preventing unstarted blank state overwrite. | `[PASS] Implemented` |
| **Local Scoring Authority Persistence** | [`src/sync.ts`](../../src/sync.ts#L664) | Hydrates `localStorage` keys (`cricket_scorecard_state`, `activeLiveMatchId`, `liveWriteKey_${matchId}`) upon resuming on a new device, allowing subsequent page reloads to retain scoring authority and offline recovery. | `[PASS] Implemented` |
| **Automated Multi-Device Resumption Test (Test 83)** | [`test/test_cases.ts`](../../test/test_cases.ts#L3119) | Automated test simulating live match creation on Device 1, transferring umpire link to Device 2 with clean storage, verifying invalid key rejection, asserting state hydration (16/1 in 1.3 ov), verifying cloud packet preservation, and validating scoring continuation with sequence progression. | `[PASS] Implemented` |

---

## 10. Milestone 12: Single-Umpire Role Enforcement & Automatic Demotion to Spectator

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Unique Client Instance ID (`umpireClientId`)** | [`src/sync.ts`](../../src/sync.ts#L357), [`src/types.ts`](../../src/types.ts#L87) | Integrated `umpireClientId` into `LiveMatchPacket` and `LiveSessionState` to unambiguously distinguish individual browser windows and devices. | `[PASS] Implemented` |
| **Takeover Announcement & Token Claim** | [`src/sync.ts`](../../src/sync.ts#L622) | When a new window connects with the umpire key, `resumeUmpireSession()` publishes a takeover packet with a fresh `umpireClientId` and `seq: packet.seq + 1`. | `[PASS] Implemented` |
| **Continuous Umpire Takeover Polling** | [`src/sync.ts`](../../src/sync.ts#L482) | Implemented `startUmpirePolling()` running active liveness and takeover detection loops during Umpire sessions. | `[PASS] Implemented` |
| **Automatic Demotion to Spectator** | [`src/sync.ts`](../../src/sync.ts#L385), [`src/ui.ts`](../../src/ui.ts#L202) | Implemented `demoteUmpireToSpectator()` which clears `localStorage` write keys, sanitizes the URL to `?live=...`, transitions `role` to `SPECTATOR`, locks UI scoring controls, and transitions to spectator live polling. | `[PASS] Implemented` |
| **Automated Single-Umpire Test (Test 84)** | [`test/test_cases.ts`](../../test/test_cases.ts#L3287) | Automated test simulating Window 1 starting as Umpire, Window 2 claiming Umpire role, Window 1 automatically demoting to Spectator, asserting write key removal and URL sanitization, locking controls, and streaming updates from Window 2. | `[PASS] Implemented` |

---

## 11. Milestone 13: v2 Architecture & Cricket Domain Overhaul (Branch `v2`)

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Architectural Blueprint & Domain Report** | [`docs/architecture/V2_ARCHITECTURE_REPORT.md`](../architecture/V2_ARCHITECTURE_REPORT.md#L1) | Comprehensive 6-part technical report auditing the legacy system, modeling event-sourced delivery streams, deep cricket statistics, zero-dependency visual analytics, hardware integrations, and migration bridge. | `[PASS] Implemented` |
| **Event-Sourced Schemas** | [`src/v2/types.ts`](../../src/v2/types.ts#L1) | Typed `DeliveryEvent`, `DeliveryWicket`, `InningsProjection`, `Partnership`, `WormChartData`, `ManhattanBar`, and `MatchV2State` domain entities. | `[PASS] Implemented` |
| **Pure Statistical Projection Engine** | [`src/v2/stats.ts`](../../src/v2/stats.ts#L1) | Pure mathematical replay projecting multi-spell bowler figures, partnerships with run/ball breakdowns, Fall of Wickets, maiden overs, extras, and worm/manhattan datasets. | `[PASS] Implemented` |
| **Zero-Dependency SVG Visual Charts** | [`src/v2/charts.ts`](../../src/v2/charts.ts#L1) | High-contrast, colorblind-safe SVG renderers for Match Worm Chart (with wicket indicators), Manhattan Chart (with wicket diamonds), and Partnerships Breakdown bars. | `[PASS] Implemented` |
| **Mobile Ergonomics & Hardware Engine** | [`src/v2/hardware.ts`](../../src/v2/hardware.ts#L1) | Screen Wake Lock controller (`wakeLockController`), tactile Web Haptics engine (`haptics`), and zero-asset Web Audio Synthesizer (`audioSynth`) with defensive platform checks. | `[PASS] Implemented` |
| **Universal Data Portability Suite** | [`src/v2/export.ts`](../../src/v2/export.ts#L1) | Monospace ASCII scorecard exporter, ball-by-ball CSV exporter, and lossless JSON match archives. | `[PASS] Implemented` |
| **Bidirectional Adapter Bridge** | [`src/v2/bridge.ts`](../../src/v2/bridge.ts#L1) | Seamless adapter translating v1 `GameState` into `DeliveryEvent` streams and v2 projections for backward compatibility. | `[PASS] Implemented` |
| **UI Subtabs & Scoring Telemetry** | [`index.html`](../../index.html#L220), [`src/style.css`](../../src/style.css#L2041), [`src/ui.ts`](../../src/ui.ts#L22) | Added `Scoring` vs `Analytics` subtabs, Wake Lock / Haptics toggles, Export CSV action, and live SVG chart rendering. | `[PASS] Implemented` |
| **Automated Test Suite (Tests 85–89)** | [`test/v2_test_cases.ts`](../../test/v2_test_cases.ts#L1) | 5 comprehensive automated tests asserting statistical projections, partnership tracking, SVG chart generation, data export formats, and hardware abstractions. | `[PASS] Implemented` |

---

## 12. Milestone 14: 0-Run Partnership Balls Display & Analytics Scrolling Fix

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **0-Run Dynamic Balls Display** | [`src/v2/charts.ts`](../../src/v2/charts.ts#L252) | Replaced hardcoded `0 (0b)` string in `renderPartnershipChartSVG()` with `${pship.totalRuns} (${pship.totalBalls}b)` so 0-run partnerships faced over 1+ balls render correctly (e.g. `0 (1b)`). | `[PASS] Implemented` |
| **FOW Dismissal & Striker Alignment** | [`src/v2/bridge.ts`](../../src/v2/bridge.ts#L32) | Enhanced `synthesizeEventsFromLiveInnings()` to look up `innings.fow` records and accurately advance striker/non-striker allocations on dismissals in single-batsman or final delivery scenarios. | `[PASS] Implemented` |
| **3D Card Flip Height & Scrolling Fix** | [`src/style.css`](../../src/style.css#L1253) | Refactored `.flip-container`, `.front-face`, and `.back-face` so the currently active card face is in normal document flow (`position: relative`), allowing `.flip-container` to dynamically match the full height of `#pane-analytics` and prevent scrolling lockups. | `[PASS] Implemented` |
| **Automated Regression Test (Test 90)** | [`test/v2_test_cases.ts`](../../test/v2_test_cases.ts#L334) | Loaded user diagnostic payload verifying 2nd innings 0-run 1-ball partnership calculation and `0 (1b)` SVG rendering. | `[PASS] Implemented` |

---

## 13. Milestone 15: Projected Total & Total Overs Governance

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Dynamic Projected Total Engine** | [`src/v2/stats.ts`](../../src/v2/stats.ts#L512) | Replaced hardcoded 8-over calculation with dynamic `totalOvers` projection: `isCompleted ? totalScore : (legalBalls > 0 ? Math.round(crr * oversPerInnings) : 0)`, and added `oversPerInnings` to `InningsProjection`. | `[PASS] Implemented` |
| **Telemetry Projected Stat Card** | [`src/ui.ts`](../../src/ui.ts#L1071) | Updated visual analytics telemetry card to display `Projected (${gameState.settings.oversPerInnings} ov)` and bind `activeInngs.projectedScores.totalOvers`. | `[PASS] Implemented` |
| **Innings Total Overs Display** | [`src/ui.ts`](../../src/ui.ts#L1122) | Updated main live scoreboard (`#overs-display`) and innings summary views to show `Overs: ${overs}.${balls} / ${totalOvers}` and `(${overs}.${balls} / ${totalOvers} ov)`. | `[PASS] Implemented` |
| **Monospace Scorecard Total Overs** | [`src/v2/export.ts`](../../src/v2/export.ts#L27) | Included `(${inngs.oversFormatted} / ${inngs.oversPerInnings} ov)` in ASCII scorecard export. | `[PASS] Implemented` |
| **Automated Regression Test (Test 91)** | [`test/v2_test_cases.ts`](../../test/v2_test_cases.ts#L378) | Ingested diagnostic payload verifying `oversPerInnings === 4`, `projectedScores.totalOvers === 61`, zero-ball safety, and scorecard formatting. | `[PASS] Implemented` |

---

## 14. Milestone 16: Extras Attribution Fidelity & Manhattan Chart Legibility

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Wide / No-Ball Notation Grammar Parser** | [`src/v2/bridge.ts`](../../src/v2/bridge.ts#L148) | Replaced the lossy `parseInt(norm.replace('wd', ''))` heuristic with an explicit `/^\+(\d+)(b?)$/` suffix match, so `wd+Nb` and `nb+Nb` register the penalty run plus the byes and `wd+N` / `nb+N` credit the striker. Strike rotation mirrors `physicalRuns` in [`src/reducer.ts`](../../src/reducer.ts#L281). | `[PASS] Implemented` |
| **Non-Striker Fallback Correctness** | [`src/v2/bridge.ts`](../../src/v2/bridge.ts#L58) | Derived the opening non-striker via `battingTeamPlayers.find(p => p !== activeStriker)` instead of indexing `[1]`, eliminating self-partnerships when batting slot 1 holds the second roster entry. | `[PASS] Implemented` |
| **Wide Extras Delivery / Run Split** | [`src/v2/stats.ts`](../../src/v2/stats.ts#L311) | `extras.wides` and `bowler.wides` now count deliveries (1 per wide) while surplus runs accrue to `extras.byes`; the bowler is still charged the full `runsExtra`, matching the legacy reducer. | `[PASS] Implemented` |
| **Faithful Extras Notation Rendering** | [`src/v2/stats.ts`](../../src/v2/stats.ts#L111) | `formatDeliveryNotation()` emits `wd` / `wd+N` / `wd+Nb` and `nb` / `nb+N` / `nb+Nb`, aligning v2 display notation with the reducer's over-log grammar instead of the misleading aggregate `5wd` and the inverted `nb+N` (which denoted byes while the grammar reads it as bat runs). Consumed by `OverSummary.displayLog`. | `[PASS] Implemented` |
| **Manhattan Run-Bracket Legend** | [`src/v2/charts.ts`](../../src/v2/charts.ts#L154) | Introduced `RUN_BRACKETS` and a shared `bracketFor()` helper driving both bar fills and an in-SVG legend (`0-7 runs` Sky Blue `#56B4E9`, `8-14 runs` Blue `#0072B2`, `15+ runs` Orange `#D55E00`). | `[PASS] Implemented` |
| **Distinct Wicket Marker Hue** | [`src/v2/charts.ts`](../../src/v2/charts.ts#L159) | Moved wicket pins from `#D55E00` (identical to the expensive-over bracket) to magenta `#CC79A7`, restoring an unambiguous encoding under red-green colour blindness. | `[PASS] Implemented` |
| **Condensed Telemetry Label** | [`src/ui.ts`](../../src/ui.ts#L1071) | Shortened `Projected Total (N ov)` to `Projected (N ov)` so the stat card label fits without wrapping. | `[PASS] Implemented` |
| **Automated Regression Test (Test 92)** | [`test/v2_test_cases.ts`](../../test/v2_test_cases.ts#L427) | Replays the reported `29/1 (1.1/4 ov)` payload asserting extras `5 (wd 1, by 4)`, a `D` & `C` partnership of 29 off 7, bowler figures `0.1-0-5-1`, `wd+4b` notation round-trip, and every Manhattan legend token. Red-state run reports `got: 28 1 1.1`. | `[PASS] Implemented` |

---

## 15. Milestone 17: Run-Out Event Recovery & Unified Notation Grammar

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Run-Out Token Parsing** | [`src/v2/bridge.ts`](../../src/v2/bridge.ts#L83) | `synthesizeEventsFromLiveInnings()` now recognises `W-RO`, `{N}+W-RO`, and `{N}b+W-RO` as emitted by [`executeRunOutWicket()`](../../src/reducer.ts#L762). Previously none matched, so `W-RO` was dropped entirely and `{N}b+W-RO` was misread as plain byes. | `[PASS] Implemented` |
| **Runs Completed Before Dismissal** | [`src/v2/bridge.ts`](../../src/v2/bridge.ts#L119) | The prefix before `+W-RO` is parsed into `runsCompletedBeforeDismissal`, routed to byes when suffixed `b` and to the striker otherwise, with odd totals rotating the strike. | `[PASS] Implemented` |
| **Correct Bowler Wicket Credit** | [`src/v2/stats.ts`](../../src/v2/stats.ts#L141) | Dismissals are classified `runout`, which `isBowlerWicket()` excludes, so run-outs are never credited to the bowler. The prior `includes('ro')` substring probe was removed: it could not match the reducer's upper-case `RO`, and it would have misclassified any `W(...)` token containing a name like Root or Rohit, denying the bowler an earned wicket. | `[PASS] Implemented` |
| **Unified Run-Out Notation** | [`src/v2/stats.ts`](../../src/v2/stats.ts#L99) | `formatDeliveryNotation()` emits `W-RO` / `{N}+W-RO` / `{N}b+W-RO`, retiring the third divergent `{N}+ro` / `W(ro)` grammar that matched neither the reducer nor the parser. | `[PASS] Implemented` |
| **Automated Regression Test (Test 93)** | [`test/v2_test_cases.ts`](../../test/v2_test_cases.ts#L565) | Replays `["3+W-RO", "2b+W-RO", "W-RO"]` asserting 3 wickets, 5 runs off 0.3 overs, exactly 2 byes, bowler `0.3-0-3-0` with zero wickets credited, odd-vs-even strike rotation, legal-delivery status, and notation round-trip. The non-striker is run out first so the fall-of-wickets name cannot come from the striker fallback. | `[PASS] Implemented` |






---

## 16. Milestone 18: ICC Clause 12/13 Consecutive Over Enforcement in the State Machine

Clause 12/13 of the ICC ODI Playing Conditions prohibits a bowler from bowling two consecutive overs. The rule was previously enforced only at the edges: the bowler dropdown hid ineligible names and the reducer force-assigned when exactly one bowler remained, while the `CHANGE_BOWLER` action itself validated nothing. Any dispatch not originating from the dropdown could therefore install an illegal bowler.

Enforcing the rule strictly turned out to be insufficient on its own. A legal rotation is not always reachable by greedy selection: with the default 8-over innings, a 2-over quota and the minimum 4-man attack that `startMatch` admits (`Math.ceil(8 / 2)`), the sequence `C D E C D E F` arrives at the final over with `F` the only bowler under quota and also the bowler of the previous over. Strict enforcement empties the dropdown, and because scoring controls are disabled while no bowler is set, the innings cannot be completed at all.

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Rules Extracted to a Pure Module** | [`src/rules.ts`](../../src/rules.ts#L1) | Bowler eligibility is a domain rule, not state-machine mechanics. It now lives in its own module importing only `types.js`, so the reducer and the view share one definition without the view importing the state machine. | `[PASS] Implemented` |
| **Strict Clause 12/13 Predicate** | [`getEligibleBowlers`](../../src/rules.ts#L29) | The authoritative statement of the rule: under the per-bowler quota, and not the bowler of the previous over. Deliberately strict, and may legitimately return an empty list. | `[PASS] Implemented` |
| **Deadlock-Free Selectable Set** | [`getSelectableBowlers`](../../src/rules.ts#L60) | Returns whom the scorer may actually be offered, plus a `relaxed` flag. When the consecutive-over rule alone blocks every candidate it is relaxed so the innings can be completed. The over quota is **never** relaxed, since doing so would permit one bowler an unbounded number of overs. | `[PASS] Implemented` |
| **State Machine Enforcement** | [`CHANGE_BOWLER`](../../src/reducer.ts#L343) | Validates against the same set the dropdown offers, so the two layers cannot disagree, and rejects an illegal bowler without installing the requested name. When nobody is under quota the reducer raises a `No Bowler Available` alert rather than permitting the over. This is defence in depth and is **not** what the scorer normally sees: in that state the dropdown offers zero options, so no `CHANGE_BOWLER` can be dispatched from the UI at all and the scorer is informed by the prompt at [`src/ui.ts`](../../src/ui.ts#L1205) instead. The alert deliberately carries **no** `triggerAction`: [`showAlert`](../../src/ui.ts#L1517) registers that as a modal-hidden callback, which fires on Escape and backdrop clicks as readily as on OK, so ending an innings through it would be an accident waiting to happen. | `[PASS] Implemented` |
| **Honest Refusal Reasons** | [`src/reducer.ts`](../../src/reducer.ts#L373) | Every candidate set is a filtered subset of the roster, so a name that is not on the bowling side failed all of them and was refused with a fabricated claim that it had exhausted a quota it never began. Membership is now asked first and separately, which also covers the empty roster of a freshly loaded app. The three refusal reasons are mutually exclusive and individually true: not on the side, nobody left under quota, or this bowler ineligible. | `[PASS] Implemented` |
| **Empty Roster Is Not Exhaustion** | [`isBowlingResourceExhausted`](../../src/rules.ts#L86) | An empty selectable set is ambiguous: it is equally what a not-yet-entered roster produces. Inferring exhaustion from it told the scorer that all bowlers had bowled their maximum on the initial setup screen, and enabled End Innings before a match existed. Both presentation call sites ask this predicate rather than each testing the roster themselves. | `[PASS] Implemented` |
| **Escape Hatch Kept Reachable** | [`checkControlsState`](../../src/ui.ts#L1404) | `#trigger-end-innings-btn` sits inside `#controls-section` and was therefore disabled along with the scoring keys whenever no bowler was set. When the bowling resource is genuinely exhausted it is re-enabled, so a quota-exhausted innings can be concluded deliberately instead of leaving the scorer a dead scoreboard and only Undo. The spectator, `MATCH_OVER` and `INNINGS_BREAK` branches all return before this block, so neither a spectator nor a finished match can reach it. | `[PASS] Implemented` |
| **Visible Relaxation Notice** | [`src/ui.ts`](../../src/ui.ts#L1211) | The dropdown offers the selectable set, and when the relaxation is in effect the prompt reads `No legal bowler left - consecutive-over rule relaxed`, so the scorer knows the scorecard departs from ICC conditions instead of it happening silently. | `[PASS] Implemented` |
| **Breaches Derived From the Over Log** | [`findConsecutiveOverBreaches`](../../src/rules.ts#L120) | The dropdown prompt announces the relaxation at the moment of selection and is then gone, so a finished scorecard could not be told apart from one that never departed from the playing conditions. The ordered `live.overs` log already records who bowled each over, so the breaches are recovered from it at render time instead of being written into the stored state. Nothing migrates, and matches saved by earlier versions report their breaches too. Both names in a pair must appear in the innings bowling figures: an over archived with no bowler set, and an over midway through, each record a string that names no player, and two of those in succession say nothing about who bowled. | `[PASS] Implemented` |
| **Disclosure on the Scorecard and in Exports** | [`formatMonospaceScorecard`](../../src/v2/export.ts#L13) | The innings summary carries a `[WARN]` notice at [`src/ui.ts`](../../src/ui.ts#L934), styled with an orange `#D55E00` rule rather than red so it reads without colour discrimination; the shareable plaintext scorecard at [`src/ui.ts`](../../src/ui.ts#L1700) and the monospace export both name the bowler and the over. The projection carries the list as [`consecutiveOverBreaches`](../../src/v2/types.ts#L163), typed `ConsecutiveOverBreach[] \| null` so that "derived, none found" and "never derived" cannot share a representation; the export states the second case as `[NOTE] Clause 12/13 conformance was not derived for this innings` rather than printing nothing, because silence on a scorecard reads as conformance. | `[PASS] Implemented` |
| **Repaired Overs No Longer Invent a Bowler** | [`healInningsOvers`](../../src/storage.ts#L547) | Reconstructing a stale over log attributed every recovered over to `currentBowler`. That was always an invention — `currentBowler` describes the balls still in the log, not the overs before them — but it was harmless while nothing read the mapping. Reading it for Clause 12/13 turns it into a false accusation printed on a permanent, shareable record. Attribution is now kept only in the one shape where it is provable: a single recovered over, with nothing recorded before it and nothing left after it. Everything else is recorded as `Unknown` and is excluded from the derivation. Test 26 previously pinned the invented attribution and was corrected with it. | `[PASS] Implemented` |
| **Automated Regression Tests (Tests 94 and 95)** | [`test/test_cases.ts`](../../test/test_cases.ts#L3447) | Test 94, six cases: the previous over's bowler is refused and a legal replacement accepted; a quota-exhausted bowler is refused with the bowler and limit named; the reachable 4-man deadlock is reproduced, an at-quota bowler is still refused while the rule is relaxed, and the innings proven completable; total quota exhaustion is proven to raise the alert without relaxing the cap and without a destructive `triggerAction`; an empty roster is proven **not** to count as exhaustion, at both the predicate and the reducer; and an off-roster name is refused for membership rather than with an invented quota claim. Cases 1, 2, 3 and 6 each pair a rejection with an acceptance, so the suite cannot pass by refusing everything. Test 95, seven cases: an alternating rotation records nothing; a repeated over is reported once, naming the second over of the pair; repeated entries that name no recorded bowler are ignored while a real pair in the same log is still caught; a stored state is carried end to end through the adapter into the exported scorecard, with a conforming innings proven to produce no notice; a reconstructed over log is proven not to fabricate a breach, a single recovered over is proven to keep its attribution, and one landing beside an already-recorded over is proven to withhold it; a projection built without the adapter is proven to report `null` and to say so on the card; and a healed innings is proven not to print a bowler row contradicting its own stored figures while still reporting the unattributed overs. | `[PASS] Implemented` |

Known limitations, recorded rather than left implicit:

- Restored permalinks and live-sync packets apply state wholesale through `unminifyState` and `setGameState` without passing through the reducer, so a hand-edited or stale packet can still carry a `currentBowler` that violates Clause 12/13. Sanitising on restore is not addressed here.
- A rejected `CHANGE_BOWLER` still pushes an undo snapshot and still triggers a save and a live-sync write, because `dispatch` cannot currently tell a no-op reduction from a real one. This mirrors the existing invalid-phase early return rather than being introduced by this change.
- The breach list is derived by the adapter in [`getProjectionsFromGameState`](../../src/v2/bridge.ts#L266), not by the projection engine. The obstacle is not the data: `DeliveryEvent` carries both [`overIndex`](../../src/v2/types.ts#L37) and a per-over [`bowler`](../../src/v2/types.ts#L41) taken from the over record at [`src/v2/bridge.ts`](../../src/v2/bridge.ts#L65), so the adjacency is computable from the stream. What the stream cannot supply is the membership check. [`projectInnings`](../../src/v2/stats.ts#L154) receives team *names*, not rosters, so the only bowler list it could assemble is the one implied by the events themselves — which would admit `Unknown` and `Bowler` as players and defeat the filter that keeps repair artifacts off the scorecard. Only the adapter holds `live.bowlers`. `projectInnings` therefore returns `null` rather than an empty list, so a caller that bypasses the adapter reads "not derived" instead of a conformance verdict nobody reached.
- Withholding attribution in a reconstructed over log costs the v2 bowling card its per-over mapping, so a healed innings reports its overs against `Unknown` while the v1 table, reading the recorded aggregates in `inn.bowlers`, still names the bowler. The two cards for the same innings disagree. The alternative was worse: the previous behaviour agreed with v1 only when a single bowler had bowled, and manufactured an ICC breach otherwise. The projection also seeds a row for whoever is recorded as bowling, which on a healed innings is a player the deliveries no longer name; [`formatMonospaceScorecard`](../../src/v2/export.ts#L13) now omits bowlers with no balls, no runs and no wickets, so the export cannot state that a player bowled nothing while the stored figures say otherwise. Reconciling the v2 figures against `inn.bowlers` would close the divergence, but it would override the projection engine for every innings rather than the repaired ones, neutralising the only reason the engine derives independently, and is out of scope here. The same filter makes the two disagree in the opposite direction during play: `initBowlerStats` creates an entry the moment a bowler is installed, so the v1 tables list an incoming bowler at `0.0` while the monospace export does not. That window closes on their first delivery, and no printed scorecard lists a bowler at `0.0` overs, so v1 is left as it is rather than changed to match.
- An innings whose over log survived but whose bowling figures did not — an old permalink carrying `ov` but no `bowl`, which [`unminifyState`](../../src/storage.ts#L647) defaults to `{}` — yields an empty membership list, so every breach is filtered out. The card then shows no notice, which reads as conformance when it actually means the record was too thin to check. This is the conservative direction and the behaviour is deliberate, but it is a case where silence is not the same as an all-clear.

---

## 17. Milestone 19: Mid-Innings Batsman Substitution, Invariant Enforcement & Deserialization Healing

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Mid-Innings Batsman Substitution** | [`src/ui.ts`](../../src/ui.ts#L1463), [`src/reducer.ts`](../../src/reducer.ts#L293) | Batsman dropdowns and `CHANGE_BATSMAN` allow substituting batsmen at any time during active play (e.g. for injury, illness, Retired Not Out, or tactical changes). | `[PASS] Implemented` |
| **Active Striker Invariant Enforcement** | [`assignBatsmanToSlot`](../../src/reducer.ts#L527) | Guarantees all batsmen not currently at the crease in Slot 1 or Slot 2 have `active: false`. Incoming batsmen inherit strike status based on the slot. | `[PASS] Implemented` |
| **Opener Stat Cleanup Before Ball 1** | [`src/reducer.ts`](../../src/reducer.ts#L331) | When changing opening batsmen before ball 1 of an innings, the previous player's unbatted 0/0 entry is cleaned up from `live.batsmen`. | `[PASS] Implemented` |
| **Mid-Innings Batsman Resumption** | [`src/reducer.ts`](../../src/reducer.ts#L293) | Players who retired not out can return to the crease later in the innings and resume their score from their previously recorded figures. | `[PASS] Implemented` |
| **Deserialization Active Flag Healing** | [`src/storage.ts`](../../src/storage.ts#L662) | `unminifyInnings()` heals active flags on restored permalinks so only players at the crease can have `active: true`, resolving ties to guarantee at most one active striker. | `[PASS] Implemented` |
| **Automated Regression Tests (Tests 96-99)** | [`test/test_cases.ts`](../../test/test_cases.ts#L3866) | Tests 96-99 verify batsman substitution during play, batsman resumption, opener cleanup at 0.0, and active flag healing on restored payloads. | `[PASS] Implemented` |

---

## 18. Milestone 20: Modal Scroll Lock Cleanup & Mobile Touch/Scroll Freeze Prevention (Bug 17)

When an innings concludes naturally (overs exhausted or all-out), `checkOverComplete()` emits a `SHOW_ALERT` UI event. In Bootstrap 5 environments, displaying the alert modal sets `document.body.style.overflow = 'hidden'`, `document.body.style.paddingRight = '...'`, and adds the `.modal-open` CSS class. Dismissing the modal synchronously hid elements and detached the `.modal-backdrop`, causing Bootstrap's internal transition listener to skip its `_scrollBar.reset()` teardown callback. Furthermore, native hide paths and chained modal workflows (such as `endInningsModal` transitioning to `alertDialogModal`) did not reset inline style properties on `document.body` or `document.documentElement`, leaving the body scroll-locked (`overflow: hidden`) permanently upon entering the second innings.

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Universal Modal Scroll Lock Purge** | [`cleanupModalScrollLock`](../../src/modal.ts#L89) | Idempotently verifies whether any active modals remain visible (`.modal.show`, `display: block`, `display: flex`). If no modals are open, unconditionally strips `.modal-open` class, clears inline scroll locks (`overflow`, `overflowX`, `overflowY`, `paddingRight`, `marginRight`) from `document.body` and `document.documentElement`, and removes orphaned `.modal-backdrop` elements. | `[PASS] Implemented` |
| **Modal Dismissal & Event Integration** | [`closeModal`](../../src/modal.ts#L131), [`initModalSystem`](../../src/modal.ts#L203) | Integrated `cleanupModalScrollLock` into `closeModal()`, `nativeHideModal()`, the Escape key handler, dismissal button clicks, and Bootstrap's `hidden.bs.modal` listener. | `[PASS] Implemented` |
| **Defensive View Lifecycle Invariant** | [`src/ui.ts`](../../src/ui.ts#L171) | Defensively triggers `cleanupModalScrollLock()` on every UI render cycle ([`updateUI`](../../src/ui.ts#L1112)), application initialization ([`initUI`](../../src/ui.ts#L163)), second innings kickoff ([`startNextInnings`](../../src/ui.ts#L1921)), and match reset ([`resetMatch`](../../src/ui.ts#L1928)). | `[PASS] Implemented` |
| **Mock DOM Test Harness Enhancement** | [`test/test.ts`](../../test/test.ts#L175-L243) | Extended Node test environment mock DOM with `body.style`, `documentElement.style`, `classList`, `appendChild`, and `querySelectorAll` for modals and backdrops. | `[PASS] Implemented` |
| **Automated Regression Suite (Test 100)** | [`test/test_cases.ts`](../../test/test_cases.ts#L4126) | Test 100 verifies: (1) unit scroll unlock on `cleanupModalScrollLock()`, (2) full 1st-to-2nd innings transition with alert dismissal, (3) chained modal dismissal (`endInningsModal` -> `alertDialogModal`), and (4) complete state hydration and scroll unlock for the reported reproduction URL payload. | `[PASS] Implemented` |
| **Comprehensive Bug Diagnostic Report (Bug 17)** | [`docs/reports/BUG_REPORT.md`](BUG_REPORT.md#L415) | Documented full diagnostic context, environment specifications, root cause breakdown, resolution mechanics, and test evidence. | `[PASS] Implemented` |

---

## 19. Milestone 21: Final Scorecard Visual Analytics & Match Over Enhancements

The final post-match scorecard view in `#innings-summaries` previously presented tabular data without visual analytics, comparative scoring trajectory curves, or dynamic partnership visual breakdowns. Additionally, upon match completion when both teams possessed archived innings records, the architecture bridge in [`src/v2/bridge.ts`](../../src/v2/bridge.ts#L284) unconditionally selected Team 1 as having batted first if `team1.innings.length > 0`, distorting event projection when Team 2 had batted first.

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Batting-First Determination at Match Over** | [`src/v2/bridge.ts`](../../src/v2/bridge.ts#L284) | Resolved `t1BattedFirst` in `getProjectionsFromGameState()` when both teams hold completed innings: verifies whether `currentBattingTeam === 2` in innings 2 (confirming Team 1 batted first) or `currentBattingTeam === 1` (confirming Team 2 batted first). | `[PASS] Implemented` |
| **Match Conclusion & Result Banner** | [`src/ui.ts`](../../src/ui.ts#L768) | Added `.scorecard-match-result-banner` with `.scorecard-match-result-text` displaying the decisive match outcome string atop `#innings-summaries` whenever `match.matchOver` or `phase === 'MATCH_OVER'`. | `[PASS] Implemented` |
| **Match Trajectory Worm Chart** | [`src/ui.ts`](../../src/ui.ts#L777) | Embedded a responsive Worm Chart SVG card (`.scorecard-worm-section`) in the scorecard summary via [`renderWormChartSVG()`](../../src/v2/charts.ts#L23), comparing scoring rates and wicket falls with Tol high-contrast hues (Blue `#0072B2` vs Orange `#D55E00`). | `[PASS] Implemented` |
| **Innings Telemetry Metrics Grid** | [`src/ui.ts`](../../src/ui.ts#L809) | Added `.scorecard-telemetry-grid` displaying Run Rate, Boundaries count (4s, 6s, and total boundary runs), and Extras total for each completed innings. | `[PASS] Implemented` |
| **Innings Visual Analytics (Manhattan & Partnerships)** | [`src/ui.ts`](../../src/ui.ts#L879) | Integrated `.scorecard-innings-charts` into each innings summary card, embedding the Over-by-Over Progression (Manhattan bar chart) and Batting Partnerships horizontal stacked bar chart. | `[PASS] Implemented` |
| **High-Contrast Accessible Styling** | [`src/style.css`](../../src/style.css#L2160) | Implemented dedicated CSS classes for victory banners, chart cards, telemetry grids, and typography supporting light, dark, and green themes. | `[PASS] Implemented` |
| **Automated Verification Suite (Test 101)** | [`test/test_cases.ts`](../../test/test_cases.ts#L4251) | Simulates a 2-innings match to `MATCH_OVER`, calling `generateSummaryView()` and verifying rendering of victory banner, worm chart SVG, Manhattan chart SVGs, partnerships chart SVGs, and telemetry grids. | `[PASS] Implemented` |

---

## 20. Milestone 22: Universal `AGENTS.md` Governance, Automated Semantic Release Chaining & Lossless Umpire God Mode

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Universal `AGENTS.md` Instruction Hierarchy** | [`AGENTS.md`](../../AGENTS.md#L1), [`GEMINI.md`](../../GEMINI.md#L1), [`CLAUDE.md`](../../CLAUDE.md#L1), [`.github/copilot-instructions.md`](../../.github/copilot-instructions.md#L1) | Consolidated all architectural invariants, partial ICC ODI coverage rules, colorblind accessibility standards, and multi-agent TDD workflow mandates into `AGENTS.md`, converting tool-specific entry points to zero-rule pointers while keeping [`README.md`](../../README.md#L1) strictly human-facing (`0` agent rules). | `[PASS] Implemented` |
| **Dependency Hygiene & Advisory Remediation** | [`package.json`](../../package.json#L1), [`.npmrc`](../../.npmrc#L1), [`test/v2_test_cases.ts`](../../test/v2_test_cases.ts#L686) | Upgraded `vite` to `^8.3.8`, pinned `launch-editor` to `^2.14.2` via `overrides`, pinned public `https://registry.npmjs.org/` in `.npmrc`, and enforced `0` `npm audit` vulnerabilities in Test 104. | `[PASS] Implemented` |
| **Automated `main` Semantic Release & Chained Pages Deploy** | [`scripts/release.js`](../../scripts/release.js#L268), [`.github/workflows/release.yml`](../../.github/workflows/release.yml#L1), [`.github/workflows/deploy.yml`](../../.github/workflows/deploy.yml#L1) | Enforced commit-before-tag ordering so semantic tags point directly to the synchronized `APP_VERSION` commit, added doc-only skip gating (`shouldCutRelease()`), eliminated untrusted `${{` shell interpolations, and chained `deploy.yml` via `workflow_call` with `checkout_ref`. Verified by Test 103 ([`test/test_cases.ts`](../../test/test_cases.ts#L4487)). | `[PASS] Implemented` |
| **Lossless `APPLY_GOD_MODE` Reducer & Synthetic Over Reconciliation** | [`src/reducer.ts`](../../src/reducer.ts#L468), [`src/rules.ts`](../../src/rules.ts#L151), [`src/v2/bridge.ts`](../../src/v2/bridge.ts#L266) | Implemented `APPLY_GOD_MODE`, `validateGodModePayload()` ([`src/reducer.ts`](../../src/reducer.ts#L971)), and `buildGodModeDraftFromState()` ([`src/reducer.ts`](../../src/reducer.ts#L1158)) with lossless zero-edit round-trips, synthetic delivery tokens (`~0`, `~N`, `~W`, `~+N`) that never award false Clause 17 maidens or false Clause 12/13 breaches, rejected-payload undo hygiene, and v2 analytics reconciliation. Verified by Tests 105–108 ([`test/test_cases.ts`](../../test/test_cases.ts#L5640)). | `[PASS] Implemented` |
| **Modular Umpire God Mode UI & 4-Layer Spectator Lockout** | [`src/god_mode.ts`](../../src/god_mode.ts#L1), [`index.html`](../../index.html#L666), [`src/style.css`](../../src/style.css#L1052), [`src/ui.ts`](../../src/ui.ts#L166) | Authored `openGodModeModal()` ([`src/god_mode.ts`](../../src/god_mode.ts#L272)), `applyGodModeModal()` ([`src/god_mode.ts`](../../src/god_mode.ts#L308)), and `syncGodModeVisibility()` ([`src/god_mode.ts`](../../src/god_mode.ts#L178)) with pre-clamping validation, `[ERROR]` `#D55E00` banner feedback, `48px` touch targets, outgoing-player stat carry-over prevention, over-break/post-wicket slot preservation, roster XSS escaping ([`renderRosters()`](../../src/ui.ts#L545)), automatic `UMPIRE` live-session bootstrap and non-debounced sync flush, `MATCH_OVER` 3D card unflipping, and 4-layer spectator security lockout (including mid-edit umpire demotion teardown). Verified by Tests 109–113 ([`test/test_cases.ts`](../../test/test_cases.ts#L6506)). | `[PASS] Implemented` |

---

## 21. Milestone 23: Push-to-Talk Umpire Voice Scoring (`src/voice_parser.ts` & `src/voice_controller.ts`)

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Deterministic Local Parser & 9-Variant `VoiceFollowUp` State Machine** | [`src/voice_parser.ts`](../../src/voice_parser.ts#L1902), [`VoiceFollowUp`](../../src/voice_parser.ts#L28) | Implemented pure, zero-DOM ball-by-ball utterance parsing ([`parseVoiceUtterance()`](../../src/voice_parser.ts#L1902), [`interpretVoiceAlternatives()`](../../src/voice_parser.ts#L3332), [`LOW_CONFIDENCE_THRESHOLD`](../../src/voice_parser.ts#L140)) and the 9-variant `VoiceFollowUp` state machine (`WICKET_DISMISSAL_TYPE`, `RUN_OUT_DETAILS`, `DISAMBIGUATE_WIDE`, `NOBALL_ACCRUAL`, `EXTRA_RUNS_COUNT`, `CONFIRM_DELIVERY`, `CLARIFY_UNMAPPED`, `NEXT_BATTER`, `NEXT_BOWLER`) with post-delivery transition evaluation ([`evaluatePostDeliveryFollowUp()`](../../src/voice_parser.ts#L3399)), [`buildStateFingerprint()`](../../src/voice_parser.ts#L535) stale invalidation, and [`isUnsafeObjectKey()`](../../src/rules.ts#L218) prototype-pollution filtering in [`matchPlayerName()`](../../src/voice_parser.ts#L685). | `[PASS] Implemented` |
| **Push-to-Talk Web Speech Controller** | [`src/voice_controller.ts`](../../src/voice_controller.ts#L1112), [`toggleVoicePushToTalk()`](../../src/voice_controller.ts#L1131) | Connected browser-native `SpeechRecognition` / `webkitSpeechRecognition` (`continuous = false`) with injectable test factory ([`setVoiceRecognitionFactory()`](../../src/voice_controller.ts#L966)), zero external paid services or API keys, monotonic `captureSessionId` ([`src/voice_controller.ts`](../../src/voice_controller.ts#L122)) stale-callback protection, `.textContent`-only rendering, tab-hide abort, and follow-up action dispatch ([`handleVoiceRecognitionAlternatives()`](../../src/voice_controller.ts#L1346), [`handleVoiceFollowUpAction()`](../../src/voice_controller.ts#L1376)). | `[PASS] Implemented` |
| **Accessible Mobile UI & 4-Layer Spectator Lockout** | [`index.html`](../../index.html#L298), [`src/style.css`](../../src/style.css#L2261), [`src/style.css`](../../src/style.css#L2558-L2563) | Added `#voice-scoring-panel` ([`index.html`](../../index.html#L298)), `#voice-ptt-btn` ([`index.html`](../../index.html#L300)), and `#voice-followup-card` ([`index.html`](../../index.html#L310)) with `>= 48px × 48px` touch targets ([`.voice-ptt-btn`](../../src/style.css#L2280), [`.voice-followup-btn`](../../src/style.css#L2490)), colorblind-safe bracketed status badges (`[MIC READY]`, `[LISTENING]`, `⏳ [PROCESSING]`, `[FOLLOW-UP]`, `[APPLIED]`, `[ERROR]`, `[VOICE UNAVAILABLE]`), `@media (prefers-reduced-motion: reduce)`, and 4-layer spectator lockout ([`src/style.css`](../../src/style.css#L2558-L2563), [`syncVoiceScoringVisibility()`](../../src/voice_controller.ts#L1016), [`abortVoiceCapture()`](../../src/voice_controller.ts#L995), [`src/ui.ts`](../../src/ui.ts#L202)). | `[PASS] Implemented` |
| **Automated Voice Scoring Test Suite (Tests 114–119)** | [`test/voice_test_cases.ts`](../../test/voice_test_cases.ts#L345-L3045) | Added `runVoiceTests()` covering ball-by-ball parsing and real reducer integration (Test 114 at [`#L350`](../../test/voice_test_cases.ts#L350)), follow-ups/ambiguity/low-confidence/contradictions (Test 115 at [`#L847`](../../test/voice_test_cases.ts#L847)), player transitions and Clause 12/13 enforcement (Test 116 at [`#L2024`](../../test/voice_test_cases.ts#L2024)), mocked Web Speech lifecycle (Test 117 at [`#L2368`](../../test/voice_test_cases.ts#L2368)), 4-layer spectator lockout and demotion (Test 118 at [`#L2729`](../../test/voice_test_cases.ts#L2729)), and static R4 zero-external-API & accessibility audit (Test 119 at [`#L2895`](../../test/voice_test_cases.ts#L2895)), bringing the suite total to `119` passing tests. | `[PASS] Implemented` |

---

## 22. Milestone 24: Zero-Bot-Commit Release Pipeline & Tag-Derived Build-Time Metadata Injection

| Enhancement | Module | Description | Status |
| :--- | :--- | :--- | :--- |
| **Shared Git-Tag-Derived Metadata Resolver** | [`scripts/release-metadata.js`](../../scripts/release-metadata.js#L345), [`src/version.ts`](../../src/version.ts#L25) | Added `resolveReleaseMetadata()`, [`extractBaselineMetadata()`](../../scripts/release-metadata.js#L204), [`normalizeUtcSecondsIso()`](../../scripts/release-metadata.js#L126), [`getMergedSemanticTags()`](../../scripts/release-metadata.js#L251), [`getCommitsBetween()`](../../scripts/release-metadata.js#L293), and callback-safe injection helpers ([`injectVersionTsSource()`](../../scripts/release-metadata.js#L475), [`injectIndexHtmlVersion()`](../../scripts/release-metadata.js#L513), [`injectServiceWorkerCacheName()`](../../scripts/release-metadata.js#L527)), keeping `src/version.ts` untouched on disk while synthesizing newer merged `v*` tags without downgrading baseline `APP_VERSION`. | `[PASS] Implemented` |
| **`JSON.parse()` & Callback-Replacer Hardening** | [`scripts/release-metadata.js`](../../scripts/release-metadata.js#L153), [`scripts/extract-release-notes.js`](../../scripts/extract-release-notes.js#L109), [`test/test_cases.ts`](../../test/test_cases.ts#L4927-L4956) | Eliminated all `new Function(...)` evaluations of `RELEASE_HISTORY` in favor of string-aware bracket extraction ([`extractReleaseHistorySpan()`](../../scripts/release-metadata.js#L153)) and strict `JSON.parse()`, plus `() => value` replacer callbacks across Vite and Service Worker injection so `$&`, `$$`, `$0.00`, and `arr[0];` in commit subjects never corrupt build outputs. | `[PASS] Implemented` |
| **Ephemeral Build-Time Injection** | [`vite.config.js`](../../vite.config.js#L8), [`scripts/build-sw.js`](../../scripts/build-sw.js#L37), [`scripts/extract-release-notes.js`](../../scripts/extract-release-notes.js#L96) | Wired [`releaseMetadataPlugin()`](../../vite.config.js#L8), `build-sw.js`, and `extract-release-notes.js` to inject `APP_VERSION`, `APP_RELEASE_DATE`, `APP_RELEASE_TIMESTAMP`, `RELEASE_HISTORY`, `#footer-version-text`, and `CACHE_NAME` ephemerally into `dist/` and `RELEASE_NOTES.md` without mutating tracked files. | `[PASS] Implemented` |
| **Zero-Bot-Commit CLI & Two-Job Pages Deploy** | [`scripts/release.js`](../../scripts/release.js#L305), [`.github/workflows/release.yml`](../../.github/workflows/release.yml#L86), [`.github/workflows/deploy.yml`](../../.github/workflows/deploy.yml#L37-L92) | Refactored `scripts/release.js` for build-before-tag execution, tag-only remote pushes (`refs/tags/<tag>`), zero `git commit` calls on `main`, and host-resilient binary fallback when `npm` is absent from `PATH`. Updated `release.yml` Branch B to resolve `manual_release` before [`Build Production Assets`](../../.github/workflows/release.yml#L110) and hand off `release_tag` via [`finalize_outputs`](../../.github/workflows/release.yml#L141); split `deploy.yml` into `build` ([`fetch-depth: 0`](../../.github/workflows/deploy.yml#L47), [`CRICKET_RELEASE_TAG`](../../.github/workflows/deploy.yml#L60)) and `deploy` (`needs: build` at [`#L85`](../../.github/workflows/deploy.yml#L85)) with least-privilege job-level `permissions`. | `[PASS] Implemented` |
| **Automated Metadata & E2E Test Coverage (Tests 74, 79, 103 & 120)** | [`test/test_cases.ts`](../../test/test_cases.ts#L7340-L8015) | Verified resolver baseline floor, whole-second UTC normalization, `JSON.parse()` extraction, option-like git ref rejection, and `dist/` build-time injection in Test 120 ([`#L7340-L8015`](../../test/test_cases.ts#L7340-L8015)), zero-bot-commit E2E tagging and two-job workflow YAML contracts in Test 103 ([`#L4487-L5637`](../../test/test_cases.ts#L4487-L5637)), and documentation/notes extraction gates in Tests 74 and 79 ([`#L2238`](../../test/test_cases.ts#L2238), [`#L2565`](../../test/test_cases.ts#L2565)). | `[PASS] Implemented` |




