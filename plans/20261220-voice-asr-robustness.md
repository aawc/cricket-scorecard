# Push-to-Talk Voice Scoring ASR Robustness Implementation Plan

> **For agentic workers:** Execute this plan sequentially by phase using strict Red-Green-Refactor Test-Driven Development. Each phase is a self-contained atomic unit that compiles cleanly and passes the entire unit test suite on its own.

**Goal:** Eliminate the four verified production failure modes affecting spoken `"dot"`, `"wide"` (`"white ball"`), `"no ball"` (`"noble"`), `"byes"`, and `"for bye"` voice-scoring utterances without breaking player-name matching, attribution stripping, fail-closed multi-intent safety, or 4-layer spectator lockout.

**Architecture:** Harden deterministic parsing inside [`src/voice_parser.ts`](../src/voice_parser.ts#L1) by separating delivery-scoped ASR normalization and pre-punctuation dictation handling from canonical player-name matching, decoupling core delivery parsing from low-confidence wrapping so N-best alternatives resolve cleanly when unambiguous, and hardening Web Speech lifecycle and follow-up DOM stability inside [`src/voice_controller.ts`](../src/voice_controller.ts#L1). Synchronize [`docs/guides/VOICE_SCORING.md`](../docs/guides/VOICE_SCORING.md#L1), [`AGENTS.md`](../AGENTS.md#L1), and [`docs/DIRECTORY_STRUCTURE.md`](../docs/DIRECTORY_STRUCTURE.md#L1) in the final phase.

**Baseline Anchor Convention:** Inline `#L<line>` anchors inside the task specifications below reference the pre-Phase-1 baseline (`v2026.12.001`). Current post-implementation line anchors are maintained across [`AGENTS.md`](../AGENTS.md#L1), [`SECURITY.md`](../SECURITY.md#L1), [`CONTRIBUTING.md`](../CONTRIBUTING.md#L1), and `docs/`.

---

## Pre-Flight Check / Workspace Verification

1. **VCS Status**: Inspect `git status --short` before starting Phase 1. Note that `.agents/` is untracked locally; do not revert or delete any pre-existing untracked or modified user files.
2. **Branch & Target Baseline**: Verify `HEAD` is on `main` (`v2026.12.001`) with clean `src/`, `test/`, and `docs/`.
3. **Runtime Toolchain**: This host provides `/usr/bin/node` (`v22.22.2`), `/usr/bin/corepack`, and `./node_modules/.bin/*` without standalone `npm` in `/usr/bin`. Verified commands:
   - Type check: `./node_modules/.bin/tsc --noEmit`
   - Unit test suite: `node --loader ts-node/esm test/test.ts`
   - Full production build and service worker precache injection: `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js`
   - Release dry-run preview: `node scripts/release.js --dry-run`

## Global Constraints

- **Zero External Services or Runtime Dependencies**: Maintain zero runtime dependencies in [`package.json`](../package.json#L1), zero DOM/window references in [`src/voice_parser.ts`](../src/voice_parser.ts#L1), and zero network/API-key patterns so Test 119 static audits remain `[PASS]`.
- **No Unrelated Schema Changes**: Do not modify `GameState`, `Action`, or [`reducer()`](../src/reducer.ts#L17).
- **Colorblind Accessibility & Touch Targets**: Preserve bracketed status badges (`[MIC READY]`, `[LISTENING]`, `⏳ [PROCESSING]`, `[FOLLOW-UP]`, `[APPLIED]`, `[ERROR]`, `[VOICE UNAVAILABLE]`) and `48px` minimum touch targets.
- **Security & Privacy**: Never log or embed live-sync write keys anywhere in source, tests, or documentation.
- **Atomic Phase Gates**: Run `./node_modules/.bin/tsc --noEmit`, `node --loader ts-node/esm test/test.ts`, and `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js` at the end of every phase before advancing.
- **Code-Only Version Bump Policy**: Per [`AGENTS.md`](../AGENTS.md#L73), perform version bumps only after functional code phases complete (via `npm run release` / `node scripts/release.js` or user confirmation), never for documentation-only commits.

## Review Focus

1. **Player-Name & Attribution Collisions**: Active batters/bowlers literally named `"White"`, `"Noble"`, `"Cot"`, `"Bold"`, `"Buy"`, or `"Won"`, and dismissal attribution phrases (`"caught by Bumrah"`, `"bowled by Shami"`, `"run out by Jadeja"`) must never be rewritten by ASR homophone rules (pinned by Phase 1 Task 1.1 & Task 1.2 `[FAIL]` -> `[PASS]` tests).
2. **Negation, Range & Out-of-Scope Rejections**: `"not out"`, `"not bold"`, `"no bowled"`, `"dropped cot"`, `"dead ball"`, `"free hit"`, `"not ball"`, `"wide for 2"`, `"bye for 2"`, `"1 to 2"`, and `"leg bye"` when `enableLegByes: false` must never auto-score or trigger `"Multiple run counts detected"` (pinned by Phase 1 Task 1.1 & Task 1.2 `[FAIL]` -> `[PASS]` tests).
3. **Multi-Intent Fail-Closed Safety**: Rank-2+ alternatives containing two or more distinct recognized intents (for example `alt[1]="wicket"`, `alt[2]="four"`, or `alt[1]="two"`, `alt[2]="four"` during `EXTRA_RUNS_COUNT`) must fail closed to `CLARIFY_UNMAPPED` or keep the active follow-up intact (pinned by Phase 2 Task 2.1 & Task 2.2 `[FAIL]` -> `[PASS]` tests).
4. **Aborted Capture vs. Natural End**: `onend` interim recovery must trigger only when recognition ends without a final result and without an explicit abort or prior error; `abortVoiceCapture()`, spectator demotion, phase change, and `onerror` must clear `lastSessionInterim` and prevent stale recovery (pinned by Phase 3 Task 3.1 `[FAIL]` -> `[PASS]` tests).
5. **Follow-Up DOM Identity & Spectator Lockout**: Live-sync status notifications (`SYNCING`/`SYNCED`) calling `syncVoiceScoringVisibility()` must preserve follow-up button DOM node identity while active, yet immediate clearing and hiding must still occur on `SPECTATOR` demotion or state fingerprint change (pinned by Phase 3 Task 3.3 `[FAIL]` -> `[PASS]` tests).

---

## Phase 1: Delivery-Scoped Player-Safe ASR Normalization, Dictation Period, Bare `"wides"`, & `"for bye"` Fix

**Phase Goal:** Fix spoken `"dot"`, `"wide"` (`"white ball"`, bare `"wides"`), `"no ball"` (`"noble"`), `"byes"` (`"buys"`, `"for bye"`), `"leg byes"`, wicket homophones, and single-number homophones (`"won"`, `"to"`/`"too"`, `"for"`/`"fore"`) purely inside delivery parsing without mutating [`normalizeTranscript()`](../src/voice_parser.ts#L643).

### Task 1.1: Pre-Punctuation Dictation Period, Bare `"wides"`, & Two-Pass Player-Guarded ASR Normalization (To be executed by Implementer)

**Files:**
- Modify: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/src/voice_parser.ts`
- Test: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/test/voice_test_cases.ts`

**Interfaces:**
- Consumes:
  - [`normalizeTranscript(raw: string): string`](../src/voice_parser.ts#L643) (must remain strictly canonical for [`matchPlayerName()`](../src/voice_parser.ts#L671) and [`getBatterNameVariants()`](../src/voice_parser.ts#L447))
  - [`stripLeadingFillers(normalized: string): string`](../src/voice_parser.ts#L279)
  - [`extractAllNumbers(text: string): number[]`](../src/voice_parser.ts#L299)
  - [`parseWideDelivery(work: string, transcript: string, ctx: VoiceMatchContext): VoiceParseOutcome`](../src/voice_parser.ts#L895)
  - [`parseDeliveryCore(transcript: string, state: GameState, ctx: VoiceMatchContext): VoiceParseOutcome`](../src/voice_parser.ts#L1613)
- Produces:
  - `preprocessDeliveryDictation(raw: string): string` (internal helper in `src/voice_parser.ts`, invoked before `normalizeTranscript()` inside `parseDeliveryCore()`)
  - `buildGuardedPlayerTokens(ctx: VoiceMatchContext): Set<string>` (internal helper collecting normalized word tokens from `ctx.striker`, `ctx.nonStriker`, `ctx.bowler`, `ctx.eligibleBatters`, and `ctx.selectableBowlers`)
  - `normalizeDeliveryAsrTranscript(cleaned: string, ctx: VoiceMatchContext): string` (internal helper, exported if useful for direct unit verification or verified via `parseVoiceUtterance()`)

**Invariants & Algorithmic Rules:**
1. **`preprocessDeliveryDictation(raw: string): string`**:
   - Converts standalone dictation period `.` to `dot` only when `.` is bounded by start/whitespace on the left and whitespace/end on the right (specifically handling `^\s*\.\s*$`, `(^|\s)\.(?=\s+ball\b)`, and `(^|\s)\.(?=\s|$)`).
   - Must preserve sentence-final punctuation (`"four."`, `"wide."`, `"no ball."`), initialisms (`"c.&b."`, `"c. & b."`, `"l.b.w."`), and decimals (`"3.5"`).
2. **`parseWideDelivery()` bare plural support (`src/voice_parser.ts#L899`)**:
   - Extend `bareWideRe` to match `wides` alongside `wide`:
     `/^(?:wides?|wide\s+ball|(?:1|one|single)\s+wide(?:\s+ball)?|wide(?:\s+ball)?\s+(?:(?:plus|and|with)\s+)?(?:0|zero|nil|none|naught|nought|dot(?:\s+ball)?|no\s+runs?))$/`
   - Bare `"wides"` (and `"whites"` normalized to `"wides"`) dispatches `FINALIZE_DELIVERY` (`{ type: 'wide', extraRuns: 0, accrueTo: 'byes' }`), while numbered `"2 wides"`–`"7 wides"` continue to route through `pluralTotalMatch` ([`src/voice_parser.ts#L971`](../src/voice_parser.ts#L971)).
3. **Two-Pass `normalizeDeliveryAsrTranscript(cleaned: string, ctx: VoiceMatchContext): string`**:
   - Run on `cleaned` inside `parseDeliveryCore()` after `NEGATION_NOT_OUT_RE` / `NEGATIVE_WORD_RE` / `UNCERTAINTY_RE` checks (or right before `NEGATION_NOT_OUT_RE` since `"not out"` is untouched).
   - **Pass 1 (Structural & Cricket-Specific ASR Mishearings, Player-Token Guarded for Ambiguous Surnames)**:
     - **Wide**: `\bwhite\s+balls?\b` -> `wide ball`; `\bwideballs?\b` -> `wide ball`; `\b(?:wide|white)\s+bowls?\b` -> `wide ball`; `\bwild\s+balls?\b` -> `wide ball`; player-guarded (`!guarded.has('white') && !guarded.has('whites')`) `\bwhite\b` -> `wide` and `\bwhites\b` -> `wides`.
     - **No-ball**: `\bknow\s+balls?\b`, `\bknowballs?\b`, `\bno\s+bowls?\b`, `\bnobowls?\b`, `\bknow\s+bowls?\b`, `\bno\s+bulls?\b` -> `no ball`; player-guarded (`!guarded.has('nobel')`) `\bnobel\b` -> `no ball`; player-guarded (`!guarded.has('noble') && !guarded.has('nobles')`) `\bnobles?\b` -> `no ball`. Never map `no bowled` to `no ball`.
     - **Dot**: `\bdotballs?\b`, `\bdot\s+bowls?\b` -> `dot ball`; `\bdots\b` -> `dot`; `\b(?:dart|dote|dott)\s+(?:ball|bowl)\b` -> `dot ball`; player-guarded single-word `\b(?:dart|dote|dott)\b` -> `dot`; `\b(?:dark|dog|dock|doc|doubt|got|thought|god)\s+balls?\b` -> `dot ball`. Never map bare `not`, `got`, `thought`, `dark`, `dog`, `not ball`, or `dead ball`.
     - **Byes & Leg Byes (Attribution-Guarded)**: `\bleg\s+(?:buys|bias|bytes|bays)\b` -> `leg byes`; `\bleg\s+(?:buy|by|bi|byte)\b` -> `leg bye`; player-guarded `\b(?:buys|bias|bytes)\b` -> `byes`; player-guarded `\b(?:buy|byte)\b` -> `bye`. For `\b(?:by|bi)\b` -> `bye`: convert only in delivery slots where `by`/`bi` is NOT acting as dismissal/fielder attribution (specifically when no dismissal keyword exists in the phrase, OR when immediately preceded by a numeric count/`for`/`wide`/`no ball`/`plus`/`and`/`with` and not immediately preceded by `caught`/`catch`/`bowled`/`stumped`/`stumping`/`out`/`run out`/`dismissed`/`wicket`/`court`/`cot`/`bold`/`bald`/`stump`). Verify `"caught by Bumrah"`, `"bowled by Shami"`, `"stumped by Dhoni"`, and `"run out by Jadeja"` remain completely untouched.
     - **Wickets & Run-Outs**: `\bran\s+outs?\b` -> `run out`; player-guarded `\b(?:wickets|wicked)\b` -> `wicket`; player-guarded `\bstumps?\b` -> `stumped`; player-guarded `\b(?:bold|bald)\b` -> `bowled`; `\bcourt\s+(behind|and\s+bowled|and\s+bold|out|by)\b` -> `caught $1` (convert `bold` -> `bowled` after or handle both `and bowled` / `and bold`); player-guarded `\bcot\b` -> `caught`. All `DISMISSAL_NEGATION_RE` checks in [`parseStandardWicketDelivery()`](../src/voice_parser.ts#L1432) remain active so `"not bold"` and `"dropped cot"` resolve to `CLARIFY_UNMAPPED`.
     - **Run Plurals**: `\bfours\b` -> `4`, `\bsixes\b` -> `6`, `\bsingles\b` -> `1`, `\bdoubles\b` -> `2`, `\btriples\b` -> `3`. Never map `"free hit"`.
   - **Pass 2 (No-Other-Number & Positional Homophones: `won`, `to`, `too`, `for`, `fore`)**:
     - Evaluate `const hasExistingNumber = extractAllNumbers(pass1).length > 0;` on the Pass 1 result.
     - When `!hasExistingNumber`:
       - `won` (when `!guarded.has('won')`): rewrite `won` to `1` only in safe delivery positions (`^won(?:\s+runs?)?$`, `(?:^|\s)won\s+(?=(?:leg\s+)?(?:byes?|lbs?|wides?)\b)`, `^(?:wide(?:\s+ball)?|no\s*balls?)(?:\s+(?:plus|and|with))?\s+won\b`, `^(?:bye|leg\s*bye|lb)\s+for\s+won$`, `(?:run\s*out.*)\bwon\b`).
       - `for` / `fore` (when `!guarded.has('for') && !guarded.has('fore')`): rewrite `for`/`fore` to `4` only in safe numeric slots:
         - `^(?:for|fore)(?:\s+runs?)?$` -> `4` / `4 runs`
         - `(?:^|\s)(?:for|fore)\s+(?=(?:leg\s*)?(?:byes?|lbs?)\b)` -> `$14 ` (fixes `"for bye"`, `"for byes"`, `"for leg bye"`, `"for leg byes"`, `"wide for bye"`, `"no ball for bye"`)
         - `^(?:wide(?:\s+ball)?|no\s*balls?)(?:\s+(?:plus|and|with))?\s+(?:for|fore)(?:\s+(runs?|byes?|leg\s*byes?|lbs?|off\s+the\s+bat|bat|batter|batsman))?$` -> `4`
         - `^(?:bye|byes|leg\s*byes?|lbs?)\s+for\s+(?:for|fore)$` -> trailing `4`
         - Because `!hasExistingNumber` is checked first, `"bye for 2"`, `"byes for 2"`, `"leg bye for 2"`, `"wide for 2"`, `"no ball for 4"`, and `"hit for 4"` are never touched.
       - `to` / `too` (when `!guarded.has('to') && !guarded.has('too')`): rewrite `to`/`too` to `2` only in safe numeric slots:
         - `^(?:to|too)(?:\s+runs?)?$` -> `2` / `2 runs`
         - `(?:^|\s)(?:to|too)\s+(?=(?:leg\s*)?(?:byes?|lbs?|wides?)\b)` -> `$12 `
         - `^(?:wide(?:\s+ball)?|no\s*balls?)(?:\s+(?:plus|and|with))?\s+(?:to|too)(?:\s+(runs?|byes?|leg\s*byes?|lbs?|off\s+the\s+bat|bat|batter|batsman))?$` -> `2`
         - `^(?:bye|byes|leg\s*byes?|lbs?)\s+for\s+(?:to|too)$` -> trailing `2`
         - Because `to` is only rewritten in those positional slots and `!hasExistingNumber` holds, `"caught to slip"`, `"hit to cover"`, and `"1 to 2"` are never corrupted.

**Steps:**
- [x] **Audit**: Inspect [`parseDeliveryCore()`](../src/voice_parser.ts#L1613), [`parseWideDelivery()`](../src/voice_parser.ts#L895), [`parseByeDelivery()`](../src/voice_parser.ts#L1534), [`parseLegByeDelivery()`](../src/voice_parser.ts#L1478), and `Test 114` / `Test 115` in [`test/voice_test_cases.ts`](../test/voice_test_cases.ts#L347).
- [x] **RED**: Add failing tests in `Test 114` and `Test 115` inside `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/test/voice_test_cases.ts` covering:
  - Dictation period: `"."`, `". ball"`, `"four."` -> `4 runs` (not `4 dot`), `"wide."` -> `Wide (1 run)`
  - Wide homophones & bare plural: `"white ball"`, `"wideball"`, `"wide bowl"`, `"white bowl"`, `"wild ball"`, `"wides"`, `"whites"`, `"2 white balls"` -> `2 wides` (`extraRuns: 1`), `"white 2"` -> `DISAMBIGUATE_WIDE`
  - No-ball homophones: `"noble"`, `"nobel"`, `"know ball"`, `"knowball"`, `"no bowl"`, `"nobowl"`, `"know bowl"`, `"no bull"`, `"noble 4 off the bat"` -> `No-ball + 4 off the bat`
  - Dot homophones: `"dotball"`, `"dot bowl"`, `"dots"`, `"dart"`, `"dart ball"`, `"dote ball"`, `"dott"`, `"dark ball"`, `"dog ball"`, `"dock ball"`, `"doc ball"`, `"doubt ball"`, `"got ball"`, `"thought ball"`, `"god ball"`
  - Bye & leg-bye homophones + `"for bye"` fix: `"buys"` -> `EXTRA_RUNS_COUNT(bye)`, `"bias"` -> `EXTRA_RUNS_COUNT(bye)`, `"bytes"` -> `EXTRA_RUNS_COUNT(bye)`, `"buy"` -> `1 bye`, `"for bye"` -> `4 byes`, `"for byes"` -> `4 byes`, `"for leg bye"` -> `4 leg byes`, `"for leg byes"` -> `4 leg byes`, `"bye for 2"` -> `2 byes`, `"byes for 2"` -> `2 byes`, `"2 bye"` -> `2 byes`, `"leg buys"` -> `EXTRA_RUNS_COUNT(legbye)`, `"leg buy"` -> `1 leg bye`, `"leg by"` -> `1 leg bye`, `"2 bi"` -> `2 byes`
  - Wicket & run plural homophones: `"ran out"` -> `RUN_OUT_DETAILS`, `"wickets"` -> `WICKET_DISMISSAL_TYPE`, `"wicked"` -> `WICKET_DISMISSAL_TYPE`, `"stump"` -> `Stumped`, `"bold"` -> `Bowled`, `"bald"` -> `Bowled`, `"cot"` -> `Caught`, `"court behind"` -> `Caught`, `"court and bold"` -> `Caught`, `"fours"` -> `4 runs`, `"sixes"` -> `6 runs`, `"singles"` -> `1 run`, `"doubles"` -> `2 runs`, `"triples"` -> `3 runs`
  - Positional / no-other-number homophones: `"won"` -> `1 run`, `"to"` -> `2 runs`, `"too"` -> `2 runs`, `"to byes"` -> `2 byes`, `"wide to"` -> `DISAMBIGUATE_WIDE(2)`, `"no ball for"` -> `NOBALL_ACCRUAL(4)`, `"wide for 2"` -> `DISAMBIGUATE_WIDE(2)` (not `Multiple run counts`), `"no ball for 4"` -> `NOBALL_ACCRUAL(4)`, `"hit for 4"` -> `4 runs`
  - Negative / collision guard regressions:
    - Player named `"White"` (non-striker) or `"Noble"` (eligible batter / bowler): `"White run out 1"` dismisses non-striker `"White"` (never parsed as `"wide"`); `matchPlayerName('Noble', ['Noble', 'Shami'])` returns `'Noble'`; in `NEXT_BATTER` / `NEXT_BOWLER`, `"White"` and `"Noble"` select the player without corruption.
    - `"caught by Bumrah"` -> `Caught` (never `"caught bye"`); `"run out by Jadeja"` / `"stumped by Dhoni"` / `"bowled by Shami"` remain attribution-intact.
    - `"not bold"`, `"dropped cot"`, `"no bowled"`, `"dead ball"`, `"free hit"`, `"not ball"`, `"not"`, `"got"`, `"thought"`, `"dark"`, `"dog"`, `"caught to slip"`, `"1 to 2"` -> all return `CLARIFY_UNMAPPED`.
    - `"for leg bye"` with `enableLegByes: false` -> `BLOCKED` (`LEGBYES_DISABLED`).
- [x] Run `node --loader ts-node/esm test/test.ts` and confirm the new tests `[FAIL]` (Red).
- [x] **GREEN**: Implement `preprocessDeliveryDictation`, `buildGuardedPlayerTokens`, `normalizeDeliveryAsrTranscript`, and `bareWideRe` update in `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/src/voice_parser.ts`.
- [x] **Verification**: Run `./node_modules/.bin/tsc --noEmit`, `node --loader ts-node/esm test/test.ts`, and `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js`. Confirm all suites `[PASS]`.

---

## Phase 2: N-Best Alternative Resolution & Follow-Up Multi-Alternative Recovery

**Phase Goal:** Stop discarding valid rank-2+ Web Speech recognition alternatives when `alt[0]` is unmapped or low-confidence, support N-best recovery across active follow-ups (including `EXTRA_RUNS_COUNT`, `NEXT_BATTER`, `NEXT_BOWLER`, `WICKET_DISMISSAL_TYPE`, `NOBALL_ACCRUAL`, `DISAMBIGUATE_WIDE`, `RUN_OUT_DETAILS`, and `CONFIRM_DELIVERY`), and preserve strict fail-closed rejection when `>= 2` distinct intents appear.

### Task 2.1: Decouple Core Parse & Refactor `trySingleDistinctAlternativeApply` -> `trySingleDistinctAlternativeOutcome` (To be executed by Implementer)

**Files:**
- Modify: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/src/voice_parser.ts`
- Test: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/test/voice_test_cases.ts`

**Interfaces:**
- Consumes:
  - [`parseDeliveryCore(transcript: string, state: GameState, ctx: VoiceMatchContext): VoiceParseOutcome`](../src/voice_parser.ts#L1613)
  - [`maybeWrapLowConfidence(outcome: VoiceParseOutcome, ctx: VoiceMatchContext, confidence?: number): VoiceParseOutcome`](../src/voice_parser.ts#L423)
  - [`interpretVoiceAlternatives(alternatives: VoiceAlternative[], state: GameState, activeFollowUp?: VoiceFollowUp | null): VoiceParseOutcome`](../src/voice_parser.ts#L3003)
- Produces:
  - `getOutcomeSemanticKey(outcome: VoiceParseOutcome): string | null` (returns `null` for unmapped `CLARIFY_UNMAPPED`, and a canonical intent key for `APPLY_ACTION`, `CONFIRM_DELIVERY(LOW_CONFIDENCE)` keyed by its underlying `action`, structured follow-ups keyed by kind + semantic payload fields without transient `transcript`/`prompt`, `BLOCKED` keyed by `BLOCKED:${code}`, and `CANCELLED`)
  - `trySingleDistinctAlternativeOutcome(outcomes: VoiceParseOutcome[]): VoiceParseOutcome | null` (replaces `trySingleDistinctAlternativeApply` [`src/voice_parser.ts#L2970`](../src/voice_parser.ts#L2970))

**Invariants & Algorithmic Rules:**
1. Evaluate each non-empty `alternatives[1..n]` through `parseVoiceUtterance(alt.transcript, state, { confidence: alt.confidence })`.
2. Ignore `CLARIFY_UNMAPPED` (`getOutcomeSemanticKey(outcome) === null`).
3. Map all other outcomes into `distinctOutcomes: Map<string, VoiceParseOutcome>`:
   - Both `APPLY_ACTION` and `CONFIRM_DELIVERY(LOW_CONFIDENCE)` share the same semantic key `${JSON.stringify(action)}|${dismissalKind ?? ''}` so `{ transcript: 'dot', confidence: 0.85 }` and `{ transcript: 'dot ball', confidence: 0.40 }` collapse to 1 distinct intent (keeping the `APPLY_ACTION` outcome when any matching alternative had sufficient confidence, or `CONFIRM_DELIVERY(LOW_CONFIDENCE)` when all matching alternatives were low-confidence).
   - Structured follow-ups (`EXTRA_RUNS_COUNT`, `NOBALL_ACCRUAL`, `DISAMBIGUATE_WIDE`, `WICKET_DISMISSAL_TYPE`, `RUN_OUT_DETAILS`, `NEXT_BATTER`, `NEXT_BOWLER`, and non-low-confidence `CONFIRM_DELIVERY`) produce distinct semantic keys based on `kind` and structural payload fields (e.g., `deliveryType`, `extraRuns`, `spokenNumber`, `isStriker`, `accrueTo`, `slot`, `candidates`).
   - `BLOCKED` produces `BLOCKED:${code}` so e.g. `alt[1]="leg bye"` when `enableLegByes: false` surfaces the `LEGBYES_DISABLED` error if no competing intent exists, while still failing closed if `alt[2]="four"` also appears.
4. Return the single entry if `distinctOutcomes.size === 1`; otherwise return `null` (preserving `Test 115` `altFollowUpBlocksLower` where `alt[1]="wicket"` and `alt[2]="four"` yield `distinctOutcomes.size === 2` -> `CLARIFY_UNMAPPED`).

**Steps:**
- [x] **Audit**: Review [`trySingleDistinctAlternativeApply()`](../src/voice_parser.ts#L2970) and [`Test 115` section 9](../test/voice_test_cases.ts#L1203).
- [x] **RED**: Add failing tests in `Test 115` inside `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/test/voice_test_cases.ts`:
  - `[{ transcript: 'unmapped blah', confidence: 0.9 }, { transcript: 'dot', confidence: 0.40 }]` -> `CONFIRM_DELIVERY(LOW_CONFIDENCE)` holding `ADD_RUNS(0)` (instead of `CLARIFY_UNMAPPED`)
  - `[{ transcript: 'unmapped blah', confidence: 0.9 }, { transcript: 'byes', confidence: 0.85 }]` -> `EXTRA_RUNS_COUNT(deliveryType: 'bye')` (instead of `CLARIFY_UNMAPPED`)
  - `[{ transcript: 'unmapped blah', confidence: 0.9 }, { transcript: 'no ball 4', confidence: 0.85 }]` -> `NOBALL_ACCRUAL(extraRuns: 4)`
  - `[{ transcript: 'unmapped blah', confidence: 0.9 }, { transcript: 'dot', confidence: 0.40 }, { transcript: 'dot ball', confidence: 0.80 }]` -> `APPLY_ACTION` (`ADD_RUNS(0)`)
  - Re-verify `[{ transcript: 'garbled blah', confidence: 0.9 }, { transcript: 'wicket', confidence: 0.85 }, { transcript: 'four', confidence: 0.65 }]` still returns `CLARIFY_UNMAPPED` (fail closed).
- [x] Run `node --loader ts-node/esm test/test.ts` and confirm the new tests `[FAIL]` (Red).
- [x] **GREEN**: Implement `getOutcomeSemanticKey()` and `trySingleDistinctAlternativeOutcome()` in `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/src/voice_parser.ts` and wire them into `interpretVoiceAlternatives()`.
- [x] **Verification**: Run `./node_modules/.bin/tsc --noEmit` and `node --loader ts-node/esm test/test.ts` and confirm `[PASS]`.

### Task 2.2: Active Follow-Up Multi-Alternative Recovery & Spoken Homophones in `EXTRA_RUNS_COUNT` / `RUN_OUT_DETAILS` (To be executed by Implementer)

**Files:**
- Modify: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/src/voice_parser.ts`
- Test: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/test/voice_test_cases.ts`

**Interfaces:**
- Consumes:
  - `normalizeDeliveryAsrTranscript(cleaned: string, ctx: VoiceMatchContext): string` (from Task 1.1)
  - `trySingleDistinctAlternativeOutcome(outcomes: VoiceParseOutcome[]): VoiceParseOutcome | null` (from Task 2.1)
  - [`resolveVoiceFollowUpUtterance(followUp: VoiceFollowUp, transcript: string, state: GameState, options?: { confidence?: number }): VoiceParseOutcome`](../src/voice_parser.ts#L1891)
  - [`interpretVoiceAlternatives(alternatives: VoiceAlternative[], state: GameState, activeFollowUp?: VoiceFollowUp | null): VoiceParseOutcome`](../src/voice_parser.ts#L3003)
- Produces:
  - `didFollowUpMakeProgress(activeFollowUp: VoiceFollowUp, resolved: VoiceParseOutcome): boolean` (internal predicate distinguishing an unresolved retry/re-prompt from a genuine resolution or `RUN_OUT_DETAILS` state advance)
  - Updated `EXTRA_RUNS_COUNT` and `RUN_OUT_DETAILS` branches inside `resolveVoiceFollowUpUtterance()` applying delivery/number ASR normalization before `extractAllNumbers()` / `hasDisallowedWords()`

**Invariants & Algorithmic Rules:**
1. Inside `resolveVoiceFollowUpUtterance()`:
   - In `EXTRA_RUNS_COUNT` (`src/voice_parser.ts#L2475`): normalize `cleaned` via `normalizeDeliveryAsrTranscript(cleaned, ctx)` before `extractAllNumbers()` and `hasDisallowedWords(..., NOBALL_ALLOWED_WORDS)` so spoken `"to"`, `"too"`, `"for"`, `"fore"`, `"won"`, `"for byes"`, and `"to byes"` resolve to `2`/`4`/`1` byes/leg-byes.
   - In `RUN_OUT_DETAILS` (`src/voice_parser.ts#L2021`) and `WICKET_DISMISSAL_TYPE` (`src/voice_parser.ts#L1950`) and `DISAMBIGUATE_WIDE` (`src/voice_parser.ts#L2308`) and `NOBALL_ACCRUAL` (`src/voice_parser.ts#L2380`): normalize `cleaned` via `normalizeDeliveryAsrTranscript(cleaned, ctx)` after negation/uncertainty checks so `"bold"` -> `"bowled"`, `"buys"` -> `"byes"`, `"for"`/`"to"`/`"won"` in numeric run-out answers resolve cleanly, while `NEXT_BATTER` / `NEXT_BOWLER` continue to use untouched raw `transcript` with `matchPlayerName()`!
2. Inside `interpretVoiceAlternatives()` when `hasValidFollowUp && activeFollowUp`:
   - If `activeFollowUp.kind === 'CLARIFY_UNMAPPED'` and primary returns `CLARIFY_UNMAPPED`, evaluate `alternatives[1..n]` via `parseVoiceUtterance()`.
   - For any other `activeFollowUp.kind`, if `resolved` made NO progress (`!didFollowUpMakeProgress(activeFollowUp, resolved)`) and `alternatives.length > 1`, evaluate `resolveVoiceFollowUpUtterance(activeFollowUp, alt.transcript, state, { confidence: alt.confidence })` for `i = 1..alternatives.length - 1`, keeping only alternatives where `didFollowUpMakeProgress(activeFollowUp, altOutcome)` is true, and apply `trySingleDistinctAlternativeOutcome()` so:
     - Single distinct resolution (e.g., `EXTRA_RUNS_COUNT` with `[{ transcript: 'uh blur' }, { transcript: 'four', confidence: 0.85 }]` or `NEXT_BATTER` with `[{ transcript: 'gild' }, { transcript: 'Gill', confidence: 0.85 }]`) resolves cleanly.
     - Competing resolutions (e.g., `EXTRA_RUNS_COUNT` with `[{ transcript: 'blur' }, { transcript: 'two' }, { transcript: 'four' }]`, or `NEXT_BATTER` with `[{ transcript: 'blur' }, { transcript: 'Gill' }, { transcript: 'Surya' }]`) fail closed and return `resolved` (keeping the follow-up active without guessing).
     - When `alt[0]` already resolves or advances the follow-up (e.g., `alt[0] = 'striker'` in `RUN_OUT_DETAILS`, or `Test 115` `altNoOverride`), never override `alt[0]`.

**Steps:**
- [x] **Audit**: Inspect [`resolveVoiceFollowUpUtterance()`](../src/voice_parser.ts#L1891) (`EXTRA_RUNS_COUNT`, `RUN_OUT_DETAILS`, `NEXT_BATTER`, `NEXT_BOWLER`) and [`interpretVoiceAlternatives()`](../src/voice_parser.ts#L3024).
- [x] **RED**: Add failing tests in `Test 115` and `Test 116` inside `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/test/voice_test_cases.ts`:
  - `EXTRA_RUNS_COUNT` with `"for"` -> `4 byes`, `"to"` -> `2 byes`, `"won"` -> `1 bye`
  - `EXTRA_RUNS_COUNT` with `[{ transcript: 'blur', confidence: 0.9 }, { transcript: 'three', confidence: 0.85 }]` -> `3 byes`
  - `EXTRA_RUNS_COUNT` fail-closed with `[{ transcript: 'blur', confidence: 0.9 }, { transcript: 'two', confidence: 0.85 }, { transcript: 'four', confidence: 0.8 }]` -> remains `EXTRA_RUNS_COUNT`
  - `NEXT_BATTER` recovery with `[{ transcript: 'gild', confidence: 0.9 }, { transcript: 'Gill', confidence: 0.85 }]` -> `CHANGE_BATSMAN('Gill')`
  - `NEXT_BATTER` fail-closed with `[{ transcript: 'blur', confidence: 0.9 }, { transcript: 'Gill', confidence: 0.85 }, { transcript: 'Surya', confidence: 0.8 }]` -> remains `NEXT_BATTER`
- [x] Run `node --loader ts-node/esm test/test.ts` and confirm the new tests `[FAIL]` (Red).
- [x] **GREEN**: Implement `didFollowUpMakeProgress()`, follow-up normalization in pre-delivery delivery follow-ups (preserving raw player names for `NEXT_BATTER` / `NEXT_BOWLER`), and active-follow-up multi-alternative resolution in `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/src/voice_parser.ts`.
- [x] **Verification**: Run `./node_modules/.bin/tsc --noEmit`, `node --loader ts-node/esm test/test.ts`, and `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js`. Confirm all suites `[PASS]`.

---

## Phase 3: Web Speech Controller Lifecycle Hardening & Live-Sync DOM Stability

**Phase Goal:** Recover unfinalized short-utterance interims on natural `onend` without breaking explicit aborts/errors, aggregate multi-segment `isFinal` results without dropping alternatives, remove mic-open speaker click bleed, increase `maxAlternatives` to `5`, and memoize `renderFollowUpCard()` against live-sync DOM churn.

### Task 3.1: Interim-Only `onend` Recovery & Multi-Segment `isFinal` Aggregation (To be executed by Implementer)

**Files:**
- Modify: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/src/voice_controller.ts`
- Test: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/test/voice_test_cases.ts`

**Interfaces:**
- Consumes:
  - [`abortVoiceCapture(silent?: boolean): void`](../src/voice_controller.ts#L799)
  - [`toggleVoicePushToTalk(): boolean`](../src/voice_controller.ts#L932)
  - [`handleVoiceRecognitionAlternatives(alternatives: VoiceAlternative[]): VoiceExecutionResult`](../src/voice_controller.ts#L1135)
- Produces:
  - Module capture state `lastSessionInterim: string` and `sessionAborted: boolean`
  - `combineFinalRecognitionSegments(segments: SpeechRecognitionResultLike[]): VoiceAlternative[]` (internal helper aggregating multi-segment `isFinal` results and preserving up to 5 N-best alternatives)

**Invariants & Algorithmic Rules:**
1. **Aborted-vs-Natural `onend` Guard**:
   - Initialize `lastSessionInterim = ''` and `sessionAborted = false` when starting a session in `toggleVoicePushToTalk()`.
   - In `abortVoiceCapture()` (`#L799`), `stopActiveCaptureIfRunning()` (`#L156`), `recognition.onerror` (`#L1056`), and synchronous `recognition.start()` failure (`#L1114`), set `sessionAborted = true` and `lastSessionInterim = ''`.
   - In `recognition.onresult`, when non-final `interimText` is received, update `lastSessionInterim = interimText` (alongside `lastTranscript = interimText`). When `finalSegments.length > 0`, set `sessionFinalConsumed = true` and `lastSessionInterim = ''`.
   - In `recognition.onend` (`#L1098`):
     - Snapshot `const pendingInterim = (!sessionFinalConsumed && !sessionAborted) ? lastSessionInterim.trim() : '';`
     - Reset `lastSessionInterim = ''`, call `detachActiveRecognition(false)`.
     - If `pendingInterim` is non-empty, `!isSpectatorSession()`, `(voiceStatus === 'LISTENING' || voiceStatus === 'PROCESSING')`, and `extractVoiceMatchContext(gameState)` is in active play (`PLAYING_INNINGS && !matchOver`), dispatch `handleVoiceRecognitionAlternatives([{ transcript: pendingInterim, confidence: 0.4 }])`.
     - Otherwise, if `voiceStatus === 'LISTENING' || voiceStatus === 'PROCESSING'`, revert cleanly to `activeFollowUp ? 'FOLLOW_UP' : (isVoiceRecognitionSupported() ? 'IDLE' : 'UNSUPPORTED')` and `renderVoiceUI()` (preserving `Test 117` empty-interim `rec2.emitEnd()` -> `IDLE`).
2. **Multi-Segment `isFinal` Aggregation**:
   - Collect all `results[i]` with `res.isFinal` across `0 <= i < results.length` into `finalSegments` (note: `if (sessionId !== captureSessionId || sessionFinalConsumed) return;` prevents duplicate processing).
   - For a single final segment (`finalSegments.length === 1`), preserve exact rank order and confidences of `seg[0..seg.length - 1]`.
   - For multiple final segments (`finalSegments.length > 1`), construct rank `0` by joining trimmed `seg[0].transcript` values with `' '` and taking the minimum positive finite confidence (or `0` if any segment was `0` with no positive confidence, else `undefined`), and build additional combined alternatives up to 5 ranks when any segment supplies secondary alternatives, deduplicating identical transcripts.

**Steps:**
- [x] **Audit**: Inspect `recognition.onresult`, `recognition.onerror`, `recognition.onend`, `abortVoiceCapture()`, and `stopActiveCaptureIfRunning()` in [`src/voice_controller.ts`](../src/voice_controller.ts#L986-L1106) and `Test 117` in [`test/voice_test_cases.ts`](../test/voice_test_cases.ts#L1527-L1741).
- [x] **RED**: Add failing tests in `Test 117` inside `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/test/voice_test_cases.ts`:
  - Interim-only recovery: `emitStart()` -> `emitInterim('dot')` -> `emitEnd()` (with no `emitFinal`) -> routes through `handleVoiceRecognitionAlternatives` with low confidence (`CONFIRM_DELIVERY`, `LOW_CONFIDENCE`, holding `ADD_RUNS(0)`), without mutating score before confirmation.
  - Interim-only recovery for structured follow-up: `emitStart()` -> `emitInterim('byes')` -> `emitEnd()` -> opens `EXTRA_RUNS_COUNT(bye)`.
  - Abort safety: `emitStart()` -> `emitInterim('six')` -> `abortVoiceCapture(true)` (and test `abortVoiceCapture(false)` + cached `onend`) -> zero follow-up, zero score mutation, status stays `IDLE`.
  - Error safety: `emitStart()` -> `emitInterim('four')` -> `emitError('no-speech')` -> `emitEnd()` -> status stays `ERROR`, no recovery of `'four'`.
  - Multi-segment `isFinal`: emit `results = [{ isFinal: true, 0: { transcript: 'no', confidence: 0.9 } }, { isFinal: true, 0: { transcript: 'ball', confidence: 0.85 } }]` -> combines to `'no ball'` and records `No-ball (1 run)` instead of `'ball'`.
- [x] Run `node --loader ts-node/esm test/test.ts` and confirm the new tests `[FAIL]` (Red).
- [x] **GREEN**: Implement `lastSessionInterim`, `sessionAborted`, `combineFinalRecognitionSegments()`, and `onend` recovery in `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/src/voice_controller.ts`.
- [x] **Verification**: Run `./node_modules/.bin/tsc --noEmit` and `node --loader ts-node/esm test/test.ts` and confirm `[PASS]`.

### Task 3.2: Eliminate Mic-Open Speaker Bleed & Increase `maxAlternatives` to `5` (To be executed by Implementer)

**Files:**
- Modify: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/src/voice_controller.ts`
- Test: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/test/voice_test_cases.ts`

**Interfaces:**
- Consumes: [`haptics`](../src/v2/hardware.ts#L241), [`audioSynth`](../src/v2/hardware.ts#L242)
- Produces: `recognition.maxAlternatives = 5` in [`toggleVoicePushToTalk()`](../src/voice_controller.ts#L993); `haptics.tap()` only (no `audioSynth.playKeyClick()`) on PTT mic open ([`src/voice_controller.ts#L1128`](../src/voice_controller.ts#L1128)).

**Steps:**
- [x] **Audit**: Confirm zero tests expect `audioSynth.playKeyClick()` on PTT start, and update `Test 117` [`test/voice_test_cases.ts#L1550`](../test/voice_test_cases.ts#L1550) `rec1.maxAlternatives` expectation from `3` to `5`.
- [x] **RED**: Update `Test 117` assertion in `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/test/voice_test_cases.ts` to assert `rec1.maxAlternatives === 5`, and add a spy/check on `audioSynth.playKeyClick` (temporarily wrapping and restoring in `try/finally`) confirming `toggleVoicePushToTalk()` does NOT invoke `playKeyClick()` on mic start while `playDeliveryFeedback()` still invokes it upon applying a delivery. Run `node --loader ts-node/esm test/test.ts` and verify `[FAIL]` (Red).
- [x] **GREEN**: Update `recognition.maxAlternatives = 5;` and remove `audioSynth.playKeyClick();` at [`src/voice_controller.ts#L1129`](../src/voice_controller.ts#L1129).
- [x] **Verification**: Run `./node_modules/.bin/tsc --noEmit` and `node --loader ts-node/esm test/test.ts` and confirm `[PASS]`.

### Task 3.3: Memoize `renderFollowUpCard()` Against Live-Sync DOM Churn (To be executed by Implementer)

**Files:**
- Modify: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/src/voice_controller.ts`
- Test: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/test/voice_test_cases.ts`

**Interfaces:**
- Consumes:
  - [`renderFollowUpCard()`](../src/voice_controller.ts#L336)
  - [`syncVoiceScoringVisibility()`](../src/voice_controller.ts#L818)
  - [`setActiveFollowUp(next: VoiceFollowUp | null): void`](../src/voice_controller.ts#L149)
- Produces:
  - `buildFollowUpRenderKey(followUp: VoiceFollowUp, token: number, spectator: boolean): string` and module cache `lastFollowUpRenderKey: string | null` inside `src/voice_controller.ts`.

**Invariants & Algorithmic Rules:**
1. Key composition when `spectator || !activeFollowUp`: `'HIDDEN'`.
   - Still clear immediately if `lastFollowUpRenderKey !== 'HIDDEN'` OR `!cardEl.classList.contains('d-none')` OR `cardEl.getAttribute('aria-hidden') !== 'true'` OR `actionsEl.children.length > 0` OR `promptEl.textContent !== ''`.
2. Key composition when `!spectator && activeFollowUp`: serialize `followUpRenderToken`, `fu.kind`, `fu.stateFingerprint`, `fu.prompt`, plus all option/selection fields (`isStriker`, `extraRuns`, `accrueTo`, `strikerName`, `nonStrikerName` for `RUN_OUT_DETAILS`; `options` for `DISAMBIGUATE_WIDE`; `extraRuns` for `NOBALL_ACCRUAL`; `deliveryType` for `EXTRA_RUNS_COUNT`; `summary` + `reason` for `CONFIRM_DELIVERY`; `slot` + `candidates` for `NEXT_BATTER`; `candidates` + `relaxed` + `exhausted` for `NEXT_BOWLER`).
3. Short-circuit rebuilds ONLY when:
   - `lastFollowUpRenderKey === nextKey`, AND
   - `!cardEl.classList.contains('d-none')`, AND
   - `cardEl.getAttribute('aria-hidden') === null`, AND
   - `((fu.kind === 'NEXT_BOWLER' && fu.exhausted) ? promptEl.textContent.length > 0 : actionsEl.children.length > 0)` (ensuring any external DOM wipe like `mountLiveVoiceState` always triggers a fresh rebuild).
4. Set `lastFollowUpRenderKey = nextKey` after rendering or clearing.

**Steps:**
- [x] **Audit**: Inspect [`renderFollowUpCard()`](../src/voice_controller.ts#L336) and [`mountLiveVoiceState()`](../test/voice_test_cases.ts#L174).
- [x] **RED**: Add failing tests in `Test 117` and `Test 118` inside `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/test/voice_test_cases.ts`:
  - Open `EXTRA_RUNS_COUNT` (`byes`), capture first button reference `const btnBefore = collectButtons(mockElements['voice-followup-actions'])[0]`, trigger `updateLiveSession({ status: 'SYNCING' })` and `updateLiveSession({ status: 'SYNCED' })` (which invoke `syncVoiceScoringVisibility()`), and assert `collectButtons(mockElements['voice-followup-actions'])[0] === btnBefore` (exact same DOM node preserved).
  - Trigger `demoteUmpireToSpectator(...)` / spectator `updateLiveSession({ role: 'SPECTATOR' })` and assert `#voice-followup-card` is cleared (`d-none`, `aria-hidden="true"`, zero buttons).
- [x] Run `node --loader ts-node/esm test/test.ts` and confirm the button-identity test `[FAIL]` (Red).
- [x] **GREEN**: Implement `buildFollowUpRenderKey()` and `lastFollowUpRenderKey` memoization in [`renderFollowUpCard()`](../src/voice_controller.ts#L336).
- [x] **Verification**: Run `./node_modules/.bin/tsc --noEmit`, `node --loader ts-node/esm test/test.ts`, and `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js`. Confirm all suites `[PASS]`.

---

## Phase 4: Documentation, Line-Anchor Synchronization & Release Verification

**Phase Goal:** Update operational voice scoring documentation and repository directory governance, verify every `#L<line>` anchor across documentation matches post-edit source files, and run full verification gates.

### Task 4.1: Update `VOICE_SCORING.md`, `AGENTS.md`, & `DIRECTORY_STRUCTURE.md` (To be executed by Implementer)

**Files:**
- Modify: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/docs/guides/VOICE_SCORING.md`
- Modify: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/AGENTS.md`
- Modify: `/usr/local/google/home/vakh/git/hub/aawc/cricket-scorecard-pwa/docs/DIRECTORY_STRUCTURE.md`

**Interfaces:**
- Consumes: Final post-Phase-3 line numbers in `src/voice_parser.ts`, `src/voice_controller.ts`, `index.html`, and `src/style.css`.
- Produces: Synchronized documentation with zero stale `#L<line>` anchors, zero GitHub blockquote alert boxes, and formal technical prose.

**Steps:**
- [x] **Audit**: Run `rg -n` for every exported symbol and `#L<line>` anchor referenced in `docs/guides/VOICE_SCORING.md` and `AGENTS.md` against the post-Phase-3 files.
- [x] **Update `docs/guides/VOICE_SCORING.md`**:
  - Update `maxAlternatives = 3` to `maxAlternatives = 5` in Section 1 ([`docs/guides/VOICE_SCORING.md#L15`](../docs/guides/VOICE_SCORING.md#L15)).
  - Document bare plural `"wides"` in the Wides table row, `"for bye"` / `"for byes"` / `"for leg bye(s)"` and spoken homophone handling (`"white ball"`, `"noble"`, `"buys"`, standalone dictation `"."`) in Section 3, N-best single-intent recovery (including structured follow-ups and low-confidence confirmation) and unfinalized interim `onend` fallback recovery in Section 4.
  - Refresh every `#L<line>` anchor in `docs/guides/VOICE_SCORING.md` to exact post-Phase-3 line numbers.
- [x] **Update `AGENTS.md`**:
  - Refresh `#L<line>` anchors for [`src/voice_parser.ts`](../src/voice_parser.ts#L1) and [`src/voice_controller.ts`](../src/voice_controller.ts#L1) in Section 2 items 14–15 and Section 3 item 4.
- [x] **Update `docs/DIRECTORY_STRUCTURE.md`**:
  - Document the `plans/` directory cleanly in the repository directory tree and governance rules.
- [x] **Full Verification Gate**:
  - Run `./node_modules/.bin/tsc --noEmit` -> `[PASS]`
  - Run `node --loader ts-node/esm test/test.ts` -> `[PASS]` (including Tests 1–119)
  - Run `./node_modules/.bin/tsc && ./node_modules/.bin/vite build && node scripts/build-sw.js` -> `[PASS]`
  - Run `node scripts/release.js --dry-run` -> `[PASS]`
  - Run an automated line-anchor verification check verifying every `src/*.ts#L<n>` and `index.html#L<n>` / `src/style.css#L<n>` anchor in `AGENTS.md` and `docs/guides/VOICE_SCORING.md` points to the expected symbol/element.
  - Release Policy Note: Per [`AGENTS.md`](../AGENTS.md#L73), cut a new semantic release tag (`node scripts/release.js` / CI release workflow) only after functional code commits land on `main` (or upon explicit user approval); do not bump version metadata during documentation-only updates.

---

## 5-Point Self-Review Summary

1. **Spec Coverage**: All four root causes (ASR homophones + dictation `.` + bare `"wides"` + `"for bye"`, N-best alternative suppression & follow-up multi-alt recovery, interim-only `onend` recovery + multi-segment `isFinal` + speaker bleed + `maxAlternatives=5` + memoized `renderFollowUpCard()`, and documentation/anchor synchronization) map 1-to-1 to Phases 1–4.
2. **Placeholder Scan**: Zero `TBD`/`TODO` placeholders; every function name, regex guard, edge case, and test assertion is explicitly specified.
3. **Type & Interface Consistency**: All `Consumes:` / `Produces:` signatures match verified symbols in `src/voice_parser.ts` and `src/voice_controller.ts`.
4. **Review Focus Coverage**: All 5 high-risk failure classes in `## Review Focus` are pinned to explicit `RED` tests in Tasks 1.1, 2.1, 2.2, 3.1, and 3.3.
5. **Proportion**: Four focused phases split cleanly across parser normalization, alternative resolution, controller lifecycle, and documentation without over-engineering or schema churn.
