# Design Document: Cricket Scorecard PWA

## 1. Overview
The Cricket Scorecard PWA is a standalone, mobile-optimized Progressive Web App designed to track scores offline during a cricket match. It supports standard cricket scoring rules with custom extensions (like single batsman play) and features a clean, screenshot-friendly "Full Scorecard" view for sharing match results.

## 2. Architecture, TypeScript Target & Tech Stack

The application is structured as a TypeScript Progressive Web App, utilizing Vite for bundling and asset pipelines:
- **Frontend**: TypeScript (transpiled to standard modern ES2022 JavaScript).
- **Build Toolchain (Vite)**: Dev server with fast HMR; production builds compile files, minify scripts, and generate outputs inside `dist/`.
- **Source Directory Structure**:
  - `src/types.ts`: Central TypeScript interface models, `GodModeState`, and action type definitions.
  - `src/app.ts`: Main PWA entry point, handles service worker lifecycle and root event routing.
  - `src/rules.ts`: Pure ICC ODI Clause 12/13 bowler eligibility, synthetic delivery grammar, consecutive-over, and quota predicates.
  - `src/state.ts`: Central game state store coordinator and undo history wrapper.
  - `src/storage.ts`: LZString state compression/decompression and storage minification logic.
  - `src/reducer.ts`: Pure reducer state machine managing match state calculations, strike rotations, validation, and lossless `APPLY_GOD_MODE` transitions.
  - `src/sync.ts`: Real-time multi-reader live state sync engine, storage provider abstraction, write-token authorization, and 1-year TTL management.
  - `src/modal.ts`: Universal zero-dependency modal controller and W3C WAI-ARIA focus management.
  - `src/version.ts`: Committed semantic version baseline (`APP_VERSION`), dynamic tagging calculations (`v$yyyy.$mm.$nnn`), and baseline release records.
  - `src/release_notes.ts`: Release notes modal rendering, highlights, commit manifest streams, and version badge event bindings.
  - `src/feedback.ts`: Bug reporting engine and diagnostic Markdown generator.
  - `src/ui.ts`: Cached DOM selectors, event listeners, and UI rendering bindings.
  - `src/god_mode.ts`: Modular Umpire God Mode modal controller (`#godModeModal`), pre-clamping validation, live-sync bootstrap/flush, and 4-layer spectator security lockout.
  - [`src/voice_parser.ts`](../../src/voice_parser.ts#L1): Pure zero-DOM deterministic spoken ball-by-ball parser, 9-variant follow-up state machine, player name matcher, and post-delivery transition evaluator.
  - [`src/voice_controller.ts`](../../src/voice_controller.ts#L1): Browser-native Web Speech API push-to-talk controller (`#voice-scoring-panel`), injectable recognition adapter, stale-callback/follow-up guards, and 4-layer spectator security lockout.
  - `src/v2/`: Event-sourced domain architecture, pure projection engine, SVG charts, hardware integration, and data exporters (see [`docs/architecture/V2_ARCHITECTURE_REPORT.md`](V2_ARCHITECTURE_REPORT.md#L1)).
  - [`scripts/release-metadata.js`](../../scripts/release-metadata.js#L1): Shared git-tag-derived release metadata resolver (`resolveReleaseMetadata()`) and callback-safe ephemeral build-time injection helpers (`injectVersionTsSource()`, `injectIndexHtmlVersion()`, `injectServiceWorkerCacheName()`).
  - [`scripts/release.js`](../../scripts/release.js#L1): Zero-bot-commit release management CLI with semantic tagging, build-before-tag ordering, doc-only skip gating, and tag-only remote push.
- **Styling**: Bootstrap 5 (via CDN) for responsive, mobile-first UI components.
- **PWA Capabilities**: Service Worker (`sw.js`) compiled into `dist/` root, caching static assets for offline capability; Web App Manifest (`manifest.json`) for installation.
- **State Persistence**: `localStorage` to save match state across reloads.
- **State Sharing**: URL-based sharing using `LZString` compression for compact permalinks, plus real-time cloud live streaming with 1-year retention.
- **Testing**: Node.js test runner using `ts-node` to run TypeScript assertions (`test/test_cases.ts`, [`test/voice_test_cases.ts`](../../test/voice_test_cases.ts#L1), and `test/v2_test_cases.ts`) in a mock DOM environment.

---

## 3. Data Structures

The application state is centralized in a single `gameState` object:

```javascript
let gameState = {
    settings: {
        totalInnings: 1,            // Hardcoded to 1
        oversPerInnings: 8,         // Total overs per innings
        maxOversPerBowler: 2,       // Limit per bowler
        widePenalty: 1,             // Fixed at 1
        noBallPenalty: 1,           // Fixed at 1
        allowSingleBatsman: true,   // Allows 1 batsman to play alone
        theme: 'light',             // UI Theme ('light', 'dark', 'green')
        enableLegByes: false        // Leg byes toggle
    },
    match: {
        currentInnings: 1,          // 1 or 2
        currentBattingTeam: 1,      // 1 or 2
        team1: { 
            name: "Team 1", 
            players: [],            // List of player names
            innings: []             // Historical innings data (when completed)
        },
        team2: { 
            name: "Team 2", 
            players: [], 
            innings: [] 
        },
        liveInnings: {
            score: 0,
            wickets: 0,
            balls: 0,               // Total legal balls bowled in the innings
            extras: { 
                wides: 0, 
                noballs: 0, 
                byes: 0, 
                legbyes: 0 
            },
            batsmen: {
                // "Player Name": { runs: 0, balls: 0, fours: 0, sixes: 0, active: boolean }
            },
            bowlers: {
                // "Player Name": { runs: 0, balls: 0, wickets: 0, maidens: 0, wides: 0, noballs: 0 }
            },
            currentBatsman1: "",    // Striker (traditionally)
            currentBatsman2: "",    // Non-striker
            currentBowler: "",
            previousBowler: null,   // Used to prevent consecutive overs
            outBatsmen: [],         // List of dismissed batsmen
            fow: [],                // Fall of Wickets: [{ wicket: 1, score: 10, batsman: "P1", overs: "0.4" }]
            overs: [],              // Array of completed overs: { bowler: string, balls: string[] }
            overLog: []             // Sequence of events in current over (e.g., ["0", "wd", "W"])
        },
        target: null,               // Target score for 2nd innings
        matchOver: false
    },
    history: []                     // Stack of past match states for Undo functionality
};
```

---

## 4. Control Flow & Core Logic

### 4.1. Match Initialization
1.  **Roster Entry**: Users can input players manually, via bulk import (comma/newline separated), or mirror "shared" players across both teams (indicated by `🔁`).
2.  **Validation**: Before starting, the app checks if:
    *   Teams have enough players to bowl all overs based on `maxOversPerBowler`.
    *   Teams have enough batsmen (at least 2, or 1 if `allowSingleBatsman` is enabled).
3.  **Toss**: A modal prompts for the toss winner and their choice (batting first). This initializes the batting/bowling team roles.

### 4.2. Scoring Loop & Strike Rotation
The scoring flow is driven by user input buttons:

```mermaid
flowchart TD
    Start([User Input]) --> Choice{Input Type}
    
    Choice -->|Runs| NormalRuns[Add Runs]
    Choice -->|Extra| ExtraModal[Trigger Extra Runs Modal]
    Choice -->|Wicket| NormalWicket[Process Wicket]
    Choice -->|Run Out| RunOutStriker{Select Out Player}
    
    NormalRuns --> AccrueRuns[Add runs to score, striker & bowler]
    AccrueRuns --> IncrementBalls[Increment balls faced & bowled]
    AccrueRuns --> RotateOdd{Odd Runs?}
    RotateOdd -->|Yes| Rotate[Rotate Strike]
    RotateOdd -->|No| CheckOver[Check Over Complete]
    Rotate --> CheckOver
    
    ExtraModal --> SelectExtraRuns[Select extra runs & accrual type]
    SelectExtraRuns --> FinalizeExtra[Finalize Extra Delivery]
    
    NormalWicket --> IncWicket[Increment wickets]
    IncWicket --> IncBallsW[Increment balls faced & bowled]
    IncWicket --> DismissStriker[Dismiss Active Striker]
    DismissStriker --> CheckSingleBatsman{Single Batsman & 1 Left?}
    CheckSingleBatsman -->|Yes| LoneStriker[Move remaining batsman to Striker]
    CheckSingleBatsman -->|No| ForceSelect[Force new batsman selection]
    
    RunOutStriker -->|Striker| ProcessRO[Dismiss Striker + extra runs]
    RunOutStriker -->|Non-Striker| ProcessRO2[Dismiss Non-Striker + extra runs]
    
    CheckOver -->|6 Balls| OverEnd[Rotate Strike, Force Bowler Change]
    CheckOver -->|Not End| CheckMatch[Check Match Over]
    OverEnd --> CheckMatch
```

#### Detailed Delivery Processing
-   **Wides**: 1 penalty run + extra runs. Does not count as a ball faced or bowled. Extra runs can accrue to byes or batsman (if hit).
-   **No Balls**: 1 penalty run + extra runs. Counts as ball faced for batsman, but not bowler. Extra runs accrue to batsman (charged to bowler) or byes (fielding extra, not charged to bowler).
-   **Byes**: Base 1 run + extra runs. Counts as ball faced and bowler ball, but runs do not accrue to batsman. Strike rotates on odd physical runs (1 + extraRuns) prior to evaluating over completion.
-   **Leg Byes**: Base 1 run + extra runs (supports multi-run leg byes). Counts as ball faced for active striker and bowler ball. Strike rotates on odd leg byes. Disabled if `enableLegByes` is false.
-   **Wickets**: Standard dismissal. Increments batsman balls faced, marks out batsman inactive, records Fall of Wickets entry, and appends to `outBatsmen` prior to checking all-out transitions.
-   **Batsman Slot Assignment**: Handled via [`assignBatsmanToSlot`](../../src/reducer.ts#L527) and [`getStriker`](../../src/reducer.ts#L486). Contextually assigns `active = !otherSlotBatsman.active` and sets all non-crease batsmen to `active: false` to maintain the invariant that exactly one batsman is active whenever two batsmen are on the field. Dropdowns and the state machine allow mid-innings batsman substitution (e.g. for injury, illness, or tactical rotation), preserving historical stats and permitting resumption.
-   **Over Completion**: When 6 legal balls are bowled, maiden calculation evaluates whether bowler conceded 0 runs, the over is pushed to the `overs` array, `overLog` is cleared, and strike is rotated for the new over. If the innings ends mid-over (all out or target reached), the incomplete over is saved to `overs` upon transition.

### 4.3. Innings & Match Transitions
-   **End of Innings 1**: Triggered when all batsmen are out or max overs are bowled.
    *   Live innings state is saved to the team's history.
    *   Target is set (`score + 1`).
    *   Roles swap, and `currentInnings` becomes 2.
-   **Match Over**: Checked after every delivery in Innings 2:
    *   Chasing team score >= Target $\rightarrow$ Batting team wins.
    *   Chasing team wickets >= Max Wickets $\rightarrow$ Bowling team wins.
    *   Chasing team balls >= Max Balls $\rightarrow$ Bowling team wins (or Tie if scores are equal).
    *   *Upon match end, the final live innings is archived into the team's history before disabling controls.*

### 4.4. State Persistence & URL Sharing
-   **Local Storage**: Every action (runs, wickets, undo, reset) calls `saveToLocalStorage()` which serializes `gameState` to JSON directly, preserving all fields (including phase and history).
-   **Permalink Generation**:
    *   To keep URLs short, `minifyState()` converts `gameState` keys to short aliases (e.g., `score` $\rightarrow$ `sc`, `liveInnings` $\rightarrow$ `li`, `overs` $\rightarrow$ `ov`, `bowler` $\rightarrow$ `bo`, `balls` $\rightarrow$ `bl`).
    *   The active game phase is serialized under the key `ph` (e.g., `ph: state.phase`).
    *   The minified JSON is compressed using `LZString.compressToEncodedURIComponent`.
    *   The resulting string is appended to the URL as `?s=...` (e.g., `https://.../?s=EqCw...`).
    *   Legacy uncompressed `?state=...` links are still supported for backwards compatibility.
-   **Permalink Decoding & Reconstruction**:
    *   Upon loading a permalink, `unminifyState()` decompresses the JSON and remaps keys back to their original names.
    *   To ensure the state machine stores remain fully operational:
        *   The active `phase` is restored from `ph`. For legacy links that lack the `ph` key, the phase is dynamically inferred from match parameters (e.g., `matchOver === true` $\rightarrow$ `MATCH_OVER`; target set but Innings 2 not started $\rightarrow$ `INNINGS_BREAK`; else default to `PLAYING_INNINGS`).
        *   The `history` stack is initialized to an empty array `[]` (undo history is not preserved across shares) to prevent dispatch action failures.

### 4.5. Game Flow State Machine
To prevent edge-case violations and decouple the scoring engine from direct UI callbacks, the application game loop is managed by a centralized state machine (Reducer pattern). 

```mermaid
stateDiagram-v2
    [*] --> SETUP
    SETUP --> TOSS : START_MATCH (Roster Valid)
    TOSS --> PLAYING_INNINGS : CHOOSE_TOSS_BATTING
    PLAYING_INNINGS --> INNINGS_BREAK : OVER_LIMIT / ALL_OUT (Innings 1)
    INNINGS_BREAK --> PLAYING_INNINGS : START_NEXT_INNINGS
    PLAYING_INNINGS --> MATCH_OVER : TARGET_REACHED / OVER_LIMIT / ALL_OUT (Innings 2)
    MATCH_OVER --> SETUP : RESET_MATCH
```

#### 1. Match Phases (States)
The game transitions between the following phases (`APPLY_GOD_MODE` is permitted across all 5 phases for authorized umpires):
*   **`SETUP`**: Roster editing and settings selection. Allowed: `START_MATCH`, `APPLY_GOD_MODE`.
*   **`TOSS`**: Toss winner selection. Allowed: `CHOOSE_TOSS_BATTING`, `RESET_MATCH`, `APPLY_GOD_MODE`.
*   **`PLAYING_INNINGS`**: Match active, scoring controls enabled. Allowed: `ADD_RUNS`, `ADD_WICKET`, `ADD_LEG_BYE`, `FINALIZE_DELIVERY`, `CHANGE_BATSMAN`, `CHANGE_BOWLER`, `FORCE_END_INNINGS`, `UNDO`, `RESET_MATCH`, `APPLY_GOD_MODE`.
*   **`INNINGS_BREAK`**: First innings completed, target set. Displays `#innings-break-banner` with `▶ Start 2nd Innings` (`#start-next-innings-btn`). Scoring controls locked. Allowed: `START_NEXT_INNINGS`, `UNDO`, `RESET_MATCH`, `APPLY_GOD_MODE`.
*   **`MATCH_OVER`**: Match completed, normal scoring and `UNDO` actions rejected per immutability rules; umpire can start a new match via `RESET_MATCH` or explicitly reopen/adjust state via `APPLY_GOD_MODE`.

#### 2. Reducer Dispatch Flow
Every user interaction dispatches a synchronous Action object: `{ type: 'ACTION_TYPE', payload: { ... } }`.
The Reducer computes the next state deterministically:
$$\text{Reducer}(\text{State}, \text{Action}) \rightarrow \text{New State}$$

#### 3. State-Driven UI Events (Side Effects)
Asynchronous side-effects (like Bootstrap alerts and modals) are managed by appending an event descriptor to `gameState.uiEvents` inside the state. The UI orchestrator processes this queue on every state update, resolving the callbacks by dispatching subsequent transition actions (e.g. `START_NEXT_INNINGS` upon modal dismissal).

### 4.6. Push-to-Talk Voice Scoring & Follow-Up State Machine
Push-to-Talk Umpire Voice Scoring operates completely offline/locally in the browser with zero external APIs or paid services, layered cleanly above [`src/reducer.ts`](../../src/reducer.ts#L1) without altering `GameState` or reducer schemas.

-   **Pure Zero-DOM Parser & Action Mapping ([`src/voice_parser.ts`](../../src/voice_parser.ts#L1))**:
    *   [`parseVoiceUtterance()`](../../src/voice_parser.ts#L1902), [`interpretVoiceAlternatives()`](../../src/voice_parser.ts#L3332), [`resolveVoiceFollowUpUtterance()`](../../src/voice_parser.ts#L2034), and [`resolveVoiceFollowUpSelection()`](../../src/voice_parser.ts#L2779) normalize transcripts ([`normalizeTranscript()`](../../src/voice_parser.ts#L657) canonically for player names; [`preprocessDeliveryDictation()`](../../src/voice_parser.ts#L647) and [`normalizeDeliveryAsrTranscript()`](../../src/voice_parser.ts#L1651) with player-token and fielder-attribution guards for deliveries), classify deliveries or player selections, and emit [`VoiceParseOutcome`](../../src/voice_parser.ts#L102) (`APPLY_ACTION`, `NEEDS_FOLLOW_UP`, `BLOCKED`, or `CANCELLED`) targeting existing reducer actions ([`ADD_RUNS`](../../src/reducer.ts#L89), [`ADD_WICKET`](../../src/reducer.ts#L153), [`FINALIZE_DELIVERY`](../../src/reducer.ts#L196), [`CHANGE_BATSMAN`](../../src/reducer.ts#L293), and [`CHANGE_BOWLER`](../../src/reducer.ts#L343)).
-   **Key Domain & Accounting Contracts**:
    *   **`FINALIZE_DELIVERY` `extraRuns` Conventions**: Because [`FINALIZE_DELIVERY`](../../src/reducer.ts#L259-L279) computes `total = 1 + extraRuns` for `bye` and `legbye`, [`parseByeDelivery()`](../../src/voice_parser.ts#L1550), [`parseLegByeDelivery()`](../../src/voice_parser.ts#L1494), and [`buildExtraRunsCountOutcome()`](../../src/voice_parser.ts#L1928) pass `extraRuns: runs - 1`. In contrast, [`parseNoBallDelivery()`](../../src/voice_parser.ts#L1071) and `noball_bye`/`noball_legbye` branches pass `extraRuns: runs` directly (since `reducer.ts` adds `settings.noBallPenalty + extraRuns`).
    *   **`settings.enableLegByes` Gating**: Direct leg-byes, no-ball leg-byes, run-out leg-byes, and confirmation/count follow-ups enforce `ctx.settings.enableLegByes`, returning `BLOCKED` with code `'LEGBYES_DISABLED'` when disabled.
    *   **`readyForDelivery` Guard**: [`extractVoiceMatchContext()`](../../src/voice_parser.ts#L574) computes `readyForDelivery` (`phase === 'PLAYING_INNINGS' && !matchOver`, striker present, `lastManStanding || currentBatsman2`, and `currentBowler` set). When false, utterances route to batter/bowler selection or return `'ROSTER_INCOMPLETE'` / `'BOWLING_EXHAUSTED'` instead of mutating deliveries.
    *   **Single-Batsman Non-Striker Run-Out Rejection**: In single-batsman mode (`!ctx.nonStriker`), utterances or follow-ups targeting the non-striker (`pendingRunOutStriker === false`) return `BLOCKED` with code `'INVALID_NON_STRIKER'` ([`parseRunOutDelivery()`](../../src/voice_parser.ts#L1253)); unspecified run-out phrases default to dismissing the striker when no non-striker is at the crease.
    *   **Safe Player Name Matching**: [`matchPlayerName()`](../../src/voice_parser.ts#L685) filters unsafe keys via `isUnsafeObjectKey()`, evaluates exact normalized matches (before and after selection prefix/suffix stripping), unique word-token matches, and unique `>= 3`-character prefix matches, surfacing `ambiguousMatches` rather than guessing on ties.
-   **Follow-Up State Machine, Confidence & Stale Invalidation**:
    *   **9-Variant [`VoiceFollowUp`](../../src/voice_parser.ts#L28) Union**: Models `WICKET_DISMISSAL_TYPE`, `RUN_OUT_DETAILS`, `DISAMBIGUATE_WIDE`, `NOBALL_ACCRUAL`, `EXTRA_RUNS_COUNT`, `CONFIRM_DELIVERY`, `CLARIFY_UNMAPPED`, `NEXT_BATTER`, and `NEXT_BOWLER`.
    *   **Confidence & `maxAlternatives`**: [`LOW_CONFIDENCE_THRESHOLD`](../../src/voice_parser.ts#L140) (`0.55`) in [`isLowConfidence()`](../../src/voice_parser.ts#L278) wraps low-confidence `APPLY_ACTION` results in `CONFIRM_DELIVERY` while ignoring `confidence === 0` (the Chromium Web Speech quirk when confidence is omitted). When the primary alternative yields `CLARIFY_UNMAPPED` or fails to advance an active follow-up without negation/uncertainty, [`interpretVoiceAlternatives()`](../../src/voice_parser.ts#L3332) checks remaining `maxAlternatives` (`5`) via [`trySingleDistinctAlternativeOutcome()`](../../src/voice_parser.ts#L3185) and [`getOutcomeSemanticKey()`](../../src/voice_parser.ts#L3146), failing closed whenever `>= 2` distinct semantic intents appear.
    *   **Stale Follow-Up Invalidation**: [`buildStateFingerprint()`](../../src/voice_parser.ts#L535) hashes phase, innings, score, wickets, balls, `overLog` length, crease/bowler slots, rosters, bowler ball counts, and settings into every `VoiceFollowUp.stateFingerprint`. Any manual tap, undo, God Mode override, or roster change invalidates stale pre-delivery prompts and triggers recomputation of post-delivery transitions.
    *   **Post-Delivery Transitions**: [`evaluatePostDeliveryFollowUp()`](../../src/voice_parser.ts#L3399) inspects updated state after each applied action to surface `NEXT_BATTER` for vacant slots or `NEXT_BOWLER` at over end using [`getSelectableBowlers()`](../../src/rules.ts#L60) and [`isBowlingResourceExhausted()`](../../src/rules.ts#L86), preserving ICC Clause 12/13 quotas and relaxation warnings.
-   **Controller Lifecycle ([`src/voice_controller.ts`](../../src/voice_controller.ts#L1))**:
    *   **Injectable Web Speech Adapter**: Uses `window.SpeechRecognition` / `webkitSpeechRecognition` or a test-injected adapter via [`setVoiceRecognitionFactory()`](../../src/voice_controller.ts#L966) and [`isVoiceRecognitionSupported()`](../../src/voice_controller.ts#L976).
    *   **Race & Acoustic Detachment Ordering**: A monotonic `captureSessionId` and `sessionFinalConsumed` flag drop stale or duplicate recognition callbacks. Upon receiving final segments, [`toggleVoicePushToTalk()`](../../src/voice_controller.ts#L1231-L1239) aggregates multi-segment `isFinal` results via [`combineFinalRecognitionSegments()`](../../src/voice_controller.ts#L356) and calls [`detachActiveRecognition(false)`](../../src/voice_controller.ts#L252) to clear handlers before [`handleVoiceRecognitionAlternatives()`](../../src/voice_controller.ts#L1346) dispatches state updates and triggers [`playDeliveryFeedback()`](../../src/voice_controller.ts#L284); natural `onend` without `isFinal` recovers non-aborted interims at `confidence: 0.4`, and capture start fires `haptics.tap()` only (no speaker click bleed) after `recognition.start()` succeeds and `sessionId === captureSessionId`.
    *   **4-Layer Spectator Lockout**: Enforced across CSS, DOM state (`d-none`, `disabled`, `aria-hidden="true"`), runtime guards in [`syncVoiceScoringVisibility()`](../../src/voice_controller.ts#L1016), [`toggleVoicePushToTalk()`](../../src/voice_controller.ts#L1131), [`handleVoiceRecognitionAlternatives()`](../../src/voice_controller.ts#L1346), and [`handleVoiceFollowUpAction()`](../../src/voice_controller.ts#L1376), plus immediate capture teardown via [`abortVoiceCapture()`](../../src/voice_controller.ts#L995) on umpire demotion or tab hiding ([`ensureVisibilityListener()`](../../src/voice_controller.ts#L848)).

---


## 5. UI/UX Decisions

-   **3D Page Flip**: A CSS transform-based flip transition is used to toggle between the scoring interface (front) and the screenshot view (back). This provides a physical "flipping" card feel.
-   **Active Striker Indicator**: Instead of using an asterisk (`*`) which can look cluttered, the active batsman's dropdown container is highlighted with a distinct background color and border.
-   **Controls Disabling**: All scoring controls are disabled if a batsman or bowler selection is pending, preventing invalid entries.
-   **Push-to-Talk Voice Scoring Console**:
    *   **Architectural Placement Above `#controls-section`**: [`#voice-scoring-panel`](../../index.html#L298) is placed directly above [`#controls-section`](../../index.html#L317) inside [`#pane-scoring`](../../index.html#L229) rather than inside `#controls-section`. Because [`checkControlsState()`](../../src/ui.ts#L1404) disables every button inside `#controls-section` whenever a batsman or bowler selection is pending (post-wicket or over-end), keeping `#voice-scoring-panel` as an independent sibling ensures [`#voice-ptt-btn`](../../index.html#L300) and [`#voice-followup-card`](../../index.html#L310) remain interactive to resolve `NEXT_BATTER` and `NEXT_BOWLER` transitions via voice or tap, while [`syncVoiceScoringVisibility()`](../../src/voice_controller.ts#L1016) enforces independent locking during spectator mode, non-active phases, unsupported browsers, and exhausted-bowling states.
    *   **Mobile Touch Targets, Accessibility & Reduced Motion**: Enforces WCAG 2.1 AA minimum `48px` × `48px` touch targets across [`.voice-ptt-btn`](../../src/style.css#L2280), [`#voice-followup-card button`](../../src/style.css#L2485), and [`.voice-followup-btn`](../../src/style.css#L2490). Controller states in [`STATUS_BADGE_META`](../../src/voice_controller.ts#L95) pair colorblind-safe Okabe-Ito accents (Blue `#0072B2`, Orange `#D55E00`, Yellow `#F0E442`, Purple `#CC79A7`) with distinct border styles and explicit text badges (`[MIC READY]`, `[LISTENING]`, `⏳ [PROCESSING]`, `[FOLLOW-UP]`, `[APPLIED]`, `[ERROR]`, `[VOICE UNAVAILABLE]`), and [`@media (prefers-reduced-motion: reduce)`](../../src/style.css#L2369) disables the listening pulse animation.
-   **Screenshot View**: Rendered using standard HTML tables with a monospace font (`Courier New`/`monospace`) to ensure perfect alignment when users take screenshots on different mobile devices.
-   **Over History (U1 & U2)**: 
    *   **U1 (Main Screen)**: A collapsible list displays completed overs. Clicking an over expands it to show ball-by-ball details using event delegation to handle clicks efficiently.
    *   **U2 (Scorecard)**: A monospace "Over Log" table renders all overs, including the active incomplete over (marked with `*` if in-progress), calculating totals dynamically using a parser helper.

---

## 6. Testing Strategy

The test suite runs in Node.js using `ts-node` to execute TypeScript assertions directly without requiring a compilation step.
-   **Runner (`test/test.ts`)**: Mocks browser DOM APIs in the global Node scope, uses ESM ts-node loader to dynamically import the TypeScript source modules from `src/`, binds modules to global variables for test compatibility, and executes the suite.
-   **Test Cases (`test/test_cases.ts`)**: Written in TypeScript with type definitions, verifying:
    *   Runs accumulation, boundary tracking (`4s`, `6s`), and strike rotation.
    *   Bowler maiden over calculation (`M`) and Economy rates (`Econ`).
    *   Fall of Wickets (`FOW`) progression recording on dismissals and run-outs.
    *   Extras calculations (Wides, No Balls, Byes, Multi-run Leg Byes) and run-out logic.
    *   Innings completion, early declaration (`FORCE_END_INNINGS`), and target calculation.
    *   Auto-selection and lone-striker enforcement.
    *   Completed over archiving and incomplete final over storage.
    *   Minification/unminification of historical over and stat data.
    *   Plaintext scorecard text generation and one-click copy.
    *   Umpire God Mode lossless merging, synthetic over reconciliation, 4-layer spectator lockout, and live-sync bootstrap.
-   **Push-to-Talk Voice Scoring Tests ([`test/voice_test_cases.ts`](../../test/voice_test_cases.ts#L345))**: Invoked from [`test/test_cases.ts`](../../test/test_cases.ts#L7032-L7033) (`runVoiceTests()`, Tests `114–119`), utilizing [`setVoiceRecognitionFactory()`](../../src/voice_controller.ts#L966) to inject a mock Web Speech recognition harness and verify:
    *   Ball-by-ball utterance parsing and real reducer state integration ([`Test 114`](../../test/voice_test_cases.ts#L350)).
    *   Follow-up state machine, wide/no-ball/run-out ambiguity, low-confidence gating, and cancellation ([`Test 115`](../../test/voice_test_cases.ts#L847)).
    *   `NEXT_BATTER` / `NEXT_BOWLER` transitions, ICC Clause 12/13 quotas/relaxation, and fingerprint-based stale invalidation ([`Test 116`](../../test/voice_test_cases.ts#L2024)).
    *   Mocked Web Speech push-to-talk DOM lifecycle, `captureSessionId` race guards, and error states ([`Test 117`](../../test/voice_test_cases.ts#L2368)).
    *   4-layer spectator lockout, mid-session umpire demotion, and unsupported-browser degradation ([`Test 118`](../../test/voice_test_cases.ts#L2729)).
    *   Static audits for zero external APIs/dependencies, HTML placement, `48px` touch targets, and colorblind accessibility ([`Test 119`](../../test/voice_test_cases.ts#L2895)).

---

## 7. Known Issues & Limitations

1.  **Single Innings Only**: The system is currently optimized for limited-overs matches (1 innings per team).
2.  **Hardcoded Penalties**: Wides and No Balls default to a standard 1-run penalty.
3.  **Manual DOM Updates**: Because the app uses Vanilla JS/TypeScript, state synchronization with the DOM is done via `updateUI()`.
4.  **No True Database**: Relying solely on `localStorage` means clearing browser data deletes match history. Permalinks and plaintext exports provide easy backup.

---

## 8. Completed Improvements

To track history and progress, the following major refactorings have been successfully completed:

1.  **Modular Architecture (Code Organization)**:
    *   Deconstructed monolithic `app.js` into distinct ES6 modules (`src/app.ts`, `src/state.ts`, `src/storage.ts`, `src/reducer.ts`, `src/ui.ts`) to separate concerns and improve maintainability.
    *   Cleaned up test suite by separating the runner mock framework (`test/test.ts`) from test cases (`test/test_cases.ts`).

2.  **Formal State Machine (Game Flow Control)**:
    *   Replaced disjointed boolean checks (`matchStarted`, `matchOver`, etc.) with a mathematically strict game flow state machine inside `src/reducer.ts`.
    *   Decoupled async side-effects (alerts/modals) using a state-driven `uiEvents` queue, making the scoring engine 100% pure and unit-testable synchronously.

3.  **TypeScript Migration (Type Safety & Tooling)**:
    *   Re-wrote the entire application code in TypeScript with strict interface declarations (`src/types.ts`).
    *   Integrated Vite bundler for hot-reloading development and minified production builds under `dist/`.
    *   Configured Node.js unit tests to execute directly on TypeScript modules via `ts-node/esm` loaders.
    *   Implemented a post-build asset crawler to dynamically inject hashed production bundles into the PWA Service Worker offline cache.

4.  **Batsman Strike Synchronization & Scorecard Accuracy Fixes**:
    *   Replaced hardcoded slot-based active striker assignment with contextual slot assignment ([`assignBatsmanToSlot`](../../src/reducer.ts#L527)) and robust striker resolution ([`getStriker`](../../src/reducer.ts#L486)), eliminating dual-active and dual-inactive states.
    *   Fixed leg bye delivery handling to increment active striker balls faced and rotate strike on odd runs.
    *   Fixed 6th-ball bye delivery pipeline to rotate physical runs before checking over completion.
    *   Fixed run out delivery pipeline to rotate strike for surviving batsman when odd extra runs are completed before dismissal.
    *   Fixed dismissal ordering in `ADD_WICKET` and `executeRunOutWicket` to record the out batsman in `outBatsmen` prior to all-out innings termination.
    *   Fixed winning margin calculations in [`updateUI`](../../src/ui.ts#L1112) for Single Batsman play.
    *   Added automated unit tests 35-41 in [`test/test_cases.ts`](../../test/test_cases.ts#L1066-L1268).

5.  **Cricket Scoring Domain Enhancements & Accessibility**:
    *   Added boundary tracking (`4s` and `6s`) and batting Strike Rate (`SR`) calculation.
    *   Added bowler maiden over tracking (`M`) and Economy rate (`Econ`) calculation.
    *   Added chronological Fall of Wickets (`FOW`) progression recording and summary rendering.
    *   Added multi-run leg byes support (1, 2, 3, 4, 6 leg byes).
    *   Separated bowler conceded runs from fielding byes on No-Balls (Law 21.18).
    *   Added early declaration / forfeit / force end innings support (`FORCE_END_INNINGS`).
    *   Enforced red-green color blindness accessibility with double encoding (solid border + background tint + `[STRIKER]` badge text).
    *   Added Plaintext Scorecard generator ([`generateTextSummary`](../../src/ui.ts#L1672)) with one-click clipboard copying.
    *   Added automated unit tests 42-50 in [`test/test_cases.ts`](../../test/test_cases.ts#L1270-L1560).

6.  **User Feedback & Diagnostic Bug Reporting Mechanism**:
    *   Implemented an in-memory runtime error ring buffer ([`recordRuntimeError`](../../src/feedback.ts#L21-L65)) listening to `window.error` and `window.unhandledrejection`.
    *   Added structured Markdown diagnostic report generator ([`generateBugReportMarkdown`](../../src/feedback.ts#L107-L240)) that compiles user descriptions, match state figures (active striker/non-striker, bowler maidens/econ, FOW, extras), minified state JSON, and LZString permalink.
    *   Added interactive modal dialog (`#feedbackModal`) with real-time diagnostic preview accordion, one-click clipboard copy ([`copyBugReportToClipboard`](../../src/feedback.ts#L245-L276)), and pre-filled GitHub issue URL builder ([`getGitHubIssueUrl`](../../src/feedback.ts#L281-L294)).
    *   Added header "Feedback / Bug" button and modal bindings in [`index.html:L58`](../../index.html#L58) and [`src/ui.ts:L1748-L1799`](../../src/ui.ts#L1748-L1799).
    *   Added automated unit tests 51-53 in [`test/test_cases.ts:L1562-L1684`](../../test/test_cases.ts#L1562-L1684).

7.  **Real-Time Multi-Reader Live State Sync & 1-Year Retention**:
    *   **Remote Storage Hosting Endpoint**: Live match states are stored in a serverless REST Key-Value store via [`CloudflareKVStorageProvider`](../../src/sync.ts#L98) connecting to Cloudflare Workers KV endpoints (`https://cricket-scorecard-live.khaneja.org/api/match/{matchId}`), with turnkey Google Apps Script support via [`GoogleSheetsStorageProvider`](../../src/sync.ts#L180).
    *   **Single-Writer / Multi-Reader Model**: Implemented a zero-cost cloud synchronization layer in [`src/sync.ts`](../../src/sync.ts#L1) supporting 1 umpire author and N parallel spectators. The module exposes functions rather than a service class: [`startLiveSession`](../../src/sync.ts#L558) claims the single-writer lease and [`joinSpectatorSession`](../../src/sync.ts#L819) attaches read-only readers.
    *   **Cryptographic Role Isolation**: Umpire holds a private `writeKey` (`?live=<matchId>&key=<writeKey>`) stored in `localStorage`, while spectators receive a read-only link (`?live=<matchId>`). Write operations are validated via [`hashWriteKey()`](../../src/sync.ts#L37).
    *   **1-Year Retention TTL**: Transports state packets with a 365-day (31,536,000 seconds / [`ONE_YEAR_SECONDS`](../../src/sync.ts#L4)) expiration TTL enforced both server-side via HTTP query parameters and client-side via metadata timestamps (`expiresAt`).
    *   **Adaptive Polling & Visibility Optimization**: Spectators poll adaptively (1.5s active via [`ACTIVE_POLL_INTERVAL_MS`](../../src/sync.ts#L10), 10s when tab is backgrounded via [`BACKGROUND_POLL_INTERVAL_MS`](../../src/sync.ts#L11)).
    *   **Offline Tolerance & In-Memory Fallback**: Offline actions buffer in an in-memory and `localStorage` dirty queue, automatically syncing upon network restoration with monotonic sequence verification (`seq`). Automated tests utilize [`MemoryStorageProvider`](../../src/sync.ts#L57).
    *   **Spectator UX & Accessibility**: Read-only Spectator Mode locks scoring controls, renders a top live banner with connection status badges (`[LIVE - SYNCED]`, `[OFFLINE - RETRYING]`, `[SPECTATOR MODE]`), and permits theme toggling and full scorecard inspection.

8.  **Universal Zero-Dependency Modal Controller, WAI-ARIA Focus Management & Body Scroll Lock Cleanup**:
    *   Implemented [`src/modal.ts`](../../src/modal.ts#L1) providing [`openModal()`](../../src/modal.ts#L30), [`closeModal()`](../../src/modal.ts#L131), and [`cleanupModalScrollLock()`](../../src/modal.ts#L89) with native backdrop lifecycle management, keyboard/click dismissal, and automatic fallback when Bootstrap CDN fails.
    *   Guarantees W3C WAI-ARIA accessibility by actively blurring focused descendants before applying `aria-hidden="true"` and restoring focus to triggering elements upon dismissal.
    *   Provides idempotent body scroll unlocking via [`cleanupModalScrollLock()`](../../src/modal.ts#L89) which removes `.modal-open` class, purges inline scroll locks (`overflow`, `overflowX`, `overflowY`, `paddingRight`, `marginRight`) from `document.body` and `document.documentElement`, and purges orphaned backdrops. Defensively integrated across modal dismissal paths, Escape handlers, and UI render cycles ([`updateUI()`](../../src/ui.ts#L1112), [`initUI()`](../../src/ui.ts#L163), [`startNextInnings()`](../../src/ui.ts#L1921), [`resetMatch()`](../../src/ui.ts#L1928)) to prevent mobile touch/scroll freezing on innings transitions.

9.  **Standardized Release Management & Chained Semantic Deployment Architecture**:
    *   **Dynamic Timestamped Semantic Tagging (`v$yyyy.$mm.$nnn`)**: Authored [`src/version.ts`](../../src/version.ts#L1) defining baseline constants ([`APP_VERSION`](../../src/version.ts#L25), [`parseSemanticVersion()`](../../src/version.ts#L46), [`getNextSemanticVersion()`](../../src/version.ts#L72)) with automated rollover on year and month boundaries, paired with [`scripts/release-metadata.js`](../../scripts/release-metadata.js#L345) (`resolveReleaseMetadata()`) to synthesize newer merged `v*` git tags and whole-second UTC timestamps deterministically without mutating tracked files on disk.
    *   **Ephemeral Build-Time Injection & Tag-Only Release Pipeline**: [`releaseMetadataPlugin()`](../../vite.config.js#L8), [`scripts/build-sw.js`](../../scripts/build-sw.js#L37), and [`scripts/extract-release-notes.js`](../../scripts/extract-release-notes.js#L109) inject resolved version metadata ephemerally into `dist/` and `RELEASE_NOTES.md` via strict `JSON.parse()` extraction and callback replacers. [`scripts/release.js`](../../scripts/release.js#L1) orchestrates doc-only skip gating ([`shouldCutRelease()`](../../scripts/release.js#L268)), pre-release unit test gates, build-before-tag verification, and tag-only pushes (`refs/tags/<tag>`, zero bot commits to `main`), chained from [`.github/workflows/release.yml`](../../.github/workflows/release.yml#L1) (with Branch B `manual_release` tag resolution before `Build Production Assets`) into [`.github/workflows/deploy.yml`](../../.github/workflows/deploy.yml#L1) (`fetch-depth: 0`, `release_tag` stamping, and `build` -> `deploy` job split).
    *   **Persistent Footer Release Badge**: Created an interactive `#footer-release-badge` in [`index.html`](../../index.html#L976) and [`src/style.css`](../../src/style.css#L1745) featuring a live update indicator and version pill.
    *   **Release Notes Modal View**: Implemented [`src/release_notes.ts`](../../src/release_notes.ts#L1) rendering `#releaseNotesModal` with categorized colorblind-safe badges (`[FEAT]`, `[FIX]`, `[DOCS]`, `[TEST]`, `[PERF]`), commit SHA links to GitHub, author attributions, and keyboard accessibility.
    *   **Developer & Multi-Agent Contributor Guidelines**: Authored [`CONTRIBUTING.md`](../../CONTRIBUTING.md#L1) and canonical [`AGENTS.md`](../../AGENTS.md#L1) (pointed to by [`GEMINI.md`](../../GEMINI.md#L1), [`CLAUDE.md`](../../CLAUDE.md#L1), and [`.github/copilot-instructions.md`](../../.github/copilot-instructions.md#L1)) standardizing bug reproduction from diagnostic payloads, Red-Green regression testing, pure reducer rules, and release execution.

10. **Umpire God Mode (`src/god_mode.ts` & `APPLY_GOD_MODE`), Synthetic Over Reconciliation & 4-Layer Spectator Lockout**:
    *   **Pure State Override Reducer**: Implemented [`APPLY_GOD_MODE`](../../src/reducer.ts#L468), [`validateGodModePayload()`](../../src/reducer.ts#L971), and [`buildGodModeDraftFromState()`](../../src/reducer.ts#L1158) supporting lossless zero-edit round-trips, partial stat overrides, mid-match sync from `SETUP`, all-phase transitions, duplicate-free innings archive/unarchive, and synthetic delivery reconciliation ([`parseSyntheticDeliveryToken()`](../../src/rules.ts#L151)) that never awards false Clause 17 maidens or false Clause 12/13 breaches.
    *   **Modular UI & Live-Sync Bootstrap**: Authored [`src/god_mode.ts`](../../src/god_mode.ts#L1) ([`openGodModeModal()`](../../src/god_mode.ts#L272), [`applyGodModeModal()`](../../src/god_mode.ts#L308)) with strict pre-clamping validation, `[ERROR]` colorblind-safe feedback (`#D55E00`), `48px` touch targets, outgoing-player stat carry-over prevention, over-break/post-wicket slot preservation, automatic `UMPIRE` live-session initialization when jumping out of `SETUP`, immediate non-debounced sync flushing, and automatic 3D card unflipping when reopening `MATCH_OVER`.
    *   **4-Layer Spectator Security Lockout**: Enforced across CSS (`.spectator-locked #god-mode-btn, .spectator-locked #godModeModal`), runtime DOM synchronization ([`syncGodModeVisibility()`](../../src/god_mode.ts#L178)), programmatic guards in `openGodModeModal()` / `applyGodModeModal()`, and automatic modal teardown on mid-edit umpire takeover demotion ([`demoteUmpireToSpectator()`](../../src/sync.ts#L385)).
    *   **Automated Regression Coverage**: Verified by Tests 105–113 in [`test/test_cases.ts`](../../test/test_cases.ts#L5640) and [`test/test_cases.ts`](../../test/test_cases.ts#L6506).

11. **Push-to-Talk Umpire Voice Scoring (`src/voice_parser.ts` & `src/voice_controller.ts`)**:
    *   **Zero-DOM Deterministic Parser**: Implemented [`src/voice_parser.ts`](../../src/voice_parser.ts#L1) ([`parseVoiceUtterance()`](../../src/voice_parser.ts#L1902), [`interpretVoiceAlternatives()`](../../src/voice_parser.ts#L3332), [`resolveVoiceFollowUpUtterance()`](../../src/voice_parser.ts#L2034), [`resolveVoiceFollowUpSelection()`](../../src/voice_parser.ts#L2779), [`evaluatePostDeliveryFollowUp()`](../../src/voice_parser.ts#L3399)) supporting runs, dots, wides, no-balls, byes, leg-byes, standard dismissals, run-outs, and batter/bowler selection with zero paid external services or `GameState` schema changes.
    *   **Push-to-Talk Controller & Inline Accessibility**: Authored [`src/voice_controller.ts`](../../src/voice_controller.ts#L1) driving [`#voice-scoring-panel`](../../index.html#L298) above [`#controls-section`](../../index.html#L317) with `48px` touch targets, colorblind-safe status badges, `prefers-reduced-motion` support, [`buildStateFingerprint()`](../../src/voice_parser.ts#L535) stale follow-up invalidation, `captureSessionId` race protection, and 4-layer spectator lockout integrated with [`initUI()`](../../src/ui.ts#L163), [`checkControlsState()`](../../src/ui.ts#L1404), [`resetMatch()`](../../src/ui.ts#L1928), and `onUmpireDemoted` ([`src/ui.ts#L202`](../../src/ui.ts#L202)).
    *   **Automated Regression Coverage**: Verified by Tests `114–119` in [`test/voice_test_cases.ts`](../../test/voice_test_cases.ts#L345).

---

## 9. Future Architectural Roadmap

To transition this project from a prototype implementation to a professional, industry-standard codebase, we have planned the following structural improvements:

1.  **Reactive Rendering (UI Architecture)**:
    *   Currently, the UI is updated manually by traversing the DOM tree in `updateUI()`.
    *   **Goal**: Implement a lightweight reactive framework (such as Preact, Lit, or Signals) that automatically compiles the view in response to state transitions, eliminating manual DOM lookups.

2.  **Remote Storage Sync (Cloud Persistence)** - *Status: [IMPLEMENTED] (Production Ready)*:
    *   Zero-cost live streaming and remote 1-year state persistence implemented via [`src/sync.ts`](../../src/sync.ts#L1), [`docs/architecture/LIVE_SYNC_DESIGN.md`](LIVE_SYNC_DESIGN.md#L1), and [`docs/deployment/DEPLOYMENT_AND_BACKEND_SETUP.md`](../deployment/DEPLOYMENT_AND_BACKEND_SETUP.md#L1).

---

## 10. TypeScript Types & Build Toolchain

### 1. Build Pipeline (Vite)
Vite is used to orchestrate development and production bundling. During local development (`npm run dev`), Vite hosts a hot-reloading development server that compiles TypeScript on-the-fly. For deployment (`npm run build`), Vite runs `tsc` for type-checking and compiles/bundles the code into the `dist/` folder while [`releaseMetadataPlugin()`](../../vite.config.js#L8) and [`scripts/build-sw.js`](../../scripts/build-sw.js#L37) ephemerally inject tag-derived release metadata via [`scripts/release-metadata.js`](../../scripts/release-metadata.js#L345) without modifying tracked source files.

### 2. Main Data Interfaces (`src/types.ts`)
The application state and action tree are governed by strict contracts:
- `BatsmanStats`: Tracks runs, balls faced, boundaries (`fours`, `sixes`), and active striker flag.
- `BowlerStats`: Tracks runs, balls bowled, wickets, maidens (`maidens`), wides, and noballs.
- `FallOfWicket`: Records chronological dismissal entries (`wicket`, `score`, `batsman`, `overs`).
- `LiveInnings`: Holds score, wickets, balls, extras, batsmen/bowler records, Fall of Wickets, over log, and completed overs.
- `GameState`: Houses settings, current innings, team profiles, and historical states.
- `GodModeState` ([`src/types.ts`](../../src/types.ts#L170)): Partial override contract for rules, rosters, match phase, innings, target, archived first-innings summary, active batters, striker slot, bowlers, and extras.
- `Action` ([`src/types.ts`](../../src/types.ts#L122)): Discriminated union of dispatchable store actions (including `ADD_RUNS`, `ADD_WICKET`, `FINALIZE_DELIVERY`, `FORCE_END_INNINGS`, `APPLY_GOD_MODE` at [`src/types.ts`](../../src/types.ts#L135), and `UNDO`).

---

## 11. ICC Men's One Day International Playing Conditions Compliance Standard

The state machine, scoring reducer ([`src/reducer.ts`](../../src/reducer.ts#L1)), domain models ([`src/types.ts`](../../src/types.ts#L1)), and v2 event projection engine ([`src/v2/stats.ts`](../../src/v2/stats.ts#L1)) are formally governed by the **ICC Men's One Day International Playing Conditions** (Effective 1 August 2019, from *ICC Playing Handbook Section 04*).

### Governing Rulebook Reference
- **Local PDF Reference**: [`docs/rules/icc_mens_odi_playing_conditions.pdf`](../rules/icc_mens_odi_playing_conditions.pdf)
- **Detailed Compliance Overview**: [`docs/rules/README.md`](../rules/README.md#L1)

### Key Statutory Standards Enforced
1. **Match Duration & Overs (Clause 12 & 13)**: Standard 50 overs per innings. Max quota per bowler is 1/5th (20%) of the innings overs (e.g., 10 overs in a 50-over innings, 2 overs in an 8-over match). No consecutive overs by the same bowler.
2. **The Over & Maidens (Clause 17)**: 6 legal deliveries constitute an over. A maiden over is credited when 0 runs are conceded off the bowler (byes and leg byes do not spoil a maiden). Strike rotates automatically upon completion of the over.
3. **Scoring & Strike Rotation (Clause 18 & 19)**: Odd completed physical runs (1, 3, 5) swap striker and non-striker. Boundary 4s and 6s accrue directly to the striker and team score.
4. **No Balls (Clause 21)**: 1 penalty run charged against the bowler; delivery is not counted towards over legal balls; counts as a ball faced for the batsman. Free Hits (Clause 21.19) are **not implemented** — the app does not track free-hit state, so the scorer must apply the dismissal restriction manually.
5. **Wides & Extras (Clause 22 & 23)**: Wides incur a 1-run penalty charged to bowler and must be re-bowled. Byes and Leg Byes count as legal deliveries for both bowler and batsman but do not penalize bowler conceded runs (MCC Law 21.18 separation).
6. **Dismissals (Clauses 31–39)**: The v2 projection engine models the full set of dismissal kinds ([`DismissalKind`](../../src/v2/types.ts#L12)) and withholds bowler credit for those not credited to the bowler. The manual v1 keypad distinguishes only a generic wicket from a Run Out (with explicit striker vs non-striker attribution and completed runs) without prompting for the specific mode of dismissal. Push-to-Talk Voice Scoring ([`VoiceStandardDismissalKind`](../../src/voice_parser.ts#L4), [`parseVoiceUtterance()`](../../src/voice_parser.ts#L1902)) recognizes and prompts for specific standard dismissal kinds (`bowled`, `caught`, `lbw`, `stumped`, `hitwicket`) before dispatching [`ADD_WICKET`](../../src/reducer.ts#L153), while v1 `GameState` / `overLog` continues storing generic `'W'` for standard dismissals vs `'runout'`.
7. **Match Conclusion & Tie Resolution (Clause 16)**: Win by runs/wickets and second innings target tracking. A tie is reported as a tie; **Super Over provisions, Duckworth-Lewis-Stern and reserve days are not implemented.**

### Clauses Deliberately Not Implemented

Free Hits (21.19), Powerplays and fielding restrictions (28 / Appendix C), substitutes and
concussion replacements (1), Super Over, DLS, and Net Run Rate. The per-clause status matrix in
[`docs/rules/README.md`](../rules/README.md#L17)
is the authoritative record of coverage.

---

## 12. Final Scorecard Visual Analytics & Match Conclusion Integration

To deliver a comprehensive broadcast-style post-match summary, the final scorecard view rendered by [`generateSummaryView()`](../../src/ui.ts#L757) integrates the v2 statistical projection and SVG visualization engines directly into `#innings-summaries`:

1. **State Projection & Batting-First Resolution**:
   - [`getProjectionsFromGameState()`](../../src/v2/bridge.ts#L266) deterministically reconstructs [`DeliveryEvent`](../../src/v2/types.ts#L33) event streams for both innings.
   - Accurately resolves `t1BattedFirst` when both teams hold archived innings upon match conclusion ([`src/v2/bridge.ts#L284-L295`](../../src/v2/bridge.ts#L284-L295)) by referencing `match.currentBattingTeam` relative to `match.currentInnings`.

2. **Match Conclusion & Result Banner**:
   - Renders a prominent victory banner (`.scorecard-match-result-banner` in [`src/ui.ts#L768`](../../src/ui.ts#L768) and [`src/style.css#L2160`](../../src/style.css#L2160)) atop the scorecard whenever `match.matchOver` or `phase === 'MATCH_OVER'`.
   - Adheres to colorblind accessibility standards using primary high-contrast styling and explicit textual win outcomes.

3. **Match Trajectory Worm Chart**:
   - Embeds a comparative multi-innings Worm Chart SVG (`.scorecard-worm-section` in [`src/ui.ts#L777`](../../src/ui.ts#L777)) generated by [`renderWormChartSVG()`](../../src/v2/charts.ts#L23).
   - Plots cumulative scoring curves with Paul Tol colorblind-safe palettes (Innings 1 Blue `#0072B2` solid vs Innings 2 Orange `#D55E00` dashed) and Fall-of-Wicket pinpoints.

4. **Innings Telemetry & Run-Rate Metrics**:
   - Displays a responsive metric grid (`.scorecard-telemetry-grid` in [`src/ui.ts#L809`](../../src/ui.ts#L809) and [`src/style.css#L2213`](../../src/style.css#L2213)) for each innings:
     - **Run Rate**: Calculated run rate per 6 legal balls.
     - **Boundaries**: Total 4s and 6s counts alongside cumulative boundary run contribution.
     - **Extras**: Total extras conceded across wides, no-balls, byes, and leg-byes.

5. **Innings Visual Analytics (Manhattan & Partnerships)**:
   - **Over-by-Over Progression (Manhattan)**: Zero-dependency SVG bar chart rendered via [`renderManhattanChartSVG()`](../../src/v2/charts.ts#L124), color-coded by run brackets with wicket markers.
   - **Batting Partnerships**: Horizontal stacked bar chart rendered via [`renderPartnershipChartSVG()`](../../src/v2/charts.ts#L252), visualizing run shares per wicket pair with player labels and ball counts.
