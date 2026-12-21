# Push-to-Talk Umpire Voice Scoring Guide

**Application**: Cricket Scorecard PWA  
**Repository**: `cricket-scorecard`  
**Modules**: [`src/voice_parser.ts`](../../src/voice_parser.ts#L1), [`src/voice_controller.ts`](../../src/voice_controller.ts#L1)

---

## 1. Overview & Zero-Cost Local Processing

The Cricket Scorecard PWA provides an offline-capable, zero-cost **Push-to-Talk Voice Scoring** console during active innings play (`PLAYING_INNINGS` before `MATCH_OVER`).

- **Browser-Native Recognition**: Captures speech solely through the browser's built-in Web Speech API (`SpeechRecognition` or `webkitSpeechRecognition`) initialized by [`initVoiceScoringUI()`](../../src/voice_controller.ts#L1112). No paid external services, API keys, or app-owned audio processing servers are used.
- **Deterministic Local Parser**: Transcripts and recognition alternatives are interpreted locally by [`parseVoiceUtterance()`](../../src/voice_parser.ts#L1902) and [`interpretVoiceAlternatives()`](../../src/voice_parser.ts#L3332) and dispatched directly to the scorecard state machine.
- **English Locale Selection**: Capture configures single-utterance mode (`continuous = false`, `interimResults = true`, `maxAlternatives = 5`) using the browser's `en*` locale when available, falling back to `en-US`.

---

## 2. Push-to-Talk Workflow

The voice scoring console renders inside [`#voice-scoring-panel`](../../index.html#L298) directly above the manual scoring keypad:

1. **Start Capture**: Tap [`#voice-ptt-btn`](../../index.html#L300) (**Tap to Speak**). The button label changes to **Tap to Stop** and [`#voice-status-badge`](../../index.html#L305) updates to `[LISTENING]`.
2. **Speak One Delivery or Selection**: Speak clearly into the microphone (for example, `"2 runs"`, `"wide plus 1"`, or `"bowled"`). Tap **Tap to Stop** early to finalize capture immediately (`Processing...`), or let the browser end capture automatically after silence.
3. **Automatic Application or Follow-Up**:
   - Unambiguous utterances apply immediately to the scorecard (`[APPLIED]`), play the matching haptic/audio cue, and reset when match state advances.
   - Incomplete, ambiguous, or low-confidence utterances open an inline prompt inside [`#voice-followup-card`](../../index.html#L310) (`[FOLLOW-UP]`) where you can either tap a `48px` action button or tap **Tap to Speak** to answer by voice.
4. **Automatic Capture Abort**: Active microphone capture is aborted immediately via [`abortVoiceCapture()`](../../src/voice_controller.ts#L995) if the browser tab is hidden (`visibilitychange`), the match leaves `PLAYING_INNINGS` or resets, or the active umpire session is demoted to Spectator Mode.

### Status Badges

| Badge Text | Button Label | Meaning |
| :--- | :--- | :--- |
| `[MIC READY]` | `Tap to Speak` | Ready for a push-to-talk utterance during active play. |
| `[LISTENING]` | `Tap to Stop` | Microphone is actively listening; interim transcript appears inline. |
| `⏳ [PROCESSING]` | `Processing...` | Finalizing speech recognition and parsing alternatives. |
| `[FOLLOW-UP]` | `Tap to Speak` | Disambiguation, confirmation, or batter/bowler selection is awaiting input in [`#voice-followup-card`](../../index.html#L310). |
| `[APPLIED]` | `Tap to Speak` | Last spoken delivery or player selection was recorded. |
| `[ERROR]` | `Tap to Speak` | Recognition error or blocked action; use retry or manual keypad buttons. |
| `[VOICE UNAVAILABLE]` | `Voice Unavailable` | Browser lacks `SpeechRecognition` / `webkitSpeechRecognition`; manual keypad remains active. |

---

## 3. Supported Spoken Deliveries & Disambiguation Prompts

All delivery numbers are bounded to valid cricket ranges (`0`–`6` runs on normal deliveries, run-outs, and extra runs; `1`–`6` on byes and leg-byes).

| Category | Example Spoken Phrases | Immediate Action or Disambiguation Prompt |
| :--- | :--- | :--- |
| **Dot Balls** | `dot`, `dot ball`, `0 runs`, `no run`, `.`, `. ball` | Records `0` runs (`Dot ball (0 runs)`). Standalone dictation periods (`.` or `. ball`) map to `dot`, while sentence-final periods (`four.`, `wide.`), decimals (`3.5`), and initialisms (`c.&b.`, `l.b.w.`) remain preserved. |
| **Scoring Runs & Boundaries** | `1 run`, `single`, `2 runs`, `couple`, `3 runs`, `triple`, `four`, `boundary`, `six`, `sixer`, `maximum` | Records `1`–`6` runs immediately (`ADD_RUNS`). |
| **Wides (Unambiguous)** | `wide`, `wides`, `single wide`, `wide plus 0`, `wide plus 1`, `wide 2 byes`, `a bye on a wide`, `5 wides` | Bare `wide` and bare plural `wides` record `0` extra runs (`Wide (1 run)`); explicit connectors (`plus`/`and`/`with`/`byes`) record `0`–`6` additional runs; numbered plural totals (`2 wides`–`7 wides`) subtract `settings.widePenalty` to determine additional runs. |
| **Wides (Ambiguous)** | `wide 2`, `wide three`, `2 wide` | Opens `DISAMBIGUATE_WIDE` in [`#voice-followup-card`](../../index.html#L310) asking whether the number is additional runs or total wides (or `CONFIRM_DELIVERY` if custom `widePenalty` leaves one valid interpretation). |
| **No-Balls (Unambiguous)** | `no ball`, `no ball 4 off the bat`, `no ball boundary`, `no ball 2 byes` | Bare `no ball` records `0` extra runs; explicit bat keywords credit batsman runs (`0`–`6`); explicit `bye`/`byes` credit fielding byes. |
| **No-Balls (Ambiguous / Leg Byes)** | `no ball 2`, `no ball three`, `no ball byes`, `no ball 2 leg byes`, `no ball leg byes` | `no ball <1..6>` opens `NOBALL_ACCRUAL` (`🏏 Batsman (+N)` vs `🏃 Byes (+N)`). Plural `no ball byes` or `no ball leg byes` opens `EXTRA_RUNS_COUNT` (`1`–`6`). Explicit leg-bye counts require `CONFIRM_DELIVERY` to record as non-bat byes (or block with `LEGBYES_DISABLED` if leg byes are disabled). |
| **Byes & Leg Byes** | `bye`, `2 byes`, `for bye`, `for byes`, `byes`, `leg bye`, `3 leg byes`, `for leg bye`, `for leg byes`, `lb`, `leg byes` | Singular `bye` / `leg bye` records `1`; numbered phrases and homophone-count phrases (`for bye` / `for byes` -> `4 byes`; `for leg bye` / `for leg byes` -> `4 leg byes`) record `1`–`6`, while preserving existing-number phrases (`bye for 2`, `wide for 2`); plural `byes` / `leg byes` without a count opens `EXTRA_RUNS_COUNT` (`1`–`6`). Leg byes require `settings.enableLegByes`. |
| **Standard Wickets** | `bowled`, `caught`, `caught and bowled`, `c&b`, `lbw`, `leg before wicket`, `stumped`, `hit wicket` | Records striker dismissal immediately (`ADD_WICKET`). Bowler/fielder attribution phrases such as `caught by Smith` are stripped automatically; non-striker names on standard dismissals are rejected because only run-outs can dismiss a non-striker. |
| **Generic Wicket** | `wicket`, `out`, `howzat`, `dismissed`, `gone` | Opens `WICKET_DISMISSAL_TYPE` with buttons (`Bowled`, `Caught`, `LBW`, `Stumped`, `Hit Wicket`, `Run Out`, `Cancel`), or answers by speaking one dismissal type. Saying `"non striker out"` or `"<non-striker name> out"` routes directly to run-out handling (blocked with `INVALID_NON_STRIKER` in single-batsman mode). |
| **Run Outs** | `striker run out 1 run`, `non striker run out`, `run out 2 byes`, `run out` | Identifies batter by role/end (`striker`, `batting end`, `non striker`, `bowler's end`) or player name and completed runs (`0`–`6`, defaulting positive runs to bat runs unless `bye`/`byes` is stated). Missing batter, run count, or accrual opens `RUN_OUT_DETAILS`. Run-outs with leg byes open `CONFIRM_DELIVERY` to record as byes. |
| **Cancel / Dismiss** | `cancel`, `abort`, `never mind`, `dismiss`, `stop`, `close`, `forget it` | Cancels the active follow-up prompt and returns to `[MIC READY]` via [`dismissVoiceFollowUp()`](../../src/voice_controller.ts#L1463). |

### ASR Homophone Normalization & Collision Guards

Before delivery classification, [`preprocessDeliveryDictation()`](../../src/voice_parser.ts#L647) converts standalone dictation periods (`.` / `. ball`) to `dot` while leaving sentence-final punctuation (`"four."`, `"wide."`), initialisms (`"c.&b."`, `"l.b.w."`), and decimals (`"3.5"`) intact. After negation and uncertainty checks, [`normalizeDeliveryAsrTranscript()`](../../src/voice_parser.ts#L1651) applies delivery-scoped ASR homophone normalization while [`normalizeTranscript()`](../../src/voice_parser.ts#L657) remains strictly canonical for [`matchPlayerName()`](../../src/voice_parser.ts#L685) during `NEXT_BATTER` and `NEXT_BOWLER` player selection:

- **Player-Token & Fielder-Attribution Guards**: [`buildGuardedPlayerTokens()`](../../src/voice_parser.ts#L1629) collects normalized word tokens from both team rosters, active batters, the active bowler, and selectable players so surnames such as `"White"`, `"Noble"`, `"Cot"`, `"Bold"`, `"Buy"`, or `"Won"` are never rewritten. Trailing dismissal attribution (`"caught by Bumrah"`, `"bowled by Shami"`, `"stumped by Dhoni"`, `"run out by Jadeja"`) is preserved verbatim before `"by"`/`"bi"` -> `"bye"` rewrites run.
- **Cricket-Specific Homophones & Run Plurals**: Normalizes `"white ball"` / `"white"` / `"whites"` -> `wide`, `"noble"` / `"nobel"` / `"know ball"` / `"no bowl"` -> `no ball` (never `"no bowled"`), `"dotball"` / `"dart"` / `"dark ball"` / `"dog ball"` -> `dot` (never bare `"not"`, `"got"`, `"thought"`, `"not ball"`, or `"dead ball"`), `"buys"` / `"bias"` / `"bytes"` / `"buy"` / `"by"` -> `bye(s)`, `"ran out"` / `"stump"` / `"bold"` / `"bald"` / `"cot"` / `"court behind"` / `"court and bold"` -> dismissal terms (still subject to negation guards such as `"not bold"` and `"dropped cot"`), and run plurals (`"fours"`, `"sixes"`, `"singles"`, `"doubles"`, `"triples"`).
- **Positional Number Homophones (`won`, `to`/`too`, `for`/`fore`)**: Applied only when no explicit digit or number word is present elsewhere in the delivery phrase and only in unambiguous scoring or pre-delivery follow-up slots (resolving `"for bye"` / `"for byes"` -> `4 byes`, `"for leg bye(s)"` -> `4 leg byes`, `"to byes"` -> `2 byes`, and follow-up counts `"won"` / `"to"` / `"for"` in `EXTRA_RUNS_COUNT`, while preserving `"bye for 2"`, `"wide for 2"`, `"caught to slip"`, and `"1 to 2"`).

---

## 4. Post-Delivery Prompts, N-Best Recovery & Lifecycle Stability

- **Incoming Batter Prompt (`NEXT_BATTER`)**: After a wicket leaves a batter slot open (when eligible batters remain), [`evaluatePostDeliveryFollowUp()`](../../src/voice_parser.ts#L3399) displays eligible batters in [`#voice-followup-card`](../../index.html#L310). Tap a batter button or tap **Tap to Speak** and say the incoming batter's name (`"Virat"`, `"next batter Virat"`).
- **Next Bowler Prompt (`NEXT_BOWLER`)**: When an over completes and no bowler is active, eligible bowlers appear in [`#voice-followup-card`](../../index.html#L310) obeying ICC Clause 12/13 consecutive-over and `maxOversPerBowler` quota restrictions:
  - If all remaining quota-eligible bowlers bowled the previous over, the prompt displays `Clause 12/13 consecutive-over rule relaxed to finish the innings` and permits selecting from the relaxed list so the innings can finish.
  - If every bowler has reached `maxOversPerBowler`, [`#voice-ptt-btn`](../../index.html#L300) is disabled and a `[WARN]` banner directs the umpire to use **End Innings** to conclude the innings.
- **Low-Confidence & N-Best Single-Intent Recovery**: When recognition confidence satisfies `0 < confidence < 0.55` ([`LOW_CONFIDENCE_THRESHOLD`](../../src/voice_parser.ts#L140)), the parser withholds direct dispatch and opens `CONFIRM_DELIVERY` requiring spoken `"yes"` (at sufficient confidence) or tapping `✓ Apply: ...`. When `alternatives[0]` is unmapped (`CLARIFY_UNMAPPED`) or fails to advance an active follow-up without explicit negation or uncertainty ([`hasExplicitNegationOrUncertainty()`](../../src/voice_parser.ts#L3235)), [`interpretVoiceAlternatives()`](../../src/voice_parser.ts#L3332) evaluates `alternatives[1..n]` via [`trySingleDistinctAlternativeOutcome()`](../../src/voice_parser.ts#L3185) and [`getOutcomeSemanticKey()`](../../src/voice_parser.ts#L3146):
  - Recovers a single unambiguous intent across low-confidence deliveries (`CONFIRM_DELIVERY`, upgrading to `APPLY_ACTION` when any matching alternative has sufficient confidence), structured follow-ups (`EXTRA_RUNS_COUNT`, `NOBALL_ACCRUAL`, `DISAMBIGUATE_WIDE`, `RUN_OUT_DETAILS`, `WICKET_DISMISSAL_TYPE`), and active follow-up replies (including `NEXT_BATTER` / `NEXT_BOWLER` player names via [`didFollowUpMakeProgress()`](../../src/voice_parser.ts#L3212)).
  - Strictly fails closed whenever `2` or more distinct semantic intents appear across lower-ranked alternatives, or when `alternatives[0]` contains negation or uncertainty markers.
- **Negation & Contradiction Guards**: Phrases containing `"not out"`, `"dropped"`, `"almost"`, `"minus"`, uncertainty markers (`"or"`, `"maybe"`, `"unsure"`), or contradictory combinations (`"wide no ball"`, `"wide leg bye"`, `"byes and leg byes"`, wide/no-ball with a dismissal) never record a delivery and prompt for clarification (`CLARIFY_UNMAPPED`).
- **Web Speech Lifecycle & Live-Sync DOM Stability**:
  - **Multi-Segment `isFinal` Aggregation**: [`combineFinalRecognitionSegments()`](../../src/voice_controller.ts#L356) joins multi-segment `isFinal` transcripts into rank `0` and combines secondary segment alternatives up to `5` deduplicated ranks.
  - **Interim-Only `onend` Recovery**: When a short utterance ends naturally in [`toggleVoicePushToTalk()`](../../src/voice_controller.ts#L1131) without an `isFinal` result, `recognition.onend` routes the last interim transcript at low confidence (`0.4`) so deliveries require explicit `CONFIRM_DELIVERY` verification before scoring. Recovery is strictly skipped on explicit aborts ([`abortVoiceCapture()`](../../src/voice_controller.ts#L995)), recognition errors, spectator demotion, or inactive match phases.
  - **No Mic-Open Speaker Click Bleed & Memoized Follow-Up DOM**: Opening the microphone triggers haptic feedback (`haptics.tap()`) without an audible click sound so speaker output does not bleed into capture. During live-sync status refreshes, [`renderFollowUpCard()`](../../src/voice_controller.ts#L509) memoizes rendered state via [`buildFollowUpRenderKey()`](../../src/voice_controller.ts#L445) so active follow-up button DOM nodes retain identity without mid-tap teardown.
- **Stale Follow-Up Invalidation**: Every follow-up stores a state snapshot from [`buildStateFingerprint()`](../../src/voice_parser.ts#L535). If you tap **Undo**, score manually on the keypad, or apply Umpire God Mode before completing a pre-delivery follow-up, the stale prompt clears automatically ([`resolveVoiceFollowUpSelection()`](../../src/voice_parser.ts#L2779), [`resolveVoiceFollowUpUtterance()`](../../src/voice_parser.ts#L2034)).

---

## 5. Spectator Mode Lockout & Accessibility

- **4-Layer Spectator Mode Lockout**: When viewing a match in read-only Spectator Mode (`?live=<matchId>`), [`#voice-scoring-panel`](../../index.html#L298), [`#voice-ptt-btn`](../../index.html#L300), and [`#voice-followup-card`](../../index.html#L310) are hidden and disabled by CSS ([`src/style.css`](../../src/style.css#L2558-L2563)), DOM attributes (`d-none`, `aria-hidden="true"`, `disabled`), programmatic guards in [`syncVoiceScoringVisibility()`](../../src/voice_controller.ts#L1016) and [`toggleVoicePushToTalk()`](../../src/voice_controller.ts#L1131), and immediate mid-session demotion cleanup (`onUmpireDemoted`).
- **Touch Targets & Motion**: [`#voice-ptt-btn`](../../index.html#L300) and all follow-up action buttons enforce WCAG 2.1 AA minimum `48px × 48px` touch targets ([`.voice-ptt-btn`](../../src/style.css#L2280)), with listening pulse animation automatically disabled under [`prefers-reduced-motion`](../../src/style.css#L2369).
- **Red-Green Colorblind Safety**: Visual states use the Blue (`#0072B2`), Orange (`#D55E00`), Yellow (`#F0E442`), and Purple (`#CC79A7`) palette paired with distinct border styles and explicit text status badges so no state relies on color alone.

---

## 6. Browser Support, Troubleshooting & Explicit Limitations

### Common Browser Conditions

| Condition / Error Code | Cause & Recovery |
| :--- | :--- |
| `[VOICE UNAVAILABLE]` | Browser does not expose `SpeechRecognition` or `webkitSpeechRecognition` (for example, certain privacy-hardened or older mobile browsers). Manual keypad scoring remains fully functional. |
| `not-allowed` / `service-not-allowed` | Microphone permission was denied or blocked by browser/site settings. Enable microphone access over HTTPS and tap **Tap to Speak** again, or use the manual keypad. |
| `audio-capture` | No working microphone hardware was detected by the browser. |
| `no-speech` | Browser timed out before detecting spoken audio; tap **Tap to Speak** and speak closer to the microphone. |
| `network` or `aborted` | Browser speech service was unreachable or capture was interrupted (such as switching tabs). Retry or score via the keypad. |

### Explicit Limitations

- **Push-to-Talk Only**: Continuous hands-free always-listening mode is intentionally unsupported to avoid accidental ambient scoring and unnecessary battery drain.
- **English Recognition Only**: Delivery parsing and disambiguation rules require English Web Speech recognition transcripts.
- **Deliveries & Player Transitions Only**: Voice commands cover ball-by-ball deliveries and incoming batter/bowler selection only. **Undo**, **End Innings**, **New Match**, and **Umpire God Mode** must be operated manually.
- **Partial ICC ODI Coverage**: Consistent with the scorecard rules engine, **Free Hits**, **Powerplays**, **Substitutes**, **Super Over**, and **DLS** are not tracked by voice or manual controls.
