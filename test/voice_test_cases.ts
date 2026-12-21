/**
 * Cricket Scorecard PWA - Push-to-Talk Voice Scoring Acceptance & Regression Suite
 * Black-box verification against docs/guides/VOICE_SCORING.md and docs/architecture/DESIGN.md (Tests 114-119).
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { Action, GameState, Settings } from '../src/types.js';
import { reducer } from '../src/reducer.js';
import { gameState, setGameState, dispatch } from '../src/state.js';
import { updateUI } from '../src/ui.js';
import { audioSynth } from '../src/v2/hardware.js';
import {
    updateLiveSession,
    stopLiveSync,
    createLiveMatchPacket,
    demoteUmpireToSpectator
} from '../src/sync.js';
import {
    LOW_CONFIDENCE_THRESHOLD,
    VoiceParseOutcome,
    buildStateFingerprint,
    extractVoiceMatchContext,
    matchPlayerName,
    parseVoiceUtterance,
    interpretVoiceAlternatives,
    resolveVoiceFollowUpUtterance,
    resolveVoiceFollowUpSelection,
    evaluatePostDeliveryFollowUp
} from '../src/voice_parser.js';
import {
    SpeechRecognitionLike,
    SpeechRecognitionResultEventLike,
    SpeechRecognitionErrorEventLike,
    setVoiceRecognitionFactory,
    isVoiceRecognitionSupported,
    getVoiceControllerState,
    syncVoiceScoringVisibility,
    toggleVoicePushToTalk,
    abortVoiceCapture,
    handleVoiceRecognitionAlternatives,
    handleVoiceFollowUpAction
} from '../src/voice_controller.js';

const mockElements: Record<string, any> = (global as any).elements;

function fail(message: string, details?: unknown): never {
    if (details !== undefined) {
        console.error(`[FAIL] ${message}`, details);
    } else {
        console.error(`[FAIL] ${message}`);
    }
    process.exit(1);
}

function assert(condition: unknown, message: string, details?: unknown): asserts condition {
    if (!condition) fail(message, details);
}

function assertEqual<T>(actual: T, expected: T, message: string): void {
    if (actual !== expected) {
        fail(`${message} (expected=${JSON.stringify(expected)}, actual=${JSON.stringify(actual)})`);
    }
}

function assertDeepEqual(actual: unknown, expected: unknown, message: string): void {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        fail(`${message}\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`);
    }
}

interface TestStateOverrides {
    settings?: Partial<Settings>;
    team1Players?: string[];
    team2Players?: string[];
    currentBatsman1?: string;
    currentBatsman2?: string;
    strikerSlot?: 1 | 2;
    currentBowler?: string;
    previousBowler?: string | null;
    phase?: GameState['phase'];
    matchOver?: boolean;
    balls?: number;
    score?: number;
    wickets?: number;
    outBatsmen?: string[];
    overLog?: string[];
}

function createVoiceTestState(overrides: TestStateOverrides = {}): GameState {
    const team1Players = overrides.team1Players ?? ['Rohit', 'Virat', 'Gill', 'Surya'];
    const team2Players = overrides.team2Players ?? ['Bumrah', 'Shami', 'Siraj', 'Jadeja'];
    const b1 = overrides.currentBatsman1 !== undefined ? overrides.currentBatsman1 : (team1Players[0] || '');
    const b2 = overrides.currentBatsman2 !== undefined ? overrides.currentBatsman2 : (team1Players[1] || '');
    const bowler = overrides.currentBowler !== undefined ? overrides.currentBowler : (team2Players[0] || '');
    const strikerSlot = overrides.strikerSlot ?? 1;

    const batsmen: GameState['match']['liveInnings']['batsmen'] = {};
    if (b1) batsmen[b1] = { runs: 0, balls: 0, fours: 0, sixes: 0, active: strikerSlot === 1 };
    if (b2) batsmen[b2] = { runs: 0, balls: 0, fours: 0, sixes: 0, active: strikerSlot === 2 };

    const bowlers: GameState['match']['liveInnings']['bowlers'] = {};
    if (bowler) {
        bowlers[bowler] = {
            runs: 0,
            balls: overrides.balls ?? 0,
            wickets: 0,
            maidens: 0,
            wides: 0,
            noballs: 0
        };
    }

    return {
        settings: {
            totalInnings: 1,
            oversPerInnings: 8,
            maxOversPerBowler: 2,
            widePenalty: 1,
            noBallPenalty: 1,
            allowSingleBatsman: true,
            enableLegByes: true,
            theme: 'light',
            ...overrides.settings
        },
        match: {
            currentInnings: 1,
            currentBattingTeam: 1,
            team1: { name: 'Team 1', players: [...team1Players], innings: [] },
            team2: { name: 'Team 2', players: [...team2Players], innings: [] },
            liveInnings: {
                score: overrides.score ?? 0,
                wickets: overrides.wickets ?? 0,
                balls: overrides.balls ?? 0,
                extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0 },
                batsmen,
                bowlers,
                currentBatsman1: b1,
                currentBatsman2: b2,
                currentBowler: bowler,
                previousBowler: overrides.previousBowler ?? null,
                outBatsmen: overrides.outBatsmen ? [...overrides.outBatsmen] : [],
                overs: [],
                overLog: overrides.overLog ? [...overrides.overLog] : [],
                fow: []
            },
            target: null,
            matchOver: overrides.matchOver ?? false
        },
        matchStarted: (overrides.phase ?? 'PLAYING_INNINGS') !== 'SETUP',
        phase: overrides.phase ?? 'PLAYING_INNINGS',
        uiEvents: [],
        history: []
    };
}

function getActiveStriker(state: GameState): string {
    const live = state.match.liveInnings;
    if (live.currentBatsman1 && live.batsmen[live.currentBatsman1]?.active) return live.currentBatsman1;
    if (live.currentBatsman2 && live.batsmen[live.currentBatsman2]?.active) return live.currentBatsman2;
    return live.currentBatsman1 || '';
}

function applyImmediateUtterance(transcript: string, state: GameState, contextLabel: string): { outcome: Extract<VoiceParseOutcome, { type: 'APPLY_ACTION' }>; next: GameState } {
    const outcome = parseVoiceUtterance(transcript, state);
    assert(
        outcome.type === 'APPLY_ACTION',
        `${contextLabel}: expected immediate APPLY_ACTION for "${transcript}", got ${outcome.type}`,
        outcome
    );
    const next = reducer(state, outcome.action);
    return { outcome, next };
}

function mountLiveVoiceState(overrides: TestStateOverrides = {}): void {
    abortVoiceCapture(true);
    stopLiveSync();
    updateLiveSession({
        matchId: null,
        isLive: false,
        role: 'NONE',
        status: 'DISCONNECTED',
        seq: 0
    });
    const fresh = createVoiceTestState(overrides);
    setGameState(fresh);
    for (const id in mockElements) {
        mockElements[id].value = '';
        mockElements[id].textContent = '';
        mockElements[id].innerHTML = '';
        if (mockElements[id].classes) mockElements[id].classes.clear();
        mockElements[id].appendedChildren = [];
        mockElements[id].children = [];
        mockElements[id].checked = false;
        mockElements[id].dataset = {};
    }
    updateUI();
    syncVoiceScoringVisibility();
}

interface MockRecognitionInstance extends SpeechRecognitionLike {
    startCalls: number;
    stopCalls: number;
    abortCalls: number;
    emitStart(): void;
    emitInterim(transcript: string, confidence?: number): void;
    emitFinal(alternatives: Array<{ transcript: string; confidence?: number }>): void;
    emitError(error: string, message?: string): void;
    emitEnd(): void;
}

function makeFinalSpeechEvent(alternatives: Array<{ transcript: string; confidence?: number }>): SpeechRecognitionResultEventLike {
    const res: any = { isFinal: true, length: alternatives.length };
    alternatives.forEach((alt, idx) => {
        res[idx] = { transcript: alt.transcript, confidence: alt.confidence };
    });
    return {
        resultIndex: 0,
        results: { length: 1, 0: res }
    };
}

function createMockRecognitionHarness(options?: { throwOnStart?: boolean }) {
    const instances: MockRecognitionInstance[] = [];
    const factory = (): SpeechRecognitionLike => {
        const inst: MockRecognitionInstance = {
            lang: '',
            continuous: true,
            interimResults: false,
            maxAlternatives: 1,
            onstart: null,
            onresult: null,
            onerror: null,
            onend: null,
            startCalls: 0,
            stopCalls: 0,
            abortCalls: 0,
            start() {
                this.startCalls++;
                if (options?.throwOnStart) {
                    throw new Error('InvalidStateError: recognition already started');
                }
            },
            stop() {
                this.stopCalls++;
            },
            abort() {
                this.abortCalls++;
            },
            emitStart() {
                if (this.onstart) this.onstart();
            },
            emitInterim(transcript: string, confidence = 0.5) {
                const ev: SpeechRecognitionResultEventLike = {
                    resultIndex: 0,
                    results: {
                        length: 1,
                        0: { isFinal: false, length: 1, 0: { transcript, confidence } }
                    }
                };
                if (this.onresult) this.onresult(ev);
            },
            emitFinal(alternatives: Array<{ transcript: string; confidence?: number }>) {
                const ev = makeFinalSpeechEvent(alternatives);
                if (this.onresult) this.onresult(ev);
            },
            emitError(error: string, message?: string) {
                const ev: SpeechRecognitionErrorEventLike = { error, message };
                if (this.onerror) this.onerror(ev);
            },
            emitEnd() {
                if (this.onend) this.onend();
            }
        };
        instances.push(inst);
        return inst;
    };
    return {
        factory,
        instances,
        latest: (): MockRecognitionInstance => {
            assert(instances.length > 0, 'Expected at least one SpeechRecognition instance to be created');
            return instances[instances.length - 1];
        }
    };
}

function collectButtons(container: any): any[] {
    const out: any[] = [];
    const visit = (node: any) => {
        if (!node || typeof node !== 'object') return;
        const kids: any[] = Array.isArray(node.appendedChildren) ? node.appendedChildren : [];
        for (const child of kids) {
            if (
                String(child.tagName || '').toUpperCase() === 'BUTTON' ||
                child.classList?.contains('voice-followup-btn')
            ) {
                out.push(child);
            }
            visit(child);
        }
    };
    visit(container);
    return out;
}

function stripCommentsPreservingStrings(source: string): string {
    let out = '';
    let i = 0;
    while (i < source.length) {
        const ch = source[i];
        const next = source[i + 1];
        if (ch === "'" || ch === '"' || ch === '`') {
            const quote = ch;
            out += ch;
            i++;
            while (i < source.length) {
                if (source[i] === '\\' && i + 1 < source.length) {
                    out += source[i] + source[i + 1];
                    i += 2;
                    continue;
                }
                out += source[i];
                if (source[i] === quote) {
                    i++;
                    break;
                }
                i++;
            }
        } else if (ch === '/' && next === '/') {
            i += 2;
            while (i < source.length && source[i] !== '\n') i++;
        } else if (ch === '/' && next === '*') {
            i += 2;
            while (i + 1 < source.length && !(source[i] === '*' && source[i + 1] === '/')) i++;
            i += 2;
        } else {
            out += ch;
            i++;
        }
    }
    return out;
}

export async function runVoiceTests(): Promise<void> {
    try {
        // =====================================================================
        // Test 114: Ball-by-Ball Utterance Parsing & Real Reducer Integration (AC1 & AC2)
        // =====================================================================
        console.log("Running Test 114 (Voice Parser & Real Reducer: Full Ball-by-Ball Coverage & Immediate Apply)...");
        {
            // 1. Dot balls
            const dotPhrases = ['dot', 'dot ball', '0', 'zero', 'no run', 'no runs', 'nil', "okay well that's a dot ball"];
            for (const phrase of dotPhrases) {
                const s0 = createVoiceTestState();
                const { outcome, next } = applyImmediateUtterance(phrase, s0, 'Test 114 Dot');
                assertDeepEqual(outcome.action, { type: 'ADD_RUNS', payload: { runs: 0 } }, `Dot action for "${phrase}"`);
                const live = next.match.liveInnings;
                assertEqual(live.score, 0, `Dot score for "${phrase}"`);
                assertEqual(live.balls, 1, `Dot legal balls for "${phrase}"`);
                assertEqual(live.batsmen['Rohit'].balls, 1, `Dot striker balls for "${phrase}"`);
                assertEqual(live.batsmen['Rohit'].runs, 0, `Dot striker runs for "${phrase}"`);
                assertEqual(live.bowlers['Bumrah'].balls, 1, `Dot bowler balls for "${phrase}"`);
                assertEqual(live.bowlers['Bumrah'].runs, 0, `Dot bowler runs for "${phrase}"`);
                assertEqual(getActiveStriker(next), 'Rohit', `Dot keeps striker for "${phrase}"`);
                assertDeepEqual(live.overLog, ['0'], `Dot overLog for "${phrase}"`);
            }

            // 2. Runs 1-6 (digits, words, synonyms, leading fillers)
            const runCases: Array<{ phrase: string; runs: number }> = [
                { phrase: '1', runs: 1 },
                { phrase: 'single', runs: 1 },
                { phrase: '2 runs', runs: 2 },
                { phrase: 'double', runs: 2 },
                { phrase: 'couple of runs', runs: 2 },
                { phrase: 'three', runs: 3 },
                { phrase: 'triple', runs: 3 },
                { phrase: 'four', runs: 4 },
                { phrase: 'boundary', runs: 4 },
                { phrase: 'hit for 4', runs: 4 },
                { phrase: "okay well that's a four", runs: 4 },
                { phrase: '5', runs: 5 },
                { phrase: 'five', runs: 5 },
                { phrase: 'six', runs: 6 },
                { phrase: 'sixer', runs: 6 },
                { phrase: 'maximum', runs: 6 }
            ];
            for (const tc of runCases) {
                const s0 = createVoiceTestState();
                const { outcome, next } = applyImmediateUtterance(tc.phrase, s0, 'Test 114 Runs');
                assertDeepEqual(outcome.action, { type: 'ADD_RUNS', payload: { runs: tc.runs } }, `Run action for "${tc.phrase}"`);
                const live = next.match.liveInnings;
                assertEqual(live.score, tc.runs, `Score for "${tc.phrase}"`);
                assertEqual(live.balls, 1, `Legal balls for "${tc.phrase}"`);
                assertEqual(live.batsmen['Rohit'].runs, tc.runs, `Striker runs for "${tc.phrase}"`);
                assertEqual(live.batsmen['Rohit'].balls, 1, `Striker balls for "${tc.phrase}"`);
                assertEqual(live.batsmen['Rohit'].fours, tc.runs === 4 ? 1 : 0, `4s count for "${tc.phrase}"`);
                assertEqual(live.batsmen['Rohit'].sixes, tc.runs === 6 ? 1 : 0, `6s count for "${tc.phrase}"`);
                assertEqual(live.bowlers['Bumrah'].runs, tc.runs, `Bowler runs for "${tc.phrase}"`);
                assertEqual(live.bowlers['Bumrah'].balls, 1, `Bowler balls for "${tc.phrase}"`);
                assertEqual(getActiveStriker(next), tc.runs % 2 === 1 ? 'Virat' : 'Rohit', `Strike rotation for "${tc.phrase}"`);
                assertDeepEqual(live.overLog, [String(tc.runs)], `overLog for "${tc.phrase}"`);
            }

            // 3. Wides (bare, explicit additional, cricket plural totals, custom penalty)
            const wideCases: Array<{ phrase: string; widePenalty?: number; extraRuns: number }> = [
                { phrase: 'wide', extraRuns: 0 },
                { phrase: 'wide ball', extraRuns: 0 },
                { phrase: '1 wide', extraRuns: 0 },
                { phrase: 'single wide', extraRuns: 0 },
                { phrase: 'wide dot', extraRuns: 0 },
                { phrase: 'wide no run', extraRuns: 0 },
                { phrase: 'wide plus 0', extraRuns: 0 },
                { phrase: 'wide plus 1', extraRuns: 1 },
                { phrase: 'wide and 2', extraRuns: 2 },
                { phrase: 'wide and a single', extraRuns: 1 },
                { phrase: 'wide single', extraRuns: 1 },
                { phrase: 'wide double', extraRuns: 2 },
                { phrase: 'wide triple', extraRuns: 3 },
                { phrase: 'wide boundary', extraRuns: 4 },
                { phrase: '2 byes on a wide', extraRuns: 2 },
                { phrase: '2 wides', extraRuns: 1 },
                { phrase: '5 wides', extraRuns: 4 },
                { phrase: 'five wides', extraRuns: 4 },
                { phrase: '7 wides', extraRuns: 6 },
                { phrase: '5 wides', widePenalty: 2, extraRuns: 3 }
            ];
            for (const tc of wideCases) {
                const penalty = tc.widePenalty ?? 1;
                const s0 = createVoiceTestState({ settings: { widePenalty: penalty } });
                const { next } = applyImmediateUtterance(tc.phrase, s0, 'Test 114 Wide');
                const live = next.match.liveInnings;
                const expectedTotal = penalty + tc.extraRuns;
                assertEqual(live.score, expectedTotal, `Wide score for "${tc.phrase}" (penalty=${penalty})`);
                assertEqual(live.balls, 0, `Wide must not increment legal balls for "${tc.phrase}"`);
                assertEqual(live.batsmen['Rohit'].balls, 0, `Wide must not increment striker balls for "${tc.phrase}"`);
                assertEqual(live.extras.wides, penalty, `Wide penalty extras for "${tc.phrase}"`);
                assertEqual(live.extras.byes, tc.extraRuns, `Wide bye extras for "${tc.phrase}"`);
                assertEqual(live.bowlers['Bumrah'].runs, expectedTotal, `Wide bowler runs for "${tc.phrase}"`);
                assertEqual(live.bowlers['Bumrah'].wides, 1, `Wide bowler count for "${tc.phrase}"`);
                assertEqual(getActiveStriker(next), tc.extraRuns % 2 === 1 ? 'Virat' : 'Rohit', `Wide strike rotation for "${tc.phrase}"`);
                assertDeepEqual(
                    live.overLog,
                    [tc.extraRuns > 0 ? `wd+${tc.extraRuns}b` : 'wd'],
                    `Wide overLog for "${tc.phrase}"`
                );
            }

            // 4. No-balls (bare, explicit bat runs, explicit bye runs with bye-before-boundary precedence)
            const nbCases: Array<{ phrase: string; extraRuns: number; accrueTo: 'batsman' | 'byes' }> = [
                { phrase: 'no ball', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'no-ball', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'noball', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'no ball dot', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'no ball off the bat 4', extraRuns: 4, accrueTo: 'batsman' },
                { phrase: 'no ball boundary', extraRuns: 4, accrueTo: 'batsman' },
                { phrase: 'no ball sixer', extraRuns: 6, accrueTo: 'batsman' },
                { phrase: 'no ball maximum', extraRuns: 6, accrueTo: 'batsman' },
                { phrase: 'no ball bat 1', extraRuns: 1, accrueTo: 'batsman' },
                { phrase: '4 off the bat on a no ball', extraRuns: 4, accrueTo: 'batsman' },
                { phrase: 'no ball bye', extraRuns: 1, accrueTo: 'byes' },
                { phrase: 'no ball 2 byes', extraRuns: 2, accrueTo: 'byes' },
                { phrase: 'no ball plus 4 byes', extraRuns: 4, accrueTo: 'byes' },
                { phrase: 'no ball boundary byes', extraRuns: 4, accrueTo: 'byes' },
                { phrase: '2 byes on a no ball', extraRuns: 2, accrueTo: 'byes' }
            ];
            for (const tc of nbCases) {
                const s0 = createVoiceTestState();
                const { next } = applyImmediateUtterance(tc.phrase, s0, 'Test 114 NoBall');
                const live = next.match.liveInnings;
                assertEqual(live.score, 1 + tc.extraRuns, `NB score for "${tc.phrase}"`);
                assertEqual(live.balls, 0, `NB must not increment legal balls for "${tc.phrase}"`);
                assertEqual(live.batsmen['Rohit'].balls, 1, `NB counts as ball faced by striker for "${tc.phrase}"`);
                assertEqual(live.extras.noballs, 1, `NB penalty extras for "${tc.phrase}"`);
                assertEqual(live.bowlers['Bumrah'].noballs, 1, `NB bowler count for "${tc.phrase}"`);
                if (tc.accrueTo === 'batsman') {
                    assertEqual(live.batsmen['Rohit'].runs, tc.extraRuns, `NB bat runs for "${tc.phrase}"`);
                    assertEqual(live.batsmen['Rohit'].fours, tc.extraRuns === 4 ? 1 : 0, `NB 4s for "${tc.phrase}"`);
                    assertEqual(live.batsmen['Rohit'].sixes, tc.extraRuns === 6 ? 1 : 0, `NB 6s for "${tc.phrase}"`);
                    assertEqual(live.extras.byes, 0, `NB bat must not add byes for "${tc.phrase}"`);
                    assertEqual(live.bowlers['Bumrah'].runs, 1 + tc.extraRuns, `NB bat bowler runs for "${tc.phrase}"`);
                    assertDeepEqual(live.overLog, [`nb+${tc.extraRuns}`], `NB bat overLog for "${tc.phrase}"`);
                } else {
                    assertEqual(live.batsmen['Rohit'].runs, 0, `NB bye must not credit batter for "${tc.phrase}"`);
                    assertEqual(live.extras.byes, tc.extraRuns, `NB bye extras for "${tc.phrase}"`);
                    assertEqual(live.bowlers['Bumrah'].runs, 1, `NB bye charges only penalty to bowler for "${tc.phrase}"`);
                    assertDeepEqual(
                        live.overLog,
                        [tc.extraRuns > 0 ? `nb+${tc.extraRuns}b` : 'nb'],
                        `NB bye overLog for "${tc.phrase}"`
                    );
                }
                assertEqual(getActiveStriker(next), tc.extraRuns % 2 === 1 ? 'Virat' : 'Rohit', `NB strike rotation for "${tc.phrase}"`);
            }

            // 5. Byes 1-6 (off-by-one extraRuns = N - 1) & Maiden preservation
            const byeCases: Array<{ phrase: string; totalByes: number }> = [
                { phrase: 'bye', totalByes: 1 },
                { phrase: '1 bye', totalByes: 1 },
                { phrase: 'single bye', totalByes: 1 },
                { phrase: '2 byes', totalByes: 2 },
                { phrase: 'three byes', totalByes: 3 },
                { phrase: 'four byes', totalByes: 4 },
                { phrase: '5 byes', totalByes: 5 },
                { phrase: 'bye 6', totalByes: 6 }
            ];
            for (const tc of byeCases) {
                const s0 = createVoiceTestState();
                const { outcome, next } = applyImmediateUtterance(tc.phrase, s0, 'Test 114 Bye');
                assertEqual(
                    (outcome.action as Extract<Action, { type: 'FINALIZE_DELIVERY' }>).payload.extraRuns,
                    tc.totalByes - 1,
                    `Bye payload extraRuns offset for "${tc.phrase}"`
                );
                const live = next.match.liveInnings;
                assertEqual(live.score, tc.totalByes, `Bye score for "${tc.phrase}"`);
                assertEqual(live.extras.byes, tc.totalByes, `Bye extras for "${tc.phrase}"`);
                assertEqual(live.balls, 1, `Bye legal balls for "${tc.phrase}"`);
                assertEqual(live.batsmen['Rohit'].balls, 1, `Bye striker balls for "${tc.phrase}"`);
                assertEqual(live.bowlers['Bumrah'].balls, 1, `Bye bowler balls for "${tc.phrase}"`);
                assertEqual(live.bowlers['Bumrah'].runs, 0, `Bye must not charge bowler for "${tc.phrase}"`);
                assertEqual(getActiveStriker(next), tc.totalByes % 2 === 1 ? 'Virat' : 'Rohit', `Bye strike rotation for "${tc.phrase}"`);
                assertDeepEqual(live.overLog, [`${tc.totalByes}b`], `Bye overLog for "${tc.phrase}"`);
            }
            // Maiden preserved across 5 dots + 2 byes
            let maidenState = createVoiceTestState();
            for (let i = 0; i < 5; i++) {
                maidenState = applyImmediateUtterance('dot ball', maidenState, 'Test 114 Maiden dot').next;
            }
            maidenState = applyImmediateUtterance('2 byes', maidenState, 'Test 114 Maiden bye').next;
            assertEqual(maidenState.match.liveInnings.score, 2, 'Maiden+byes team score');
            assertEqual(maidenState.match.liveInnings.extras.byes, 2, 'Maiden+byes extras');
            assertEqual(maidenState.match.liveInnings.bowlers['Bumrah'].runs, 0, 'Maiden+byes bowler runs');
            assertEqual(maidenState.match.liveInnings.bowlers['Bumrah'].maidens, 1, 'Byes must preserve bowler maiden');
            assertEqual(maidenState.match.liveInnings.overs.length, 1, 'Maiden over archived');

            // 6. Leg-byes 1-6 (enabled vs disabled)
            const lbCases: Array<{ phrase: string; totalLb: number }> = [
                { phrase: 'leg bye', totalLb: 1 },
                { phrase: 'leg-bye', totalLb: 1 },
                { phrase: '1 leg bye', totalLb: 1 },
                { phrase: 'lb 1', totalLb: 1 },
                { phrase: '2 leg byes', totalLb: 2 },
                { phrase: '3 leg byes', totalLb: 3 },
                { phrase: 'four leg byes', totalLb: 4 },
                { phrase: 'leg bye 6', totalLb: 6 }
            ];
            for (const tc of lbCases) {
                const s0 = createVoiceTestState({ settings: { enableLegByes: true } });
                const { outcome, next } = applyImmediateUtterance(tc.phrase, s0, 'Test 114 LegBye');
                assertEqual(
                    (outcome.action as Extract<Action, { type: 'FINALIZE_DELIVERY' }>).payload.extraRuns,
                    tc.totalLb - 1,
                    `Leg-bye payload extraRuns offset for "${tc.phrase}"`
                );
                const live = next.match.liveInnings;
                assertEqual(live.score, tc.totalLb, `Leg-bye score for "${tc.phrase}"`);
                assertEqual(live.extras.legbyes, tc.totalLb, `Leg-bye extras for "${tc.phrase}"`);
                assertEqual(live.bowlers['Bumrah'].runs, 0, `Leg-bye bowler runs for "${tc.phrase}"`);
                assertEqual(getActiveStriker(next), tc.totalLb % 2 === 1 ? 'Virat' : 'Rohit', `Leg-bye strike rotation for "${tc.phrase}"`);
                assertDeepEqual(live.overLog, [`${tc.totalLb}lb`], `Leg-bye overLog for "${tc.phrase}"`);
            }
            for (const disabledLbPhrase of ['leg bye', '3 leg byes', 'leg byes']) {
                const sDisabled = createVoiceTestState({ settings: { enableLegByes: false } });
                const fpBefore = buildStateFingerprint(sDisabled);
                const blocked = parseVoiceUtterance(disabledLbPhrase, sDisabled);
                assert(
                    blocked.type === 'BLOCKED' && blocked.code === 'LEGBYES_DISABLED',
                    `Expected BLOCKED(LEGBYES_DISABLED) for "${disabledLbPhrase}" when enableLegByes=false`,
                    blocked
                );
                assertEqual(buildStateFingerprint(sDisabled), fpBefore, 'Blocked leg-bye must not mutate state');
            }

            // 7. Standard wickets (immediate apply, bowler wicket credited, FOW recorded)
            const wicketPhrases = [
                'bowled', 'clean bowled', 'bowled by Bumrah', 'caught', 'catch', 'caught out',
                'caught behind', 'caught by Bumrah', 'caught and bowled', 'c&b', 'c & b',
                'lbw', 'leg before', 'leg before wicket', 'stumped', 'stumping', 'hit wicket'
            ];
            for (const phrase of wicketPhrases) {
                const s0 = createVoiceTestState({ score: 12 });
                const { outcome, next } = applyImmediateUtterance(phrase, s0, 'Test 114 Standard Wicket');
                assertDeepEqual(outcome.action, { type: 'ADD_WICKET' }, `Standard wicket action for "${phrase}"`);
                const live = next.match.liveInnings;
                assertEqual(live.wickets, 1, `Wicket count for "${phrase}"`);
                assertEqual(live.balls, 1, `Wicket legal balls for "${phrase}"`);
                assertEqual(live.bowlers['Bumrah'].wickets, 1, `Bowler credited wicket for "${phrase}"`);
                assertEqual(live.bowlers['Bumrah'].balls, 1, `Bowler balls for "${phrase}"`);
                assertEqual(live.batsmen['Rohit'].balls, 1, `Dismissed striker balls faced for "${phrase}"`);
                assert(live.outBatsmen.includes('Rohit'), `Striker added to outBatsmen for "${phrase}"`);
                assertEqual(live.currentBatsman1, '', `Striker slot cleared after "${phrase}"`);
                assertDeepEqual(live.overLog, ['W'], `Wicket overLog for "${phrase}"`);
                assertDeepEqual(
                    live.fow,
                    [{ wicket: 1, score: 12, batsman: 'Rohit', overs: '0.1' }],
                    `FOW recorded for "${phrase}"`
                );
            }
            // Valid attribution with alphanumeric bowler name (B1)
            for (const attrPhrase of ['bowled by B1', 'caught by B1']) {
                const sB1 = createVoiceTestState({ team2Players: ['B1', 'B2', 'B3', 'B4'] });
                const { outcome, next } = applyImmediateUtterance(attrPhrase, sB1, 'Test 114 Attribution');
                assertDeepEqual(outcome.action, { type: 'ADD_WICKET' }, `Valid attribution "${attrPhrase}" dispatches ADD_WICKET`);
                assertEqual(next.match.liveInnings.wickets, 1, `Attribution wicket count for "${attrPhrase}"`);
                assertEqual(next.match.liveInnings.bowlers['B1'].wickets, 1, `Attribution bowler B1 wicket for "${attrPhrase}"`);
            }

            // 8. Clear run-outs (role, end, active batter name, alphanumeric name, bye accrual, 1-char exclusion)
            const runOutCases: Array<{
                phrase: string;
                team1?: string[];
                expectedOut: string;
                expectedSurvivor: string;
                expectedRuns: number;
                expectedAccrue: 'batsman' | 'byes';
                expectedIsStriker: boolean;
            }> = [
                { phrase: 'striker run out 0', expectedOut: 'Rohit', expectedSurvivor: 'Virat', expectedRuns: 0, expectedAccrue: 'byes', expectedIsStriker: true },
                { phrase: 'striker run out 1 run', expectedOut: 'Rohit', expectedSurvivor: 'Virat', expectedRuns: 1, expectedAccrue: 'batsman', expectedIsStriker: true },
                { phrase: "run out striker's end 2 runs", expectedOut: 'Rohit', expectedSurvivor: 'Virat', expectedRuns: 2, expectedAccrue: 'batsman', expectedIsStriker: true },
                { phrase: 'non striker run out 0', expectedOut: 'Virat', expectedSurvivor: 'Rohit', expectedRuns: 0, expectedAccrue: 'byes', expectedIsStriker: false },
                { phrase: 'non-striker run out 1 run', expectedOut: 'Virat', expectedSurvivor: 'Rohit', expectedRuns: 1, expectedAccrue: 'batsman', expectedIsStriker: false },
                { phrase: "bowler's end run out 3 runs", expectedOut: 'Virat', expectedSurvivor: 'Rohit', expectedRuns: 3, expectedAccrue: 'batsman', expectedIsStriker: false },
                { phrase: 'Rohit run out 1', expectedOut: 'Rohit', expectedSurvivor: 'Virat', expectedRuns: 1, expectedAccrue: 'batsman', expectedIsStriker: true },
                { phrase: 'Virat run out 2', expectedOut: 'Virat', expectedSurvivor: 'Rohit', expectedRuns: 2, expectedAccrue: 'batsman', expectedIsStriker: false },
                { phrase: 'P1 run out 1', team1: ['P1', 'P2', 'P3', 'P4'], expectedOut: 'P1', expectedSurvivor: 'P2', expectedRuns: 1, expectedAccrue: 'batsman', expectedIsStriker: true },
                { phrase: 'P2 run out 2', team1: ['P1', 'P2', 'P3', 'P4'], expectedOut: 'P2', expectedSurvivor: 'P1', expectedRuns: 2, expectedAccrue: 'batsman', expectedIsStriker: false },
                { phrase: 'striker run out 1 bye', expectedOut: 'Rohit', expectedSurvivor: 'Virat', expectedRuns: 1, expectedAccrue: 'byes', expectedIsStriker: true },
                { phrase: 'striker run out after a single', team1: ['A', 'B', 'C', 'D'], expectedOut: 'A', expectedSurvivor: 'B', expectedRuns: 1, expectedAccrue: 'batsman', expectedIsStriker: true }
            ];
            for (const tc of runOutCases) {
                const s0 = createVoiceTestState(tc.team1 ? { team1Players: tc.team1 } : {});
                const { next } = applyImmediateUtterance(tc.phrase, s0, 'Test 114 RunOut');
                const live = next.match.liveInnings;
                const strikerName = tc.team1 ? tc.team1[0] : 'Rohit';
                assertEqual(live.wickets, 1, `Run-out wicket count for "${tc.phrase}"`);
                assertEqual(live.balls, 1, `Run-out legal balls for "${tc.phrase}"`);
                assertEqual(live.bowlers['Bumrah'].wickets, 0, `Bowler NOT credited run-out wicket for "${tc.phrase}"`);
                assertEqual(live.bowlers['Bumrah'].balls, 1, `Bowler balls for "${tc.phrase}"`);
                assertEqual(live.batsmen[strikerName].balls, 1, `Striker balls faced on run-out for "${tc.phrase}"`);
                assertEqual(live.score, tc.expectedRuns, `Run-out score for "${tc.phrase}"`);
                if (tc.expectedAccrue === 'batsman' && tc.expectedRuns > 0) {
                    assertEqual(live.batsmen[strikerName].runs, tc.expectedRuns, `Run-out bat runs for "${tc.phrase}"`);
                    assertEqual(live.bowlers['Bumrah'].runs, tc.expectedRuns, `Run-out bowler runs for "${tc.phrase}"`);
                    assertEqual(live.extras.byes, 0, `Run-out bat must not add byes for "${tc.phrase}"`);
                } else {
                    assertEqual(live.extras.byes, tc.expectedRuns, `Run-out bye extras for "${tc.phrase}"`);
                    assertEqual(live.bowlers['Bumrah'].runs, 0, `Run-out bye must not charge bowler for "${tc.phrase}"`);
                }
                assert(live.outBatsmen.includes(tc.expectedOut), `Correct batter dismissed for "${tc.phrase}"`, live.outBatsmen);
                const expectedSurvivorActive = tc.expectedRuns % 2 !== 0 ? tc.expectedIsStriker : !tc.expectedIsStriker;
                assertEqual(
                    live.batsmen[tc.expectedSurvivor].active,
                    expectedSurvivorActive,
                    `Surviving batter strike after "${tc.phrase}"`
                );
                const expectedLog = tc.expectedRuns === 0
                    ? 'W-RO'
                    : `${tc.expectedRuns}${tc.expectedAccrue === 'byes' ? 'b' : ''}+W-RO`;
                assertDeepEqual(live.overLog, [expectedLog], `Run-out overLog for "${tc.phrase}"`);
                assertDeepEqual(
                    live.fow,
                    [{ wicket: 1, score: tc.expectedRuns, batsman: tc.expectedOut, overs: '0.1' }],
                    `Run-out FOW for "${tc.phrase}"`
                );
            }

            // 9. ASR Robustness: Dictation period, homophones, "for bye" fix, run plurals & positional numbers
            const asrDotCases: Array<{ phrase: string; expectedRuns: number }> = [
                { phrase: '.', expectedRuns: 0 },
                { phrase: '. ball', expectedRuns: 0 },
                { phrase: 'four.', expectedRuns: 4 },
                { phrase: 'dotball', expectedRuns: 0 },
                { phrase: 'dot bowl', expectedRuns: 0 },
                { phrase: 'dots', expectedRuns: 0 },
                { phrase: 'dart', expectedRuns: 0 },
                { phrase: 'dart ball', expectedRuns: 0 },
                { phrase: 'dote ball', expectedRuns: 0 },
                { phrase: 'dott', expectedRuns: 0 },
                { phrase: 'dark ball', expectedRuns: 0 },
                { phrase: 'dog ball', expectedRuns: 0 },
                { phrase: 'dock ball', expectedRuns: 0 },
                { phrase: 'doc ball', expectedRuns: 0 },
                { phrase: 'doubt ball', expectedRuns: 0 },
                { phrase: 'got ball', expectedRuns: 0 },
                { phrase: 'thought ball', expectedRuns: 0 },
                { phrase: 'god ball', expectedRuns: 0 },
                { phrase: 'fours', expectedRuns: 4 },
                { phrase: 'sixes', expectedRuns: 6 },
                { phrase: 'singles', expectedRuns: 1 },
                { phrase: 'doubles', expectedRuns: 2 },
                { phrase: 'triples', expectedRuns: 3 },
                { phrase: 'won', expectedRuns: 1 },
                { phrase: 'won run', expectedRuns: 1 },
                { phrase: 'to', expectedRuns: 2 },
                { phrase: 'too', expectedRuns: 2 },
                { phrase: 'to runs', expectedRuns: 2 },
                { phrase: 'too runs', expectedRuns: 2 },
                { phrase: 'for', expectedRuns: 4 },
                { phrase: 'fore', expectedRuns: 4 },
                { phrase: 'for runs', expectedRuns: 4 },
                { phrase: 'hit for 4', expectedRuns: 4 }
            ];
            for (const tc of asrDotCases) {
                const s0 = createVoiceTestState();
                const { outcome, next } = applyImmediateUtterance(tc.phrase, s0, 'Test 114 ASR Runs/Dot');
                assertDeepEqual(outcome.action, { type: 'ADD_RUNS', payload: { runs: tc.expectedRuns } }, `ASR run action for "${tc.phrase}"`);
                assertEqual(next.match.liveInnings.score, tc.expectedRuns, `ASR run score for "${tc.phrase}"`);
            }

            const asrWideCases: Array<{ phrase: string; extraRuns: number }> = [
                { phrase: 'wide.', extraRuns: 0 },
                { phrase: 'white ball', extraRuns: 0 },
                { phrase: 'white balls', extraRuns: 0 },
                { phrase: 'whiteball', extraRuns: 0 },
                { phrase: 'wideball', extraRuns: 0 },
                { phrase: 'wide bowl', extraRuns: 0 },
                { phrase: 'white bowl', extraRuns: 0 },
                { phrase: 'wild ball', extraRuns: 0 },
                { phrase: 'wides', extraRuns: 0 },
                { phrase: 'whites', extraRuns: 0 },
                { phrase: 'white', extraRuns: 0 },
                { phrase: '2 white balls', extraRuns: 1 }
            ];
            for (const tc of asrWideCases) {
                const s0 = createVoiceTestState();
                const { outcome, next } = applyImmediateUtterance(tc.phrase, s0, 'Test 114 ASR Wide');
                assertDeepEqual(
                    outcome.action,
                    { type: 'FINALIZE_DELIVERY', payload: { type: 'wide', extraRuns: tc.extraRuns, accrueTo: 'byes' } },
                    `ASR wide action for "${tc.phrase}"`
                );
                assertEqual(next.match.liveInnings.score, 1 + tc.extraRuns, `ASR wide score for "${tc.phrase}"`);
            }

            const asrNoBallCases: Array<{ phrase: string; extraRuns: number; accrueTo: 'batsman' | 'byes' }> = [
                { phrase: 'noble', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'nobles', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'nobel', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'nobels', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'know ball', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'knowball', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'no bowl', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'nobowl', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'know bowl', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'no bull', extraRuns: 0, accrueTo: 'byes' },
                { phrase: 'noble 4 off the bat', extraRuns: 4, accrueTo: 'batsman' }
            ];
            for (const tc of asrNoBallCases) {
                const s0 = createVoiceTestState();
                const { outcome, next } = applyImmediateUtterance(tc.phrase, s0, 'Test 114 ASR NoBall');
                assertDeepEqual(
                    outcome.action,
                    { type: 'FINALIZE_DELIVERY', payload: { type: 'noball', extraRuns: tc.extraRuns, accrueTo: tc.accrueTo } },
                    `ASR noball action for "${tc.phrase}"`
                );
                assertEqual(next.match.liveInnings.score, 1 + tc.extraRuns, `ASR noball score for "${tc.phrase}"`);
            }

            const asrByeCases: Array<{ phrase: string; totalByes: number }> = [
                { phrase: 'buy', totalByes: 1 },
                { phrase: 'byte', totalByes: 1 },
                { phrase: 'by', totalByes: 1 },
                { phrase: 'bi', totalByes: 1 },
                { phrase: 'for bye', totalByes: 4 },
                { phrase: 'for byes', totalByes: 4 },
                { phrase: 'bye for 2', totalByes: 2 },
                { phrase: 'byes for 2', totalByes: 2 },
                { phrase: '2 bye', totalByes: 2 },
                { phrase: '2 buys', totalByes: 2 },
                { phrase: '2 bi', totalByes: 2 },
                { phrase: 'to byes', totalByes: 2 }
            ];
            for (const tc of asrByeCases) {
                const s0 = createVoiceTestState();
                const { outcome, next } = applyImmediateUtterance(tc.phrase, s0, 'Test 114 ASR Bye');
                assertDeepEqual(
                    outcome.action,
                    { type: 'FINALIZE_DELIVERY', payload: { type: 'bye', extraRuns: tc.totalByes - 1, accrueTo: 'byes' } },
                    `ASR bye action for "${tc.phrase}"`
                );
                assertEqual(next.match.liveInnings.score, tc.totalByes, `ASR bye score for "${tc.phrase}"`);
            }

            const asrLegByeCases: Array<{ phrase: string; totalLb: number }> = [
                { phrase: 'for leg bye', totalLb: 4 },
                { phrase: 'for leg byes', totalLb: 4 },
                { phrase: 'leg buy', totalLb: 1 },
                { phrase: 'leg by', totalLb: 1 },
                { phrase: 'leg bi', totalLb: 1 }
            ];
            for (const tc of asrLegByeCases) {
                const s0 = createVoiceTestState({ settings: { enableLegByes: true } });
                const { outcome, next } = applyImmediateUtterance(tc.phrase, s0, 'Test 114 ASR LegBye');
                assertDeepEqual(
                    outcome.action,
                    { type: 'FINALIZE_DELIVERY', payload: { type: 'legbye', extraRuns: tc.totalLb - 1, accrueTo: 'byes' } },
                    `ASR legbye action for "${tc.phrase}"`
                );
                assertEqual(next.match.liveInnings.score, tc.totalLb, `ASR legbye score for "${tc.phrase}"`);
            }

            const asrWicketCases: Array<{ phrase: string; dismissalKind: 'stumped' | 'bowled' | 'caught' }> = [
                { phrase: 'stump', dismissalKind: 'stumped' },
                { phrase: 'stumps', dismissalKind: 'stumped' },
                { phrase: 'bold', dismissalKind: 'bowled' },
                { phrase: 'bald', dismissalKind: 'bowled' },
                { phrase: 'cot', dismissalKind: 'caught' },
                { phrase: 'court behind', dismissalKind: 'caught' },
                { phrase: 'court and bold', dismissalKind: 'caught' },
                { phrase: 'caught by Bumrah', dismissalKind: 'caught' },
                { phrase: 'caught by White', dismissalKind: 'caught' },
                { phrase: 'caught by Noble', dismissalKind: 'caught' },
                { phrase: 'caught by Bold', dismissalKind: 'caught' },
                { phrase: 'bowled by Shami', dismissalKind: 'bowled' },
                { phrase: 'bowled by White', dismissalKind: 'bowled' },
                { phrase: 'stumped by Dhoni', dismissalKind: 'stumped' },
                { phrase: 'stumped by Noble', dismissalKind: 'stumped' },
                { phrase: 'caught behind by White', dismissalKind: 'caught' },
                { phrase: 'caught behind by Bold', dismissalKind: 'caught' },
                { phrase: 'caught behind by Buy', dismissalKind: 'caught' },
                { phrase: 'caught at slip by White', dismissalKind: 'caught' },
                { phrase: 'court behind by White', dismissalKind: 'caught' },
                { phrase: 'court by White', dismissalKind: 'caught' },
                { phrase: 'caught to slip', dismissalKind: 'caught' }
            ];
            for (const tc of asrWicketCases) {
                const s0 = createVoiceTestState();
                const { outcome, next } = applyImmediateUtterance(tc.phrase, s0, 'Test 114 ASR Wicket');
                assertDeepEqual(outcome.action, { type: 'ADD_WICKET' }, `ASR wicket action for "${tc.phrase}"`);
                assertEqual(outcome.dismissalKind, tc.dismissalKind, `ASR wicket dismissalKind for "${tc.phrase}"`);
                assertEqual(next.match.liveInnings.wickets, 1, `ASR wicket count for "${tc.phrase}"`);
            }

            // "court and bold" must still resolve to caught even when a roster player is named "Bold"
            const boldPlayerState = createVoiceTestState({ team2Players: ['Bumrah', 'Bold', 'Siraj', 'Jadeja'] });
            const courtAndBoldWithGuard = applyImmediateUtterance('court and bold', boldPlayerState, 'Test 114 Guarded Bold');
            assertDeepEqual(courtAndBoldWithGuard.outcome.action, { type: 'ADD_WICKET' }, '"court and bold" with Bold in roster dispatches ADD_WICKET');
            assertEqual(courtAndBoldWithGuard.outcome.dismissalKind, 'caught', '"court and bold" with Bold in roster resolves to caught');
            assertEqual(courtAndBoldWithGuard.next.match.liveInnings.wickets, 1, '"court and bold" with Bold in roster increments wickets');
        }

        // =====================================================================
        // Test 115: Follow-Ups, Ambiguity, Low-Confidence, Contradictions & Cancel (AC3)
        // =====================================================================
        console.log("Running Test 115 (Voice Parser: Follow-Ups, Ambiguity, Single-Batsman Guard & Contradictions)...");
        {
            const s0 = createVoiceTestState();
            const fp0 = buildStateFingerprint(s0);

            // 1. Bare "wicket" / "out" -> WICKET_DISMISSAL_TYPE -> voice, tap, and run-out chaining
            for (const bareWkt of ['wicket', 'out', 'howzat', 'striker out']) {
                const o = parseVoiceUtterance(bareWkt, s0);
                assert(
                    o.type === 'NEEDS_FOLLOW_UP' && o.followUp.kind === 'WICKET_DISMISSAL_TYPE',
                    `Expected WICKET_DISMISSAL_TYPE for "${bareWkt}"`,
                    o
                );
                assertEqual(buildStateFingerprint(s0), fp0, `Bare "${bareWkt}" must not mutate state`);
            }
            const wktFollow = (parseVoiceUtterance('wicket', s0) as Extract<VoiceParseOutcome, { type: 'NEEDS_FOLLOW_UP' }>).followUp;
            const wktByVoice = resolveVoiceFollowUpUtterance(wktFollow, 'bowled', s0);
            assert(wktByVoice.type === 'APPLY_ACTION' && wktByVoice.action.type === 'ADD_WICKET', 'Voice "bowled" resolves WICKET_DISMISSAL_TYPE', wktByVoice);
            const wktByTap = resolveVoiceFollowUpSelection(wktFollow, { kind: 'DISMISSAL_TYPE', dismissal: 'caught' }, s0);
            assert(wktByTap.type === 'APPLY_ACTION' && wktByTap.action.type === 'ADD_WICKET', 'Tap "caught" resolves WICKET_DISMISSAL_TYPE', wktByTap);
            const wktChainRo = resolveVoiceFollowUpSelection(wktFollow, { kind: 'DISMISSAL_TYPE', dismissal: 'runout' }, s0);
            assert(
                wktChainRo.type === 'NEEDS_FOLLOW_UP' && wktChainRo.followUp.kind === 'RUN_OUT_DETAILS',
                'Selecting runout from WICKET_DISMISSAL_TYPE chains to RUN_OUT_DETAILS',
                wktChainRo
            );
            const wktChainVoice = resolveVoiceFollowUpUtterance(wktFollow, 'run out non striker 1', s0);
            assert(
                wktChainVoice.type === 'APPLY_ACTION' &&
                wktChainVoice.action.type === 'FINALIZE_DELIVERY' &&
                wktChainVoice.action.payload.type === 'runout' &&
                wktChainVoice.action.payload.pendingRunOutStriker === false &&
                wktChainVoice.action.payload.extraRuns === 1,
                'Voice "run out non striker 1" directly resolves WICKET_DISMISSAL_TYPE',
                wktChainVoice
            );
            // Regression (Gate 2 Shard 1): "no run" inside WICKET_DISMISSAL_TYPE run-out reply must not trigger dismissal negation
            const wktChainRoNoRun = resolveVoiceFollowUpUtterance(wktFollow, 'run out striker no run', s0);
            assert(
                wktChainRoNoRun.type === 'APPLY_ACTION' &&
                wktChainRoNoRun.action.type === 'FINALIZE_DELIVERY' &&
                wktChainRoNoRun.action.payload.type === 'runout' &&
                wktChainRoNoRun.action.payload.extraRuns === 0 &&
                wktChainRoNoRun.action.payload.accrueTo === 'byes' &&
                wktChainRoNoRun.action.payload.pendingRunOutStriker === true,
                'Voice "run out striker no run" in WICKET_DISMISSAL_TYPE must resolve to APPLY_ACTION runout (extraRuns=0, accrueTo=byes, striker=true)',
                wktChainRoNoRun
            );
            const wktChainRoNoRunNext = reducer(s0, wktChainRoNoRun.action);
            assertEqual(wktChainRoNoRunNext.match.liveInnings.wickets, 1, '"run out striker no run" reducer wickets=1');
            assertEqual(wktChainRoNoRunNext.match.liveInnings.score, 0, '"run out striker no run" reducer score=0');
            assert(wktChainRoNoRunNext.match.liveInnings.outBatsmen.includes('Rohit'), '"run out striker no run" dismisses striker');
            assertDeepEqual(wktChainRoNoRunNext.match.liveInnings.overLog, ['W-RO'], '"run out striker no run" overLog');
            const wktChainRoPartialNoRun = resolveVoiceFollowUpUtterance(wktFollow, 'run out no run', s0);
            assert(
                wktChainRoPartialNoRun.type === 'NEEDS_FOLLOW_UP' &&
                wktChainRoPartialNoRun.followUp.kind === 'RUN_OUT_DETAILS' &&
                wktChainRoPartialNoRun.followUp.extraRuns === 0,
                'Voice "run out no run" in WICKET_DISMISSAL_TYPE must chain to RUN_OUT_DETAILS with extraRuns=0',
                wktChainRoPartialNoRun
            );
            assertEqual(buildStateFingerprint(s0), fp0, '"run out no run" chaining must not mutate state');
            // Regression (Gate 2 Shard 1 #1, Challenger BUG-2): negated, dropped/missed & garbled wickets
            const rejectedWicketPhrases = [
                'not bowled', 'not caught', 'not lbw', 'no lbw', 'no catch',
                'dropped catch', 'missed stumping', 'almost bowled', 'never bowled',
                'bowled pizza banana', 'caught the bus yesterday'
            ];
            for (const badWkt of rejectedWicketPhrases) {
                const prim = parseVoiceUtterance(badWkt, s0);
                assert(
                    prim.type === 'NEEDS_FOLLOW_UP' && prim.followUp.kind === 'CLARIFY_UNMAPPED',
                    `Primary "${badWkt}" must return CLARIFY_UNMAPPED`,
                    prim
                );
                assertEqual(buildStateFingerprint(s0), fp0, `Primary "${badWkt}" must not mutate state`);
                const inFollow = resolveVoiceFollowUpUtterance(wktFollow, badWkt, s0);
                assert(
                    inFollow.type === 'NEEDS_FOLLOW_UP' && inFollow.followUp.kind === 'CLARIFY_UNMAPPED',
                    `WICKET_DISMISSAL_TYPE follow-up "${badWkt}" must return CLARIFY_UNMAPPED`,
                    inFollow
                );
                assertEqual(buildStateFingerprint(s0), fp0, `Follow-up "${badWkt}" must not mutate state`);
            }

            // 2. Incomplete run-outs & accrual preservation
            const roBare = parseVoiceUtterance('run out', s0);
            assert(
                roBare.type === 'NEEDS_FOLLOW_UP' &&
                roBare.followUp.kind === 'RUN_OUT_DETAILS' &&
                roBare.followUp.isStriker === null &&
                roBare.followUp.extraRuns === null,
                'Bare "run out" yields RUN_OUT_DETAILS with both fields null',
                roBare
            );
            // Tap step 1 (batter) -> still RUN_OUT_DETAILS -> tap step 2 (runs) -> APPLY_ACTION
            const roStep1 = resolveVoiceFollowUpSelection(roBare.followUp, { kind: 'RUN_OUT_BATTER', isStriker: false }, s0);
            assert(
                roStep1.type === 'NEEDS_FOLLOW_UP' &&
                roStep1.followUp.kind === 'RUN_OUT_DETAILS' &&
                roStep1.followUp.isStriker === false &&
                roStep1.followUp.extraRuns === null,
                'RUN_OUT_BATTER fills batter and waits for runs',
                roStep1
            );
            const roStep2 = resolveVoiceFollowUpSelection(roStep1.followUp, { kind: 'RUN_OUT_RUNS', runs: 1 }, s0);
            assert(
                roStep2.type === 'APPLY_ACTION' &&
                roStep2.action.type === 'FINALIZE_DELIVERY' &&
                roStep2.action.payload.pendingRunOutStriker === false &&
                roStep2.action.payload.extraRuns === 1,
                'RUN_OUT_RUNS completes run-out action',
                roStep2
            );
            // Dispatch resolved RUN_OUT_DETAILS through real reducer()
            const roStep2Next = reducer(s0, roStep2.action);
            assertEqual(roStep2Next.match.liveInnings.score, 1, 'Resolved RUN_OUT_DETAILS reducer score');
            assertEqual(roStep2Next.match.liveInnings.wickets, 1, 'Resolved RUN_OUT_DETAILS reducer wickets');
            assert(roStep2Next.match.liveInnings.outBatsmen.includes('Virat'), 'Resolved RUN_OUT_DETAILS dismisses non-striker');
            assertEqual(roStep2Next.match.liveInnings.bowlers['Bumrah'].wickets, 0, 'Resolved RUN_OUT_DETAILS credits 0 bowler wickets');
            // Regression (Gate 2 Shard 1 #2, Challenger BUG-4): "run out 0" preserves accrueTo='batsman' for subsequent edits
            const roZero = parseVoiceUtterance('run out 0', s0);
            assert(
                roZero.type === 'NEEDS_FOLLOW_UP' &&
                roZero.followUp.kind === 'RUN_OUT_DETAILS' &&
                roZero.followUp.extraRuns === 0 &&
                roZero.followUp.accrueTo === 'batsman',
                '"run out 0" must keep accrueTo=batsman (not byes) in RUN_OUT_DETAILS',
                roZero
            );
            const roZeroUpdatedRuns = resolveVoiceFollowUpSelection(roZero.followUp, { kind: 'RUN_OUT_RUNS', runs: 1 }, s0);
            assert(
                roZeroUpdatedRuns.type === 'NEEDS_FOLLOW_UP' &&
                roZeroUpdatedRuns.followUp.kind === 'RUN_OUT_DETAILS' &&
                roZeroUpdatedRuns.followUp.extraRuns === 1 &&
                roZeroUpdatedRuns.followUp.accrueTo === 'batsman',
                'Updating "run out 0" to 1 run keeps accrueTo=batsman',
                roZeroUpdatedRuns
            );
            const roZeroToOneBat = resolveVoiceFollowUpSelection(roZeroUpdatedRuns.followUp, { kind: 'RUN_OUT_BATTER', isStriker: true }, s0);
            assert(
                roZeroToOneBat.type === 'APPLY_ACTION' &&
                roZeroToOneBat.action.type === 'FINALIZE_DELIVERY' &&
                roZeroToOneBat.action.payload.accrueTo === 'batsman' &&
                roZeroToOneBat.action.payload.extraRuns === 1,
                '"run out 0" -> [1 Run] + [Striker] resolves with accrueTo=batsman',
                roZeroToOneBat
            );
            const roZeroToOneState = reducer(s0, roZeroToOneBat.action);
            assertEqual(roZeroToOneState.match.liveInnings.batsmen['Rohit'].runs, 1, '"run out 0"->1 credits striker runs');
            assertEqual(roZeroToOneState.match.liveInnings.bowlers['Bumrah'].runs, 1, '"run out 0"->1 charges bowler runs');
            assertEqual(roZeroToOneState.match.liveInnings.extras.byes, 0, '"run out 0"->1 must not record extras.byes');
            assertDeepEqual(roZeroToOneState.match.liveInnings.overLog, ['1+W-RO'], '"run out 0"->1 overLog');
            const roZeroVoiceOne = resolveVoiceFollowUpUtterance(roZero.followUp, 'striker 1 run', s0);
            assert(
                roZeroVoiceOne.type === 'APPLY_ACTION' &&
                roZeroVoiceOne.action.type === 'FINALIZE_DELIVERY' &&
                roZeroVoiceOne.action.payload.accrueTo === 'batsman' &&
                roZeroVoiceOne.action.payload.extraRuns === 1,
                '"run out 0" -> voice "striker 1 run" resolves with accrueTo=batsman',
                roZeroVoiceOne
            );
            const roZeroDirectStriker = resolveVoiceFollowUpSelection(roZero.followUp, { kind: 'RUN_OUT_BATTER', isStriker: true }, s0);
            assert(
                roZeroDirectStriker.type === 'APPLY_ACTION' &&
                roZeroDirectStriker.action.type === 'FINALIZE_DELIVERY' &&
                roZeroDirectStriker.action.payload.extraRuns === 0 &&
                roZeroDirectStriker.action.payload.accrueTo === 'byes',
                '"run out 0" + [Striker] directly dispatches extraRuns=0, accrueTo=byes',
                roZeroDirectStriker
            );
            const roZeroDirectState = reducer(s0, roZeroDirectStriker.action);
            assertEqual(roZeroDirectState.match.liveInnings.score, 0, 'Direct "run out 0" reducer score=0');
            assertDeepEqual(roZeroDirectState.match.liveInnings.overLog, ['W-RO'], 'Direct "run out 0" overLog');
            // Single-breath voice resolution on bare run-out
            const roOneBreath = resolveVoiceFollowUpUtterance(roBare.followUp, 'non striker 2 runs', s0);
            assert(
                roOneBreath.type === 'APPLY_ACTION' &&
                roOneBreath.action.type === 'FINALIZE_DELIVERY' &&
                roOneBreath.action.payload.pendingRunOutStriker === false &&
                roOneBreath.action.payload.extraRuns === 2,
                'Single-breath voice resolves RUN_OUT_DETAILS',
                roOneBreath
            );
            // Partial run-outs: missing runs, missing batter, "non striker out"
            const roMissingRuns = parseVoiceUtterance('striker run out', s0);
            assert(
                roMissingRuns.type === 'NEEDS_FOLLOW_UP' &&
                roMissingRuns.followUp.kind === 'RUN_OUT_DETAILS' &&
                roMissingRuns.followUp.isStriker === true &&
                roMissingRuns.followUp.extraRuns === null,
                '"striker run out" sets isStriker=true, extraRuns=null',
                roMissingRuns
            );
            const roMissingBatter = parseVoiceUtterance('run out 1 run', s0);
            assert(
                roMissingBatter.type === 'NEEDS_FOLLOW_UP' &&
                roMissingBatter.followUp.kind === 'RUN_OUT_DETAILS' &&
                roMissingBatter.followUp.isStriker === null &&
                roMissingBatter.followUp.extraRuns === 1,
                '"run out 1 run" sets isStriker=null, extraRuns=1',
                roMissingBatter
            );
            const nonStrikerOut = parseVoiceUtterance('non striker out', s0);
            assert(
                nonStrikerOut.type === 'NEEDS_FOLLOW_UP' &&
                nonStrikerOut.followUp.kind === 'RUN_OUT_DETAILS' &&
                nonStrikerOut.followUp.isStriker === false,
                '"non striker out" routes directly to RUN_OUT_DETAILS (never WICKET_DISMISSAL_TYPE)',
                nonStrikerOut
            );
            // Accrual preservation: "run out byes" -> "striker 1 run" keeps accrueTo: 'byes'
            const roByes = parseVoiceUtterance('run out byes', s0);
            assert(
                roByes.type === 'NEEDS_FOLLOW_UP' &&
                roByes.followUp.kind === 'RUN_OUT_DETAILS' &&
                roByes.followUp.accrueTo === 'byes',
                '"run out byes" preserves accrueTo=byes on RUN_OUT_DETAILS',
                roByes
            );
            const roByesResolved = resolveVoiceFollowUpUtterance(roByes.followUp, 'striker 1 run', s0);
            assert(
                roByesResolved.type === 'APPLY_ACTION' &&
                roByesResolved.action.type === 'FINALIZE_DELIVERY' &&
                roByesResolved.action.payload.accrueTo === 'byes' &&
                roByesResolved.action.payload.extraRuns === 1,
                'Follow-up voice preserves accrueTo=byes unless bat explicitly stated',
                roByesResolved
            );

            // 3. Single-batsman last-man-standing run-out guard
            const singleBatState = createVoiceTestState({
                team1Players: ['Rohit', 'Virat'],
                currentBatsman1: 'Rohit',
                currentBatsman2: '',
                wickets: 1,
                outBatsmen: ['Virat']
            });
            const lmsNonStriker = parseVoiceUtterance('non striker run out 1', singleBatState);
            assert(
                lmsNonStriker.type === 'BLOCKED' && lmsNonStriker.code === 'INVALID_NON_STRIKER',
                'Single-batsman mode must block non-striker run-out',
                lmsNonStriker
            );
            const lmsBareRo = parseVoiceUtterance('run out', singleBatState);
            assert(
                lmsBareRo.type === 'NEEDS_FOLLOW_UP' &&
                lmsBareRo.followUp.kind === 'RUN_OUT_DETAILS' &&
                lmsBareRo.followUp.nonStrikerName === '',
                'Single-batsman bare run-out has empty nonStrikerName',
                lmsBareRo
            );
            const lmsRejectTap = resolveVoiceFollowUpSelection(lmsBareRo.followUp, { kind: 'RUN_OUT_BATTER', isStriker: false }, singleBatState);
            assert(
                lmsRejectTap.type === 'BLOCKED' && lmsRejectTap.code === 'INVALID_NON_STRIKER',
                'Single-batsman RUN_OUT_BATTER(isStriker=false) must be BLOCKED(INVALID_NON_STRIKER)',
                lmsRejectTap
            );
            const lmsRejectVoice = resolveVoiceFollowUpUtterance(lmsBareRo.followUp, 'non striker 1 run', singleBatState);
            assert(
                lmsRejectVoice.type === 'BLOCKED' && lmsRejectVoice.code === 'INVALID_NON_STRIKER',
                'Single-batsman voice "non striker 1 run" must be BLOCKED(INVALID_NON_STRIKER)',
                lmsRejectVoice
            );
            // Controller DOM check: non-striker button omitted in single-batsman mode
            const harnessLms = createMockRecognitionHarness();
            setVoiceRecognitionFactory(harnessLms.factory);
            mountLiveVoiceState({
                team1Players: ['Rohit', 'Virat'],
                currentBatsman1: 'Rohit',
                currentBatsman2: '',
                wickets: 1,
                outBatsmen: ['Virat']
            });
            handleVoiceRecognitionAlternatives([{ transcript: 'run out', confidence: 0.9 }]);
            const lmsButtons = collectButtons(mockElements['voice-followup-actions']);
            assert(
                !lmsButtons.some(b => /non-?striker/i.test(String(b.textContent || ''))),
                'Single-batsman RUN_OUT_DETAILS UI must omit Non-Striker button',
                lmsButtons.map(b => b.textContent)
            );
            assertEqual(gameState.match.liveInnings.score, 0, 'Single-batsman guard must preserve score=0');

            // 4. Ambiguous wides & custom widePenalty > spokenNumber safety
            for (const ambWide of ['wide 2', 'wide 4', '5 wide']) {
                const o = parseVoiceUtterance(ambWide, s0);
                assert(
                    o.type === 'NEEDS_FOLLOW_UP' && o.followUp.kind === 'DISAMBIGUATE_WIDE',
                    `Expected DISAMBIGUATE_WIDE for "${ambWide}"`,
                    o
                );
                assert(
                    o.followUp.options.every(opt => opt.extraRuns >= 0 && opt.extraRuns <= 6),
                    `All DISAMBIGUATE_WIDE options must satisfy 0<=extraRuns<=6 for "${ambWide}"`,
                    o.followUp.options
                );
            }
            const wide2Follow = (parseVoiceUtterance('wide 2', s0) as Extract<VoiceParseOutcome, { type: 'NEEDS_FOLLOW_UP' }>).followUp;
            const wide2Plus = resolveVoiceFollowUpSelection(wide2Follow, { kind: 'WIDE_EXTRA_RUNS', extraRuns: 2 }, s0);
            assert(
                wide2Plus.type === 'APPLY_ACTION' &&
                wide2Plus.action.type === 'FINALIZE_DELIVERY' &&
                wide2Plus.action.payload.type === 'wide' &&
                wide2Plus.action.payload.extraRuns === 2,
                'DISAMBIGUATE_WIDE tap resolves extraRuns=2',
                wide2Plus
            );
            const wide2PlusState = reducer(s0, wide2Plus.action);
            assertEqual(wide2PlusState.match.liveInnings.score, 3, 'DISAMBIGUATE_WIDE reducer score=3');
            assertEqual(wide2PlusState.match.liveInnings.extras.wides, 1, 'DISAMBIGUATE_WIDE reducer wides=1');
            assertEqual(wide2PlusState.match.liveInnings.extras.byes, 2, 'DISAMBIGUATE_WIDE reducer byes=2');
            // Regression (Gate 2 Shard 1 #3, Challenger BUG-2): DISAMBIGUATE_WIDE negation/garbled guards + valid voice replies
            for (const badWideReply of ['not plus 2', 'not 2 total', 'banana plus 2 pizza']) {
                const resBadWide = resolveVoiceFollowUpUtterance(wide2Follow, badWideReply, s0);
                assert(
                    resBadWide.type === 'NEEDS_FOLLOW_UP' && resBadWide.followUp.kind === 'DISAMBIGUATE_WIDE',
                    `DISAMBIGUATE_WIDE must reject "${badWideReply}" and stay DISAMBIGUATE_WIDE`,
                    resBadWide
                );
            }
            const wideVoiceReplies: Array<{ reply: string; expectedExtra: number; expectedScore: number }> = [
                { reply: 'wide and 2', expectedExtra: 2, expectedScore: 3 },
                { reply: 'plus 2', expectedExtra: 2, expectedScore: 3 },
                { reply: '2 total', expectedExtra: 1, expectedScore: 2 }
            ];
            for (const tc of wideVoiceReplies) {
                const resVoiceWide = resolveVoiceFollowUpUtterance(wide2Follow, tc.reply, s0);
                assert(
                    resVoiceWide.type === 'APPLY_ACTION' &&
                    resVoiceWide.action.type === 'FINALIZE_DELIVERY' &&
                    resVoiceWide.action.payload.type === 'wide' &&
                    resVoiceWide.action.payload.extraRuns === tc.expectedExtra,
                    `DISAMBIGUATE_WIDE voice "${tc.reply}" resolves extraRuns=${tc.expectedExtra}`,
                    resVoiceWide
                );
                const wideVoiceNext = reducer(s0, resVoiceWide.action);
                assertEqual(wideVoiceNext.match.liveInnings.score, tc.expectedScore, `DISAMBIGUATE_WIDE voice "${tc.reply}" reducer score`);
                assertEqual(wideVoiceNext.match.liveInnings.extras.byes, tc.expectedExtra, `DISAMBIGUATE_WIDE voice "${tc.reply}" reducer byes`);
            }
            const customPenaltyState = createVoiceTestState({ settings: { widePenalty: 3 } });
            const widePenaltySingle = parseVoiceUtterance('wide 2', customPenaltyState);
            assert(
                widePenaltySingle.type === 'NEEDS_FOLLOW_UP' &&
                widePenaltySingle.followUp.kind === 'CONFIRM_DELIVERY' &&
                widePenaltySingle.followUp.reason === 'WIDE_PENALTY_SINGLE_OPTION' &&
                widePenaltySingle.followUp.action.type === 'FINALIZE_DELIVERY' &&
                widePenaltySingle.followUp.action.payload.extraRuns === 2,
                'Custom widePenalty=3 with "wide 2" wraps in CONFIRM_DELIVERY(WIDE_PENALTY_SINGLE_OPTION) with non-negative extraRuns=2',
                widePenaltySingle
            );

            // 5. Bare no-ball accrual (NOBALL_ACCRUAL) & no-ball/run-out leg-bye confirmation
            for (const ambNb of ['no ball 4', 'no ball 6', 'no ball six', 'no ball plus 2', '4 off a no ball']) {
                const o = parseVoiceUtterance(ambNb, s0);
                assert(
                    o.type === 'NEEDS_FOLLOW_UP' && o.followUp.kind === 'NOBALL_ACCRUAL',
                    `Expected NOBALL_ACCRUAL for "${ambNb}"`,
                    o
                );
            }
            const nb4Follow = (parseVoiceUtterance('no ball 4', s0) as Extract<VoiceParseOutcome, { type: 'NEEDS_FOLLOW_UP' }>).followUp;
            const nb4Bat = resolveVoiceFollowUpUtterance(nb4Follow, 'off the bat', s0);
            assert(
                nb4Bat.type === 'APPLY_ACTION' &&
                nb4Bat.action.type === 'FINALIZE_DELIVERY' &&
                nb4Bat.action.payload.accrueTo === 'batsman' &&
                nb4Bat.action.payload.extraRuns === 4,
                'NOBALL_ACCRUAL voice "off the bat" credits batsman',
                nb4Bat
            );
            const nb4BatState = reducer(s0, nb4Bat.action);
            assertEqual(nb4BatState.match.liveInnings.score, 5, 'NOBALL_ACCRUAL bat reducer score=5');
            assertEqual(nb4BatState.match.liveInnings.batsmen['Rohit'].runs, 4, 'NOBALL_ACCRUAL bat credits striker 4');
            assertEqual(nb4BatState.match.liveInnings.bowlers['Bumrah'].runs, 5, 'NOBALL_ACCRUAL bat charges bowler 5');
            const nb4Byes = resolveVoiceFollowUpSelection(nb4Follow, { kind: 'NOBALL_ACCRUAL', accrueTo: 'byes' }, s0);
            assert(
                nb4Byes.type === 'APPLY_ACTION' &&
                nb4Byes.action.type === 'FINALIZE_DELIVERY' &&
                nb4Byes.action.payload.accrueTo === 'byes' &&
                nb4Byes.action.payload.extraRuns === 4,
                'NOBALL_ACCRUAL tap "byes" credits byes',
                nb4Byes
            );
            const nb4ByesState = reducer(s0, nb4Byes.action);
            assertEqual(nb4ByesState.match.liveInnings.score, 5, 'NOBALL_ACCRUAL byes reducer score=5');
            assertEqual(nb4ByesState.match.liveInnings.extras.byes, 4, 'NOBALL_ACCRUAL byes credits extras.byes=4');
            assertEqual(nb4ByesState.match.liveInnings.bowlers['Bumrah'].runs, 1, 'NOBALL_ACCRUAL byes charges bowler only penalty=1');
            // Regression (Gate 2 Shard 1 #3, Challenger BUG-2): NOBALL_ACCRUAL negation/uncertainty/garbled guards
            for (const badNbReply of ['not off the bat', 'not byes', 'maybe batsman', 'banana batsman pizza']) {
                const resBadNb = resolveVoiceFollowUpUtterance(nb4Follow, badNbReply, s0);
                assert(
                    resBadNb.type === 'NEEDS_FOLLOW_UP' && resBadNb.followUp.kind === 'NOBALL_ACCRUAL',
                    `NOBALL_ACCRUAL must reject "${badNbReply}" and stay NOBALL_ACCRUAL`,
                    resBadNb
                );
            }
            const sNoLb = createVoiceTestState({ settings: { enableLegByes: false } });
            const nbLbDisabled = parseVoiceUtterance('no ball 2 leg byes', sNoLb);
            assert(
                nbLbDisabled.type === 'BLOCKED' && nbLbDisabled.code === 'LEGBYES_DISABLED',
                '"no ball 2 leg byes" blocked when enableLegByes=false',
                nbLbDisabled
            );
            const nbLbConfirm = parseVoiceUtterance('no ball 2 leg byes', s0);
            assert(
                nbLbConfirm.type === 'NEEDS_FOLLOW_UP' &&
                nbLbConfirm.followUp.kind === 'CONFIRM_DELIVERY' &&
                nbLbConfirm.followUp.reason === 'NOBALL_LEGBYE_AS_BYE',
                '"no ball 2 leg byes" routes to CONFIRM_DELIVERY(NOBALL_LEGBYE_AS_BYE)',
                nbLbConfirm
            );
            const roLbDisabled = parseVoiceUtterance('striker run out 1 leg bye', sNoLb);
            assert(
                roLbDisabled.type === 'BLOCKED' && roLbDisabled.code === 'LEGBYES_DISABLED',
                '"striker run out 1 leg bye" blocked when enableLegByes=false',
                roLbDisabled
            );
            const roLbConfirm = parseVoiceUtterance('striker run out 1 leg bye', s0);
            assert(
                roLbConfirm.type === 'NEEDS_FOLLOW_UP' &&
                roLbConfirm.followUp.kind === 'CONFIRM_DELIVERY' &&
                roLbConfirm.followUp.reason === 'RUNOUT_LEGBYE_AS_BYE',
                '"striker run out 1 leg bye" routes to CONFIRM_DELIVERY(RUNOUT_LEGBYE_AS_BYE)',
                roLbConfirm
            );

            // 6. Bare plural extras (EXTRA_RUNS_COUNT) & exact offset verification
            const pluralCases: Array<{
                phrase: string;
                expectedDeliveryType: 'bye' | 'legbye' | 'noball_bye' | 'noball_legbye';
                selectedRuns: number;
                expectedActionType: 'bye' | 'legbye' | 'noball';
                expectedExtraRuns: number;
            }> = [
                { phrase: 'byes', expectedDeliveryType: 'bye', selectedRuns: 3, expectedActionType: 'bye', expectedExtraRuns: 2 },
                { phrase: 'leg byes', expectedDeliveryType: 'legbye', selectedRuns: 2, expectedActionType: 'legbye', expectedExtraRuns: 1 },
                { phrase: 'no ball byes', expectedDeliveryType: 'noball_bye', selectedRuns: 3, expectedActionType: 'noball', expectedExtraRuns: 3 },
                { phrase: 'no ball leg byes', expectedDeliveryType: 'noball_legbye', selectedRuns: 2, expectedActionType: 'noball', expectedExtraRuns: 2 }
            ];
            for (const tc of pluralCases) {
                const o = parseVoiceUtterance(tc.phrase, s0);
                assert(
                    o.type === 'NEEDS_FOLLOW_UP' &&
                    o.followUp.kind === 'EXTRA_RUNS_COUNT' &&
                    o.followUp.deliveryType === tc.expectedDeliveryType,
                    `Expected EXTRA_RUNS_COUNT(${tc.expectedDeliveryType}) for "${tc.phrase}"`,
                    o
                );
                const resolved = resolveVoiceFollowUpSelection(o.followUp, { kind: 'EXTRA_RUNS_COUNT', runs: tc.selectedRuns }, s0);
                assert(
                    resolved.type === 'APPLY_ACTION' &&
                    resolved.action.type === 'FINALIZE_DELIVERY' &&
                    resolved.action.payload.type === tc.expectedActionType &&
                    resolved.action.payload.extraRuns === tc.expectedExtraRuns,
                    `EXTRA_RUNS_COUNT offset for "${tc.phrase}" with runs=${tc.selectedRuns}`,
                    resolved
                );
                const resolvedState = reducer(s0, resolved.action);
                const expectedScore = tc.expectedActionType === 'noball' ? 1 + tc.selectedRuns : tc.selectedRuns;
                assertEqual(resolvedState.match.liveInnings.score, expectedScore, `EXTRA_RUNS_COUNT reducer score for "${tc.phrase}"`);
            }
            // Voice resolution for EXTRA_RUNS_COUNT ("three" on "byes")
            const byesFollow = (parseVoiceUtterance('byes', s0) as Extract<VoiceParseOutcome, { type: 'NEEDS_FOLLOW_UP' }>).followUp;
            const byesVoiceThree = resolveVoiceFollowUpUtterance(byesFollow, 'three', s0);
            assert(
                byesVoiceThree.type === 'APPLY_ACTION' &&
                byesVoiceThree.action.type === 'FINALIZE_DELIVERY' &&
                byesVoiceThree.action.payload.type === 'bye' &&
                byesVoiceThree.action.payload.extraRuns === 2,
                'EXTRA_RUNS_COUNT voice "three" resolves to bye extraRuns=2',
                byesVoiceThree
            );
            const byesVoiceState = reducer(s0, byesVoiceThree.action);
            assertEqual(byesVoiceState.match.liveInnings.score, 3, 'EXTRA_RUNS_COUNT voice "three" reducer score=3');
            assertEqual(byesVoiceState.match.liveInnings.extras.byes, 3, 'EXTRA_RUNS_COUNT voice "three" reducer extras.byes=3');

            // 7. Low-confidence confirmation vs confidence === 0 immediate apply
            assertEqual(LOW_CONFIDENCE_THRESHOLD, 0.55, 'LOW_CONFIDENCE_THRESHOLD contract');
            const lowConf = parseVoiceUtterance('four', s0, { confidence: 0.42 });
            assert(
                lowConf.type === 'NEEDS_FOLLOW_UP' &&
                lowConf.followUp.kind === 'CONFIRM_DELIVERY' &&
                lowConf.followUp.reason === 'LOW_CONFIDENCE',
                'Confidence 0.42 must route to CONFIRM_DELIVERY(LOW_CONFIDENCE)',
                lowConf
            );
            const confirmed = resolveVoiceFollowUpSelection(lowConf.followUp, { kind: 'CONFIRM_APPLY' }, s0);
            assert(confirmed.type === 'APPLY_ACTION', 'CONFIRM_APPLY dispatches held action', confirmed);
            const confirmedState = reducer(s0, confirmed.action);
            assertEqual(confirmedState.match.liveInnings.score, 4, 'CONFIRM_DELIVERY tap reducer score=4');
            assertEqual(confirmedState.match.liveInnings.batsmen['Rohit'].fours, 1, 'CONFIRM_DELIVERY tap reducer fours=1');
            const confirmedVoice = resolveVoiceFollowUpUtterance(lowConf.followUp, 'yes', s0);
            assert(confirmedVoice.type === 'APPLY_ACTION', 'CONFIRM_DELIVERY voice "yes" resolves to APPLY_ACTION', confirmedVoice);
            assertEqual(reducer(s0, confirmedVoice.action).match.liveInnings.score, 4, 'CONFIRM_DELIVERY voice "yes" reducer score=4');
            const cancelledConfirm = resolveVoiceFollowUpUtterance(lowConf.followUp, 'cancel', s0);
            assert(cancelledConfirm.type === 'CANCELLED', 'Voice "cancel" cancels active follow-up', cancelledConfirm);

            const zeroConf = parseVoiceUtterance('four', s0, { confidence: 0 });
            assert(zeroConf.type === 'APPLY_ACTION', 'Confidence === 0 (Android/Chromium quirk) must apply immediately', zeroConf);
            const boundaryConf = parseVoiceUtterance('four', s0, { confidence: 0.55 });
            assert(boundaryConf.type === 'APPLY_ACTION', 'Confidence === 0.55 must apply immediately', boundaryConf);

            // 8. Contradictions, negations & unmapped/garbled phrases -> CLARIFY_UNMAPPED, zero mutation
            const unmappedPhrases = [
                'not out', "that's not out", 'two or four', 'wide or bye',
                'wide no ball', 'wide leg bye', 'bye leg bye', 'leg bye leg bye',
                'stumped off a wide', 'wide stumped', 'no ball run out', 'no ball bowled',
                'bowled 2 runs', 'caught 4 runs', 'non striker bowled', 'Virat bowled',
                '1 run 2 runs', 'bowled caught', '7 runs', '0 byes', '10 byes',
                '', 'hello testing', 'good ball mate'
            ];
            for (const phrase of unmappedPhrases) {
                const o = parseVoiceUtterance(phrase, s0);
                assert(
                    o.type === 'NEEDS_FOLLOW_UP' && o.followUp.kind === 'CLARIFY_UNMAPPED',
                    `Expected CLARIFY_UNMAPPED for "${phrase}"`,
                    o
                );
                assertEqual(buildStateFingerprint(s0), fp0, `Unmapped "${phrase}" must not mutate state`);
            }
            // Regression (Gate 2 Shard 1 #5): multi-word numeric batter names must not strip "10" from "bowled 10"
            const numNameState = createVoiceTestState({
                team1Players: ['Player 10', 'Player 11', 'Player 12', 'Player 13']
            });
            const bowledTen = parseVoiceUtterance('bowled 10', numNameState);
            assert(
                bowledTen.type === 'NEEDS_FOLLOW_UP' && bowledTen.followUp.kind === 'CLARIFY_UNMAPPED',
                '"bowled 10" with batters ["Player 10", "Player 11"] must return CLARIFY_UNMAPPED (never ADD_WICKET)',
                bowledTen
            );

            // 9. Alternatives fallback rules (interpretVoiceAlternatives)
            const altFallback = interpretVoiceAlternatives(
                [{ transcript: 'hello blur', confidence: 0.9 }, { transcript: 'four', confidence: 0.85 }],
                s0
            );
            assert(
                altFallback.type === 'APPLY_ACTION' &&
                altFallback.action.type === 'ADD_RUNS' &&
                altFallback.action.payload.runs === 4,
                'interpretVoiceAlternatives adopts unique valid fallback when alt[0] is unmapped',
                altFallback
            );
            const altConflict = interpretVoiceAlternatives(
                [
                    { transcript: 'hello blur', confidence: 0.9 },
                    { transcript: 'two', confidence: 0.85 },
                    { transcript: 'four', confidence: 0.8 }
                ],
                s0
            );
            assert(
                altConflict.type === 'NEEDS_FOLLOW_UP' && altConflict.followUp.kind === 'CLARIFY_UNMAPPED',
                'interpretVoiceAlternatives must not guess between conflicting fallback deliveries',
                altConflict
            );
            // Regression (Gate 2 Shard 1 #4): higher-ranked follow-up alt ("wicket") prevents lower-ranked "four" auto-apply
            const altFollowUpBlocksLower = interpretVoiceAlternatives(
                [
                    { transcript: 'garbled blah', confidence: 0.9 },
                    { transcript: 'wicket', confidence: 0.85 },
                    { transcript: 'four', confidence: 0.65 }
                ],
                s0
            );
            assert(
                altFollowUpBlocksLower.type === 'NEEDS_FOLLOW_UP' &&
                altFollowUpBlocksLower.followUp.kind === 'CLARIFY_UNMAPPED',
                'interpretVoiceAlternatives must fail closed (never auto-apply lower-ranked "four" over higher-ranked "wicket")',
                altFollowUpBlocksLower
            );
            const altNoOverride = interpretVoiceAlternatives(
                [{ transcript: 'wicket', confidence: 0.9 }, { transcript: 'four', confidence: 0.95 }],
                s0
            );
            assert(
                altNoOverride.type === 'NEEDS_FOLLOW_UP' && altNoOverride.followUp.kind === 'WICKET_DISMISSAL_TYPE',
                'interpretVoiceAlternatives must not override recognized alt[0] follow-up with alt[1]',
                altNoOverride
            );

            // Phase 2 (Task 2.1): N-best top-level recovery for low-confidence, structured follow-ups, and blocked intents
            const altLowConfDot = interpretVoiceAlternatives(
                [{ transcript: 'unmapped blah', confidence: 0.9 }, { transcript: 'dot', confidence: 0.40 }],
                s0
            );
            assert(
                altLowConfDot.type === 'NEEDS_FOLLOW_UP' &&
                altLowConfDot.followUp.kind === 'CONFIRM_DELIVERY' &&
                altLowConfDot.followUp.reason === 'LOW_CONFIDENCE' &&
                altLowConfDot.followUp.action.type === 'ADD_RUNS' &&
                altLowConfDot.followUp.action.payload.runs === 0,
                'interpretVoiceAlternatives recovers rank-2 low-confidence "dot" as CONFIRM_DELIVERY(LOW_CONFIDENCE)',
                altLowConfDot
            );
            const altLowConfWide = interpretVoiceAlternatives(
                [{ transcript: 'unmapped blah', confidence: 0.9 }, { transcript: 'wide ball', confidence: 0.35 }],
                s0
            );
            assert(
                altLowConfWide.type === 'NEEDS_FOLLOW_UP' &&
                altLowConfWide.followUp.kind === 'CONFIRM_DELIVERY' &&
                altLowConfWide.followUp.reason === 'LOW_CONFIDENCE' &&
                altLowConfWide.followUp.action.type === 'FINALIZE_DELIVERY' &&
                altLowConfWide.followUp.action.payload.type === 'wide' &&
                altLowConfWide.followUp.action.payload.extraRuns === 0 &&
                altLowConfWide.followUp.action.payload.accrueTo === 'byes',
                'interpretVoiceAlternatives recovers rank-2 low-confidence "wide ball" as CONFIRM_DELIVERY(LOW_CONFIDENCE)',
                altLowConfWide
            );
            const altFollowByes = interpretVoiceAlternatives(
                [{ transcript: 'unmapped blah', confidence: 0.9 }, { transcript: 'byes', confidence: 0.85 }],
                s0
            );
            assert(
                altFollowByes.type === 'NEEDS_FOLLOW_UP' &&
                altFollowByes.followUp.kind === 'EXTRA_RUNS_COUNT' &&
                altFollowByes.followUp.deliveryType === 'bye',
                'interpretVoiceAlternatives recovers rank-2 "byes" as EXTRA_RUNS_COUNT(bye)',
                altFollowByes
            );
            const altFollowNb4 = interpretVoiceAlternatives(
                [{ transcript: 'unmapped blah', confidence: 0.9 }, { transcript: 'no ball 4', confidence: 0.85 }],
                s0
            );
            assert(
                altFollowNb4.type === 'NEEDS_FOLLOW_UP' &&
                altFollowNb4.followUp.kind === 'NOBALL_ACCRUAL' &&
                altFollowNb4.followUp.extraRuns === 4,
                'interpretVoiceAlternatives recovers rank-2 "no ball 4" as NOBALL_ACCRUAL(4)',
                altFollowNb4
            );
            const altUpgradeDot = interpretVoiceAlternatives(
                [
                    { transcript: 'unmapped blah', confidence: 0.9 },
                    { transcript: 'dot', confidence: 0.40 },
                    { transcript: 'dot ball', confidence: 0.80 }
                ],
                s0
            );
            assert(
                altUpgradeDot.type === 'APPLY_ACTION' &&
                altUpgradeDot.action.type === 'ADD_RUNS' &&
                altUpgradeDot.action.payload.runs === 0,
                'interpretVoiceAlternatives collapses same-intent low/high confidence "dot" / "dot ball" to APPLY_ACTION(0)',
                altUpgradeDot
            );
            const altBlockedLegBye = interpretVoiceAlternatives(
                [{ transcript: 'unmapped blah', confidence: 0.9 }, { transcript: 'leg bye', confidence: 0.85 }],
                sNoLb
            );
            assert(
                altBlockedLegBye.type === 'BLOCKED' && altBlockedLegBye.code === 'LEGBYES_DISABLED',
                'interpretVoiceAlternatives surfaces rank-2 BLOCKED(LEGBYES_DISABLED) when enableLegByes=false',
                altBlockedLegBye
            );
            const altConflictByesFour = interpretVoiceAlternatives(
                [
                    { transcript: 'garbled blah', confidence: 0.9 },
                    { transcript: 'byes', confidence: 0.85 },
                    { transcript: 'four', confidence: 0.65 }
                ],
                s0
            );
            assert(
                altConflictByesFour.type === 'NEEDS_FOLLOW_UP' &&
                altConflictByesFour.followUp.kind === 'CLARIFY_UNMAPPED',
                'interpretVoiceAlternatives fails closed when rank-2 "byes" conflicts with rank-3 "four"',
                altConflictByesFour
            );
            const altConflictBlockedFour = interpretVoiceAlternatives(
                [
                    { transcript: 'garbled blah', confidence: 0.9 },
                    { transcript: 'leg bye', confidence: 0.85 },
                    { transcript: 'four', confidence: 0.65 }
                ],
                sNoLb
            );
            assert(
                altConflictBlockedFour.type === 'NEEDS_FOLLOW_UP' &&
                altConflictBlockedFour.followUp.kind === 'CLARIFY_UNMAPPED',
                'interpretVoiceAlternatives fails closed when rank-2 BLOCKED(LEGBYES_DISABLED) conflicts with rank-3 "four"',
                altConflictBlockedFour
            );
            const altConflictLowWickets = interpretVoiceAlternatives(
                [
                    { transcript: 'garbled blah', confidence: 0.9 },
                    { transcript: 'bowled', confidence: 0.40 },
                    { transcript: 'caught', confidence: 0.40 }
                ],
                s0
            );
            assert(
                altConflictLowWickets.type === 'NEEDS_FOLLOW_UP' &&
                altConflictLowWickets.followUp.kind === 'CLARIFY_UNMAPPED',
                'interpretVoiceAlternatives fails closed when competing low-confidence dismissal kinds ("bowled" vs "caught") appear',
                altConflictLowWickets
            );

            // Round 1 Fix: Top-level negation/uncertainty fail-closed across alternatives & positive "no bell" -> "no ball"
            const topNegationPairs: Array<{ first: string; second: string }> = [
                { first: 'not out', second: 'out' },
                { first: 'not bold', second: 'bowled' },
                { first: 'no bowled', second: 'bowled' },
                { first: 'dropped cot', second: 'caught' },
                { first: 'maybe four', second: 'four' },
                { first: 'minus 1', second: '1' }
            ];
            for (const pair of topNegationPairs) {
                const blockedNeg = interpretVoiceAlternatives(
                    [{ transcript: pair.first, confidence: 0.9 }, { transcript: pair.second, confidence: 0.85 }],
                    s0
                );
                assert(
                    blockedNeg.type === 'NEEDS_FOLLOW_UP' && blockedNeg.followUp.kind === 'CLARIFY_UNMAPPED',
                    `Top-level alt[0] "${pair.first}" must block fallback to "${pair.second}"`,
                    blockedNeg
                );
            }
            const noBellRecover = interpretVoiceAlternatives(
                [{ transcript: 'no bell', confidence: 0.9 }, { transcript: 'no ball', confidence: 0.85 }],
                s0
            );
            assert(
                noBellRecover.type === 'APPLY_ACTION' &&
                noBellRecover.action.type === 'FINALIZE_DELIVERY' &&
                noBellRecover.action.payload.type === 'noball' &&
                noBellRecover.action.payload.extraRuns === 0,
                'ASR near-miss "no bell" must NOT be blocked from recovering rank-2 "no ball"',
                noBellRecover
            );

            // 10. ASR Robustness: Follow-ups, blocked, player-name guards & negative regressions
            for (const wideAmbPhrase of ['white 2', 'wide to', 'wide for 2']) {
                const o = parseVoiceUtterance(wideAmbPhrase, s0);
                assert(
                    o.type === 'NEEDS_FOLLOW_UP' &&
                    o.followUp.kind === 'DISAMBIGUATE_WIDE' &&
                    o.followUp.spokenNumber === 2,
                    `Expected DISAMBIGUATE_WIDE(2) for "${wideAmbPhrase}"`,
                    o
                );
            }

            for (const nbAmbPhrase of ['noble 4', 'no ball for', 'no ball for 4']) {
                const o = parseVoiceUtterance(nbAmbPhrase, s0);
                assert(
                    o.type === 'NEEDS_FOLLOW_UP' &&
                    o.followUp.kind === 'NOBALL_ACCRUAL' &&
                    o.followUp.extraRuns === 4,
                    `Expected NOBALL_ACCRUAL(4) for "${nbAmbPhrase}"`,
                    o
                );
            }

            for (const byePlural of ['buys', 'bias', 'bytes']) {
                const o = parseVoiceUtterance(byePlural, s0);
                assert(
                    o.type === 'NEEDS_FOLLOW_UP' &&
                    o.followUp.kind === 'EXTRA_RUNS_COUNT' &&
                    o.followUp.deliveryType === 'bye',
                    `Expected EXTRA_RUNS_COUNT(bye) for "${byePlural}"`,
                    o
                );
            }

            for (const lbPlural of ['leg buys', 'leg bias', 'leg bytes', 'leg bays']) {
                const o = parseVoiceUtterance(lbPlural, s0);
                assert(
                    o.type === 'NEEDS_FOLLOW_UP' &&
                    o.followUp.kind === 'EXTRA_RUNS_COUNT' &&
                    o.followUp.deliveryType === 'legbye',
                    `Expected EXTRA_RUNS_COUNT(legbye) for "${lbPlural}"`,
                    o
                );
            }

            const forLbDisabled = parseVoiceUtterance('for leg bye', sNoLb);
            assert(
                forLbDisabled.type === 'BLOCKED' && forLbDisabled.code === 'LEGBYES_DISABLED',
                '"for leg bye" with enableLegByes=false must return BLOCKED(LEGBYES_DISABLED)',
                forLbDisabled
            );

            for (const roPhrase of ['ran out', 'run out by Jadeja', 'run out by White']) {
                const o = parseVoiceUtterance(roPhrase, s0);
                assert(
                    o.type === 'NEEDS_FOLLOW_UP' && o.followUp.kind === 'RUN_OUT_DETAILS',
                    `Expected RUN_OUT_DETAILS for "${roPhrase}"`,
                    o
                );
            }
            const roOneByWhite = parseVoiceUtterance('run out 1 by White', s0);
            assert(
                roOneByWhite.type === 'NEEDS_FOLLOW_UP' &&
                roOneByWhite.followUp.kind === 'RUN_OUT_DETAILS' &&
                roOneByWhite.followUp.extraRuns === 1 &&
                roOneByWhite.followUp.isStriker === null,
                'Expected RUN_OUT_DETAILS with extraRuns=1 and isStriker=null for "run out 1 by White"',
                roOneByWhite
            );

            for (const wktPhrase of ['wickets', 'wicked']) {
                const o = parseVoiceUtterance(wktPhrase, s0);
                assert(
                    o.type === 'NEEDS_FOLLOW_UP' && o.followUp.kind === 'WICKET_DISMISSAL_TYPE',
                    `Expected WICKET_DISMISSAL_TYPE for "${wktPhrase}"`,
                    o
                );
            }

            // Player-Name Collision Regressions: White (non-striker) & Noble (eligible batter/bowler)
            const guardState = createVoiceTestState({
                team1Players: ['Rohit', 'White', 'Noble', 'Surya'],
                team2Players: ['Bumrah', 'Noble', 'Siraj', 'Jadeja']
            });
            const whiteRo = parseVoiceUtterance('White run out 1', guardState);
            assert(
                whiteRo.type === 'APPLY_ACTION' &&
                whiteRo.action.type === 'FINALIZE_DELIVERY' &&
                whiteRo.action.payload.type === 'runout' &&
                whiteRo.action.payload.pendingRunOutStriker === false &&
                whiteRo.action.payload.extraRuns === 1,
                '"White run out 1" must dismiss non-striker White (never parsed as wide)',
                whiteRo
            );
            assertDeepEqual(
                matchPlayerName('Noble', ['Noble', 'Shami']),
                { match: 'Noble', ambiguousMatches: [] },
                'matchPlayerName("Noble", ["Noble", "Shami"]) must return Noble'
            );
            const nextBatWhiteState = createVoiceTestState({
                team1Players: ['Rohit', 'Surya', 'White', 'Noble'],
                currentBatsman1: '',
                currentBatsman2: 'Surya'
            });
            const batPrompt = parseVoiceUtterance('unknown', nextBatWhiteState);
            assert(batPrompt.type === 'NEEDS_FOLLOW_UP' && batPrompt.followUp.kind === 'NEXT_BATTER', 'Setup NEXT_BATTER follow-up');
            const batWhiteResolved = resolveVoiceFollowUpUtterance(batPrompt.followUp, 'White', nextBatWhiteState);
            assert(
                batWhiteResolved.type === 'APPLY_ACTION' &&
                batWhiteResolved.action.type === 'CHANGE_BATSMAN' &&
                batWhiteResolved.action.payload.name === 'White',
                'NEXT_BATTER follow-up resolves "White" to player White',
                batWhiteResolved
            );
            const batNobleResolved = resolveVoiceFollowUpUtterance(batPrompt.followUp, 'Noble', nextBatWhiteState);
            assert(
                batNobleResolved.type === 'APPLY_ACTION' &&
                batNobleResolved.action.type === 'CHANGE_BATSMAN' &&
                batNobleResolved.action.payload.name === 'Noble',
                'NEXT_BATTER follow-up resolves "Noble" to player Noble',
                batNobleResolved
            );
            const nextBowlState = createVoiceTestState({
                team2Players: ['Bumrah', 'White', 'Noble', 'Jadeja'],
                currentBowler: '',
                previousBowler: 'Bumrah'
            });
            const bowlPrompt = parseVoiceUtterance('unknown', nextBowlState);
            assert(bowlPrompt.type === 'NEEDS_FOLLOW_UP' && bowlPrompt.followUp.kind === 'NEXT_BOWLER', 'Setup NEXT_BOWLER follow-up');
            const bowlWhiteResolved = resolveVoiceFollowUpUtterance(bowlPrompt.followUp, 'White', nextBowlState);
            assert(
                bowlWhiteResolved.type === 'APPLY_ACTION' &&
                bowlWhiteResolved.action.type === 'CHANGE_BOWLER' &&
                bowlWhiteResolved.action.payload.name === 'White',
                'NEXT_BOWLER follow-up resolves "White" to player White',
                bowlWhiteResolved
            );
            const bowlNobleResolved = resolveVoiceFollowUpUtterance(bowlPrompt.followUp, 'Noble', nextBowlState);
            assert(
                bowlNobleResolved.type === 'APPLY_ACTION' &&
                bowlNobleResolved.action.type === 'CHANGE_BOWLER' &&
                bowlNobleResolved.action.payload.name === 'Noble',
                'NEXT_BOWLER follow-up resolves "Noble" to player Noble',
                bowlNobleResolved
            );
            const roGuardFollow = (
                parseVoiceUtterance('run out', guardState) as Extract<VoiceParseOutcome, { type: 'NEEDS_FOLLOW_UP' }>
            ).followUp;
            const roGuardWhite = resolveVoiceFollowUpUtterance(roGuardFollow, 'White 1', guardState);
            assert(
                roGuardWhite.type === 'APPLY_ACTION' &&
                roGuardWhite.action.type === 'FINALIZE_DELIVERY' &&
                roGuardWhite.action.payload.type === 'runout' &&
                roGuardWhite.action.payload.pendingRunOutStriker === false &&
                roGuardWhite.action.payload.extraRuns === 1,
                'RUN_OUT_DETAILS "White 1" with player "White" resolves non-striker run out (never wide)',
                roGuardWhite
            );

            // Negations / ICC law / ambient chatter must remain CLARIFY_UNMAPPED
            const asrUnmappedPhrases = [
                'not bold', 'dropped cot', 'no bowled', 'dead ball', 'free hit',
                'not ball', 'not', 'got', 'thought', 'dark', 'dog',
                'hit to cover', '1 to 2'
            ];
            for (const phrase of asrUnmappedPhrases) {
                const o = parseVoiceUtterance(phrase, s0);
                assert(
                    o.type === 'NEEDS_FOLLOW_UP' && o.followUp.kind === 'CLARIFY_UNMAPPED',
                    `Expected CLARIFY_UNMAPPED for "${phrase}"`,
                    o
                );
                assertEqual(buildStateFingerprint(s0), fp0, `ASR unmapped "${phrase}" must not mutate state`);
            }

            // Phase 2 (Task 2.2): Active follow-up N-best recovery & ASR homophone normalization
            const extraByesHomophones: Array<{ reply: string; expectedRuns: number }> = [
                { reply: 'for', expectedRuns: 4 },
                { reply: 'fore', expectedRuns: 4 },
                { reply: 'to', expectedRuns: 2 },
                { reply: 'too', expectedRuns: 2 },
                { reply: 'won', expectedRuns: 1 },
                { reply: 'for byes', expectedRuns: 4 },
                { reply: 'to byes', expectedRuns: 2 }
            ];
            for (const tc of extraByesHomophones) {
                const res = resolveVoiceFollowUpUtterance(byesFollow, tc.reply, s0);
                assert(
                    res.type === 'APPLY_ACTION' &&
                    res.action.type === 'FINALIZE_DELIVERY' &&
                    res.action.payload.type === 'bye' &&
                    res.action.payload.extraRuns === tc.expectedRuns - 1,
                    `EXTRA_RUNS_COUNT(bye) homophone "${tc.reply}" resolves to ${tc.expectedRuns} bye(s)`,
                    res
                );
            }

            const extraNbestRecover = interpretVoiceAlternatives(
                [{ transcript: 'blur', confidence: 0.9 }, { transcript: 'three', confidence: 0.85 }],
                s0,
                byesFollow
            );
            assert(
                extraNbestRecover.type === 'APPLY_ACTION' &&
                extraNbestRecover.action.type === 'FINALIZE_DELIVERY' &&
                extraNbestRecover.action.payload.type === 'bye' &&
                extraNbestRecover.action.payload.extraRuns === 2,
                'EXTRA_RUNS_COUNT(bye) N-best recovers rank-2 "three" to 3 byes',
                extraNbestRecover
            );

            const extraNbestLowConf = interpretVoiceAlternatives(
                [{ transcript: 'blur', confidence: 0.9 }, { transcript: 'three', confidence: 0.40 }],
                s0,
                byesFollow
            );
            assert(
                extraNbestLowConf.type === 'NEEDS_FOLLOW_UP' &&
                extraNbestLowConf.followUp.kind === 'CONFIRM_DELIVERY' &&
                extraNbestLowConf.followUp.reason === 'LOW_CONFIDENCE' &&
                extraNbestLowConf.followUp.action.type === 'FINALIZE_DELIVERY' &&
                extraNbestLowConf.followUp.action.payload.type === 'bye' &&
                extraNbestLowConf.followUp.action.payload.extraRuns === 2,
                'EXTRA_RUNS_COUNT(bye) N-best low-confidence rank-2 "three" wraps in CONFIRM_DELIVERY(LOW_CONFIDENCE)',
                extraNbestLowConf
            );

            const extraNbestConflict = interpretVoiceAlternatives(
                [
                    { transcript: 'blur', confidence: 0.9 },
                    { transcript: 'two', confidence: 0.85 },
                    { transcript: 'four', confidence: 0.80 }
                ],
                s0,
                byesFollow
            );
            assert(
                extraNbestConflict.type === 'NEEDS_FOLLOW_UP' &&
                extraNbestConflict.followUp.kind === 'EXTRA_RUNS_COUNT' &&
                extraNbestConflict.followUp.deliveryType === 'bye',
                'EXTRA_RUNS_COUNT(bye) fails closed on conflicting alternatives ("two" vs "four")',
                extraNbestConflict
            );

            const wktAsrCases: Array<{ reply: string; expectedKind: 'bowled' | 'stumped' | 'caught' }> = [
                { reply: 'bold', expectedKind: 'bowled' },
                { reply: 'stump', expectedKind: 'stumped' },
                { reply: 'cot', expectedKind: 'caught' }
            ];
            for (const tc of wktAsrCases) {
                const res = resolveVoiceFollowUpUtterance(wktFollow, tc.reply, s0);
                assert(
                    res.type === 'APPLY_ACTION' &&
                    res.action.type === 'ADD_WICKET' &&
                    res.dismissalKind === tc.expectedKind,
                    `WICKET_DISMISSAL_TYPE ASR "${tc.reply}" resolves to ADD_WICKET(${tc.expectedKind})`,
                    res
                );
            }
            const wktRanOut = resolveVoiceFollowUpUtterance(wktFollow, 'ran out', s0);
            assert(
                wktRanOut.type === 'NEEDS_FOLLOW_UP' && wktRanOut.followUp.kind === 'RUN_OUT_DETAILS',
                'WICKET_DISMISSAL_TYPE ASR "ran out" chains to RUN_OUT_DETAILS',
                wktRanOut
            );
            const wktNotBold = resolveVoiceFollowUpUtterance(wktFollow, 'not bold', s0);
            assert(
                wktNotBold.type === 'NEEDS_FOLLOW_UP' && wktNotBold.followUp.kind === 'CLARIFY_UNMAPPED',
                'WICKET_DISMISSAL_TYPE negation "not bold" must not apply wicket',
                wktNotBold
            );

            const nbBuys = resolveVoiceFollowUpUtterance(nb4Follow, 'buys', s0);
            assert(
                nbBuys.type === 'APPLY_ACTION' &&
                nbBuys.action.type === 'FINALIZE_DELIVERY' &&
                nbBuys.action.payload.type === 'noball' &&
                nbBuys.action.payload.extraRuns === 4 &&
                nbBuys.action.payload.accrueTo === 'byes',
                'NOBALL_ACCRUAL ASR "buys" resolves to accrueTo="byes"',
                nbBuys
            );

            for (const wideAsrReply of ['white and 2', 'wide plus buys']) {
                const resWideAsr = resolveVoiceFollowUpUtterance(wide2Follow, wideAsrReply, s0);
                assert(
                    resWideAsr.type === 'APPLY_ACTION' &&
                    resWideAsr.action.type === 'FINALIZE_DELIVERY' &&
                    resWideAsr.action.payload.type === 'wide' &&
                    resWideAsr.action.payload.extraRuns === 2,
                    `DISAMBIGUATE_WIDE ASR "${wideAsrReply}" resolves to extraRuns=2`,
                    resWideAsr
                );
            }

            const roStrikerKnown = (
                parseVoiceUtterance('striker run out', s0) as Extract<VoiceParseOutcome, { type: 'NEEDS_FOLLOW_UP' }>
            ).followUp;
            const roHomophones: Array<{ reply: string; expectedRuns: number }> = [
                { reply: 'won', expectedRuns: 1 },
                { reply: 'to', expectedRuns: 2 },
                { reply: '.', expectedRuns: 0 }
            ];
            for (const tc of roHomophones) {
                const res = resolveVoiceFollowUpUtterance(roStrikerKnown, tc.reply, s0);
                assert(
                    res.type === 'APPLY_ACTION' &&
                    res.action.type === 'FINALIZE_DELIVERY' &&
                    res.action.payload.type === 'runout' &&
                    res.action.payload.pendingRunOutStriker === true &&
                    res.action.payload.extraRuns === tc.expectedRuns,
                    `RUN_OUT_DETAILS reply "${tc.reply}" resolves to ${tc.expectedRuns} completed run(s)`,
                    res
                );
            }

            const roNbestBatter = interpretVoiceAlternatives(
                [{ transcript: 'blur', confidence: 0.9 }, { transcript: 'striker', confidence: 0.85 }],
                s0,
                roBare.followUp
            );
            assert(
                roNbestBatter.type === 'NEEDS_FOLLOW_UP' &&
                roNbestBatter.followUp.kind === 'RUN_OUT_DETAILS' &&
                roNbestBatter.followUp.isStriker === true,
                'RUN_OUT_DETAILS N-best recovers rank-2 "striker" and advances isStriker=true',
                roNbestBatter
            );

            const roAlt0ProgressWins = interpretVoiceAlternatives(
                [{ transcript: 'striker', confidence: 0.9 }, { transcript: 'non striker', confidence: 0.95 }],
                s0,
                roBare.followUp
            );
            assert(
                roAlt0ProgressWins.type === 'NEEDS_FOLLOW_UP' &&
                roAlt0ProgressWins.followUp.kind === 'RUN_OUT_DETAILS' &&
                roAlt0ProgressWins.followUp.isStriker === true,
                'RUN_OUT_DETAILS alt[0] progress ("striker") must never be overridden by alt[1] ("non striker")',
                roAlt0ProgressWins
            );

            const clarifyFollow = (
                parseVoiceUtterance('garbled', s0) as Extract<VoiceParseOutcome, { type: 'NEEDS_FOLLOW_UP' }>
            ).followUp;
            const clarifyRecoverWhiteBall = interpretVoiceAlternatives(
                [{ transcript: 'garbled', confidence: 0.9 }, { transcript: 'white ball', confidence: 0.85 }],
                s0,
                clarifyFollow
            );
            assert(
                clarifyRecoverWhiteBall.type === 'APPLY_ACTION' &&
                clarifyRecoverWhiteBall.action.type === 'FINALIZE_DELIVERY' &&
                clarifyRecoverWhiteBall.action.payload.type === 'wide' &&
                clarifyRecoverWhiteBall.action.payload.extraRuns === 0,
                'CLARIFY_UNMAPPED active follow-up recovers rank-2 "white ball" to Wide (1 run)',
                clarifyRecoverWhiteBall
            );

            // Round 1 Fix: Active follow-up negation/uncertainty fail-closed across alternatives
            const wktNegFollow = interpretVoiceAlternatives(
                [{ transcript: 'not bold', confidence: 0.9 }, { transcript: 'bowled', confidence: 0.85 }],
                s0,
                wktFollow
            );
            assert(
                wktNegFollow.type === 'NEEDS_FOLLOW_UP' && wktNegFollow.followUp.kind === 'CLARIFY_UNMAPPED',
                'WICKET_DISMISSAL_TYPE alt[0] "not bold" must block fallback to "bowled"',
                wktNegFollow
            );
            const extraNegFollow = interpretVoiceAlternatives(
                [{ transcript: 'not four', confidence: 0.9 }, { transcript: 'four', confidence: 0.85 }],
                s0,
                byesFollow
            );
            assert(
                extraNegFollow.type === 'NEEDS_FOLLOW_UP' && extraNegFollow.followUp.kind === 'EXTRA_RUNS_COUNT',
                'EXTRA_RUNS_COUNT alt[0] "not four" must block fallback to "four"',
                extraNegFollow
            );
            const roNegFollow = interpretVoiceAlternatives(
                [{ transcript: 'not striker', confidence: 0.9 }, { transcript: 'striker', confidence: 0.85 }],
                s0,
                roBare.followUp
            );
            assert(
                roNegFollow.type === 'NEEDS_FOLLOW_UP' &&
                roNegFollow.followUp.kind === 'RUN_OUT_DETAILS' &&
                roNegFollow.followUp.isStriker === null,
                'RUN_OUT_DETAILS alt[0] "not striker" must block fallback to "striker"',
                roNegFollow
            );
            const confirmLowFollow = (
                parseVoiceUtterance('four', s0, { confidence: 0.42 }) as Extract<VoiceParseOutcome, { type: 'NEEDS_FOLLOW_UP' }>
            ).followUp;
            const confirmUncertainFollow = interpretVoiceAlternatives(
                [{ transcript: 'not sure', confidence: 0.9 }, { transcript: 'yes', confidence: 0.85 }],
                s0,
                confirmLowFollow
            );
            assert(
                confirmUncertainFollow.type === 'NEEDS_FOLLOW_UP' &&
                confirmUncertainFollow.followUp.kind === 'CONFIRM_DELIVERY',
                'CONFIRM_DELIVERY alt[0] "not sure" must block fallback to "yes"',
                confirmUncertainFollow
            );

            // Cancel handling inside CLARIFY_UNMAPPED follow-up and top-level N-best fail-closed
            const clarifyCancelOnly = interpretVoiceAlternatives(
                [{ transcript: 'cancel', confidence: 0.95 }],
                s0,
                clarifyFollow
            );
            assert(
                clarifyCancelOnly.type === 'CANCELLED',
                'CLARIFY_UNMAPPED active follow-up + "cancel" must return CANCELLED (not CLARIFY_UNMAPPED)',
                clarifyCancelOnly
            );

            const clarifyCancelWithAlt = interpretVoiceAlternatives(
                [{ transcript: 'cancel', confidence: 0.9 }, { transcript: 'four', confidence: 0.8 }],
                s0,
                clarifyFollow
            );
            assert(
                clarifyCancelWithAlt.type === 'CANCELLED',
                'CLARIFY_UNMAPPED active follow-up + "cancel" alt[0] must return CANCELLED and block rank-2 "four"',
                clarifyCancelWithAlt
            );

            const topLevelCancelWithAlt = interpretVoiceAlternatives(
                [{ transcript: 'cancel', confidence: 0.9 }, { transcript: 'four', confidence: 0.7 }],
                s0
            );
            assert(
                topLevelCancelWithAlt.type === 'NEEDS_FOLLOW_UP' &&
                topLevelCancelWithAlt.followUp.kind === 'CLARIFY_UNMAPPED',
                'Top-level "cancel" alt[0] must fail closed to CLARIFY_UNMAPPED and block rank-2 "four"',
                topLevelCancelWithAlt
            );
        }

        // =====================================================================
        // Test 116: Player Transitions (NEXT_BATTER / NEXT_BOWLER), Double Transition, Clause 12/13 & Stale Invalidation (AC3)
        // =====================================================================
        console.log("Running Test 116 (Voice Transitions: Next Batter, Next Bowler, Double Transition, Clause 12/13 & Stale Follow-Up)...");
        {
            const harness = createMockRecognitionHarness();
            setVoiceRecognitionFactory(harness.factory);

            // 1. extractVoiceMatchContext & matchPlayerName unit edge cases
            const ctx0 = extractVoiceMatchContext(createVoiceTestState());
            assertEqual(ctx0.striker, 'Rohit', 'extractVoiceMatchContext striker');
            assertEqual(ctx0.nonStriker, 'Virat', 'extractVoiceMatchContext nonStriker');
            assertEqual(ctx0.readyForDelivery, true, 'extractVoiceMatchContext readyForDelivery');
            assertEqual(ctx0.vacantBatterSlot, null, 'extractVoiceMatchContext vacantBatterSlot');
            assertDeepEqual(ctx0.eligibleBatters, ['Gill', 'Surya'], 'extractVoiceMatchContext eligibleBatters');
            assertDeepEqual(matchPlayerName('A', ['A', 'B', 'C']), { match: 'A', ambiguousMatches: [] }, '1-char exact match in matchPlayerName');
            const ambPlayer = matchPlayerName('Sur', ['Surya', 'Suresh', 'Gill']);
            assertEqual(ambPlayer.match, null, 'Ambiguous prefix returns null match');
            assertEqual(ambPlayer.ambiguousMatches.length, 2, 'Ambiguous prefix lists both candidates');
            for (const unsafeKey of ['__proto__', 'constructor', 'prototype']) {
                assertDeepEqual(
                    matchPlayerName(unsafeKey, [unsafeKey, 'Gill']),
                    { match: null, ambiguousMatches: [] },
                    `matchPlayerName must never return unsafe prototype key "${unsafeKey}"`
                );
            }

            // 2. Post-wicket NEXT_BATTER (ineligible rejection + voice selection + tap selection)
            mountLiveVoiceState();
            const wktRes = handleVoiceRecognitionAlternatives([{ transcript: 'bowled', confidence: 0.95 }]);
            assertEqual(wktRes.applied, true, 'Bowled applies immediately');
            assertEqual(wktRes.status, 'FOLLOW_UP', 'Post-wicket transitions to FOLLOW_UP');
            assert(
                wktRes.followUp?.kind === 'NEXT_BATTER' &&
                wktRes.followUp.slot === 1 &&
                wktRes.followUp.candidates.includes('Gill') &&
                wktRes.followUp.candidates.includes('Surya'),
                'Post-wicket triggers NEXT_BATTER with Gill & Surya',
                wktRes.followUp
            );
            // Reject dismissed batter while keeping NEXT_BATTER open
            const rejOutBat = handleVoiceRecognitionAlternatives([{ transcript: 'Rohit', confidence: 0.95 }]);
            assertEqual(rejOutBat.applied, false, 'Dismissed batter must be rejected');
            assertEqual(getVoiceControllerState().followUp?.kind, 'NEXT_BATTER', 'NEXT_BATTER remains open after ineligible batter');
            assertEqual(gameState.match.liveInnings.currentBatsman1, '', 'Vacant slot unchanged after rejection');
            // Reject already-at-crease batter while keeping NEXT_BATTER open
            const rejAtCrease = handleVoiceRecognitionAlternatives([{ transcript: 'Virat', confidence: 0.95 }]);
            assertEqual(rejAtCrease.applied, false, 'Already-at-crease batter must be rejected');
            assertEqual(getVoiceControllerState().followUp?.kind, 'NEXT_BATTER', 'NEXT_BATTER remains open after at-crease batter rejection');
            assertEqual(gameState.match.liveInnings.currentBatsman1, '', 'Vacant slot unchanged after at-crease rejection');
            // Select eligible batter by voice
            const pickGill = handleVoiceRecognitionAlternatives([{ transcript: 'next batter Gill', confidence: 0.92 }]);
            assertEqual(pickGill.applied, true, 'Voice selection of Gill succeeds');
            assertEqual(gameState.match.liveInnings.currentBatsman1, 'Gill', 'Gill placed in slot 1');
            assertEqual(getVoiceControllerState().followUp, null, 'Follow-up cleared after batter selected');
            assertEqual(getVoiceControllerState().status, 'APPLIED', 'Status transitions to APPLIED');

            // Phase 2 (Task 2.2): NEXT_BATTER N-best recovery, fail-closed, and player-name purity
            mountLiveVoiceState();
            handleVoiceRecognitionAlternatives([{ transcript: 'bowled', confidence: 0.95 }]);
            const nextBatFollow = getVoiceControllerState().followUp;
            assert(nextBatFollow?.kind === 'NEXT_BATTER', 'NEXT_BATTER follow-up open for N-best checks', nextBatFollow);
            const nextBatConflict = interpretVoiceAlternatives(
                [
                    { transcript: 'blur', confidence: 0.9 },
                    { transcript: 'Gill', confidence: 0.85 },
                    { transcript: 'Surya', confidence: 0.80 }
                ],
                gameState,
                nextBatFollow
            );
            assert(
                nextBatConflict.type === 'NEEDS_FOLLOW_UP' && nextBatConflict.followUp.kind === 'NEXT_BATTER',
                'NEXT_BATTER fails closed when rank-2 "Gill" conflicts with rank-3 "Surya"',
                nextBatConflict
            );
            const nextBatNeg = interpretVoiceAlternatives(
                [{ transcript: 'not Gill', confidence: 0.9 }, { transcript: 'Gill', confidence: 0.85 }],
                gameState,
                nextBatFollow
            );
            assert(
                nextBatNeg.type === 'NEEDS_FOLLOW_UP' && nextBatNeg.followUp.kind === 'NEXT_BATTER',
                'NEXT_BATTER alt[0] "not Gill" must block fallback to "Gill"',
                nextBatNeg
            );
            const nextBatUncertain = interpretVoiceAlternatives(
                [{ transcript: 'Gill or Surya', confidence: 0.9 }, { transcript: 'Gill', confidence: 0.85 }],
                gameState,
                nextBatFollow
            );
            assert(
                nextBatUncertain.type === 'NEEDS_FOLLOW_UP' && nextBatUncertain.followUp.kind === 'NEXT_BATTER',
                'NEXT_BATTER alt[0] "Gill or Surya" must block fallback to "Gill"',
                nextBatUncertain
            );
            const nextBatRecover = handleVoiceRecognitionAlternatives([
                { transcript: 'gild', confidence: 0.9 },
                { transcript: 'Gill', confidence: 0.85 }
            ]);
            assertEqual(nextBatRecover.applied, true, 'NEXT_BATTER N-best recovers rank-2 "Gill" when alt[0] is "gild"');
            assertEqual(gameState.match.liveInnings.currentBatsman1, 'Gill', 'NEXT_BATTER N-best sets Gill in slot 1');

            mountLiveVoiceState({
                team1Players: ['Rohit', 'Virat', 'White', 'Noble'],
                currentBatsman1: '',
                currentBatsman2: 'Virat',
                wickets: 1,
                outBatsmen: ['Rohit']
            });
            const pureBatFollow = evaluatePostDeliveryFollowUp(gameState);
            assert(pureBatFollow?.kind === 'NEXT_BATTER', 'NEXT_BATTER open with White and Noble eligible', pureBatFollow);
            const pickPureWhite = interpretVoiceAlternatives([{ transcript: 'White', confidence: 0.92 }], gameState, pureBatFollow);
            assert(
                pickPureWhite.type === 'APPLY_ACTION' &&
                pickPureWhite.action.type === 'CHANGE_BATSMAN' &&
                pickPureWhite.action.payload.name === 'White',
                'NEXT_BATTER selects literal player "White" without ASR corruption',
                pickPureWhite
            );
            const pickPureNoble = interpretVoiceAlternatives([{ transcript: 'Noble', confidence: 0.92 }], gameState, pureBatFollow);
            assert(
                pickPureNoble.type === 'APPLY_ACTION' &&
                pickPureNoble.action.type === 'CHANGE_BATSMAN' &&
                pickPureNoble.action.payload.name === 'Noble',
                'NEXT_BATTER selects literal player "Noble" without ASR corruption',
                pickPureNoble
            );

            // 3. Post-over NEXT_BOWLER + Clause 12/13 consecutive & quota rejections
            mountLiveVoiceState({
                balls: 5,
                overLog: ['0', '1', '0', '2', '0']
            });
            // Put Shami at max quota (12 balls = 2 overs)
            gameState.match.liveInnings.bowlers['Shami'] = { runs: 10, balls: 12, wickets: 0, maidens: 0, wides: 0, noballs: 0 };
            updateUI();
            const overEndRes = handleVoiceRecognitionAlternatives([{ transcript: 'dot ball', confidence: 0.95 }]);
            assertEqual(overEndRes.applied, true, '6th ball dot applies');
            assertEqual(gameState.match.liveInnings.previousBowler, 'Bumrah', 'previousBowler recorded');
            assertEqual(gameState.match.liveInnings.currentBowler, '', 'currentBowler cleared at over end');
            assert(
                overEndRes.followUp?.kind === 'NEXT_BOWLER' &&
                overEndRes.followUp.relaxed === false &&
                overEndRes.followUp.exhausted === false &&
                overEndRes.followUp.candidates.includes('Siraj') &&
                overEndRes.followUp.candidates.includes('Jadeja') &&
                !overEndRes.followUp.candidates.includes('Bumrah') &&
                !overEndRes.followUp.candidates.includes('Shami'),
                'Post-over NEXT_BOWLER excludes previousBowler and over-quota bowler',
                overEndRes.followUp
            );
            // Reject consecutive bowler Bumrah
            const rejConsec = handleVoiceRecognitionAlternatives([{ transcript: 'Bumrah', confidence: 0.95 }]);
            assertEqual(rejConsec.applied, false, 'Consecutive over bowler rejected');
            assertEqual(getVoiceControllerState().followUp?.kind, 'NEXT_BOWLER', 'NEXT_BOWLER stays open after consecutive rejection');
            // Reject over-quota bowler Shami
            const rejQuota = handleVoiceRecognitionAlternatives([{ transcript: 'Shami', confidence: 0.95 }]);
            assertEqual(rejQuota.applied, false, 'Over-quota bowler rejected');
            assertEqual(getVoiceControllerState().followUp?.kind, 'NEXT_BOWLER', 'NEXT_BOWLER stays open after quota rejection');
            // Select Siraj via tap action
            const pickSiraj = handleVoiceFollowUpAction({ kind: 'SELECT_BOWLER', name: 'Siraj' });
            assertEqual(pickSiraj.applied, true, 'Tap selection of Siraj succeeds');
            assertEqual(gameState.match.liveInnings.currentBowler, 'Siraj', 'Siraj set as active bowler');
            assertEqual(getVoiceControllerState().followUp, null, 'Follow-up cleared after bowler selected');

            // 4. Double transition: wicket on 6th legal ball -> NEXT_BATTER -> NEXT_BOWLER
            mountLiveVoiceState({
                balls: 5,
                overLog: ['0', '1', '0', '0', '0']
            });
            const dblWkt = handleVoiceRecognitionAlternatives([{ transcript: 'bowled', confidence: 0.95 }]);
            assertEqual(dblWkt.applied, true, '6th-ball wicket applies');
            assertEqual(dblWkt.followUp?.kind, 'NEXT_BATTER', 'Double transition prompts NEXT_BATTER first');
            const dblBat = handleVoiceRecognitionAlternatives([{ transcript: 'Gill', confidence: 0.95 }]);
            assertEqual(dblBat.applied, true, 'Double transition NEXT_BATTER resolves');
            assertEqual(dblBat.followUp?.kind, 'NEXT_BOWLER', 'Double transition immediately chains to NEXT_BOWLER');
            const dblBowl = handleVoiceRecognitionAlternatives([{ transcript: 'Siraj', confidence: 0.95 }]);
            assertEqual(dblBowl.applied, true, 'Double transition NEXT_BOWLER resolves');
            assertEqual(dblBowl.followUp, null, 'Double transition completes cleanly');
            assertEqual(gameState.match.liveInnings.currentBatsman1, 'Gill', 'Gill active after double transition');
            assertEqual(gameState.match.liveInnings.currentBowler, 'Siraj', 'Siraj active after double transition');

            // 5. Clause 12/13 relaxation & bowling resource exhaustion
            mountLiveVoiceState({
                team2Players: ['Bumrah', 'Shami'],
                settings: { oversPerInnings: 4, maxOversPerBowler: 2 },
                currentBowler: '',
                previousBowler: 'Bumrah',
                balls: 18
            });
            gameState.match.liveInnings.bowlers['Bumrah'] = { runs: 6, balls: 6, wickets: 0, maidens: 0, wides: 0, noballs: 0 };
            gameState.match.liveInnings.bowlers['Shami'] = { runs: 12, balls: 12, wickets: 0, maidens: 0, wides: 0, noballs: 0 };
            const relaxedFollow = evaluatePostDeliveryFollowUp(gameState);
            assert(
                relaxedFollow?.kind === 'NEXT_BOWLER' &&
                relaxedFollow.relaxed === true &&
                relaxedFollow.exhausted === false &&
                relaxedFollow.candidates.includes('Bumrah'),
                'Clause 12/13 relaxation surfaces NEXT_BOWLER with relaxed=true',
                relaxedFollow
            );

            mountLiveVoiceState({
                team2Players: ['Bumrah', 'Shami'],
                settings: { oversPerInnings: 4, maxOversPerBowler: 1 },
                currentBowler: '',
                previousBowler: 'Shami',
                balls: 12
            });
            gameState.match.liveInnings.bowlers['Bumrah'] = { runs: 4, balls: 6, wickets: 0, maidens: 0, wides: 0, noballs: 0 };
            gameState.match.liveInnings.bowlers['Shami'] = { runs: 5, balls: 6, wickets: 0, maidens: 0, wides: 0, noballs: 0 };
            updateUI();
            syncVoiceScoringVisibility();
            const exhaustedFollow = evaluatePostDeliveryFollowUp(gameState);
            assert(
                exhaustedFollow?.kind === 'NEXT_BOWLER' &&
                exhaustedFollow.exhausted === true &&
                exhaustedFollow.candidates.length === 0,
                'Exhausted bowling attack yields NEXT_BOWLER(exhausted=true)',
                exhaustedFollow
            );
            assertEqual(mockElements['voice-ptt-btn']?.disabled, true, 'Exhausted bowling attack disables #voice-ptt-btn');
            const exhaustedParse = parseVoiceUtterance('four', gameState);
            assert(
                exhaustedParse.type === 'BLOCKED' && exhaustedParse.code === 'BOWLING_EXHAUSTED',
                'Speaking delivery when bowling exhausted returns BLOCKED(BOWLING_EXHAUSTED)',
                exhaustedParse
            );

            // Regression (Gate 2): mid-over bowlingExhausted with active currentBowler must keep #voice-ptt-btn enabled until over completes
            mountLiveVoiceState({
                team2Players: ['Bumrah', 'Shami'],
                settings: { oversPerInnings: 4, maxOversPerBowler: 1 },
                currentBowler: 'Bumrah',
                previousBowler: 'Shami',
                balls: 11,
                overLog: ['0', '0', '0', '0', '0']
            });
            gameState.match.liveInnings.bowlers['Bumrah'] = { runs: 0, balls: 6, wickets: 0, maidens: 0, wides: 0, noballs: 0 };
            gameState.match.liveInnings.bowlers['Shami'] = { runs: 4, balls: 6, wickets: 0, maidens: 0, wides: 0, noballs: 0 };
            updateUI();
            syncVoiceScoringVisibility();
            assertEqual(
                mockElements['voice-ptt-btn']?.disabled,
                false,
                'Mid-over active currentBowler keeps #voice-ptt-btn enabled even when no fresh bowler remains for next over'
            );
            const midOverBall6 = handleVoiceRecognitionAlternatives([{ transcript: 'dot ball', confidence: 0.95 }]);
            assertEqual(midOverBall6.applied, true, 'Final ball of active over still applies via voice');
            assertEqual(gameState.match.liveInnings.currentBowler, '', 'Over completion clears currentBowler');
            assertEqual(mockElements['voice-ptt-btn']?.disabled, true, 'Once over completes with bowling exhausted, #voice-ptt-btn disables');

            // 6. Pre-delivery readiness guard, ROSTER_INCOMPLETE & invalid phase guard
            mountLiveVoiceState({ currentBatsman1: '' });
            const missingBatDelivery = parseVoiceUtterance('four', gameState);
            assert(
                missingBatDelivery.type === 'NEEDS_FOLLOW_UP' && missingBatDelivery.followUp.kind === 'NEXT_BATTER',
                'Speaking delivery with missing batter prompts NEXT_BATTER instead of mutating score',
                missingBatDelivery
            );
            assertEqual(gameState.match.liveInnings.score, 0, 'Missing batter readiness guard preserves score=0');

            const incompleteBatState = createVoiceTestState({
                settings: { allowSingleBatsman: false },
                team1Players: ['Rohit', 'Virat'],
                currentBatsman1: '',
                currentBatsman2: 'Virat',
                wickets: 1,
                outBatsmen: ['Rohit']
            });
            const rosterIncBat = parseVoiceUtterance('four', incompleteBatState);
            assert(
                rosterIncBat.type === 'BLOCKED' && rosterIncBat.code === 'ROSTER_INCOMPLETE',
                'Vacant batter slot with 0 eligible batters returns BLOCKED(ROSTER_INCOMPLETE)',
                rosterIncBat
            );
            const incompleteBowlState = createVoiceTestState({
                team2Players: [],
                currentBowler: ''
            });
            const rosterIncBowl = parseVoiceUtterance('four', incompleteBowlState);
            assert(
                rosterIncBowl.type === 'BLOCKED' && rosterIncBowl.code === 'ROSTER_INCOMPLETE',
                'Empty bowling roster with missing bowler returns BLOCKED(ROSTER_INCOMPLETE)',
                rosterIncBowl
            );

            const setupState = createVoiceTestState({ phase: 'SETUP' });
            const setupBlocked = parseVoiceUtterance('four', setupState);
            assert(setupBlocked.type === 'BLOCKED' && setupBlocked.code === 'INVALID_PHASE', 'SETUP phase returns BLOCKED(INVALID_PHASE)', setupBlocked);
            const overState = createVoiceTestState({ phase: 'MATCH_OVER', matchOver: true });
            const overBlocked = parseVoiceUtterance('four', overState);
            assert(overBlocked.type === 'BLOCKED' && overBlocked.code === 'INVALID_PHASE', 'MATCH_OVER phase returns BLOCKED(INVALID_PHASE)', overBlocked);

            // 7. Stale follow-up invalidation on external mutation (Undo / manual change / God Mode striker swap / roster edit)
            mountLiveVoiceState();
            handleVoiceRecognitionAlternatives([{ transcript: 'wicket', confidence: 0.9 }]);
            assertEqual(getVoiceControllerState().followUp?.kind, 'WICKET_DISMISSAL_TYPE', 'Pre-delivery follow-up active before manual edit');
            dispatch({ type: 'ADD_RUNS', payload: { runs: 1 } });
            updateUI();
            assertEqual(getVoiceControllerState().followUp, null, 'External score change invalidates stale pre-delivery follow-up');
            assertEqual(getVoiceControllerState().status, 'IDLE', 'Invalidated pre-delivery follow-up resets status to IDLE');
            // Player-selection follow-up cleared when resolved manually outside voice
            handleVoiceRecognitionAlternatives([{ transcript: 'bowled', confidence: 0.95 }]);
            const nextBatBeforeManual = getVoiceControllerState().followUp;
            assert(nextBatBeforeManual?.kind === 'NEXT_BATTER', 'NEXT_BATTER active before manual batter selection', nextBatBeforeManual);
            dispatch({ type: 'CHANGE_BATSMAN', payload: { slot: nextBatBeforeManual.slot, name: 'Gill' } });
            updateUI();
            assertEqual(getVoiceControllerState().followUp, null, 'Manual batter selection clears stale NEXT_BATTER follow-up');

            // Regression (Gate 2 Challenger BUG-3): striker swap invalidates RUN_OUT_DETAILS so [Striker: Alice] cannot dismiss Bob
            mountLiveVoiceState({ team1Players: ['Alice', 'Bob', 'Cara', 'Dan'] });
            handleVoiceRecognitionAlternatives([{ transcript: 'run out 1 run', confidence: 0.95 }]);
            const roBeforeSwap = getVoiceControllerState().followUp;
            assert(
                roBeforeSwap?.kind === 'RUN_OUT_DETAILS' && roBeforeSwap.strikerName === 'Alice',
                'RUN_OUT_DETAILS opens with Alice as striker',
                roBeforeSwap
            );
            gameState.match.liveInnings.batsmen['Alice'].active = false;
            gameState.match.liveInnings.batsmen['Bob'].active = true;
            syncVoiceScoringVisibility();
            assertEqual(
                getVoiceControllerState().followUp,
                null,
                'Striker swap (Alice <-> Bob) must invalidate stale RUN_OUT_DETAILS follow-up'
            );

            // Regression (Gate 2 Challenger BUG-3): adding a roster player refreshes NEXT_BATTER candidates
            mountLiveVoiceState({ team1Players: ['A1', 'A2', 'A3', 'A4'] });
            handleVoiceRecognitionAlternatives([{ transcript: 'bowled', confidence: 0.95 }]);
            const nbBeforeRoster = getVoiceControllerState().followUp;
            assert(nbBeforeRoster?.kind === 'NEXT_BATTER', 'NEXT_BATTER active before roster edit', nbBeforeRoster);
            gameState.match.team1.players.push('A5');
            syncVoiceScoringVisibility();
            const nbAfterRoster = getVoiceControllerState().followUp;
            assert(
                nbAfterRoster?.kind === 'NEXT_BATTER' && nbAfterRoster.candidates.includes('A5'),
                'Adding A5 to batting roster refreshes NEXT_BATTER candidates to include A5',
                nbAfterRoster
            );
        }

        // =====================================================================
        // Test 117: Push-to-Talk UI & Mocked Web Speech End-to-End Lifecycle (AC4)
        // =====================================================================
        console.log("Running Test 117 (Voice Controller: Push-to-Talk DOM E2E, Interim/Final, Stop/Processing, Errors & Stale Callbacks)...");
        {
            const harness = createMockRecognitionHarness();
            setVoiceRecognitionFactory(harness.factory);
            mountLiveVoiceState();

            // Initial umpire state: visible, enabled, [MIC READY]
            assert(!mockElements['voice-scoring-panel']?.classList.contains('d-none'), '#voice-scoring-panel must be visible for umpire');
            assertEqual(mockElements['voice-ptt-btn']?.disabled, false, '#voice-ptt-btn must be enabled for umpire in PLAYING_INNINGS');
            assert(
                String(mockElements['voice-status-badge']?.textContent || '').includes('[MIC READY]'),
                'Initial badge must display [MIC READY]',
                mockElements['voice-status-badge']?.textContent
            );

            // 1. Tap #voice-ptt-btn -> LISTENING -> interim (no mutation) -> final (immediate apply) -> onend (no clobber)
            // Task 3.2: verify mic-open does NOT invoke audioSynth.playKeyClick (speaker bleed), while delivery apply DOES
            let keyClickCalls = 0;
            const origPlayKeyClick = audioSynth.playKeyClick.bind(audioSynth);
            audioSynth.playKeyClick = () => {
                keyClickCalls++;
            };
            try {
                mockElements['voice-ptt-btn'].click();
                assertEqual(keyClickCalls, 0, 'Task 3.2: Opening mic via toggleVoicePushToTalk must NOT call audioSynth.playKeyClick()');

                const rec1 = harness.latest();
                assertEqual(rec1.startCalls, 1, 'Clicking #voice-ptt-btn calls recognition.start()');
                assertEqual(rec1.continuous, false, 'recognition.continuous must be false');
                assertEqual(rec1.interimResults, true, 'recognition.interimResults must be true');
                assertEqual(rec1.maxAlternatives, 5, 'Task 3.2: recognition.maxAlternatives must be 5');

                rec1.emitStart();
                assertEqual(getVoiceControllerState().status, 'LISTENING', 'onstart sets status=LISTENING');
                assert(
                    String(mockElements['voice-status-badge']?.textContent || '').includes('[LISTENING]'),
                    'Listening badge must display [LISTENING]',
                    mockElements['voice-status-badge']?.textContent
                );
                assertEqual(mockElements['voice-ptt-btn']?.getAttribute('aria-pressed'), 'true', 'aria-pressed=true while listening');

                rec1.emitInterim('two');
                assert(
                    String(mockElements['voice-transcript-display']?.textContent || '').includes('two'),
                    'Interim result updates #voice-transcript-display',
                    mockElements['voice-transcript-display']?.textContent
                );
                assertEqual(gameState.match.liveInnings.score, 0, 'Interim result must NOT mutate score');

                rec1.emitFinal([{ transcript: 'two runs', confidence: 0.94 }]);
                assertEqual(gameState.match.liveInnings.score, 2, 'Final result immediately updates score to 2');
                assertEqual(gameState.match.liveInnings.balls, 1, 'Final result increments legal balls to 1');
                assert(keyClickCalls >= 1, `Task 3.2: Valid delivery must still invoke playDeliveryFeedback / playKeyClick (got ${keyClickCalls})`);
                assertEqual(getVoiceControllerState().status, 'APPLIED', 'Clear utterance transitions to APPLIED');
                assert(
                    String(mockElements['voice-status-badge']?.textContent || '').includes('[APPLIED]'),
                    'Applied badge must display [APPLIED]',
                    mockElements['voice-status-badge']?.textContent
                );

                rec1.emitEnd();
                assertEqual(getVoiceControllerState().status, 'APPLIED', 'Trailing onend must NOT overwrite APPLIED status');
            } finally {
                audioSynth.playKeyClick = origPlayKeyClick;
            }

            // 2. Tap-to-stop while LISTENING -> stop() + PROCESSING -> onend with no result returns cleanly to IDLE
            mockElements['voice-ptt-btn'].click();
            const rec2 = harness.latest();
            rec2.emitStart();
            mockElements['voice-ptt-btn'].click();
            assertEqual(rec2.stopCalls, 1, 'Second tap while LISTENING calls recognition.stop()');
            assertEqual(rec2.abortCalls, 0, 'Second tap while LISTENING must call stop(), not abort()');
            assertEqual(getVoiceControllerState().status, 'PROCESSING', 'Second tap transitions to PROCESSING');
            assert(
                String(mockElements['voice-status-badge']?.textContent || '').includes('[PROCESSING]'),
                'Processing badge must display [PROCESSING]',
                mockElements['voice-status-badge']?.textContent
            );
            rec2.emitEnd();
            assertEqual(getVoiceControllerState().status, 'IDLE', 'onend with no final result and no prior followUp returns to IDLE');

            // 3. DOM Follow-Up flow via click + error handling preserving active follow-up
            mockElements['voice-ptt-btn'].click();
            const rec3 = harness.latest();
            rec3.emitStart();
            rec3.emitFinal([{ transcript: 'wicket', confidence: 0.91 }]);
            rec3.emitEnd();
            assertEqual(getVoiceControllerState().status, 'FOLLOW_UP', 'Bare wicket via speech enters FOLLOW_UP');
            assert(!mockElements['voice-followup-card']?.classList.contains('d-none'), '#voice-followup-card visible for bare wicket');

            // Trigger no-speech error while WICKET_DISMISSAL_TYPE is open -> preserves follow-up!
            mockElements['voice-ptt-btn'].click();
            const recErr = harness.latest();
            recErr.emitStart();
            recErr.emitError('no-speech');
            recErr.emitEnd();
            assertEqual(getVoiceControllerState().followUp?.kind, 'WICKET_DISMISSAL_TYPE', 'no-speech error preserves active followUp');
            assert(
                String(mockElements['voice-feedback-banner']?.textContent || '').includes('[ERROR]'),
                'no-speech error surfaces [ERROR] feedback banner',
                mockElements['voice-feedback-banner']?.textContent
            );

            // Click the rendered "Bowled" follow-up button in DOM -> applies ADD_WICKET and chains NEXT_BATTER
            const wktButtons = collectButtons(mockElements['voice-followup-actions']);
            const bowledBtn = wktButtons.find(b => /bowled/i.test(String(b.textContent || '')));
            assert(bowledBtn, 'Expected a Bowled button in #voice-followup-actions', wktButtons.map(b => b.textContent));
            bowledBtn.click();
            assertEqual(gameState.match.liveInnings.wickets, 1, 'Clicking Bowled follow-up button dispatches ADD_WICKET');
            assertEqual(getVoiceControllerState().followUp?.kind, 'NEXT_BATTER', 'Clicking Bowled chains into NEXT_BATTER follow-up');

            // 4. Stale captureSessionId protection: invoke CACHED onresult callback AFTER abortVoiceCapture
            const scoreBeforeAbort = gameState.match.liveInnings.score;
            mountLiveVoiceState({ score: scoreBeforeAbort });
            mockElements['voice-ptt-btn'].click();
            const recStale = harness.latest();
            recStale.emitStart();
            const cachedOnResult = recStale.onresult;
            assert(typeof cachedOnResult === 'function', 'Active recognition must bind onresult handler');
            abortVoiceCapture(true);
            assertEqual(recStale.abortCalls, 1, 'abortVoiceCapture calls recognition.abort()');
            // Directly invoke cached handler (bypassing nulled recStale.onresult) to genuinely test sessionId !== captureSessionId
            cachedOnResult(makeFinalSpeechEvent([{ transcript: 'six', confidence: 0.99 }]));
            assertEqual(gameState.match.liveInnings.score, scoreBeforeAbort, 'Stale cached onresult callback after abortVoiceCapture must not mutate score');

            // 4b. Regression (Gate 2 Shard 2 HIGH-3, Challenger BUG-1): tapping Cancel, Bowled, or Try Again aborts live recognition
            mountLiveVoiceState({ score: 10 });
            handleVoiceRecognitionAlternatives([{ transcript: 'wicket', confidence: 0.9 }]);
            mockElements['voice-ptt-btn'].click();
            const recDuringCancel = harness.latest();
            recDuringCancel.emitStart();
            const cachedCancelOnResult = recDuringCancel.onresult;
            assert(typeof cachedCancelOnResult === 'function', 'Recognition before Cancel must bind onresult');
            const cancelBtn = collectButtons(mockElements['voice-followup-actions']).find(b => /cancel/i.test(String(b.textContent || '')));
            assert(cancelBtn, 'Expected a Cancel button in #voice-followup-actions');
            cancelBtn.click();
            assert(recDuringCancel.abortCalls >= 1, 'Clicking [Cancel] while LISTENING must abort live recognition');
            assert(getVoiceControllerState().status !== 'LISTENING', 'Status must not remain LISTENING after Cancel tap');
            cachedCancelOnResult(makeFinalSpeechEvent([{ transcript: 'six', confidence: 0.99 }]));
            assertEqual(gameState.match.liveInnings.score, 10, 'Captured onresult after Cancel tap must cause zero score mutation');

            mountLiveVoiceState({ score: 10 });
            handleVoiceRecognitionAlternatives([{ transcript: 'wicket', confidence: 0.9 }]);
            mockElements['voice-ptt-btn'].click();
            const recDuringBowled = harness.latest();
            recDuringBowled.emitStart();
            const cachedBowledOnResult = recDuringBowled.onresult;
            assert(typeof cachedBowledOnResult === 'function', 'Recognition before Bowled tap must bind onresult');
            const liveBowledBtn = collectButtons(mockElements['voice-followup-actions']).find(b => /bowled/i.test(String(b.textContent || '')));
            assert(liveBowledBtn, 'Expected a Bowled button while listening');
            liveBowledBtn.click();
            assert(recDuringBowled.abortCalls >= 1, 'Clicking [Bowled] while LISTENING must abort live recognition');
            assertEqual(gameState.match.liveInnings.wickets, 1, 'Clicking [Bowled] applies wicket 1');
            cachedBowledOnResult(makeFinalSpeechEvent([{ transcript: 'bowled', confidence: 0.99 }]));
            assertEqual(gameState.match.liveInnings.wickets, 1, 'Captured onresult after Bowled tap must NOT apply a second wicket');

            mountLiveVoiceState();
            handleVoiceRecognitionAlternatives([{ transcript: 'hello testing', confidence: 0.9 }]);
            assertEqual(getVoiceControllerState().followUp?.kind, 'CLARIFY_UNMAPPED', 'Unmapped speech opens CLARIFY_UNMAPPED');
            mockElements['voice-ptt-btn'].click();
            const recBeforeRetry = harness.latest();
            recBeforeRetry.emitStart();
            const retryBtn = collectButtons(mockElements['voice-followup-actions']).find(b => /try again/i.test(String(b.textContent || '')));
            assert(retryBtn, 'Expected a Try Again button in CLARIFY_UNMAPPED follow-up');
            retryBtn.click();
            assert(recBeforeRetry.abortCalls >= 1, 'Clicking [Try Again] while LISTENING must abort rec1 before starting rec2');
            const recAfterRetry = harness.latest();
            assert(recAfterRetry !== recBeforeRetry && recAfterRetry.startCalls === 1, 'Clicking [Try Again] starts fresh rec2 instance');

            // 4c. Regression (Gate 2 Challenger LOW): stale detached follow-up button click must be a no-op
            mountLiveVoiceState();
            handleVoiceRecognitionAlternatives([{ transcript: 'wicket', confidence: 0.9 }]);
            const staleBowledBtn = collectButtons(mockElements['voice-followup-actions']).find(b => /bowled/i.test(String(b.textContent || '')));
            assert(staleBowledBtn, 'Captured Bowled button from follow-up #1');
            // Replace follow-up #1 with follow-up #2
            handleVoiceRecognitionAlternatives([{ transcript: 'cancel', confidence: 0.9 }]);
            handleVoiceRecognitionAlternatives([{ transcript: 'wide 2', confidence: 0.9 }]);
            assertEqual(getVoiceControllerState().followUp?.kind, 'DISAMBIGUATE_WIDE', 'Follow-up #2 is DISAMBIGUATE_WIDE');
            staleBowledBtn.click();
            assertEqual(gameState.match.liveInnings.wickets, 0, 'Clicking stale detached Bowled button must NOT apply wicket');
            assertEqual(gameState.match.liveInnings.score, 0, 'Clicking stale detached button must NOT mutate score');
            assertEqual(getVoiceControllerState().followUp?.kind, 'DISAMBIGUATE_WIDE', 'Follow-up #2 remains intact after stale button click');

            // 4d. Regression (Gate 2): external state change clears stale [APPLIED] banner back to IDLE
            mountLiveVoiceState();
            handleVoiceRecognitionAlternatives([{ transcript: 'two runs', confidence: 0.95 }]);
            assertEqual(getVoiceControllerState().status, 'APPLIED', 'Voice delivery sets APPLIED status');
            assert(!mockElements['voice-feedback-banner']?.classList.contains('d-none'), '[APPLIED] banner visible before external mutation');
            dispatch({ type: 'ADD_RUNS', payload: { runs: 1 } });
            syncVoiceScoringVisibility();
            assertEqual(getVoiceControllerState().status, 'IDLE', 'External score change clears stale APPLIED status to IDLE');
            assert(mockElements['voice-feedback-banner']?.classList.contains('d-none'), 'External score change hides stale [APPLIED] feedback banner');

            // 5. Synchronous start() throw recovery & mic permission/hardware error messages
            mountLiveVoiceState();
            mockElements['voice-ptt-btn'].click();
            const recPerm = harness.latest();
            recPerm.emitStart();
            recPerm.emitError('not-allowed');
            recPerm.emitEnd();
            assertEqual(getVoiceControllerState().status, 'ERROR', 'not-allowed transitions to ERROR');
            assert(
                /permission/i.test(String(mockElements['voice-feedback-banner']?.textContent || '')),
                'not-allowed feedback mentions microphone permission',
                mockElements['voice-feedback-banner']?.textContent
            );

            mockElements['voice-ptt-btn'].click();
            const recNoMic = harness.latest();
            recNoMic.emitStart();
            recNoMic.emitError('audio-capture');
            recNoMic.emitEnd();
            assertEqual(getVoiceControllerState().status, 'ERROR', 'audio-capture transitions to ERROR');
            assert(
                /microphone/i.test(String(mockElements['voice-feedback-banner']?.textContent || '')),
                'audio-capture feedback mentions missing microphone',
                mockElements['voice-feedback-banner']?.textContent
            );

            const throwingHarness = createMockRecognitionHarness({ throwOnStart: true });
            setVoiceRecognitionFactory(throwingHarness.factory);
            const started = toggleVoicePushToTalk();
            assertEqual(started, false, 'Synchronous recognition.start() throw returns false cleanly');
            assertEqual(getVoiceControllerState().status, 'ERROR', 'Synchronous recognition.start() throw transitions to ERROR');

            // 6. Phase 3 (Task 3.1): Interim-only onend recovery, abort/error guards & multi-segment isFinal aggregation
            setVoiceRecognitionFactory(harness.factory);

            // 6a. Interim-only single-syllable delivery: 'dot' -> onend -> CONFIRM_DELIVERY(LOW_CONFIDENCE, ADD_RUNS 0), confirm applies
            mountLiveVoiceState({ score: 0, balls: 0 });
            mockElements['voice-ptt-btn'].click();
            const recDot = harness.latest();
            recDot.emitStart();
            recDot.emitInterim('dot');
            recDot.emitEnd();
            assertEqual(gameState.match.liveInnings.balls, 0, 'Task 3.1: Interim-only dot must NOT mutate balls before confirmation');
            const dotFollow = getVoiceControllerState().followUp;
            assert(
                dotFollow?.kind === 'CONFIRM_DELIVERY' &&
                dotFollow.reason === 'LOW_CONFIDENCE' &&
                dotFollow.action.type === 'ADD_RUNS' &&
                dotFollow.action.payload.runs === 0,
                'Task 3.1: Interim-only "dot" onend recovers into CONFIRM_DELIVERY(LOW_CONFIDENCE, ADD_RUNS 0)',
                dotFollow
            );
            const confirmDotBtn = collectButtons(mockElements['voice-followup-actions']).find(
                b => b.getAttribute('data-voice-action') === 'confirm-apply'
            );
            assert(confirmDotBtn, 'Task 3.1: Expected confirm-apply button for recovered dot delivery');
            confirmDotBtn.click();
            assertEqual(gameState.match.liveInnings.balls, 1, 'Task 3.1: Confirming recovered dot applies ADD_RUNS(0) and increments balls');
            assertEqual(gameState.match.liveInnings.score, 0, 'Task 3.1: Confirmed dot keeps score at 0');

            // 6b. Interim-only structured follow-up: 'byes' -> onend -> EXTRA_RUNS_COUNT(bye)
            mountLiveVoiceState();
            mockElements['voice-ptt-btn'].click();
            const recByes = harness.latest();
            recByes.emitStart();
            recByes.emitInterim('byes');
            recByes.emitEnd();
            const byesFollow = getVoiceControllerState().followUp;
            assert(
                byesFollow?.kind === 'EXTRA_RUNS_COUNT' && byesFollow.deliveryType === 'bye',
                'Task 3.1: Interim-only "byes" onend recovers into EXTRA_RUNS_COUNT(bye)',
                byesFollow
            );

            // 6c. Abort safety: abortVoiceCapture(true) and abortVoiceCapture(false) + late onend must NOT recover interim
            mountLiveVoiceState({ score: 5 });
            mockElements['voice-ptt-btn'].click();
            const recAbortTrue = harness.latest();
            recAbortTrue.emitStart();
            recAbortTrue.emitInterim('six');
            abortVoiceCapture(true);
            assertEqual(getVoiceControllerState().status, 'IDLE', 'Task 3.1: abortVoiceCapture(true) resets status to IDLE');
            assertEqual(getVoiceControllerState().followUp, null, 'Task 3.1: abortVoiceCapture(true) leaves zero follow-up');
            assertEqual(gameState.match.liveInnings.score, 5, 'Task 3.1: abortVoiceCapture(true) causes zero score mutation');

            mountLiveVoiceState({ score: 5 });
            mockElements['voice-ptt-btn'].click();
            const recAbortFalse = harness.latest();
            recAbortFalse.emitStart();
            const cachedAbortOnEnd = recAbortFalse.onend;
            assert(typeof cachedAbortOnEnd === 'function', 'Task 3.1: Active recognition must bind onend handler');
            recAbortFalse.emitInterim('six');
            abortVoiceCapture(false);
            cachedAbortOnEnd();
            assertEqual(getVoiceControllerState().status, 'IDLE', 'Task 3.1: abortVoiceCapture(false) + late onend stays IDLE');
            assertEqual(getVoiceControllerState().followUp, null, 'Task 3.1: abortVoiceCapture(false) + late onend leaves zero follow-up');
            assertEqual(gameState.match.liveInnings.score, 5, 'Task 3.1: abortVoiceCapture(false) + late onend causes zero score mutation');

            // 6d. Error safety: emitError('no-speech') -> emitEnd() must NOT recover interim 'four'
            mountLiveVoiceState({ score: 5 });
            mockElements['voice-ptt-btn'].click();
            const recErrFour = harness.latest();
            recErrFour.emitStart();
            recErrFour.emitInterim('four');
            recErrFour.emitError('no-speech');
            recErrFour.emitEnd();
            assertEqual(getVoiceControllerState().status, 'ERROR', 'Task 3.1: Error followed by onend keeps status=ERROR');
            assertEqual(getVoiceControllerState().followUp, null, 'Task 3.1: Error followed by onend must NOT recover interim');
            assertEqual(gameState.match.liveInnings.score, 5, 'Task 3.1: Error followed by onend causes zero score mutation');

            // 6e. Multi-segment isFinal aggregation (rank 0 combination + secondary alternative combination)
            mountLiveVoiceState({ score: 0, balls: 0 });
            mockElements['voice-ptt-btn'].click();
            const recMultiNb = harness.latest();
            recMultiNb.emitStart();
            recMultiNb.onresult?.({
                resultIndex: 0,
                results: {
                    length: 2,
                    0: {
                        isFinal: true,
                        length: 2,
                        0: { transcript: 'no', confidence: 0.9 },
                        1: { transcript: 'know', confidence: 0.5 }
                    },
                    1: {
                        isFinal: true,
                        length: 1,
                        0: { transcript: 'ball', confidence: 0.85 }
                    }
                }
            });
            recMultiNb.emitEnd();
            assertEqual(gameState.match.liveInnings.score, 1, 'Task 3.1: Multi-segment ["no", "ball"] records No-ball (1 run)');
            assertEqual(gameState.match.liveInnings.extras.noballs, 1, 'Task 3.1: Multi-segment ["no", "ball"] credits noballs=1');
            assertEqual(gameState.match.liveInnings.balls, 0, 'Task 3.1: Multi-segment ["no", "ball"] does not add legal ball');

            mountLiveVoiceState({ score: 0, balls: 0 });
            mockElements['voice-ptt-btn'].click();
            const recMultiAlt = harness.latest();
            recMultiAlt.emitStart();
            recMultiAlt.onresult?.({
                resultIndex: 0,
                results: {
                    length: 2,
                    0: {
                        isFinal: true,
                        length: 2,
                        0: { transcript: 'blur', confidence: 0.9 },
                        1: { transcript: 'two', confidence: 0.8 }
                    },
                    1: {
                        isFinal: true,
                        length: 2,
                        0: { transcript: 'ice', confidence: 0.85 },
                        1: { transcript: 'byes', confidence: 0.82 }
                    }
                }
            });
            recMultiAlt.emitEnd();
            assertEqual(gameState.match.liveInnings.score, 2, 'Task 3.1: Multi-segment secondary alternative combination applies 2 byes');
            assertEqual(gameState.match.liveInnings.extras.byes, 2, 'Task 3.1: Multi-segment secondary alternative credits byes=2');
        }

        // =====================================================================
        // Test 118: 4-Layer Spectator Lockout, Mid-Session Demotion & Unsupported Browser (AC4, R1, R4)
        // =====================================================================
        console.log("Running Test 118 (Voice Security: 4-Layer Spectator Lockout, Mid-Session Demotion & Unsupported Degradation)...");
        {
            const harness = createMockRecognitionHarness();
            setVoiceRecognitionFactory(harness.factory);
            mountLiveVoiceState({ score: 18 });

            // Layer 2: Enter Spectator session -> DOM hidden/disabled + aria-hidden
            updateLiveSession({
                matchId: 'm_voice_spec',
                isLive: true,
                role: 'SPECTATOR',
                status: 'SYNCED',
                seq: 1
            });
            updateUI();

            assert(mockElements['app-container']?.classList.contains('spectator-locked'), 'Spectator mode adds .spectator-locked');
            assert(mockElements['voice-scoring-panel']?.classList.contains('d-none'), 'Spectator mode hides #voice-scoring-panel');
            assertEqual(mockElements['voice-scoring-panel']?.getAttribute('aria-hidden'), 'true', 'Spectator mode sets aria-hidden=true');
            assertEqual(mockElements['voice-ptt-btn']?.disabled, true, 'Spectator mode disables #voice-ptt-btn');
            assertEqual(getVoiceControllerState().isLocked, true, 'Controller snapshot reports isLocked=true in spectator mode');

            // Layer 3: Programmatic guards block capture, alternatives, and follow-up actions with zero mutation
            const instancesBefore = harness.instances.length;
            assertEqual(toggleVoicePushToTalk(), false, 'toggleVoicePushToTalk() blocked in spectator mode');
            assertEqual(harness.instances.length, instancesBefore, 'Spectator mode must not instantiate SpeechRecognition');
            const specAlt = handleVoiceRecognitionAlternatives([{ transcript: 'six', confidence: 0.99 }]);
            assertEqual(specAlt.applied, false, 'handleVoiceRecognitionAlternatives() blocked in spectator mode');
            const specFollow = handleVoiceFollowUpAction({ kind: 'CONFIRM_APPLY' });
            assertEqual(specFollow.applied, false, 'handleVoiceFollowUpAction() blocked in spectator mode');
            assertEqual(gameState.match.liveInnings.score, 18, 'Spectator programmatic calls must not mutate score');

            // Restore UMPIRE -> panel visible, aria-hidden removed, enabled
            updateLiveSession({
                matchId: 'm_voice_spec',
                isLive: true,
                role: 'UMPIRE',
                writeKey: 'wk_voice_118',
                umpireClientId: 'c_voice_umpire_1',
                status: 'SYNCED',
                seq: 2
            });
            updateUI();
            assert(!mockElements['voice-scoring-panel']?.classList.contains('d-none'), 'UMPIRE restore removes d-none from #voice-scoring-panel');
            assert(
                mockElements['voice-scoring-panel']?.getAttribute('aria-hidden') !== 'true',
                'UMPIRE restore clears aria-hidden="true"'
            );
            assertEqual(mockElements['voice-ptt-btn']?.disabled, false, 'UMPIRE restore enables #voice-ptt-btn');

            // Layer 4a: Mid-listening demotion immediately aborts recognition and locks controls
            assertEqual(toggleVoicePushToTalk(), true, 'UMPIRE starts listening before demotion');
            const activeRec = harness.latest();
            activeRec.emitStart();
            const takeover1 = createLiveMatchPacket('m_voice_spec', 'wk_voice_118', 3, gameState, Date.now());
            takeover1.umpireClientId = 'c_voice_umpire_2';
            demoteUmpireToSpectator('m_voice_spec', takeover1);

            assertEqual(activeRec.abortCalls, 1, 'Mid-listening demotion aborts active recognition');
            assert(mockElements['voice-scoring-panel']?.classList.contains('d-none'), 'Demotion hides #voice-scoring-panel');
            assertEqual(mockElements['voice-ptt-btn']?.disabled, true, 'Demotion disables #voice-ptt-btn');
            activeRec.emitFinal([{ transcript: 'six', confidence: 0.99 }]);
            assertEqual(gameState.match.liveInnings.score, 18, 'Late speech result after demotion must not mutate score');

            // Layer 4b: Mid-follow-up demotion clears pending follow-up
            updateLiveSession({
                matchId: 'm_voice_spec',
                isLive: true,
                role: 'UMPIRE',
                writeKey: 'wk_voice_118',
                umpireClientId: 'c_voice_umpire_1',
                status: 'SYNCED',
                seq: 4
            });
            updateUI();
            handleVoiceRecognitionAlternatives([{ transcript: 'wicket', confidence: 0.95 }]);
            assertEqual(getVoiceControllerState().followUp?.kind, 'WICKET_DISMISSAL_TYPE', 'Follow-up active before second demotion');
            const takeover2 = createLiveMatchPacket('m_voice_spec', 'wk_voice_118', 5, gameState, Date.now());
            takeover2.umpireClientId = 'c_voice_umpire_3';
            demoteUmpireToSpectator('m_voice_spec', takeover2);
            assertEqual(getVoiceControllerState().followUp, null, 'Mid-follow-up demotion clears active followUp');
            assert(mockElements['voice-followup-card']?.classList.contains('d-none'), 'Mid-follow-up demotion hides #voice-followup-card');

            // Unsupported browser graceful degradation
            mountLiveVoiceState();
            setVoiceRecognitionFactory(() => null);
            syncVoiceScoringVisibility();
            assertEqual(isVoiceRecognitionSupported(), false, 'Null recognition factory reports unsupported');
            assertEqual(getVoiceControllerState().status, 'UNSUPPORTED', 'Unsupported browser sets status=UNSUPPORTED');
            assert(
                String(mockElements['voice-status-badge']?.textContent || '').includes('[VOICE UNAVAILABLE]'),
                'Unsupported browser displays [VOICE UNAVAILABLE] badge',
                mockElements['voice-status-badge']?.textContent
            );
            assertEqual(mockElements['voice-ptt-btn']?.disabled, true, 'Unsupported browser disables #voice-ptt-btn');
            assertEqual(toggleVoicePushToTalk(), false, 'toggleVoicePushToTalk returns false cleanly when unsupported');

            // Task 3.3: renderFollowUpCard() memoization against live-sync churn + immediate clearing on change/demotion
            setVoiceRecognitionFactory(harness.factory);
            mountLiveVoiceState({ score: 10 });
            updateLiveSession({
                matchId: 'm_voice_memo',
                isLive: true,
                role: 'UMPIRE',
                writeKey: 'wk_voice_memo',
                umpireClientId: 'c_voice_memo',
                status: 'SYNCED',
                seq: 1
            });
            syncVoiceScoringVisibility();

            handleVoiceRecognitionAlternatives([{ transcript: 'byes', confidence: 0.94 }]);
            assertEqual(getVoiceControllerState().followUp?.kind, 'EXTRA_RUNS_COUNT', 'Task 3.3: EXTRA_RUNS_COUNT(byes) open before sync churn');
            const buttonsBeforeSync = collectButtons(mockElements['voice-followup-actions']);
            assert(buttonsBeforeSync.length > 0, 'Task 3.3: Expected follow-up buttons rendered for EXTRA_RUNS_COUNT');
            const btnBefore = buttonsBeforeSync[0];

            updateLiveSession({ status: 'SYNCING' });
            updateLiveSession({ status: 'SYNCED', seq: 2 });
            const buttonsAfterSync = collectButtons(mockElements['voice-followup-actions']);
            assertEqual(
                buttonsAfterSync[0],
                btnBefore,
                'Task 3.3: Live-sync SYNCING/SYNCED status churn must preserve exact follow-up button DOM node reference'
            );

            // Changing follow-up (e.g. switching to RUN_OUT_DETAILS and advancing batter selection) MUST re-render new buttons
            handleVoiceFollowUpAction({ kind: 'CANCEL' });
            handleVoiceRecognitionAlternatives([{ transcript: 'run out', confidence: 0.94 }]);
            assertEqual(getVoiceControllerState().followUp?.kind, 'RUN_OUT_DETAILS', 'Task 3.3: RUN_OUT_DETAILS opens');
            const runOutBtnBefore = collectButtons(mockElements['voice-followup-actions'])[0];
            assert(runOutBtnBefore !== btnBefore, 'Task 3.3: Switching follow-up kind creates new DOM button nodes');
            handleVoiceFollowUpAction({ kind: 'RUN_OUT_BATTER', isStriker: true });
            const runOutBtnAfter = collectButtons(mockElements['voice-followup-actions'])[0];
            assert(runOutBtnAfter !== runOutBtnBefore, 'Task 3.3: Advancing RUN_OUT_DETAILS re-renders follow-up button nodes');
            assertEqual(
                runOutBtnAfter.getAttribute('aria-pressed'),
                'true',
                'Task 3.3: Re-rendered Striker button reflects aria-pressed=true'
            );

            // Demoting to SPECTATOR immediately clears and hides #voice-followup-card
            const takeoverMemo = createLiveMatchPacket('m_voice_memo', 'wk_voice_memo', 3, gameState, Date.now());
            takeoverMemo.umpireClientId = 'c_voice_memo_other';
            demoteUmpireToSpectator('m_voice_memo', takeoverMemo);
            assert(mockElements['voice-followup-card']?.classList.contains('d-none'), 'Task 3.3: Spectator demotion adds d-none');
            assertEqual(
                mockElements['voice-followup-card']?.getAttribute('aria-hidden'),
                'true',
                'Task 3.3: Spectator demotion sets aria-hidden="true"'
            );
            assertEqual(
                collectButtons(mockElements['voice-followup-actions']).length,
                0,
                'Task 3.3: Spectator demotion clears all follow-up action buttons'
            );
            assertEqual(
                mockElements['voice-followup-prompt']?.textContent,
                '',
                'Task 3.3: Spectator demotion clears follow-up prompt text'
            );
        }

        // =====================================================================
        // Test 119: Static R4 (Zero Paid Services / API Keys) & Production Accessibility Audit (AC5 & AC8)
        // =====================================================================
        console.log("Running Test 119 (Voice Static Audit: Zero External APIs/Deps, HTML Placement, 48px Touch Targets & Colorblind Accessibility)...");
        {
            const rootDir = process.cwd();
            const parserPath = path.resolve(rootDir, 'src/voice_parser.ts');
            const controllerPath = path.resolve(rootDir, 'src/voice_controller.ts');
            const pkgPath = path.resolve(rootDir, 'package.json');
            const htmlPath = path.resolve(rootDir, 'index.html');
            const cssPath = path.resolve(rootDir, 'src/style.css');

            assert(fs.existsSync(parserPath), 'src/voice_parser.ts must exist');
            assert(fs.existsSync(controllerPath), 'src/voice_controller.ts must exist');

            const parserSrc = fs.readFileSync(parserPath, 'utf8');
            const controllerSrc = fs.readFileSync(controllerPath, 'utf8');
            const parserCode = stripCommentsPreservingStrings(parserSrc);
            const controllerCode = stripCommentsPreservingStrings(controllerSrc);

            // 1. R4 Zero external network services, paid APIs, or API keys
            const forbiddenExternalPatterns: Array<{ label: string; regex: RegExp }> = [
                { label: 'fetch(', regex: /\bfetch\s*\(/ },
                { label: 'XMLHttpRequest', regex: /\bXMLHttpRequest\b/ },
                { label: 'WebSocket', regex: /\bWebSocket\b/ },
                { label: 'http:// URL', regex: /http:\/\//i },
                { label: 'https:// URL', regex: /https:\/\//i },
                { label: 'apiKey/API_KEY', regex: /\b(api_?key|apikey)\b/i },
                { label: 'Bearer token', regex: /\bBearer\s+/i },
                { label: 'Third-party AI/speech vendor', regex: /\b(openai|anthropic|googleapis|deepgram|assemblyai|whisper)\b/i }
            ];
            for (const { label, regex } of forbiddenExternalPatterns) {
                assert(!regex.test(parserCode), `src/voice_parser.ts violates R4 (found ${label})`);
                assert(!regex.test(controllerCode), `src/voice_controller.ts violates R4 (found ${label})`);
            }
            // Parser purity: zero DOM/window references
            assert(!/\b(document|window)\s*\./.test(parserCode), 'src/voice_parser.ts must remain pure with zero DOM/window references');

            // package.json must have zero runtime dependencies
            const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
            const runtimeDeps = pkg.dependencies ? Object.keys(pkg.dependencies) : [];
            assertEqual(runtimeDeps.length, 0, 'package.json must add zero runtime dependencies');

            // 2. HTML placement (above #controls-section, not nested inside it) & ARIA attributes
            const html = fs.readFileSync(htmlPath, 'utf8');
            const requiredHtmlTokens = [
                'id="voice-scoring-panel"',
                'id="voice-ptt-btn"',
                'id="voice-ptt-label"',
                'id="voice-status-badge"',
                'id="voice-transcript-display"',
                'id="voice-feedback-banner"',
                'id="voice-followup-card"',
                'id="voice-followup-prompt"',
                'id="voice-followup-actions"',
                'aria-live="polite"',
                'aria-pressed=',
                'role="status"',
                'role="region"'
            ];
            for (const token of requiredHtmlTokens) {
                assert(html.includes(token), `index.html missing required voice markup token: ${token}`);
            }
            const paneScoringIdx = html.indexOf('id="pane-scoring"');
            const voicePanelIdx = html.indexOf('id="voice-scoring-panel"');
            const controlsSectionIdx = html.indexOf('id="controls-section"');
            assert(
                paneScoringIdx !== -1 && voicePanelIdx > paneScoringIdx && controlsSectionIdx > voicePanelIdx,
                'index.html must place #voice-scoring-panel inside #pane-scoring BEFORE #controls-section (never nested inside #controls-section)',
                { paneScoringIdx, voicePanelIdx, controlsSectionIdx }
            );

            // 3. CSS accessibility: 48px touch targets, colorblind palette, spectator lockout & reduced motion
            const css = fs.readFileSync(cssPath, 'utf8');
            assert(
                css.includes('.spectator-locked #voice-scoring-panel') &&
                css.includes('.spectator-locked #voice-ptt-btn') &&
                css.includes('.spectator-locked #voice-followup-card'),
                'src/style.css missing Layer 1 .spectator-locked rules for voice controls'
            );
            assert(
                /\.voice-ptt-btn[^{]*\{[^}]*min-height:\s*(?:48|49|[5-9]\d)px/is.test(css) &&
                /\.voice-ptt-btn[^{]*\{[^}]*min-width:\s*(?:48|49|[5-9]\d)px/is.test(css),
                'src/style.css must enforce min-height >= 48px and min-width >= 48px on .voice-ptt-btn'
            );
            assert(
                /(?:\.voice-followup-btn|#voice-followup-card\s+button)[^{]*\{[^}]*min-height:\s*(?:48|49|[5-9]\d)px/is.test(css) &&
                /(?:\.voice-followup-btn|#voice-followup-card\s+button)[^{]*\{[^}]*min-width:\s*(?:48|49|[5-9]\d)px/is.test(css),
                'src/style.css must enforce min-height >= 48px and min-width >= 48px on voice follow-up buttons'
            );
            const voiceCssSlice = css.slice(Math.max(0, css.indexOf('voice-scoring-panel')));
            assert(/#0072b2/i.test(voiceCssSlice), 'Voice CSS missing colorblind-safe Blue (#0072B2)');
            assert(/#(d55e00|b84f00)/i.test(voiceCssSlice), 'Voice CSS missing colorblind-safe Orange (#D55E00 / #B84F00)');
            assert(/#f0e442/i.test(voiceCssSlice), 'Voice CSS missing colorblind-safe Yellow (#F0E442)');
            assert(/#cc79a7/i.test(voiceCssSlice), 'Voice CSS missing colorblind-safe Purple (#CC79A7)');
            assert(/prefers-reduced-motion:\s*reduce/i.test(voiceCssSlice), 'Voice CSS missing @media (prefers-reduced-motion: reduce) guard');

            // Regression (Gate 2 Shard 2 HIGH-1): #voice-followup-card button must not override variant background/border-color/color
            const genericFollowupBtnRuleRegex = /(?:^|[}\n])\s*([^@{]*#voice-followup-card\s+button(?![.:[\w-])[^@{]*)\{([^}]*)\}/gi;
            let btnRuleMatch: RegExpExecArray | null;
            while ((btnRuleMatch = genericFollowupBtnRuleRegex.exec(voiceCssSlice)) !== null) {
                const body = btnRuleMatch[2];
                assert(
                    !/\b(background|background-color|border-color|color)\s*:/i.test(body),
                    '#voice-followup-card button rule must NOT override background/border-color/color (clobbers .voice-followup-btn-* variants)',
                    { selector: btnRuleMatch[1].trim(), body: body.trim() }
                );
            }

            // Regression (Gate 2 Shard 2 HIGH-2): @media (max-width: 520px) resets .voice-status-group flex-basis
            const media520Idx = voiceCssSlice.search(/@media\s*\(\s*max-width\s*:\s*520px\s*\)\s*\{/i);
            assert(media520Idx !== -1, 'Voice CSS must include @media (max-width: 520px) responsive layout block');
            const openBraceIdx = voiceCssSlice.indexOf('{', media520Idx);
            let depth = 0;
            let closeBraceIdx = -1;
            for (let i = openBraceIdx; i < voiceCssSlice.length; i++) {
                if (voiceCssSlice[i] === '{') depth++;
                else if (voiceCssSlice[i] === '}') {
                    depth--;
                    if (depth === 0) {
                        closeBraceIdx = i;
                        break;
                    }
                }
            }
            const media520Body = closeBraceIdx > openBraceIdx ? voiceCssSlice.slice(openBraceIdx + 1, closeBraceIdx) : '';
            assert(
                /\.voice-status-group[^{]*\{[^}]*(?:flex\s*:\s*0\s+0\s+auto|flex-basis\s*:\s*auto)/is.test(media520Body),
                '@media (max-width: 520px) must reset .voice-status-group flex (e.g. flex: 0 0 auto) to avoid 180px vertical height inflation',
                media520Body
            );

            // 4. Explicit non-color-only bracketed status badges across controller & HTML
            const combinedUI = `${html}\n${controllerSrc}`;
            for (const badge of ['[MIC READY]', '[LISTENING]', '[PROCESSING]', '[FOLLOW-UP]', '[APPLIED]', '[ERROR]', '[VOICE UNAVAILABLE]']) {
                assert(combinedUI.includes(badge), `Missing required non-color-only text status badge: ${badge}`);
            }
        }

        console.log("All voice scoring tests passed successfully!");
    } finally {
        setVoiceRecognitionFactory(null);
        abortVoiceCapture(true);
        stopLiveSync();
        updateLiveSession({
            matchId: null,
            isLive: false,
            role: 'NONE',
            status: 'DISCONNECTED',
            seq: 0
        });
        updateUI();
    }
}
