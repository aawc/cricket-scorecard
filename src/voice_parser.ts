import { Action, GameState, LiveInnings, MatchPhase, Settings } from './types.js';
import { getSelectableBowlers, isBowlingResourceExhausted, isUnsafeObjectKey } from './rules.js';

export type VoiceStandardDismissalKind = 'bowled' | 'caught' | 'lbw' | 'stumped' | 'hitwicket';

export interface VoiceAlternative {
    transcript: string;
    confidence?: number;
}

export interface VoiceMatchContext {
    phase: MatchPhase;
    matchOver: boolean;
    striker: string;
    nonStriker: string;
    bowler: string;
    vacantBatterSlot: 1 | 2 | null;
    eligibleBatters: string[];
    selectableBowlers: string[];
    bowlerRuleRelaxed: boolean;
    bowlingExhausted: boolean;
    lastManStanding: boolean;
    readyForDelivery: boolean;
    settings: Settings;
    stateFingerprint: string;
}

export type VoiceFollowUp =
    | {
        kind: 'WICKET_DISMISSAL_TYPE';
        transcript: string;
        prompt: string;
        stateFingerprint: string;
      }
    | {
        kind: 'RUN_OUT_DETAILS';
        transcript: string;
        prompt: string;
        isStriker: boolean | null;
        extraRuns: number | null;
        accrueTo: 'batsman' | 'byes';
        strikerName: string;
        nonStrikerName: string;
        stateFingerprint: string;
      }
    | {
        kind: 'DISAMBIGUATE_WIDE';
        transcript: string;
        prompt: string;
        spokenNumber: number;
        widePenalty: number;
        options: Array<{ label: string; extraRuns: number }>;
        stateFingerprint: string;
      }
    | {
        kind: 'NOBALL_ACCRUAL';
        transcript: string;
        prompt: string;
        extraRuns: number;
        stateFingerprint: string;
      }
    | {
        kind: 'EXTRA_RUNS_COUNT';
        transcript: string;
        prompt: string;
        deliveryType: 'bye' | 'legbye' | 'noball_bye' | 'noball_legbye';
        stateFingerprint: string;
      }
    | {
        kind: 'CONFIRM_DELIVERY';
        transcript: string;
        prompt: string;
        summary: string;
        action: Action;
        dismissalKind?: VoiceStandardDismissalKind | 'runout';
        reason: 'LOW_CONFIDENCE' | 'NOBALL_LEGBYE_AS_BYE' | 'RUNOUT_LEGBYE_AS_BYE' | 'WIDE_PENALTY_SINGLE_OPTION';
        stateFingerprint: string;
      }
    | {
        kind: 'CLARIFY_UNMAPPED';
        transcript: string;
        prompt: string;
        reason: string;
        stateFingerprint: string;
      }
    | {
        kind: 'NEXT_BATTER';
        slot: 1 | 2;
        prompt: string;
        candidates: string[];
        stateFingerprint: string;
      }
    | {
        kind: 'NEXT_BOWLER';
        prompt: string;
        candidates: string[];
        relaxed: boolean;
        exhausted: boolean;
        stateFingerprint: string;
      };

export type VoiceParseOutcome =
    | {
        type: 'APPLY_ACTION';
        action: Action;
        summary: string;
        dismissalKind?: VoiceStandardDismissalKind | 'runout';
        transcript: string;
      }
    | {
        type: 'NEEDS_FOLLOW_UP';
        followUp: VoiceFollowUp;
        transcript: string;
      }
    | {
        type: 'BLOCKED';
        reason: string;
        code: 'INVALID_PHASE' | 'LEGBYES_DISABLED' | 'BOWLING_EXHAUSTED' | 'INVALID_NON_STRIKER' | 'ROSTER_INCOMPLETE';
        transcript: string;
      }
    | {
        type: 'CANCELLED';
        transcript: string;
      };

export type VoiceFollowUpSelection =
    | { kind: 'CANCEL' }
    | { kind: 'RETRY' }
    | { kind: 'DISMISSAL_TYPE'; dismissal: VoiceStandardDismissalKind | 'runout' }
    | { kind: 'RUN_OUT_BATTER'; isStriker: boolean }
    | { kind: 'RUN_OUT_RUNS'; runs: number; accrueTo?: 'batsman' | 'byes' }
    | { kind: 'RUN_OUT_ACCRUAL'; accrueTo: 'batsman' | 'byes' }
    | { kind: 'WIDE_EXTRA_RUNS'; extraRuns: number }
    | { kind: 'NOBALL_ACCRUAL'; accrueTo: 'batsman' | 'byes' }
    | { kind: 'EXTRA_RUNS_COUNT'; runs: number }
    | { kind: 'CONFIRM_APPLY' }
    | { kind: 'SELECT_BATTER'; name: string }
    | { kind: 'SELECT_BOWLER'; name: string };

export const LOW_CONFIDENCE_THRESHOLD = 0.55;

const SPOKEN_COUNT_MAP = new Map<string, number>([
    ['zero', 0],
    ['nil', 0],
    ['none', 0],
    ['naught', 0],
    ['nought', 0],
    ['one', 1],
    ['single', 1],
    ['two', 2],
    ['double', 2],
    ['couple', 2],
    ['three', 3],
    ['triple', 3],
    ['four', 4],
    ['boundary', 4],
    ['five', 5],
    ['six', 6],
    ['sixer', 6],
    ['maximum', 6],
    ['max', 6],
    ['seven', 7],
    ['eight', 8],
    ['nine', 9],
    ['ten', 10],
    ['eleven', 11],
    ['twelve', 12]
]);

const DELIVERY_STOP_WORDS = new Set<string>([
    'a', 'an', 'in', 'on', 'at', 'to', 'of', 'by', 'or', 'for', 'and', 'the',
    'no', 'not', 'out', 'run', 'runs', 'dot', 'wide', 'wides', 'bye', 'byes',
    'leg', 'ball', 'bat', 'hit', 'one', 'two', 'three', 'four', 'five', 'six',
    'zero', 'single', 'double', 'triple', 'boundary', 'maximum', 'max', 'sixer',
    'wicket', 'bowled', 'caught', 'lbw', 'stumped', 'striker', 'non', 'end',
    'plus', 'with', 'after'
]);

const LEADING_FILLER_RE = /^(?:that is|thats|it is|its|ball is|delivery is|okay|ok|uh|um|well|scored|given|the|a|an)(?:\s+|$)/;

const SELECTION_PREFIX_RE = /^(?:next\s+batsman|next\s+batter|next\s+bowler|new\s+batsman|new\s+batter|new\s+bowler|incoming\s+batsman|incoming\s+batter|batsman|batter|bowler|select|choose|pick|bring\s+on|put\s+on|send\s+in|is)(?:\s+|$)/;

const SELECTION_SUFFIX_RE = /(?:\s+(?:to\s+bat|to\s+bowl|batting|bowling|please))+$/;

const CANCEL_RE = /^(?:cancel|abort|never\s*mind|dismiss|stop|close|forget\s+it)$/;

const CONFIRM_YES_RE = /^(?:yes|yeah|yep|yup|confirm|confirmed|apply|correct|right|sure|ok|okay|do\s+it|go\s+ahead)$/;

const CONFIRM_NO_RE = /^(?:no|nope|nah|reject|wrong|dont|do\s+not|cancel|abort|never\s*mind|dismiss|stop)$/;

const UNCERTAINTY_RE = /\b(?:or|maybe|either|not\s+sure|unsure|probably|think)\b/;

const NEGATION_NOT_OUT_RE = /\bnot\s+out\b/;

const NEGATIVE_WORD_RE = /\b(?:minus|negative)\b/;

const DISMISSAL_NEGATION_RE = /\b(?:not|no|never|neither|dropped|drop|missed|miss|almost|nearly|survived|safe|wasnt|isnt|didnt|dont|cant|bump|bounced|bouncing)\b/;

const FOLLOWUP_NEGATION_RE = /\b(?:not|no|never|neither|dont|isnt|wasnt|didnt|cant)\b/;

const STRONG_NEGATION_RE = /\b(?:not|never|neither|dont|isnt|wasnt|didnt|cant)\b/;

const STANDARD_WICKET_ALLOWED_WORDS = new Set<string>([
    'bowled', 'caught', 'catch', 'lbw', 'leg', 'before', 'stumped', 'stumping',
    'hit', 'hitwicket', 'wicket', 'out',
    'clean', 'plumb', 'trapped', 'behind', 'him', 'her', 'he', 'she', 'hes', 'shes',
    'is', 'was', 'got', 'given', 'thats', 'its', 'a', 'an', 'the',
    'striker', 'batter', 'batsman', 'keeper', 'wicketkeeper', 'bowler',
    'at', 'in', 'on', 'off', 'to', 'and', 'of', 'for', 'dot', 'zero', 'run', 'runs',
    'slip', 'slips', 'gully', 'point', 'cover', 'covers', 'mid', 'midon', 'midoff',
    'midwicket', 'long', 'deep', 'fine', 'square', 'short', 'silly', 'backward',
    'forward', 'extra', 'third', 'man', 'fly', 'side', 'rope', 'first', 'second'
]);

const WIDE_DISAMBIGUATE_ALLOWED_WORDS = new Set<string>([
    'wide', 'wides', 'ball', 'plus', 'and', 'with', 'additional', 'extra', 'extras',
    'more', 'total', 'runs', 'run', 'byes', 'bye', 'first', 'second', 'option',
    'a', 'an', 'b', 'the', 'of', 'in', 'all', 'its', 'thats', 'is'
]);

const NOBALL_ACCRUAL_ALLOWED_WORDS = new Set<string>([
    'batsman', 'batter', 'bat', 'off', 'the', 'a', 'an', 'hit', 'struck',
    'byes', 'bye', 'leg', 'lb', 'lbs', 'runs', 'run', 'credit', 'to', 'for',
    'from', 'on', 'with', 'in', 'is', 'its', 'thats', 'ball'
]);

const NOBALL_ALLOWED_WORDS = new Set<string>([
    'plus', 'and', 'with', 'on', 'off', 'from', 'for', 'to', 'of', 'a', 'an', 'the',
    'run', 'runs', 'bye', 'byes', 'leg', 'lb', 'lbs', 'bat', 'batter', 'batsman',
    'hit', 'struck', 'scored', 'dot', 'ball', 'no', 'extra', 'extras', 'additional'
]);

const LEGBYE_ALLOWED_WORDS = new Set<string>([
    'leg', 'bye', 'byes', 'legbye', 'legbyes', 'lb', 'lbs', 'run', 'runs', 'for', 'of', 'a', 'an', 'the'
]);

const BYE_ALLOWED_WORDS = new Set<string>([
    'bye', 'byes', 'run', 'runs', 'for', 'of', 'a', 'an', 'the'
]);

const RUN_ALLOWED_WORDS = new Set<string>([
    'dot', 'ball', 'no', 'run', 'runs', 'hit', 'struck', 'smashed', 'for', 'of',
    'a', 'an', 'the', 'batsman', 'batter', 'bat', 'off', 'scores', 'scored',
    'gets', 'got', 'takes', 'took', 'adds', 'added'
]);

const RUNOUT_ALLOWED_WORDS = new Set<string>([
    'run', 'runs', 'out', 'runout', 'runouts', 'wicket', 'completed', 'after',
    'before', 'while', 'attempting', 'on', 'off', 'with', 'plus', 'and', 'a',
    'an', 'the', 'bye', 'byes', 'leg', 'lb', 'lbs', 'bat', 'batsman', 'batter',
    'dot', 'ball', 'no', 'is', 'was', 'got', 'for', 'of', 'at'
]);

const BARE_WICKET_ALLOWED_WORDS = new Set<string>([
    'wicket', 'out', 'howzat', 'howz', 'that', 'dismissed', 'gone', 'is', 'was',
    'hes', 'shes', 'batter', 'batsman', 'striker', 'on', 'strike', 'a', 'an', 'the',
    'thats', 'its', 'got', 'given'
]);

function escapeRegExp(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resolveStrikerReadOnly(live: LiveInnings | undefined): string {
    if (!live) return '';
    if (live.currentBatsman1 && live.currentBatsman2) {
        const b1Active = Boolean(live.batsmen?.[live.currentBatsman1]?.active);
        const b2Active = Boolean(live.batsmen?.[live.currentBatsman2]?.active);
        if (b1Active && !b2Active) return live.currentBatsman1;
        if (!b1Active && b2Active) return live.currentBatsman2;
        return live.currentBatsman1;
    }
    if (live.currentBatsman1) return live.currentBatsman1;
    if (live.currentBatsman2) return live.currentBatsman2;
    return '';
}

function isLowConfidence(confidence: number | undefined): boolean {
    return typeof confidence === 'number' && Number.isFinite(confidence) && confidence > 0 && confidence < LOW_CONFIDENCE_THRESHOLD;
}

function stripLeadingFillers(normalized: string): string {
    let s = normalized.trim();
    while (s.length > 0) {
        const next = s.replace(LEADING_FILLER_RE, '').trim();
        if (next === s) break;
        s = next;
    }
    return s;
}

function parseSpokenCount(token: string): number | null {
    const t = token.trim();
    if (!t) return null;
    if (/^\d+$/.test(t)) {
        return parseInt(t, 10);
    }
    const mapped = SPOKEN_COUNT_MAP.get(t);
    return mapped !== undefined ? mapped : null;
}

function extractAllNumbers(text: string): number[] {
    const prepared = text
        .replace(/\bdot(?:\s+ball)?\b/g, ' 0 ')
        .replace(/\bno\s+runs?\b/g, ' 0 ')
        .replace(/\bcouple(?:\s+of)?\b/g, ' 2 ');
    const tokens = prepared.split(/\s+/).filter(Boolean);
    const numbers: number[] = [];
    for (const tok of tokens) {
        const val = parseSpokenCount(tok);
        if (val !== null) {
            numbers.push(val);
        }
    }
    return numbers;
}

function isNumberOrSemanticToken(token: string): boolean {
    return /^\d+$/.test(token) || SPOKEN_COUNT_MAP.has(token);
}

function hasDisallowedWords(text: string, allowed: Set<string>): boolean {
    const tokens = text.split(/\s+/).filter(Boolean);
    for (const tok of tokens) {
        if (!allowed.has(tok) && !isNumberOrSemanticToken(tok)) {
            return true;
        }
    }
    return false;
}

function formatRunsSummary(runs: number): string {
    if (runs === 0) return 'Dot ball (0 runs)';
    if (runs === 1) return '1 run';
    if (runs === 4) return '4 runs (Boundary)';
    if (runs === 6) return '6 runs (Six)';
    return `${runs} runs`;
}

function formatWideSummary(extraRuns: number, widePenalty: number): string {
    const total = widePenalty + extraRuns;
    if (extraRuns === 0) {
        return `Wide (${total} run${total === 1 ? '' : 's'})`;
    }
    return `Wide + ${extraRuns} bye${extraRuns === 1 ? '' : 's'} (${total} runs)`;
}

function formatNoBallSummary(extraRuns: number, accrueTo: 'batsman' | 'byes', noBallPenalty: number): string {
    const total = noBallPenalty + extraRuns;
    if (extraRuns === 0) {
        return `No-ball (${total} run${total === 1 ? '' : 's'})`;
    }
    const target = accrueTo === 'batsman' ? 'off the bat' : `bye${extraRuns === 1 ? '' : 's'}`;
    return `No-ball + ${extraRuns} ${target} (${total} runs)`;
}

function formatByeSummary(runs: number): string {
    return `${runs} bye${runs === 1 ? '' : 's'}`;
}

function formatLegByeSummary(runs: number): string {
    return `${runs} leg bye${runs === 1 ? '' : 's'}`;
}

function formatStandardWicketSummary(kind: VoiceStandardDismissalKind, striker: string): string {
    const labelMap: Record<VoiceStandardDismissalKind, string> = {
        bowled: 'Bowled',
        caught: 'Caught',
        lbw: 'LBW',
        stumped: 'Stumped',
        hitwicket: 'Hit wicket'
    };
    const label = labelMap[kind];
    return striker ? `Wicket (${label}) — ${striker}` : `Wicket (${label})`;
}

function formatRunOutSummary(
    isStriker: boolean,
    extraRuns: number,
    accrueTo: 'batsman' | 'byes',
    strikerName: string,
    nonStrikerName: string
): string {
    const outName = isStriker ? (strikerName || 'Striker') : (nonStrikerName || 'Non-striker');
    if (extraRuns === 0) {
        return `Run out (${outName}, 0 runs)`;
    }
    const unit = accrueTo === 'byes'
        ? `bye${extraRuns === 1 ? '' : 's'}`
        : `run${extraRuns === 1 ? '' : 's'}`;
    return `Run out (${outName}, ${extraRuns} ${unit})`;
}

function buildRunOutPrompt(
    isStriker: boolean | null,
    extraRuns: number | null,
    strikerName: string,
    nonStrikerName: string
): string {
    if (isStriker === null && extraRuns === null) {
        return 'Run out: select which batter is out and how many runs were completed (0–6).';
    }
    if (isStriker === null) {
        const sLabel = strikerName || 'Striker';
        const nsLabel = nonStrikerName || 'Non-striker';
        return `Run out (${extraRuns} run${extraRuns === 1 ? '' : 's'}): was the striker (${sLabel}) or non-striker (${nsLabel}) out?`;
    }
    const outLabel = isStriker ? (strikerName || 'Striker') : (nonStrikerName || 'Non-striker');
    return `Run out (${outLabel}): how many runs were completed (0–6)?`;
}

function makeClarifyUnmapped(transcript: string, reason: string, ctx: VoiceMatchContext): VoiceParseOutcome {
    return {
        type: 'NEEDS_FOLLOW_UP',
        transcript,
        followUp: {
            kind: 'CLARIFY_UNMAPPED',
            transcript,
            prompt: `${reason} Try again or use keypad buttons.`,
            reason,
            stateFingerprint: ctx.stateFingerprint
        }
    };
}

function maybeWrapLowConfidence(
    outcome: VoiceParseOutcome,
    ctx: VoiceMatchContext,
    confidence?: number
): VoiceParseOutcome {
    if (outcome.type !== 'APPLY_ACTION' || !isLowConfidence(confidence)) {
        return outcome;
    }
    const pct = Math.round((confidence as number) * 100);
    return {
        type: 'NEEDS_FOLLOW_UP',
        transcript: outcome.transcript,
        followUp: {
            kind: 'CONFIRM_DELIVERY',
            transcript: outcome.transcript,
            prompt: `Low confidence (${pct}%): confirm "${outcome.summary}"?`,
            summary: outcome.summary,
            action: outcome.action,
            ...(outcome.dismissalKind ? { dismissalKind: outcome.dismissalKind } : {}),
            reason: 'LOW_CONFIDENCE',
            stateFingerprint: ctx.stateFingerprint
        }
    };
}

function getBatterNameVariants(name: string, otherName: string): string[] {
    const norm = normalizeTranscript(name);
    if (!norm || norm.length < 2 || DELIVERY_STOP_WORDS.has(norm) || isNumberOrSemanticToken(norm)) {
        return [];
    }
    const otherNorm = normalizeTranscript(otherName);
    const otherTokens = new Set(otherNorm.split(/\s+/).filter(Boolean));
    const variants: string[] = [];
    if (norm !== otherNorm) {
        variants.push(norm);
    }
    const tokens = norm.split(/\s+/).filter(Boolean);
    if (tokens.length > 1) {
        for (const tok of tokens) {
            if (
                tok.length >= 2 &&
                !DELIVERY_STOP_WORDS.has(tok) &&
                !isNumberOrSemanticToken(tok) &&
                !otherTokens.has(tok)
            ) {
                variants.push(tok);
            }
        }
    }
    return variants.sort((a, b) => b.length - a.length);
}

interface ActiveBatterDetection {
    isStriker: boolean | null;
    conflicting: boolean;
    strippedText: string;
}

function detectActiveBatterInPhrase(text: string, striker: string, nonStriker: string): ActiveBatterDetection {
    let remaining = text;
    let matchedStriker = false;
    let matchedNonStriker = false;

    const nonStrikerRoleRe = /\b(?:non\s*strikers?(?:\s+end)?|other\s+end|bowlers?\s+end)\b/g;
    if (nonStrikerRoleRe.test(remaining)) {
        matchedNonStriker = true;
        remaining = remaining.replace(nonStrikerRoleRe, ' ');
    }

    const strikerRoleRe = /\b(?:strikers?(?:\s+end)?|on\s+strike|batting\s+end|(?:wicket\s*)?keepers?\s+end)\b/g;
    if (strikerRoleRe.test(remaining)) {
        matchedStriker = true;
        remaining = remaining.replace(strikerRoleRe, ' ');
    }

    const strikerVariants = getBatterNameVariants(striker, nonStriker);
    const nonStrikerVariants = getBatterNameVariants(nonStriker, striker);

    const allVariants: Array<{ variant: string; isStriker: boolean }> = [
        ...strikerVariants.map(v => ({ variant: v, isStriker: true })),
        ...nonStrikerVariants.map(v => ({ variant: v, isStriker: false }))
    ].sort((a, b) => b.variant.length - a.variant.length);

    for (const item of allVariants) {
        const re = new RegExp(`(?<![a-z0-9])${escapeRegExp(item.variant)}(?![a-z0-9])`, 'g');
        if (re.test(remaining)) {
            if (item.isStriker) {
                matchedStriker = true;
            } else {
                matchedNonStriker = true;
            }
            remaining = remaining.replace(re, ' ');
        }
    }

    remaining = remaining.replace(/\s+/g, ' ').trim();

    if (matchedStriker && matchedNonStriker) {
        return { isStriker: null, conflicting: true, strippedText: remaining };
    }
    if (matchedStriker) {
        return { isStriker: true, conflicting: false, strippedText: remaining };
    }
    if (matchedNonStriker) {
        return { isStriker: false, conflicting: false, strippedText: remaining };
    }
    return { isStriker: null, conflicting: false, strippedText: remaining };
}

export function buildStateFingerprint(state: GameState): string {
    const live = state.match?.liveInnings;
    const settings = state.settings;
    const battingTeam = state.match?.currentBattingTeam === 1 ? state.match.team1 : state.match?.team2;
    const bowlingTeam = state.match?.currentBattingTeam === 1 ? state.match.team2 : state.match?.team1;
    const battingPlayers = battingTeam?.players ?? [];
    const bowlingPlayers = bowlingTeam?.players ?? [];
    const activeStriker = resolveStrikerReadOnly(live);
    const bowlerBallsSig = bowlingPlayers.map(p => `${p}:${live?.bowlers?.[p]?.balls ?? 0}`).join(',');
    const settingsSig = [
        settings?.widePenalty ?? 1,
        settings?.noBallPenalty ?? 1,
        settings?.enableLegByes ? 1 : 0,
        settings?.allowSingleBatsman ? 1 : 0,
        settings?.oversPerInnings ?? 8,
        settings?.maxOversPerBowler ?? 2
    ].join(',');
    return [
        state.phase || 'SETUP',
        state.match?.currentInnings ?? 0,
        state.match?.currentBattingTeam ?? 1,
        live?.score ?? 0,
        live?.wickets ?? 0,
        live?.balls ?? 0,
        live?.overLog?.length ?? 0,
        live?.currentBatsman1 ?? '',
        live?.currentBatsman2 ?? '',
        activeStriker,
        live?.currentBowler ?? '',
        live?.previousBowler ?? '',
        state.match?.matchOver ? 1 : 0,
        (live?.outBatsmen ?? []).join(','),
        battingPlayers.join(','),
        bowlingPlayers.join(','),
        bowlerBallsSig,
        settingsSig
    ].join('|');
}

export function extractVoiceMatchContext(state: GameState): VoiceMatchContext {
    const phase: MatchPhase = state.phase || 'SETUP';
    const matchOver = Boolean(state.match?.matchOver || phase === 'MATCH_OVER');
    const live = state.match?.liveInnings;
    const settings = state.settings;
    const battingTeam = state.match?.currentBattingTeam === 1 ? state.match.team1 : state.match?.team2;
    const bowlingTeam = state.match?.currentBattingTeam === 1 ? state.match.team2 : state.match?.team1;
    const battingPlayers = battingTeam?.players ?? [];
    const bowlingPlayers = bowlingTeam?.players ?? [];

    const striker = resolveStrikerReadOnly(live);
    const nonStriker = striker
        ? (striker === live?.currentBatsman1 ? (live?.currentBatsman2 || '') : (live?.currentBatsman1 || ''))
        : '';
    const bowler = live?.currentBowler || '';

    const totalBattingPlayers = battingPlayers.length;
    const lastManStanding = Boolean(
        settings?.allowSingleBatsman &&
        totalBattingPlayers > 0 &&
        (live?.wickets ?? 0) === totalBattingPlayers - 1
    );

    let vacantBatterSlot: 1 | 2 | null = null;
    if (!live?.currentBatsman1) {
        vacantBatterSlot = 1;
    } else if (!lastManStanding && !live?.currentBatsman2) {
        vacantBatterSlot = 2;
    }

    const outSet = new Set(live?.outBatsmen ?? []);
    const eligibleBatters = battingPlayers.filter(
        p => typeof p === 'string' && p.trim().length > 0 && !isUnsafeObjectKey(p) &&
            !outSet.has(p) && p !== live?.currentBatsman1 && p !== live?.currentBatsman2
    );

    let selectableBowlers: string[] = [];
    let bowlerRuleRelaxed = false;
    let bowlingExhausted = false;
    if (live && settings) {
        const selectable = getSelectableBowlers(live, bowlingPlayers, settings);
        selectableBowlers = selectable.bowlers.filter(
            p => typeof p === 'string' && p.trim().length > 0 && !isUnsafeObjectKey(p)
        );
        bowlerRuleRelaxed = selectable.relaxed;
        bowlingExhausted = isBowlingResourceExhausted(live, bowlingPlayers, settings);
    }

    const readyForDelivery =
        phase === 'PLAYING_INNINGS' &&
        !matchOver &&
        Boolean(live?.currentBatsman1) &&
        (lastManStanding || Boolean(live?.currentBatsman2)) &&
        Boolean(live?.currentBowler);

    return {
        phase,
        matchOver,
        striker,
        nonStriker,
        bowler,
        vacantBatterSlot,
        eligibleBatters,
        selectableBowlers,
        bowlerRuleRelaxed,
        bowlingExhausted,
        lastManStanding,
        readyForDelivery,
        settings,
        stateFingerprint: buildStateFingerprint(state)
    };
}

function preprocessDeliveryDictation(raw: string): string {
    if (typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (trimmed === '.') {
        return 'dot';
    }
    return raw.replace(/(^|\s)\.(?=\s|$)/g, '$1dot');
}

export function normalizeTranscript(raw: string): string {
    if (typeof raw !== 'string') return '';
    let s = raw.toLowerCase().trim();
    if (!s) return '';

    // Preserve standalone negative numbers (e.g. "-1") so out-of-range detection rejects them.
    s = s.replace(/(^|[\s(])[-–—](\d+)/g, '$1minus $2');

    // Normalize + into spaced word "plus".
    s = s.replace(/\+/g, ' plus ');

    // Normalize c&b / c & b / c and b -> caught and bowled before stripping punctuation.
    s = s.replace(/(?<![a-z0-9])c\.?\s*(?:&|and)\s*b\.?(?![a-z0-9])/g, ' caught and bowled ');

    // Normalize l.b.w. / l b w -> lbw before stripping punctuation.
    s = s.replace(/(?<![a-z0-9])l\.?\s*b\.?\s*w\.?(?![a-z0-9])/g, ' lbw ');

    // Replace hyphens and dashes with spaces.
    s = s.replace(/[-–—]/g, ' ');

    // Strip apostrophes cleanly so possessives/contractions stay single words ("bowler's" -> "bowlers").
    s = s.replace(/['’‘`]/g, '');

    // Replace remaining punctuation with spaces and collapse whitespace.
    s = s.replace(/[^a-z0-9\s]/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
}

export function matchPlayerName(
    spoken: string,
    candidates: string[]
): { match: string | null; ambiguousMatches: string[] } {
    const safeCandidates = candidates.filter(
        c => typeof c === 'string' && c.trim().length > 0 && !isUnsafeObjectKey(c)
    );
    if (safeCandidates.length === 0) {
        return { match: null, ambiguousMatches: [] };
    }

    const rawNorm = normalizeTranscript(spoken);
    if (!rawNorm) {
        return { match: null, ambiguousMatches: [] };
    }

    const prepared = safeCandidates.map(original => {
        const norm = normalizeTranscript(original);
        return {
            original,
            norm,
            tokens: norm.split(/\s+/).filter(Boolean)
        };
    }).filter(entry => entry.norm.length > 0);

    // Priority 1a: exact normalized match before stripping prefixes (preserves players literally matching a prefix).
    const rawExact = prepared.filter(c => c.norm === rawNorm).map(c => c.original);
    if (rawExact.length === 1) return { match: rawExact[0], ambiguousMatches: [] };
    if (rawExact.length > 1) return { match: null, ambiguousMatches: rawExact };

    let query = rawNorm;
    while (query.length > 0) {
        const stripped = query.replace(SELECTION_PREFIX_RE, '').trim();
        if (!stripped || stripped === query) break;
        query = stripped;
    }
    const suffixStripped = query.replace(SELECTION_SUFFIX_RE, '').trim();
    if (suffixStripped) {
        query = suffixStripped;
    }
    if (!query) {
        return { match: null, ambiguousMatches: [] };
    }

    // Priority 1b: exact normalized match after stripping selection prefixes.
    const exact = prepared.filter(c => c.norm === query).map(c => c.original);
    if (exact.length === 1) return { match: exact[0], ambiguousMatches: [] };
    if (exact.length > 1) return { match: null, ambiguousMatches: exact };

    // Priority 2: unique case-insensitive word-token match.
    const queryTokens = query.split(/\s+/).filter(Boolean);
    const tokenMatches = prepared
        .filter(c => queryTokens.length > 0 && queryTokens.every(qt => c.tokens.includes(qt)))
        .map(c => c.original);
    if (tokenMatches.length === 1) return { match: tokenMatches[0], ambiguousMatches: [] };
    if (tokenMatches.length > 1) return { match: null, ambiguousMatches: tokenMatches };

    // Priority 3: unique prefix match (length >= 3).
    if (query.length >= 3) {
        const prefixMatches = prepared
            .filter(c => {
                if (c.norm.startsWith(query)) return true;
                if (queryTokens.length === 1) {
                    return c.tokens.some(tok => tok.startsWith(query));
                }
                return false;
            })
            .map(c => c.original);
        if (prefixMatches.length === 1) return { match: prefixMatches[0], ambiguousMatches: [] };
        if (prefixMatches.length > 1) return { match: null, ambiguousMatches: prefixMatches };
    }

    return { match: null, ambiguousMatches: [] };
}

function buildBatterIneligibilityPrompt(
    transcript: string,
    state: GameState,
    ctx: VoiceMatchContext,
    ambiguousMatches: string[]
): string {
    if (ambiguousMatches.length > 1) {
        return `Multiple eligible batters match "${transcript}" (${ambiguousMatches.join(', ')}). Say the full name or tap a batter.`;
    }
    const battingTeam = state.match.currentBattingTeam === 1 ? state.match.team1 : state.match.team2;
    const live = state.match.liveInnings;
    const rosterMatch = matchPlayerName(transcript, battingTeam?.players ?? []);
    if (rosterMatch.match) {
        const name = rosterMatch.match;
        if (live.outBatsmen.includes(name)) {
            return `${name} has already been dismissed. Select an eligible batter.`;
        }
        if (name === live.currentBatsman1 || name === live.currentBatsman2) {
            return `${name} is already at the crease. Select an eligible batter.`;
        }
        return `${name} is not eligible to bat. Select an eligible batter.`;
    }
    return `Select incoming batter for slot ${ctx.vacantBatterSlot}: tap a player or say their name.`;
}

function buildBowlerIneligibilityPrompt(
    transcript: string,
    state: GameState,
    ctx: VoiceMatchContext,
    ambiguousMatches: string[]
): string {
    if (ambiguousMatches.length > 1) {
        return `Multiple eligible bowlers match "${transcript}" (${ambiguousMatches.join(', ')}). Say the full name or tap a bowler.`;
    }
    const bowlingTeam = state.match.currentBattingTeam === 1 ? state.match.team2 : state.match.team1;
    const live = state.match.liveInnings;
    const rosterMatch = matchPlayerName(transcript, bowlingTeam?.players ?? []);
    if (rosterMatch.match) {
        const name = rosterMatch.match;
        const quotaBalls = ctx.settings.maxOversPerBowler * 6;
        const ballsBowled = live.bowlers[name]?.balls ?? 0;
        if (ballsBowled >= quotaBalls) {
            return `${name} has already bowled the maximum of ${ctx.settings.maxOversPerBowler} over(s). Select another bowler.`;
        }
        if (name === live.previousBowler) {
            return `${name} bowled the previous over and cannot bowl consecutive overs (Clause 12/13). Select another bowler.`;
        }
        return `${name} is not eligible to bowl. Select another bowler.`;
    }
    if (ctx.bowlerRuleRelaxed) {
        return 'Clause 12/13 consecutive-over rule relaxed to finish the innings. Select the next bowler by tapping or speaking their name.';
    }
    return 'Select the next bowler by tapping or speaking their name.';
}

function handlePreDeliveryReadiness(
    transcript: string,
    state: GameState,
    ctx: VoiceMatchContext,
    confidence?: number
): VoiceParseOutcome {
    if (ctx.vacantBatterSlot !== null) {
        if (ctx.eligibleBatters.length === 0) {
            return {
                type: 'BLOCKED',
                code: 'ROSTER_INCOMPLETE',
                reason: 'No eligible batters available in the roster.',
                transcript
            };
        }
        const matched = matchPlayerName(transcript, ctx.eligibleBatters);
        if (matched.match) {
            return maybeWrapLowConfidence(
                {
                    type: 'APPLY_ACTION',
                    action: {
                        type: 'CHANGE_BATSMAN',
                        payload: { slot: ctx.vacantBatterSlot, name: matched.match }
                    },
                    summary: `Selected ${matched.match} as batter`,
                    transcript
                },
                ctx,
                confidence
            );
        }
        return {
            type: 'NEEDS_FOLLOW_UP',
            transcript,
            followUp: {
                kind: 'NEXT_BATTER',
                slot: ctx.vacantBatterSlot,
                prompt: buildBatterIneligibilityPrompt(transcript, state, ctx, matched.ambiguousMatches),
                candidates: ctx.eligibleBatters,
                stateFingerprint: ctx.stateFingerprint
            }
        };
    }

    if (!ctx.bowler) {
        if (ctx.bowlingExhausted) {
            return {
                type: 'BLOCKED',
                code: 'BOWLING_EXHAUSTED',
                reason: `Every bowler has bowled their maximum of ${ctx.settings.maxOversPerBowler} over(s). Use End Innings to conclude the innings.`,
                transcript
            };
        }
        if (ctx.selectableBowlers.length === 0) {
            return {
                type: 'BLOCKED',
                code: 'ROSTER_INCOMPLETE',
                reason: 'No bowlers available in the bowling roster.',
                transcript
            };
        }
        const matched = matchPlayerName(transcript, ctx.selectableBowlers);
        if (matched.match) {
            return maybeWrapLowConfidence(
                {
                    type: 'APPLY_ACTION',
                    action: {
                        type: 'CHANGE_BOWLER',
                        payload: { name: matched.match }
                    },
                    summary: `Selected ${matched.match} to bowl`,
                    transcript
                },
                ctx,
                confidence
            );
        }
        return {
            type: 'NEEDS_FOLLOW_UP',
            transcript,
            followUp: {
                kind: 'NEXT_BOWLER',
                prompt: buildBowlerIneligibilityPrompt(transcript, state, ctx, matched.ambiguousMatches),
                candidates: ctx.selectableBowlers,
                relaxed: ctx.bowlerRuleRelaxed,
                exhausted: false,
                stateFingerprint: ctx.stateFingerprint
            }
        };
    }

    return makeClarifyUnmapped(transcript, 'Players are not ready for delivery.', ctx);
}

function parseWideDelivery(work: string, transcript: string, ctx: VoiceMatchContext): VoiceParseOutcome {
    const widePenalty = ctx.settings.widePenalty;

    // 1. Bare wide (extraRuns: 0) — semantic "single wide" evaluated BEFORE generic count extraction.
    const bareWideRe = /^(?:wides?|wide\s+balls?|(?:1|one|single)\s+wide(?:\s+balls?)?|wide(?:\s+balls?)?\s+(?:(?:plus|and|with)\s+)?(?:0|zero|nil|none|naught|nought|dot(?:\s+ball)?|no\s+runs?))$/;
    if (bareWideRe.test(work)) {
        return {
            type: 'APPLY_ACTION',
            action: {
                type: 'FINALIZE_DELIVERY',
                payload: { type: 'wide', extraRuns: 0, accrueTo: 'byes' }
            },
            summary: formatWideSummary(0, widePenalty),
            transcript
        };
    }

    // 2. Semantic wide-additional phrases evaluated BEFORE generic count extraction.
    const semanticWideRe = /^wide(?:\s+ball)?\s+(?:(?:plus|and|with)\s+)?(?:a\s+)?(single|double|couple(?:\s+of)?|triple|boundary)(?:\s+(?:runs?|byes?))?$/;
    const semanticMatch = work.match(semanticWideRe);
    if (semanticMatch) {
        const keyword = semanticMatch[1].split(/\s+/)[0];
        const extraRuns = parseSpokenCount(keyword);
        if (extraRuns !== null && extraRuns >= 1 && extraRuns <= 6) {
            return {
                type: 'APPLY_ACTION',
                action: {
                    type: 'FINALIZE_DELIVERY',
                    payload: { type: 'wide', extraRuns, accrueTo: 'byes' }
                },
                summary: formatWideSummary(extraRuns, widePenalty),
                transcript
            };
        }
    }

    // 3. Explicit additional wide phrases (connector plus/and/with, or unit runs/byes/additional/extra).
    if (/^wide(?:\s+ball)?\s+(?:(?:plus|and|with)\s+)?(?:a\s+)?bye$/.test(work) ||
        /^wide(?:\s+ball)?\s+(?:plus|and|with)\s+a\s+run$/.test(work) ||
        /^(?:a\s+)?bye\s+(?:on|off|from|with)\s+(?:a\s+)?wide(?:\s+ball)?$/.test(work)) {
        return {
            type: 'APPLY_ACTION',
            action: {
                type: 'FINALIZE_DELIVERY',
                payload: { type: 'wide', extraRuns: 1, accrueTo: 'byes' }
            },
            summary: formatWideSummary(1, widePenalty),
            transcript
        };
    }

    const explicitAdditionalPatterns = [
        /^wide(?:\s+ball)?\s+(?:plus|and|with)\s+(?:a\s+)?([a-z0-9]+)(?:\s+of)?(?:\s+(?:runs?|byes?|additional|extra))?$/,
        /^wide(?:\s+ball)?\s+(?:a\s+)?([a-z0-9]+)(?:\s+of)?\s+(?:runs?|byes?|additional|extra)$/,
        /^(?:a\s+)?([a-z0-9]+)(?:\s+of)?\s+(?:runs?|byes?)\s+(?:on|off|from|with)\s+(?:a\s+)?wide(?:\s+ball)?$/
    ];
    for (const pattern of explicitAdditionalPatterns) {
        const m = work.match(pattern);
        if (m) {
            const count = parseSpokenCount(m[1]);
            if (count !== null && count >= 0 && count <= 6) {
                return {
                    type: 'APPLY_ACTION',
                    action: {
                        type: 'FINALIZE_DELIVERY',
                        payload: { type: 'wide', extraRuns: count, accrueTo: 'byes' }
                    },
                    summary: formatWideSummary(count, widePenalty),
                    transcript
                };
            }
            return makeClarifyUnmapped(transcript, `Additional runs on a wide must be between 0 and 6 (heard "${transcript}").`, ctx);
        }
    }

    // 4. Cricket plural total ("2 wides".."7 wides", "five wides", "2 wide balls").
    const pluralTotalMatch = work.match(/^([a-z0-9]+)\s+(?:wides|wide\s+balls)$/);
    if (pluralTotalMatch) {
        const total = parseSpokenCount(pluralTotalMatch[1]);
        if (total !== null && total >= 2 && total <= 7) {
            const extraRuns = total - widePenalty;
            if (extraRuns >= 0 && extraRuns <= 6) {
                return {
                    type: 'APPLY_ACTION',
                    action: {
                        type: 'FINALIZE_DELIVERY',
                        payload: { type: 'wide', extraRuns, accrueTo: 'byes' }
                    },
                    summary: formatWideSummary(extraRuns, widePenalty),
                    transcript
                };
            }
            return makeClarifyUnmapped(
                transcript,
                `Total "${total} wides" is not valid with wide penalty ${widePenalty}.`,
                ctx
            );
        }
        return makeClarifyUnmapped(transcript, `Wide count out of range in "${transcript}".`, ctx);
    }

    // 5. Ambiguous bare "wide <1..6>" / "wide for <1..6>" / "wide <one..six>" or singular "<2..6> wide".
    const ambiguousMatch =
        work.match(/^wide(?:\s+ball)?(?:\s+for)?\s+([a-z0-9]+)$/) ||
        work.match(/^([a-z0-9]+)\s+wide(?:\s+ball)?$/);
    if (ambiguousMatch) {
        const spokenNumber = parseSpokenCount(ambiguousMatch[1]);
        if (spokenNumber !== null && spokenNumber >= 1 && spokenNumber <= 6) {
            const options: Array<{ label: string; extraRuns: number }> = [
                {
                    label: `Wide + ${spokenNumber} additional (total ${spokenNumber + widePenalty})`,
                    extraRuns: spokenNumber
                }
            ];
            const totalOptionExtra = spokenNumber - widePenalty;
            if (totalOptionExtra >= 0 && totalOptionExtra <= 6 && totalOptionExtra !== spokenNumber) {
                options.push({
                    label: `${spokenNumber} wide${spokenNumber === 1 ? '' : 's'} total (Wide + ${totalOptionExtra})`,
                    extraRuns: totalOptionExtra
                });
            }

            if (options.length === 1) {
                const onlyOption = options[0];
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        kind: 'CONFIRM_DELIVERY',
                        transcript,
                        prompt: `With wide penalty ${widePenalty}, "${transcript}" resolves to ${onlyOption.label}. Confirm to apply?`,
                        summary: formatWideSummary(onlyOption.extraRuns, widePenalty),
                        action: {
                            type: 'FINALIZE_DELIVERY',
                            payload: { type: 'wide', extraRuns: onlyOption.extraRuns, accrueTo: 'byes' }
                        },
                        reason: 'WIDE_PENALTY_SINGLE_OPTION',
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript,
                followUp: {
                    kind: 'DISAMBIGUATE_WIDE',
                    transcript,
                    prompt: `Did you mean Wide + ${spokenNumber} additional runs or ${spokenNumber} wide${spokenNumber === 1 ? '' : 's'} total?`,
                    spokenNumber,
                    widePenalty,
                    options,
                    stateFingerprint: ctx.stateFingerprint
                }
            };
        }
        return makeClarifyUnmapped(transcript, `Wide run count out of range in "${transcript}".`, ctx);
    }

    return makeClarifyUnmapped(transcript, `Could not unambiguously parse wide delivery "${transcript}".`, ctx);
}

function parseNoBallDelivery(
    work: string,
    hasBye: boolean,
    hasLegBye: boolean,
    transcript: string,
    ctx: VoiceMatchContext
): VoiceParseOutcome {
    const noBallMatches = work.match(/\bno\s*balls?\b/g);
    if (!noBallMatches || noBallMatches.length !== 1) {
        return makeClarifyUnmapped(transcript, `Could not parse no-ball utterance "${transcript}".`, ctx);
    }

    const rest = work.replace(/\bno\s*balls?\b/, ' ').replace(/\s+/g, ' ').trim();
    if (rest && hasDisallowedWords(rest, NOBALL_ALLOWED_WORDS)) {
        return makeClarifyUnmapped(transcript, `Unrecognized words in no-ball utterance "${transcript}".`, ctx);
    }

    // Reject stray negation "no" when not part of "no run(s)".
    const restWithoutNoRun = rest.replace(/\bno\s+runs?\b/g, ' ');
    if (/\bno\b/.test(restWithoutNoRun)) {
        return makeClarifyUnmapped(transcript, `Ambiguous negation in "${transcript}".`, ctx);
    }

    const nums = extractAllNumbers(rest);
    if (nums.length > 1) {
        return makeClarifyUnmapped(transcript, `Multiple run counts detected in "${transcript}".`, ctx);
    }
    const count = nums.length === 1 ? nums[0] : null;
    const noBallPenalty = ctx.settings.noBallPenalty;

    // 1. No-ball + leg-bye(s) (checked before bye and bat inference).
    if (hasLegBye) {
        if (!ctx.settings.enableLegByes) {
            return {
                type: 'BLOCKED',
                code: 'LEGBYES_DISABLED',
                reason: 'Leg byes are disabled in match settings.',
                transcript
            };
        }
        if (count !== null) {
            if (count < 1 || count > 6) {
                return makeClarifyUnmapped(transcript, `No-ball leg-bye count must be between 1 and 6 (heard "${transcript}").`, ctx);
            }
            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript,
                followUp: {
                    kind: 'CONFIRM_DELIVERY',
                    transcript,
                    prompt: `No-ball with ${count} leg bye${count === 1 ? '' : 's'} is recorded as No-Ball + ${count} bye${count === 1 ? '' : 's'} (non-bat runs). Confirm to apply?`,
                    summary: formatNoBallSummary(count, 'byes', noBallPenalty),
                    action: {
                        type: 'FINALIZE_DELIVERY',
                        payload: { type: 'noball', extraRuns: count, accrueTo: 'byes' }
                    },
                    reason: 'NOBALL_LEGBYE_AS_BYE',
                    stateFingerprint: ctx.stateFingerprint
                }
            };
        }
        if (/\bleg\s*byes\b|\blbs\b/.test(rest)) {
            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript,
                followUp: {
                    kind: 'EXTRA_RUNS_COUNT',
                    transcript,
                    prompt: 'How many leg byes on the no-ball (1–6)? Non-bat no-ball runs are recorded as byes.',
                    deliveryType: 'noball_legbye',
                    stateFingerprint: ctx.stateFingerprint
                }
            };
        }
        return {
            type: 'NEEDS_FOLLOW_UP',
            transcript,
            followUp: {
                kind: 'CONFIRM_DELIVERY',
                transcript,
                prompt: 'No-ball with 1 leg bye is recorded as No-Ball + 1 bye (non-bat runs). Confirm to apply?',
                summary: formatNoBallSummary(1, 'byes', noBallPenalty),
                action: {
                    type: 'FINALIZE_DELIVERY',
                    payload: { type: 'noball', extraRuns: 1, accrueTo: 'byes' }
                },
                reason: 'NOBALL_LEGBYE_AS_BYE',
                stateFingerprint: ctx.stateFingerprint
            }
        };
    }

    // 2. No-ball + explicit byes (checked BEFORE bat-keyword inference so "no ball boundary byes" credits byes).
    if (hasBye) {
        const hasBatKeyword = /\b(?:bat|batter|batsman|hit|struck)\b/.test(rest);
        if (hasBatKeyword) {
            return makeClarifyUnmapped(transcript, `Conflicting bat and bye accrual in "${transcript}".`, ctx);
        }
        if (count !== null) {
            if (count < 1 || count > 6) {
                return makeClarifyUnmapped(transcript, `No-ball bye count must be between 1 and 6 (heard "${transcript}").`, ctx);
            }
            return {
                type: 'APPLY_ACTION',
                action: {
                    type: 'FINALIZE_DELIVERY',
                    payload: { type: 'noball', extraRuns: count, accrueTo: 'byes' }
                },
                summary: formatNoBallSummary(count, 'byes', noBallPenalty),
                transcript
            };
        }
        if (/\bbyes\b/.test(rest)) {
            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript,
                followUp: {
                    kind: 'EXTRA_RUNS_COUNT',
                    transcript,
                    prompt: 'How many byes were scored on the no-ball (1–6)?',
                    deliveryType: 'noball_bye',
                    stateFingerprint: ctx.stateFingerprint
                }
            };
        }
        return {
            type: 'APPLY_ACTION',
            action: {
                type: 'FINALIZE_DELIVERY',
                payload: { type: 'noball', extraRuns: 1, accrueTo: 'byes' }
            },
            summary: formatNoBallSummary(1, 'byes', noBallPenalty),
            transcript
        };
    }

    // 3. Bare no-ball (extraRuns: 0).
    if (rest === '' || count === 0) {
        return {
            type: 'APPLY_ACTION',
            action: {
                type: 'FINALIZE_DELIVERY',
                payload: { type: 'noball', extraRuns: 0, accrueTo: 'byes' }
            },
            summary: formatNoBallSummary(0, 'byes', noBallPenalty),
            transcript
        };
    }

    // 4. No-ball + positive runs (1..6).
    if (count !== null) {
        if (count < 1 || count > 6) {
            return makeClarifyUnmapped(transcript, `No-ball extra runs must be between 0 and 6 (heard "${transcript}").`, ctx);
        }
        const hasExplicitBat = /\b(?:bat|batter|batsman|hit|struck|boundary|sixer|maximum|max)\b/.test(rest);
        if (hasExplicitBat) {
            return {
                type: 'APPLY_ACTION',
                action: {
                    type: 'FINALIZE_DELIVERY',
                    payload: { type: 'noball', extraRuns: count, accrueTo: 'batsman' }
                },
                summary: formatNoBallSummary(count, 'batsman', noBallPenalty),
                transcript
            };
        }
        return {
            type: 'NEEDS_FOLLOW_UP',
            transcript,
            followUp: {
                kind: 'NOBALL_ACCRUAL',
                transcript,
                prompt: `No-ball + ${count} run${count === 1 ? '' : 's'}: credit to batsman or byes?`,
                extraRuns: count,
                stateFingerprint: ctx.stateFingerprint
            }
        };
    }

    return makeClarifyUnmapped(transcript, `Could not parse no-ball runs from "${transcript}".`, ctx);
}

function parseRunOutDelivery(
    work: string,
    hasBye: boolean,
    hasLegBye: boolean,
    transcript: string,
    ctx: VoiceMatchContext
): VoiceParseOutcome {
    const withoutAttribution = stripAttributionClause(work);
    const detected = detectActiveBatterInPhrase(withoutAttribution, ctx.striker, ctx.nonStriker);
    if (detected.conflicting) {
        return makeClarifyUnmapped(transcript, `Conflicting batters mentioned in "${transcript}".`, ctx);
    }

    if (detected.isStriker === false && !ctx.nonStriker) {
        return {
            type: 'BLOCKED',
            code: 'INVALID_NON_STRIKER',
            reason: 'Cannot run out non-striker in single-batsman mode when no non-striker is at the crease.',
            transcript
        };
    }

    const isStriker: boolean | null = detected.isStriker !== null
        ? detected.isStriker
        : (!ctx.nonStriker ? true : null);

    const roRest = detected.strippedText
        .replace(/\brun\s*outs?\b/g, ' ')
        .replace(/\bwicket\b/g, ' ')
        .replace(/\bout\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (roRest && hasDisallowedWords(roRest, RUNOUT_ALLOWED_WORDS)) {
        return makeClarifyUnmapped(transcript, `Unrecognized words in run-out utterance "${transcript}".`, ctx);
    }

    const roRestWithoutNoRun = roRest.replace(/\bno\s+runs?\b/g, ' ');
    if (/\bno\b/.test(roRestWithoutNoRun)) {
        return makeClarifyUnmapped(transcript, `Ambiguous negation in "${transcript}".`, ctx);
    }

    const nums = extractAllNumbers(roRest);
    if (nums.length > 1) {
        return makeClarifyUnmapped(transcript, `Multiple run counts detected in "${transcript}".`, ctx);
    }
    let extraRuns: number | null = nums.length === 1 ? nums[0] : null;
    if (extraRuns !== null && (extraRuns < 0 || extraRuns > 6)) {
        return makeClarifyUnmapped(transcript, `Completed runs on a run-out must be between 0 and 6 (heard "${transcript}").`, ctx);
    }

    // Check leg-bye(s) BEFORE bye(s).
    if (hasLegBye) {
        if (!ctx.settings.enableLegByes) {
            return {
                type: 'BLOCKED',
                code: 'LEGBYES_DISABLED',
                reason: 'Leg byes are disabled in match settings.',
                transcript
            };
        }
        if (extraRuns === null && !/\bleg\s*byes\b|\blbs\b/.test(roRest)) {
            extraRuns = 1;
        }
        if (isStriker !== null && extraRuns !== null && extraRuns >= 1 && extraRuns <= 6) {
            const outName = isStriker ? (ctx.striker || 'Striker') : (ctx.nonStriker || 'Non-striker');
            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript,
                followUp: {
                    kind: 'CONFIRM_DELIVERY',
                    transcript,
                    prompt: `Run-out (${outName}) with ${extraRuns} leg bye${extraRuns === 1 ? '' : 's'} is recorded as ${extraRuns} bye${extraRuns === 1 ? '' : 's'}. Confirm to apply?`,
                    summary: formatRunOutSummary(isStriker, extraRuns, 'byes', ctx.striker, ctx.nonStriker),
                    action: {
                        type: 'FINALIZE_DELIVERY',
                        payload: {
                            type: 'runout',
                            extraRuns,
                            accrueTo: 'byes',
                            pendingRunOutStriker: isStriker
                        }
                    },
                    dismissalKind: 'runout',
                    reason: 'RUNOUT_LEGBYE_AS_BYE',
                    stateFingerprint: ctx.stateFingerprint
                }
            };
        }
        return makeClarifyUnmapped(
            transcript,
            'Run-out with leg byes requires both dismissed batter and completed runs (1–6).',
            ctx
        );
    }

    const mentionsBat = /\b(?:bat|batsman|batter)\b/.test(roRest);
    if (hasBye && mentionsBat) {
        return makeClarifyUnmapped(transcript, `Conflicting bat and bye accrual in "${transcript}".`, ctx);
    }

    if (hasBye && extraRuns === null && !/\bbyes\b/.test(roRest)) {
        extraRuns = 1;
    }

    const accrueTo: 'batsman' | 'byes' = hasBye ? 'byes' : 'batsman';

    if (isStriker !== null && extraRuns !== null) {
        return {
            type: 'APPLY_ACTION',
            action: {
                type: 'FINALIZE_DELIVERY',
                payload: {
                    type: 'runout',
                    extraRuns,
                    accrueTo: extraRuns === 0 ? 'byes' : accrueTo,
                    pendingRunOutStriker: isStriker
                }
            },
            summary: formatRunOutSummary(
                isStriker,
                extraRuns,
                extraRuns === 0 ? 'byes' : accrueTo,
                ctx.striker,
                ctx.nonStriker
            ),
            dismissalKind: 'runout',
            transcript
        };
    }

    return {
        type: 'NEEDS_FOLLOW_UP',
        transcript,
        followUp: {
            kind: 'RUN_OUT_DETAILS',
            transcript,
            prompt: buildRunOutPrompt(isStriker, extraRuns, ctx.striker, ctx.nonStriker),
            isStriker,
            extraRuns,
            accrueTo,
            strikerName: ctx.striker,
            nonStrikerName: ctx.nonStriker,
            stateFingerprint: ctx.stateFingerprint
        }
    };
}

const ATTRIBUTION_STOP_WORDS = new Set<string>([
    'run', 'runs', 'bye', 'byes', 'leg', 'lb', 'lbs', 'wide', 'wides',
    'no', 'not', 'out', 'wicket', 'non', 'striker', 'strikers', 'dot',
    'bowled', 'caught', 'catch', 'lbw', 'stumped', 'stumping', 'hit'
]);

function stripAttributionClause(work: string): string {
    const tokens = work.split(/\s+/).filter(Boolean);
    const kept: string[] = [];
    let i = 0;
    while (i < tokens.length) {
        if (tokens[i] === 'by') {
            let j = i + 1;
            if (j < tokens.length && tokens[j] === 'the') {
                j++;
            }
            if (j + 1 < tokens.length && tokens[j] === 'wicket' && tokens[j + 1] === 'keeper') {
                i = j + 2;
                continue;
            }
            let consumedNames = 0;
            while (
                j < tokens.length &&
                consumedNames < 2 &&
                parseSpokenCount(tokens[j]) === null &&
                !ATTRIBUTION_STOP_WORDS.has(tokens[j])
            ) {
                j++;
                consumedNames++;
            }
            if (consumedNames > 0) {
                i = j;
                continue;
            }
        }
        kept.push(tokens[i]);
        i++;
    }
    return kept.join(' ').trim();
}

function parseStandardWicketDelivery(
    work: string,
    kind: VoiceStandardDismissalKind,
    transcript: string,
    ctx: VoiceMatchContext
): VoiceParseOutcome {
    if (DISMISSAL_NEGATION_RE.test(work)) {
        return makeClarifyUnmapped(
            transcript,
            `Negated or non-dismissal phrase heard in "${transcript}" — no wicket was recorded.`,
            ctx
        );
    }

    // Strip bowler/fielder attribution ("by <name>") without consuming run numbers or dismissal keywords.
    const withoutAttribution = stripAttributionClause(work);

    const detected = detectActiveBatterInPhrase(withoutAttribution, ctx.striker, ctx.nonStriker);
    if (detected.conflicting || detected.isStriker === false) {
        return makeClarifyUnmapped(
            transcript,
            `A non-striker cannot be dismissed "${kind}" — only run-outs can dismiss the non-striker.`,
            ctx
        );
    }

    const nums = extractAllNumbers(detected.strippedText);
    if (nums.length > 1 || nums.some(n => n !== 0)) {
        return makeClarifyUnmapped(
            transcript,
            `Standard dismissal (${kind}) cannot include positive runs.`,
            ctx
        );
    }

    if (hasDisallowedWords(detected.strippedText, STANDARD_WICKET_ALLOWED_WORDS)) {
        return makeClarifyUnmapped(
            transcript,
            `Could not unambiguously confirm wicket dismissal in "${transcript}".`,
            ctx
        );
    }

    return {
        type: 'APPLY_ACTION',
        action: { type: 'ADD_WICKET' },
        summary: formatStandardWicketSummary(kind, ctx.striker),
        dismissalKind: kind,
        transcript
    };
}

function parseLegByeDelivery(work: string, transcript: string, ctx: VoiceMatchContext): VoiceParseOutcome {
    if (!ctx.settings.enableLegByes) {
        return {
            type: 'BLOCKED',
            code: 'LEGBYES_DISABLED',
            reason: 'Leg byes are disabled in match settings.',
            transcript
        };
    }
    const legByeMatches = work.match(/\bleg\s*byes?\b|\blbs?\b/g);
    if (!legByeMatches || legByeMatches.length !== 1 || hasDisallowedWords(work, LEGBYE_ALLOWED_WORDS)) {
        return makeClarifyUnmapped(transcript, `Could not parse leg-bye delivery "${transcript}".`, ctx);
    }
    const nums = extractAllNumbers(work);
    if (nums.length > 1) {
        return makeClarifyUnmapped(transcript, `Multiple run counts detected in "${transcript}".`, ctx);
    }
    if (nums.length === 1) {
        const runs = nums[0];
        if (runs < 1 || runs > 6) {
            return makeClarifyUnmapped(transcript, `Leg byes must be between 1 and 6 (heard "${transcript}").`, ctx);
        }
        return {
            type: 'APPLY_ACTION',
            action: {
                type: 'FINALIZE_DELIVERY',
                payload: { type: 'legbye', extraRuns: runs - 1, accrueTo: 'byes' }
            },
            summary: formatLegByeSummary(runs),
            transcript
        };
    }
    if (/\bleg\s*byes\b|\blbs\b/.test(work)) {
        return {
            type: 'NEEDS_FOLLOW_UP',
            transcript,
            followUp: {
                kind: 'EXTRA_RUNS_COUNT',
                transcript,
                prompt: 'How many leg byes (1–6)?',
                deliveryType: 'legbye',
                stateFingerprint: ctx.stateFingerprint
            }
        };
    }
    return {
        type: 'APPLY_ACTION',
        action: {
            type: 'FINALIZE_DELIVERY',
            payload: { type: 'legbye', extraRuns: 0, accrueTo: 'byes' }
        },
        summary: formatLegByeSummary(1),
        transcript
    };
}

function parseByeDelivery(work: string, transcript: string, ctx: VoiceMatchContext): VoiceParseOutcome {
    const byeMatches = work.match(/\bbyes?\b/g);
    if (!byeMatches || byeMatches.length !== 1 || hasDisallowedWords(work, BYE_ALLOWED_WORDS)) {
        return makeClarifyUnmapped(transcript, `Could not parse bye delivery "${transcript}".`, ctx);
    }
    const nums = extractAllNumbers(work);
    if (nums.length > 1) {
        return makeClarifyUnmapped(transcript, `Multiple run counts detected in "${transcript}".`, ctx);
    }
    if (nums.length === 1) {
        const runs = nums[0];
        if (runs < 1 || runs > 6) {
            return makeClarifyUnmapped(transcript, `Byes must be between 1 and 6 (heard "${transcript}").`, ctx);
        }
        return {
            type: 'APPLY_ACTION',
            action: {
                type: 'FINALIZE_DELIVERY',
                payload: { type: 'bye', extraRuns: runs - 1, accrueTo: 'byes' }
            },
            summary: formatByeSummary(runs),
            transcript
        };
    }
    if (/\bbyes\b/.test(work)) {
        return {
            type: 'NEEDS_FOLLOW_UP',
            transcript,
            followUp: {
                kind: 'EXTRA_RUNS_COUNT',
                transcript,
                prompt: 'How many byes (1–6)?',
                deliveryType: 'bye',
                stateFingerprint: ctx.stateFingerprint
            }
        };
    }
    return {
        type: 'APPLY_ACTION',
        action: {
            type: 'FINALIZE_DELIVERY',
            payload: { type: 'bye', extraRuns: 0, accrueTo: 'byes' }
        },
        summary: formatByeSummary(1),
        transcript
    };
}

function parseRunsDelivery(work: string, transcript: string, ctx: VoiceMatchContext): VoiceParseOutcome {
    if (hasDisallowedWords(work, RUN_ALLOWED_WORDS)) {
        return makeClarifyUnmapped(transcript, `Could not recognize a cricket delivery in "${transcript}".`, ctx);
    }

    const withoutNoRun = work.replace(/\bno\s+runs?\b/g, ' ');
    if (/\bno\b/.test(withoutNoRun)) {
        return makeClarifyUnmapped(transcript, `Ambiguous negation in "${transcript}".`, ctx);
    }

    const nums = extractAllNumbers(work);
    if (nums.length > 1) {
        return makeClarifyUnmapped(transcript, `Multiple run counts detected in "${transcript}".`, ctx);
    }
    if (nums.length === 0) {
        return makeClarifyUnmapped(transcript, `Could not recognize a cricket delivery in "${transcript}".`, ctx);
    }

    const runs = nums[0];
    if (runs < 0 || runs > 6) {
        return makeClarifyUnmapped(transcript, `Run count ${runs} is out of valid range (0–6).`, ctx);
    }

    return {
        type: 'APPLY_ACTION',
        action: { type: 'ADD_RUNS', payload: { runs } },
        summary: formatRunsSummary(runs),
        transcript
    };
}

function buildGuardedPlayerTokens(state: GameState, ctx: VoiceMatchContext): Set<string> {
    const guarded = new Set<string>();
    const names: string[] = [
        ...(state.match?.team1?.players ?? []),
        ...(state.match?.team2?.players ?? []),
        ctx.striker,
        ctx.nonStriker,
        ctx.bowler,
        ...ctx.eligibleBatters,
        ...ctx.selectableBowlers
    ];
    for (const name of names) {
        if (typeof name !== 'string' || !name.trim()) continue;
        const norm = normalizeTranscript(name);
        if (!norm) continue;
        for (const tok of norm.split(/\s+/)) {
            if (tok) guarded.add(tok);
        }
    }
    return guarded;
}

function normalizeDeliveryAsrTranscript(cleaned: string, state: GameState, ctx: VoiceMatchContext): string {
    const guarded = buildGuardedPlayerTokens(state, ctx);

    // Attribution-tail protection: preserve trailing "by <fielder/bowler>" verbatim before ASR rewrites.
    const attrMatch = cleaned.match(
        /^(.*?\b(?:caught|catch|bowled|stumped|stumping|run\s+out|ran\s+out|dismissed|court|cot|bold|bald|stumps?)\b(?:\s+(?!by\b)[a-z0-9]+)*)(\s+by\s+.+)$/
    );
    let s = attrMatch ? attrMatch[1] : cleaned;
    const attrTail = attrMatch ? attrMatch[2] : '';

    // Pass 1: Structural & cricket-specific ASR mishearings (player-token guarded where ambiguous).
    s = s.replace(/\b(?:white\s+balls|whiteballs|wideballs|(?:wide|white)\s+bowls|wild\s+balls)\b/g, 'wide balls');
    s = s.replace(/\b(?:white\s+ball|whiteball|wideball|(?:wide|white)\s+bowl|wild\s+ball)\b/g, 'wide ball');
    if (!guarded.has('white') && !guarded.has('whites')) {
        s = s.replace(/\bwhites\b/g, 'wides');
        s = s.replace(/\bwhite\b/g, 'wide');
    }

    s = s.replace(/\b(?:know\s+balls?|knowballs?|no\s+bowls?|nobowls?|know\s+bowls?|no\s+bulls?)\b/g, 'no ball');
    if (!guarded.has('nobel') && !guarded.has('nobels')) {
        s = s.replace(/\bnobels?\b/g, 'no ball');
    }
    if (!guarded.has('noble') && !guarded.has('nobles')) {
        s = s.replace(/\bnobles?\b/g, 'no ball');
    }

    s = s.replace(/\b(?:dotballs?|dot\s+bowls?)\b/g, 'dot ball');
    s = s.replace(/\bdots\b/g, 'dot');
    s = s.replace(/\b(?:dart|dote|dott)\s+(?:ball|bowl)\b/g, 'dot ball');
    if (!guarded.has('dart')) s = s.replace(/\bdart\b/g, 'dot');
    if (!guarded.has('dote')) s = s.replace(/\bdote\b/g, 'dot');
    if (!guarded.has('dott')) s = s.replace(/\bdott\b/g, 'dot');
    s = s.replace(/\b(?:dark|dog|dock|doc|doubt|got|thought|god)\s+balls?\b/g, 'dot ball');

    s = s.replace(/\bran\s+outs?\b/g, 'run out');
    if (!guarded.has('wickets')) s = s.replace(/\bwickets\b/g, 'wicket');
    if (!guarded.has('wicked')) s = s.replace(/\bwicked\b/g, 'wicket');
    if (!guarded.has('stump') && !guarded.has('stumps')) s = s.replace(/\bstumps?\b/g, 'stumped');
    if (!guarded.has('bold')) s = s.replace(/\bbold\b/g, 'bowled');
    if (!guarded.has('bald')) s = s.replace(/\bbald\b/g, 'bowled');
    s = s.replace(/\bcourt\s+(behind|and\s+bowled|and\s+bold|out)\b/g, (_m, tail: string) =>
        `caught ${tail.replace(/\s+/g, ' ') === 'and bold' ? 'and bowled' : tail}`
    );
    if (attrTail) s = s.replace(/\bcourt$/, 'caught');
    if (!guarded.has('cot')) s = s.replace(/\bcot\b/g, 'caught');

    s = s.replace(/\bleg\s+(?:buys|bias|bytes|bays)\b/g, 'leg byes');
    s = s.replace(/\bleg\s+(?:buy|by|bi|byte)\b/g, 'leg bye');
    if (!guarded.has('buys')) s = s.replace(/\bbuys\b/g, 'byes');
    if (!guarded.has('bias')) s = s.replace(/\bbias\b/g, 'byes');
    if (!guarded.has('bytes')) s = s.replace(/\bbytes\b/g, 'byes');
    if (!guarded.has('buy')) s = s.replace(/\bbuy\b/g, 'bye');
    if (!guarded.has('byte')) s = s.replace(/\bbyte\b/g, 'bye');

    const hasDismissalInPrefix = /\b(?:bowled|caught|catch|lbw|leg\s+before(?:\s+wicket)?|stumped|stumping|hit\s*wicket|wicket|out|run\s*outs?|dismissed|gone|howzat|howz\s*that)\b/.test(s);
    if (!hasDismissalInPrefix) {
        if (!guarded.has('by')) s = s.replace(/\bby\b/g, 'bye');
        if (!guarded.has('bi')) s = s.replace(/\bbi\b/g, 'bye');
    }

    if (!guarded.has('fours')) s = s.replace(/\bfours\b/g, '4');
    if (!guarded.has('sixes')) s = s.replace(/\bsixes\b/g, '6');
    if (!guarded.has('singles')) s = s.replace(/\bsingles\b/g, '1');
    if (!guarded.has('doubles')) s = s.replace(/\bdoubles\b/g, '2');
    if (!guarded.has('triples')) s = s.replace(/\btriples\b/g, '3');

    // Pass 2: No-other-number & positional homophones.
    const hasExistingNumber = extractAllNumbers(s).length > 0;
    if (!hasExistingNumber) {
        if (!guarded.has('won')) {
            if (/^won(?:\s+runs?)?$/.test(s)) {
                s = s.replace(/^won\b/, '1');
            }
            s = s.replace(/(^|\s)won\s+(?=(?:leg\s*)?(?:byes?|lbs?|wides?)\b)/g, '$11 ');
            s = s.replace(
                /^(wide(?:\s+ball)?|no\s*balls?)((?:\s+(?:plus|and|with))?)\s+won(?=$|\s+(?:runs?|byes?|leg\s*byes?|lbs?|off\s+the\s+bat|bat|batter|batsman)$)/,
                '$1$2 1'
            );
            s = s.replace(/^(bye|byes|leg\s*byes?|lbs?)\s+for\s+won$/, '$1 for 1');
            s = s.replace(/^(.*?\brun\s*out\b.*?)\bwon\b(.*)$/, '$11$2');
        }
        if (!guarded.has('for') && !guarded.has('fore')) {
            if (/^(?:for|fore)(?:\s+runs?)?$/.test(s)) {
                s = s.replace(/^(?:for|fore)\b/, '4');
            }
            s = s.replace(/(^|\s)(?:for|fore)\s+(?=(?:leg\s*)?(?:byes?|lbs?)\b)/g, '$14 ');
            s = s.replace(
                /^(wide(?:\s+ball)?|no\s*balls?)((?:\s+(?:plus|and|with))?)\s+(?:for|fore)(?=$|\s+(?:runs?|byes?|leg\s*byes?|lbs?|off\s+the\s+bat|bat|batter|batsman)$)/,
                '$1$2 4'
            );
            s = s.replace(/^(bye|byes|leg\s*byes?|lbs?)\s+for\s+(?:for|fore)$/, '$1 for 4');
        }
        if (!guarded.has('to') && !guarded.has('too')) {
            if (/^(?:to|too)(?:\s+runs?)?$/.test(s)) {
                s = s.replace(/^(?:to|too)\b/, '2');
            }
            s = s.replace(/(^|\s)(?:to|too)\s+(?=(?:leg\s*)?(?:byes?|lbs?|wides?)\b)/g, '$12 ');
            s = s.replace(
                /^(wide(?:\s+ball)?|no\s*balls?)((?:\s+(?:plus|and|with))?)\s+(?:to|too)(?=$|\s+(?:runs?|byes?|leg\s*byes?|lbs?|off\s+the\s+bat|bat|batter|batsman)$)/,
                '$1$2 2'
            );
            s = s.replace(/^(bye|byes|leg\s*byes?|lbs?)\s+for\s+(?:to|too)$/, '$1 for 2');
        }
    }

    return `${s.replace(/\s+/g, ' ').trim()}${attrTail}`;
}

function parseDeliveryCore(transcript: string, state: GameState, ctx: VoiceMatchContext): VoiceParseOutcome {
    const preprocessed = preprocessDeliveryDictation(transcript);
    const normalized = normalizeTranscript(preprocessed);
    const cleanedRaw = stripLeadingFillers(normalized);

    if (!cleanedRaw) {
        return makeClarifyUnmapped(transcript, 'Empty or unrecognized speech.', ctx);
    }

    if (NEGATION_NOT_OUT_RE.test(cleanedRaw)) {
        return makeClarifyUnmapped(transcript, 'Heard "not out" — no delivery was recorded.', ctx);
    }

    if (NEGATIVE_WORD_RE.test(cleanedRaw)) {
        return makeClarifyUnmapped(transcript, 'Negative run counts are not valid.', ctx);
    }

    if (UNCERTAINTY_RE.test(cleanedRaw)) {
        return makeClarifyUnmapped(transcript, 'Utterance sounded uncertain or contained multiple options.', ctx);
    }

    const cleaned = normalizeDeliveryAsrTranscript(cleanedRaw, state, ctx);

    // Collapse "caught and bowled" into a single "caught" marker BEFORE multi-dismissal checks.
    const work = cleaned.replace(/\bcaught\s+and\s+bowled\b/g, 'caught');

    const hasWide = /\bwides?\b/.test(work);
    const hasNoBall = /\bno\s*balls?\b/.test(work);
    const hasLegBye = /\bleg\s*byes?\b|\blbs?\b/.test(work);
    const workWithoutLegBye = work.replace(/\bleg\s*byes?\b/g, ' ');
    const hasBye = /\bbyes?\b/.test(workWithoutLegBye);
    const hasRunOut = /\brun\s*outs?\b/.test(work);

    const standardDismissals: VoiceStandardDismissalKind[] = [];
    if (/\bbowled\b/.test(work)) standardDismissals.push('bowled');
    if (/\b(?:caught|catch)\b/.test(work)) standardDismissals.push('caught');
    if (/\b(?:lbw|leg\s+before(?:\s+wicket)?)\b/.test(work)) standardDismissals.push('lbw');
    if (/\b(?:stumped|stumping)\b/.test(work)) standardDismissals.push('stumped');
    if (/\bhit\s*wicket\b/.test(work)) standardDismissals.push('hitwicket');

    const genericCheckText = work
        .replace(/\brun\s*outs?\b/g, ' ')
        .replace(/\bhit\s*wicket\b/g, ' ')
        .replace(/\bleg\s+before\s+wicket\b/g, ' ')
        .replace(/\bcaught\s+out\b/g, ' ');
    const hasGenericWicket = /\b(?:wicket|out|howzat|howz\s*that|dismissed|gone)\b/.test(genericCheckText);
    const hasAnyDismissal = hasRunOut || standardDismissals.length > 0 || hasGenericWicket;

    // Mutually exclusive compound-event guards.
    if (hasWide && hasNoBall) {
        return makeClarifyUnmapped(transcript, 'A delivery cannot be both a wide and a no-ball.', ctx);
    }
    if (hasWide && hasLegBye) {
        return makeClarifyUnmapped(transcript, 'A delivery cannot combine wide and leg byes.', ctx);
    }
    if (hasBye && hasLegBye) {
        return makeClarifyUnmapped(transcript, 'A delivery cannot combine byes and leg byes.', ctx);
    }
    if ((hasWide || hasNoBall) && hasAnyDismissal) {
        return makeClarifyUnmapped(
            transcript,
            'Combined wide/no-ball with a dismissal is not supported as a single voice action.',
            ctx
        );
    }
    if (standardDismissals.length > 1) {
        return makeClarifyUnmapped(transcript, 'Multiple distinct dismissal types detected.', ctx);
    }
    if (hasRunOut && standardDismissals.length > 0) {
        return makeClarifyUnmapped(transcript, 'Cannot combine run-out with another dismissal type.', ctx);
    }

    if (hasWide) {
        return parseWideDelivery(work, transcript, ctx);
    }

    if (hasNoBall) {
        return parseNoBallDelivery(work, hasBye, hasLegBye, transcript, ctx);
    }

    if (hasRunOut) {
        return parseRunOutDelivery(work, hasBye, hasLegBye, transcript, ctx);
    }

    if (standardDismissals.length === 1) {
        if (hasBye || hasLegBye) {
            return makeClarifyUnmapped(transcript, 'Standard dismissal cannot include byes or leg byes.', ctx);
        }
        return parseStandardWicketDelivery(work, standardDismissals[0], transcript, ctx);
    }

    if (hasGenericWicket) {
        const detected = detectActiveBatterInPhrase(work, ctx.striker, ctx.nonStriker);
        if (detected.conflicting) {
            return makeClarifyUnmapped(transcript, `Conflicting batters mentioned in "${transcript}".`, ctx);
        }
        // "non striker out" / "<nonStrikerName> out" routes to RUN_OUT_DETAILS (or BLOCKED if !nonStriker), NEVER WICKET_DISMISSAL_TYPE.
        if (detected.isStriker === false) {
            if (!ctx.nonStriker) {
                return {
                    type: 'BLOCKED',
                    code: 'INVALID_NON_STRIKER',
                    reason: 'Cannot dismiss non-striker in single-batsman mode when no non-striker is at the crease.',
                    transcript
                };
            }
            return parseRunOutDelivery(work, hasBye, hasLegBye, transcript, ctx);
        }
        if (hasBye || hasLegBye) {
            return makeClarifyUnmapped(transcript, 'Generic wicket cannot include byes or leg byes.', ctx);
        }
        const nums = extractAllNumbers(detected.strippedText);
        if (nums.length > 0) {
            return makeClarifyUnmapped(transcript, 'Specify run-out when runs are completed on a wicket.', ctx);
        }
        if (hasDisallowedWords(detected.strippedText, BARE_WICKET_ALLOWED_WORDS)) {
            return makeClarifyUnmapped(transcript, `Could not recognize delivery "${transcript}".`, ctx);
        }
        return {
            type: 'NEEDS_FOLLOW_UP',
            transcript,
            followUp: {
                kind: 'WICKET_DISMISSAL_TYPE',
                transcript,
                prompt: `Wicket for ${ctx.striker || 'striker'}: how was the batter dismissed?`,
                stateFingerprint: ctx.stateFingerprint
            }
        };
    }

    if (hasLegBye) {
        return parseLegByeDelivery(work, transcript, ctx);
    }

    if (hasBye) {
        return parseByeDelivery(work, transcript, ctx);
    }

    // Explicitly avoid unused parameter warnings while keeping signature clear.
    void state;
    return parseRunsDelivery(work, transcript, ctx);
}

export function parseVoiceUtterance(
    transcript: string,
    state: GameState,
    options?: { confidence?: number }
): VoiceParseOutcome {
    const ctx = extractVoiceMatchContext(state);

    if (ctx.phase !== 'PLAYING_INNINGS' || ctx.matchOver) {
        return {
            type: 'BLOCKED',
            code: 'INVALID_PHASE',
            reason: ctx.matchOver
                ? 'Match is already over. Voice scoring is disabled.'
                : `Voice scoring is only available during active innings play (current phase: ${ctx.phase}).`,
            transcript
        };
    }

    if (!ctx.readyForDelivery) {
        return handlePreDeliveryReadiness(transcript, state, ctx, options?.confidence);
    }

    const core = parseDeliveryCore(transcript, state, ctx);
    return maybeWrapLowConfidence(core, ctx, options?.confidence);
}

function buildExtraRunsCountOutcome(
    deliveryType: 'bye' | 'legbye' | 'noball_bye' | 'noball_legbye',
    runs: number,
    ctx: VoiceMatchContext,
    transcript: string
): VoiceParseOutcome {
    if (deliveryType === 'bye') {
        return {
            type: 'APPLY_ACTION',
            action: {
                type: 'FINALIZE_DELIVERY',
                payload: { type: 'bye', extraRuns: runs - 1, accrueTo: 'byes' }
            },
            summary: formatByeSummary(runs),
            transcript
        };
    }
    if (deliveryType === 'legbye') {
        if (!ctx.settings.enableLegByes) {
            return {
                type: 'BLOCKED',
                code: 'LEGBYES_DISABLED',
                reason: 'Leg byes are disabled in match settings.',
                transcript
            };
        }
        return {
            type: 'APPLY_ACTION',
            action: {
                type: 'FINALIZE_DELIVERY',
                payload: { type: 'legbye', extraRuns: runs - 1, accrueTo: 'byes' }
            },
            summary: formatLegByeSummary(runs),
            transcript
        };
    }
    if (deliveryType === 'noball_legbye' && !ctx.settings.enableLegByes) {
        return {
            type: 'BLOCKED',
            code: 'LEGBYES_DISABLED',
            reason: 'Leg byes are disabled in match settings.',
            transcript
        };
    }
    // noball_bye and noball_legbye do NOT subtract 1.
    return {
        type: 'APPLY_ACTION',
        action: {
            type: 'FINALIZE_DELIVERY',
            payload: { type: 'noball', extraRuns: runs, accrueTo: 'byes' }
        },
        summary: formatNoBallSummary(runs, 'byes', ctx.settings.noBallPenalty),
        transcript
    };
}

function validateConfirmAction(
    followUp: Extract<VoiceFollowUp, { kind: 'CONFIRM_DELIVERY' }>,
    state: GameState,
    ctx: VoiceMatchContext,
    transcript: string
): VoiceParseOutcome {
    const action = followUp.action;
    if (action.type === 'ADD_RUNS' || action.type === 'ADD_WICKET' || action.type === 'FINALIZE_DELIVERY') {
        if (!ctx.readyForDelivery) {
            return handlePreDeliveryReadiness(transcript, state, ctx);
        }
    }
    if (action.type === 'FINALIZE_DELIVERY') {
        const p = action.payload;
        if (
            (p.type === 'legbye' ||
                followUp.reason === 'NOBALL_LEGBYE_AS_BYE' ||
                followUp.reason === 'RUNOUT_LEGBYE_AS_BYE') &&
            !ctx.settings.enableLegByes
        ) {
            return {
                type: 'BLOCKED',
                code: 'LEGBYES_DISABLED',
                reason: 'Leg byes are disabled in match settings.',
                transcript
            };
        }
        if (p.type === 'runout' && p.pendingRunOutStriker === false && !ctx.nonStriker) {
            return {
                type: 'BLOCKED',
                code: 'INVALID_NON_STRIKER',
                reason: 'Cannot run out non-striker in single-batsman mode when no non-striker is at the crease.',
                transcript
            };
        }
        if (p.type === 'wide' && (p.extraRuns < 0 || p.extraRuns > 6)) {
            return makeClarifyUnmapped(transcript, 'Wide extra runs out of valid range (0–6).', ctx);
        }
    }
    const dismissalKind = followUp.dismissalKind ??
        (action.type === 'FINALIZE_DELIVERY' && action.payload.type === 'runout' ? 'runout' : undefined);
    return {
        type: 'APPLY_ACTION',
        action,
        summary: followUp.summary,
        ...(dismissalKind ? { dismissalKind } : {}),
        transcript
    };
}

export function resolveVoiceFollowUpUtterance(
    followUp: VoiceFollowUp,
    transcript: string,
    state: GameState,
    options?: { confidence?: number }
): VoiceParseOutcome {
    const normalized = normalizeTranscript(transcript);
    if (CANCEL_RE.test(normalized)) {
        return { type: 'CANCELLED', transcript };
    }

    const ctx = extractVoiceMatchContext(state);
    if (ctx.phase !== 'PLAYING_INNINGS' || ctx.matchOver) {
        return {
            type: 'BLOCKED',
            code: 'INVALID_PHASE',
            reason: ctx.matchOver
                ? 'Match is already over. Voice scoring is disabled.'
                : `Voice scoring is only available during active innings play (current phase: ${ctx.phase}).`,
            transcript
        };
    }

    const cleaned = stripLeadingFillers(normalized);

    switch (followUp.kind) {
        case 'CLARIFY_UNMAPPED': {
            return parseVoiceUtterance(transcript, state, options);
        }

        case 'CONFIRM_DELIVERY': {
            if (CONFIRM_NO_RE.test(normalized)) {
                return { type: 'CANCELLED', transcript };
            }
            if (CONFIRM_YES_RE.test(normalized)) {
                if (isLowConfidence(options?.confidence)) {
                    return {
                        type: 'NEEDS_FOLLOW_UP',
                        transcript,
                        followUp: {
                            ...followUp,
                            prompt: `Low confidence hearing confirmation. Say "yes" clearly or tap Apply to record "${followUp.summary}".`,
                            stateFingerprint: ctx.stateFingerprint
                        }
                    };
                }
                return validateConfirmAction(followUp, state, ctx, followUp.transcript);
            }
            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript,
                followUp: {
                    ...followUp,
                    prompt: `Please say "yes" to apply "${followUp.summary}" or "cancel" to discard.`,
                    stateFingerprint: ctx.stateFingerprint
                }
            };
        }

        case 'WICKET_DISMISSAL_TYPE': {
            if (!ctx.readyForDelivery) {
                return handlePreDeliveryReadiness(transcript, state, ctx, options?.confidence);
            }
            const dictatedNormalized = stripLeadingFillers(normalizeTranscript(preprocessDeliveryDictation(transcript)));
            if (NEGATION_NOT_OUT_RE.test(dictatedNormalized)) {
                return makeClarifyUnmapped(transcript, 'Heard "not out" — no wicket was recorded.', ctx);
            }
            if (DISMISSAL_NEGATION_RE.test(dictatedNormalized.replace(/\bno\s+runs?\b/g, ' '))) {
                return makeClarifyUnmapped(
                    transcript,
                    `Negated or non-dismissal phrase heard in "${transcript}" — no wicket was recorded.`,
                    ctx
                );
            }
            if (UNCERTAINTY_RE.test(dictatedNormalized) || NEGATIVE_WORD_RE.test(dictatedNormalized)) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        prompt: 'Please specify one dismissal type: bowled, caught, LBW, stumped, hit wicket, or run out.',
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            const asrNormalized = normalizeDeliveryAsrTranscript(dictatedNormalized, state, ctx);
            const work = asrNormalized.replace(/\bcaught\s+and\s+bowled\b/g, 'caught');
            if (/\bwides?\b|\bno\s*balls?\b/.test(work)) {
                return makeClarifyUnmapped(
                    transcript,
                    'Combined wide/no-ball with a dismissal is not supported as a single voice action.',
                    ctx
                );
            }
            const hasLegBye = /\bleg\s*byes?\b|\blbs?\b/.test(work);
            const workWithoutLegBye = work.replace(/\bleg\s*byes?\b/g, ' ');
            const hasBye = /\bbyes?\b/.test(workWithoutLegBye);

            if (/\brun\s*outs?\b/.test(work)) {
                const roOutcome = parseRunOutDelivery(work, hasBye, hasLegBye, transcript, ctx);
                return maybeWrapLowConfidence(roOutcome, ctx, options?.confidence);
            }

            const standardDismissals: VoiceStandardDismissalKind[] = [];
            if (/\bbowled\b/.test(work)) standardDismissals.push('bowled');
            if (/\b(?:caught|catch)\b/.test(work)) standardDismissals.push('caught');
            if (/\b(?:lbw|leg\s+before(?:\s+wicket)?)\b/.test(work)) standardDismissals.push('lbw');
            if (/\b(?:stumped|stumping)\b/.test(work)) standardDismissals.push('stumped');
            if (/\bhit\s*wicket\b/.test(work)) standardDismissals.push('hitwicket');

            if (standardDismissals.length === 1 && !hasBye && !hasLegBye) {
                const outcome = parseStandardWicketDelivery(work, standardDismissals[0], transcript, ctx);
                if (outcome.type === 'APPLY_ACTION') {
                    return maybeWrapLowConfidence(outcome, ctx, options?.confidence);
                }
                if (outcome.type === 'NEEDS_FOLLOW_UP' && outcome.followUp.kind === 'CLARIFY_UNMAPPED') {
                    return outcome;
                }
            }

            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript,
                followUp: {
                    ...followUp,
                    prompt: `Could not identify dismissal type from "${transcript}". Say bowled, caught, LBW, stumped, hit wicket, run out, or cancel.`,
                    stateFingerprint: ctx.stateFingerprint
                }
            };
        }

        case 'RUN_OUT_DETAILS': {
            if (!ctx.readyForDelivery) {
                return handlePreDeliveryReadiness(transcript, state, ctx, options?.confidence);
            }
            const dictatedNormalized = stripLeadingFillers(normalizeTranscript(preprocessDeliveryDictation(transcript)));
            if (
                NEGATION_NOT_OUT_RE.test(dictatedNormalized) ||
                UNCERTAINTY_RE.test(dictatedNormalized) ||
                NEGATIVE_WORD_RE.test(dictatedNormalized) ||
                FOLLOWUP_NEGATION_RE.test(dictatedNormalized.replace(/\bno\s+runs?\b/g, ' '))
            ) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        strikerName: ctx.striker,
                        nonStrikerName: ctx.nonStriker,
                        prompt: `Could not understand "${transcript}". ${buildRunOutPrompt(followUp.isStriker, followUp.extraRuns, ctx.striker, ctx.nonStriker)}`,
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            const asrNormalized = normalizeDeliveryAsrTranscript(dictatedNormalized, state, ctx);

            if (/\bwides?\b|\bno\s*balls?\b/.test(asrNormalized)) {
                return makeClarifyUnmapped(
                    transcript,
                    'Combined wide/no-ball with a run-out is not supported as a single voice action.',
                    ctx
                );
            }

            const detected = detectActiveBatterInPhrase(asrNormalized, ctx.striker, ctx.nonStriker);
            if (detected.conflicting) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        strikerName: ctx.striker,
                        nonStrikerName: ctx.nonStriker,
                        prompt: 'Conflicting batters heard. Say either striker or non-striker.',
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            // Mandatory single-batsman guard: never allow non-striker selection when no non-striker exists.
            if (detected.isStriker === false && (!followUp.nonStrikerName || !ctx.nonStriker)) {
                return {
                    type: 'BLOCKED',
                    code: 'INVALID_NON_STRIKER',
                    reason: 'Cannot run out non-striker in single-batsman mode when no non-striker is at the crease.',
                    transcript
                };
            }

            const roRest = detected.strippedText
                .replace(/\brun\s*outs?\b/g, ' ')
                .replace(/\bwicket\b/g, ' ')
                .replace(/\bout\b/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();

            const hasLegBye = /\bleg\s*byes?\b|\blbs?\b/.test(roRest);
            const roRestWithoutLegBye = roRest.replace(/\bleg\s*byes?\b/g, ' ');
            const mentionsByes = /\bbyes?\b/.test(roRestWithoutLegBye);
            const mentionsBat = /\b(?:bat|batsman|batter)\b/.test(roRest);

            if (hasLegBye) {
                if (!ctx.settings.enableLegByes) {
                    return {
                        type: 'BLOCKED',
                        code: 'LEGBYES_DISABLED',
                        reason: 'Leg byes are disabled in match settings.',
                        transcript
                    };
                }
                const nums = extractAllNumbers(roRest);
                const parsedNum = nums.length === 1 ? nums[0] : (!/\bleg\s*byes\b|\blbs\b/.test(roRest) && nums.length === 0 ? 1 : null);
                const nextIsStriker = detected.isStriker !== null
                    ? detected.isStriker
                    : (followUp.isStriker !== null ? followUp.isStriker : (!ctx.nonStriker ? true : null));
                const nextRuns = parsedNum !== null ? parsedNum : followUp.extraRuns;
                if (nextIsStriker === false && !ctx.nonStriker) {
                    return {
                        type: 'BLOCKED',
                        code: 'INVALID_NON_STRIKER',
                        reason: 'Cannot run out non-striker in single-batsman mode when no non-striker is at the crease.',
                        transcript
                    };
                }
                if (nextIsStriker !== null && nextRuns !== null && nextRuns >= 1 && nextRuns <= 6) {
                    const outName = nextIsStriker ? (ctx.striker || 'Striker') : (ctx.nonStriker || 'Non-striker');
                    return {
                        type: 'NEEDS_FOLLOW_UP',
                        transcript,
                        followUp: {
                            kind: 'CONFIRM_DELIVERY',
                            transcript,
                            prompt: `Run-out (${outName}) with ${nextRuns} leg bye${nextRuns === 1 ? '' : 's'} is recorded as ${nextRuns} bye${nextRuns === 1 ? '' : 's'}. Confirm to apply?`,
                            summary: formatRunOutSummary(nextIsStriker, nextRuns, 'byes', ctx.striker, ctx.nonStriker),
                            action: {
                                type: 'FINALIZE_DELIVERY',
                                payload: {
                                    type: 'runout',
                                    extraRuns: nextRuns,
                                    accrueTo: 'byes',
                                    pendingRunOutStriker: nextIsStriker
                                }
                            },
                            dismissalKind: 'runout',
                            reason: 'RUNOUT_LEGBYE_AS_BYE',
                            stateFingerprint: ctx.stateFingerprint
                        }
                    };
                }
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        strikerName: ctx.striker,
                        nonStrikerName: ctx.nonStriker,
                        prompt: 'Run-out with leg byes requires both dismissed batter and completed runs (1–6).',
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            if (mentionsByes && mentionsBat) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        strikerName: ctx.striker,
                        nonStrikerName: ctx.nonStriker,
                        prompt: 'Conflicting accrual heard. Choose either batsman runs or byes.',
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            if (roRest && hasDisallowedWords(roRest, RUNOUT_ALLOWED_WORDS)) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        strikerName: ctx.striker,
                        nonStrikerName: ctx.nonStriker,
                        prompt: `Could not understand "${transcript}". ${buildRunOutPrompt(followUp.isStriker, followUp.extraRuns, ctx.striker, ctx.nonStriker)}`,
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            if (/\bno\b/.test(roRest.replace(/\bno\s+runs?\b/g, ' '))) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        strikerName: ctx.striker,
                        nonStrikerName: ctx.nonStriker,
                        prompt: `Could not understand "${transcript}". ${buildRunOutPrompt(followUp.isStriker, followUp.extraRuns, ctx.striker, ctx.nonStriker)}`,
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            const nums = extractAllNumbers(roRest);
            if (nums.length > 1) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        strikerName: ctx.striker,
                        nonStrikerName: ctx.nonStriker,
                        prompt: 'Multiple run counts heard. Say one completed run count from 0 to 6.',
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            let parsedRuns: number | null = nums.length === 1 ? nums[0] : null;
            if (parsedRuns === null && mentionsByes && !/\bbyes\b/.test(roRestWithoutLegBye)) {
                parsedRuns = 1;
            }
            if (parsedRuns !== null && (parsedRuns < 0 || parsedRuns > 6)) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        strikerName: ctx.striker,
                        nonStrikerName: ctx.nonStriker,
                        prompt: 'Completed runs must be between 0 and 6.',
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            const nextAccrueTo: 'batsman' | 'byes' = mentionsByes
                ? 'byes'
                : (mentionsBat ? 'batsman' : followUp.accrueTo);

            const mergedIsStriker: boolean | null = detected.isStriker !== null
                ? detected.isStriker
                : (followUp.isStriker !== null ? followUp.isStriker : (!ctx.nonStriker ? true : null));
            const mergedRuns: number | null = parsedRuns !== null ? parsedRuns : followUp.extraRuns;

            if (mergedIsStriker === false && (!followUp.nonStrikerName || !ctx.nonStriker)) {
                return {
                    type: 'BLOCKED',
                    code: 'INVALID_NON_STRIKER',
                    reason: 'Cannot run out non-striker in single-batsman mode when no non-striker is at the crease.',
                    transcript
                };
            }

            const madeProgress =
                detected.isStriker !== null ||
                parsedRuns !== null ||
                mentionsByes ||
                mentionsBat;

            if (!madeProgress) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        strikerName: ctx.striker,
                        nonStrikerName: ctx.nonStriker,
                        prompt: `Could not understand "${transcript}". ${buildRunOutPrompt(followUp.isStriker, followUp.extraRuns, ctx.striker, ctx.nonStriker)}`,
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            if (mergedIsStriker !== null && mergedRuns !== null) {
                const finalAccrue: 'batsman' | 'byes' = mergedRuns === 0 ? 'byes' : nextAccrueTo;
                return maybeWrapLowConfidence(
                    {
                        type: 'APPLY_ACTION',
                        action: {
                            type: 'FINALIZE_DELIVERY',
                            payload: {
                                type: 'runout',
                                extraRuns: mergedRuns,
                                accrueTo: finalAccrue,
                                pendingRunOutStriker: mergedIsStriker
                            }
                        },
                        summary: formatRunOutSummary(
                            mergedIsStriker,
                            mergedRuns,
                            finalAccrue,
                            ctx.striker,
                            ctx.nonStriker
                        ),
                        dismissalKind: 'runout',
                        transcript
                    },
                    ctx,
                    options?.confidence
                );
            }

            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript,
                followUp: {
                    kind: 'RUN_OUT_DETAILS',
                    transcript: followUp.transcript,
                    prompt: buildRunOutPrompt(mergedIsStriker, mergedRuns, ctx.striker, ctx.nonStriker),
                    isStriker: mergedIsStriker,
                    extraRuns: mergedRuns,
                    accrueTo: nextAccrueTo,
                    strikerName: ctx.striker,
                    nonStrikerName: ctx.nonStriker,
                    stateFingerprint: ctx.stateFingerprint
                }
            };
        }

        case 'DISAMBIGUATE_WIDE': {
            if (!ctx.readyForDelivery) {
                return handlePreDeliveryReadiness(transcript, state, ctx, options?.confidence);
            }
            if (
                !cleaned ||
                UNCERTAINTY_RE.test(cleaned) ||
                NEGATIVE_WORD_RE.test(cleaned) ||
                FOLLOWUP_NEGATION_RE.test(cleaned)
            ) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        prompt: `Please choose one option: ${followUp.options.map(o => o.label).join(' OR ')}.`,
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            const asrCleaned = normalizeDeliveryAsrTranscript(cleaned, state, ctx);
            if (!asrCleaned || hasDisallowedWords(asrCleaned, WIDE_DISAMBIGUATE_ALLOWED_WORDS)) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        prompt: `Please choose one option: ${followUp.options.map(o => o.label).join(' OR ')}.`,
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            let resolvedExtraRuns: number | null = null;
            const nums = extractAllNumbers(asrCleaned);
            const hasPlusKeyword = /\b(?:plus|and|with|additional|extra|more)\b/.test(asrCleaned);
            const hasTotalKeyword = /\b(?:total|wides)\b/.test(asrCleaned);

            if (/^(?:first|option\s+(?:1|one|a))$/.test(asrCleaned) && followUp.options[0]) {
                resolvedExtraRuns = followUp.options[0].extraRuns;
            } else if (/^(?:second|option\s+(?:2|two|b))$/.test(asrCleaned) && followUp.options[1]) {
                resolvedExtraRuns = followUp.options[1].extraRuns;
            } else if (hasPlusKeyword && !hasTotalKeyword) {
                if (nums.length === 1) {
                    resolvedExtraRuns = nums[0];
                } else if (nums.length === 0) {
                    resolvedExtraRuns = followUp.spokenNumber;
                }
            } else if (hasTotalKeyword && !hasPlusKeyword) {
                if (nums.length === 1) {
                    resolvedExtraRuns = nums[0] - followUp.widePenalty;
                } else if (nums.length === 0) {
                    resolvedExtraRuns = followUp.spokenNumber - followUp.widePenalty;
                }
            }

            if (resolvedExtraRuns !== null && Number.isInteger(resolvedExtraRuns) && resolvedExtraRuns >= 0 && resolvedExtraRuns <= 6) {
                return maybeWrapLowConfidence(
                    {
                        type: 'APPLY_ACTION',
                        action: {
                            type: 'FINALIZE_DELIVERY',
                            payload: { type: 'wide', extraRuns: resolvedExtraRuns, accrueTo: 'byes' }
                        },
                        summary: formatWideSummary(resolvedExtraRuns, followUp.widePenalty),
                        transcript
                    },
                    ctx,
                    options?.confidence
                );
            }

            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript,
                followUp: {
                    ...followUp,
                    prompt: `Could not match "${transcript}" to a valid wide option (0–6 extra runs). Say e.g. "plus ${followUp.spokenNumber}" or "${followUp.spokenNumber} total", or tap an option.`,
                    stateFingerprint: ctx.stateFingerprint
                }
            };
        }

        case 'NOBALL_ACCRUAL': {
            if (!ctx.readyForDelivery) {
                return handlePreDeliveryReadiness(transcript, state, ctx, options?.confidence);
            }
            const nbAccrualRaw = cleaned.replace(/\bno\s*balls?\b/g, ' ').replace(/\s+/g, ' ').trim();
            if (
                !nbAccrualRaw ||
                UNCERTAINTY_RE.test(nbAccrualRaw) ||
                NEGATIVE_WORD_RE.test(nbAccrualRaw) ||
                FOLLOWUP_NEGATION_RE.test(nbAccrualRaw)
            ) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        prompt: 'Please say "batsman" (off the bat) or "byes", or tap an option.',
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }
            const nbAccrualCleaned = normalizeDeliveryAsrTranscript(cleaned, state, ctx)
                .replace(/\bno\s*balls?\b/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
            if (!nbAccrualCleaned || hasDisallowedWords(nbAccrualCleaned, NOBALL_ACCRUAL_ALLOWED_WORDS)) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        prompt: 'Please say "batsman" (off the bat) or "byes", or tap an option.',
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            const hasLegBye = /\bleg\s*byes?\b|\blbs?\b/.test(nbAccrualCleaned);
            if (hasLegBye) {
                if (!ctx.settings.enableLegByes) {
                    return {
                        type: 'BLOCKED',
                        code: 'LEGBYES_DISABLED',
                        reason: 'Leg byes are disabled in match settings.',
                        transcript
                    };
                }
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        kind: 'CONFIRM_DELIVERY',
                        transcript,
                        prompt: `No-ball with ${followUp.extraRuns} leg bye${followUp.extraRuns === 1 ? '' : 's'} is recorded as No-Ball + ${followUp.extraRuns} bye${followUp.extraRuns === 1 ? '' : 's'} (non-bat runs). Confirm to apply?`,
                        summary: formatNoBallSummary(followUp.extraRuns, 'byes', ctx.settings.noBallPenalty),
                        action: {
                            type: 'FINALIZE_DELIVERY',
                            payload: { type: 'noball', extraRuns: followUp.extraRuns, accrueTo: 'byes' }
                        },
                        reason: 'NOBALL_LEGBYE_AS_BYE',
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            const mentionsBat = /\b(?:batsman|batter|bat|hit|struck)\b/.test(nbAccrualCleaned);
            const mentionsByes = /\bbyes?\b/.test(nbAccrualCleaned);

            if (mentionsBat && !mentionsByes) {
                return maybeWrapLowConfidence(
                    {
                        type: 'APPLY_ACTION',
                        action: {
                            type: 'FINALIZE_DELIVERY',
                            payload: { type: 'noball', extraRuns: followUp.extraRuns, accrueTo: 'batsman' }
                        },
                        summary: formatNoBallSummary(followUp.extraRuns, 'batsman', ctx.settings.noBallPenalty),
                        transcript
                    },
                    ctx,
                    options?.confidence
                );
            }
            if (mentionsByes && !mentionsBat) {
                return maybeWrapLowConfidence(
                    {
                        type: 'APPLY_ACTION',
                        action: {
                            type: 'FINALIZE_DELIVERY',
                            payload: { type: 'noball', extraRuns: followUp.extraRuns, accrueTo: 'byes' }
                        },
                        summary: formatNoBallSummary(followUp.extraRuns, 'byes', ctx.settings.noBallPenalty),
                        transcript
                    },
                    ctx,
                    options?.confidence
                );
            }
            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript,
                followUp: {
                    ...followUp,
                    prompt: 'Please say "batsman" (off the bat) or "byes", or tap an option.',
                    stateFingerprint: ctx.stateFingerprint
                }
            };
        }

        case 'EXTRA_RUNS_COUNT': {
            if (!ctx.readyForDelivery) {
                return handlePreDeliveryReadiness(transcript, state, ctx, options?.confidence);
            }
            if (
                UNCERTAINTY_RE.test(cleaned) ||
                NEGATIVE_WORD_RE.test(cleaned) ||
                FOLLOWUP_NEGATION_RE.test(cleaned.replace(/\bno\s*balls?\b/g, ' '))
            ) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript,
                    followUp: {
                        ...followUp,
                        prompt: 'Please say one run count from 1 to 6, or tap a number.',
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }
            const asrCleaned = normalizeDeliveryAsrTranscript(cleaned, state, ctx);
            const nums = extractAllNumbers(asrCleaned);
            if (nums.length === 1 && nums[0] >= 1 && nums[0] <= 6 && !hasDisallowedWords(asrCleaned, NOBALL_ALLOWED_WORDS)) {
                const outcome = buildExtraRunsCountOutcome(followUp.deliveryType, nums[0], ctx, transcript);
                return maybeWrapLowConfidence(outcome, ctx, options?.confidence);
            }
            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript,
                followUp: {
                    ...followUp,
                    prompt: 'Please say a number from 1 to 6, or tap a number button.',
                    stateFingerprint: ctx.stateFingerprint
                }
            };
        }

        case 'NEXT_BATTER': {
            if (ctx.vacantBatterSlot === null) {
                return { type: 'CANCELLED', transcript };
            }
            if (ctx.eligibleBatters.length === 0) {
                return {
                    type: 'BLOCKED',
                    code: 'ROSTER_INCOMPLETE',
                    reason: 'No eligible batters available in the roster.',
                    transcript
                };
            }
            const matched = matchPlayerName(transcript, ctx.eligibleBatters);
            if (matched.match) {
                return maybeWrapLowConfidence(
                    {
                        type: 'APPLY_ACTION',
                        action: {
                            type: 'CHANGE_BATSMAN',
                            payload: { slot: ctx.vacantBatterSlot, name: matched.match }
                        },
                        summary: `Selected ${matched.match} as batter`,
                        transcript
                    },
                    ctx,
                    options?.confidence
                );
            }
            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript,
                followUp: {
                    kind: 'NEXT_BATTER',
                    slot: ctx.vacantBatterSlot,
                    prompt: buildBatterIneligibilityPrompt(transcript, state, ctx, matched.ambiguousMatches),
                    candidates: ctx.eligibleBatters,
                    stateFingerprint: ctx.stateFingerprint
                }
            };
        }

        case 'NEXT_BOWLER': {
            if (ctx.bowler) {
                return { type: 'CANCELLED', transcript };
            }
            if (ctx.bowlingExhausted) {
                return {
                    type: 'BLOCKED',
                    code: 'BOWLING_EXHAUSTED',
                    reason: `Every bowler has bowled their maximum of ${ctx.settings.maxOversPerBowler} over(s). Use End Innings to conclude the innings.`,
                    transcript
                };
            }
            if (ctx.selectableBowlers.length === 0) {
                return {
                    type: 'BLOCKED',
                    code: 'ROSTER_INCOMPLETE',
                    reason: 'No bowlers available in the bowling roster.',
                    transcript
                };
            }
            const matched = matchPlayerName(transcript, ctx.selectableBowlers);
            if (matched.match) {
                return maybeWrapLowConfidence(
                    {
                        type: 'APPLY_ACTION',
                        action: {
                            type: 'CHANGE_BOWLER',
                            payload: { name: matched.match }
                        },
                        summary: `Selected ${matched.match} to bowl`,
                        transcript
                    },
                    ctx,
                    options?.confidence
                );
            }
            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript,
                followUp: {
                    kind: 'NEXT_BOWLER',
                    prompt: buildBowlerIneligibilityPrompt(transcript, state, ctx, matched.ambiguousMatches),
                    candidates: ctx.selectableBowlers,
                    relaxed: ctx.bowlerRuleRelaxed,
                    exhausted: false,
                    stateFingerprint: ctx.stateFingerprint
                }
            };
        }
    }
}

export function resolveVoiceFollowUpSelection(
    followUp: VoiceFollowUp,
    selection: VoiceFollowUpSelection,
    state: GameState
): VoiceParseOutcome {
    if (selection.kind === 'CANCEL') {
        return { type: 'CANCELLED', transcript: '' };
    }

    const ctx = extractVoiceMatchContext(state);
    if (ctx.phase !== 'PLAYING_INNINGS' || ctx.matchOver) {
        return {
            type: 'BLOCKED',
            code: 'INVALID_PHASE',
            reason: ctx.matchOver
                ? 'Match is already over. Voice scoring is disabled.'
                : `Voice scoring is only available during active innings play (current phase: ${ctx.phase}).`,
            transcript: ''
        };
    }

    if (selection.kind === 'RETRY') {
        if (followUp.kind === 'CLARIFY_UNMAPPED') {
            return {
                type: 'NEEDS_FOLLOW_UP',
                transcript: followUp.transcript,
                followUp: { ...followUp, stateFingerprint: ctx.stateFingerprint }
            };
        }
        return { type: 'CANCELLED', transcript: '' };
    }

    switch (followUp.kind) {
        case 'WICKET_DISMISSAL_TYPE': {
            if (!ctx.readyForDelivery) {
                return handlePreDeliveryReadiness('', state, ctx);
            }
            if (selection.kind !== 'DISMISSAL_TYPE') {
                return { type: 'NEEDS_FOLLOW_UP', followUp, transcript: followUp.transcript };
            }
            if (selection.dismissal === 'runout') {
                const isStriker = ctx.nonStriker ? null : true;
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript: followUp.transcript,
                    followUp: {
                        kind: 'RUN_OUT_DETAILS',
                        transcript: followUp.transcript,
                        prompt: buildRunOutPrompt(isStriker, null, ctx.striker, ctx.nonStriker),
                        isStriker,
                        extraRuns: null,
                        accrueTo: 'batsman',
                        strikerName: ctx.striker,
                        nonStrikerName: ctx.nonStriker,
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }
            return {
                type: 'APPLY_ACTION',
                action: { type: 'ADD_WICKET' },
                summary: formatStandardWicketSummary(selection.dismissal, ctx.striker),
                dismissalKind: selection.dismissal,
                transcript: followUp.transcript
            };
        }

        case 'RUN_OUT_DETAILS': {
            if (!ctx.readyForDelivery) {
                return handlePreDeliveryReadiness('', state, ctx);
            }
            if (selection.kind === 'RUN_OUT_BATTER') {
                // Mandatory single-batsman guard.
                if (selection.isStriker === false && (!followUp.nonStrikerName || !ctx.nonStriker)) {
                    return {
                        type: 'BLOCKED',
                        code: 'INVALID_NON_STRIKER',
                        reason: 'Cannot select non-striker in single-batsman mode when no non-striker is at the crease.',
                        transcript: followUp.transcript
                    };
                }
                const nextIsStriker = selection.isStriker;
                if (followUp.extraRuns !== null && followUp.extraRuns >= 0 && followUp.extraRuns <= 6) {
                    const finalAccrue: 'batsman' | 'byes' = followUp.extraRuns === 0 ? 'byes' : followUp.accrueTo;
                    return {
                        type: 'APPLY_ACTION',
                        action: {
                            type: 'FINALIZE_DELIVERY',
                            payload: {
                                type: 'runout',
                                extraRuns: followUp.extraRuns,
                                accrueTo: finalAccrue,
                                pendingRunOutStriker: nextIsStriker
                            }
                        },
                        summary: formatRunOutSummary(
                            nextIsStriker,
                            followUp.extraRuns,
                            finalAccrue,
                            ctx.striker,
                            ctx.nonStriker
                        ),
                        dismissalKind: 'runout',
                        transcript: followUp.transcript
                    };
                }
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript: followUp.transcript,
                    followUp: {
                        ...followUp,
                        isStriker: nextIsStriker,
                        strikerName: ctx.striker,
                        nonStrikerName: ctx.nonStriker,
                        prompt: buildRunOutPrompt(nextIsStriker, followUp.extraRuns, ctx.striker, ctx.nonStriker),
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            if (selection.kind === 'RUN_OUT_RUNS') {
                const runs = selection.runs;
                if (!Number.isInteger(runs) || runs < 0 || runs > 6) {
                    return {
                        type: 'NEEDS_FOLLOW_UP',
                        transcript: followUp.transcript,
                        followUp: {
                            ...followUp,
                            prompt: 'Completed runs must be between 0 and 6.',
                            stateFingerprint: ctx.stateFingerprint
                        }
                    };
                }
                const nextAccrueTo = selection.accrueTo ?? followUp.accrueTo;
                const effectiveIsStriker = followUp.isStriker !== null
                    ? followUp.isStriker
                    : (!ctx.nonStriker ? true : null);
                if (effectiveIsStriker === false && (!followUp.nonStrikerName || !ctx.nonStriker)) {
                    return {
                        type: 'BLOCKED',
                        code: 'INVALID_NON_STRIKER',
                        reason: 'Cannot run out non-striker in single-batsman mode when no non-striker is at the crease.',
                        transcript: followUp.transcript
                    };
                }
                if (effectiveIsStriker !== null) {
                    const finalAccrue: 'batsman' | 'byes' = runs === 0 ? 'byes' : nextAccrueTo;
                    return {
                        type: 'APPLY_ACTION',
                        action: {
                            type: 'FINALIZE_DELIVERY',
                            payload: {
                                type: 'runout',
                                extraRuns: runs,
                                accrueTo: finalAccrue,
                                pendingRunOutStriker: effectiveIsStriker
                            }
                        },
                        summary: formatRunOutSummary(
                            effectiveIsStriker,
                            runs,
                            finalAccrue,
                            ctx.striker,
                            ctx.nonStriker
                        ),
                        dismissalKind: 'runout',
                        transcript: followUp.transcript
                    };
                }
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript: followUp.transcript,
                    followUp: {
                        ...followUp,
                        extraRuns: runs,
                        accrueTo: nextAccrueTo,
                        strikerName: ctx.striker,
                        nonStrikerName: ctx.nonStriker,
                        prompt: buildRunOutPrompt(null, runs, ctx.striker, ctx.nonStriker),
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            if (selection.kind === 'RUN_OUT_ACCRUAL') {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript: followUp.transcript,
                    followUp: {
                        ...followUp,
                        accrueTo: selection.accrueTo,
                        strikerName: ctx.striker,
                        nonStrikerName: ctx.nonStriker,
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }

            return { type: 'NEEDS_FOLLOW_UP', followUp, transcript: followUp.transcript };
        }

        case 'DISAMBIGUATE_WIDE': {
            if (!ctx.readyForDelivery) {
                return handlePreDeliveryReadiness('', state, ctx);
            }
            if (selection.kind !== 'WIDE_EXTRA_RUNS') {
                return { type: 'NEEDS_FOLLOW_UP', followUp, transcript: followUp.transcript };
            }
            const extraRuns = selection.extraRuns;
            if (!Number.isInteger(extraRuns) || extraRuns < 0 || extraRuns > 6) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript: followUp.transcript,
                    followUp: {
                        ...followUp,
                        prompt: 'Wide extra runs must be between 0 and 6.',
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }
            return {
                type: 'APPLY_ACTION',
                action: {
                    type: 'FINALIZE_DELIVERY',
                    payload: { type: 'wide', extraRuns, accrueTo: 'byes' }
                },
                summary: formatWideSummary(extraRuns, followUp.widePenalty),
                transcript: followUp.transcript
            };
        }

        case 'NOBALL_ACCRUAL': {
            if (!ctx.readyForDelivery) {
                return handlePreDeliveryReadiness('', state, ctx);
            }
            if (selection.kind !== 'NOBALL_ACCRUAL') {
                return { type: 'NEEDS_FOLLOW_UP', followUp, transcript: followUp.transcript };
            }
            return {
                type: 'APPLY_ACTION',
                action: {
                    type: 'FINALIZE_DELIVERY',
                    payload: { type: 'noball', extraRuns: followUp.extraRuns, accrueTo: selection.accrueTo }
                },
                summary: formatNoBallSummary(followUp.extraRuns, selection.accrueTo, ctx.settings.noBallPenalty),
                transcript: followUp.transcript
            };
        }

        case 'EXTRA_RUNS_COUNT': {
            if (!ctx.readyForDelivery) {
                return handlePreDeliveryReadiness('', state, ctx);
            }
            if (selection.kind !== 'EXTRA_RUNS_COUNT') {
                return { type: 'NEEDS_FOLLOW_UP', followUp, transcript: followUp.transcript };
            }
            const runs = selection.runs;
            if (!Number.isInteger(runs) || runs < 1 || runs > 6) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript: followUp.transcript,
                    followUp: {
                        ...followUp,
                        prompt: 'Select a run count from 1 to 6.',
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }
            return buildExtraRunsCountOutcome(followUp.deliveryType, runs, ctx, followUp.transcript);
        }

        case 'CONFIRM_DELIVERY': {
            if (selection.kind !== 'CONFIRM_APPLY') {
                return { type: 'NEEDS_FOLLOW_UP', followUp, transcript: followUp.transcript };
            }
            return validateConfirmAction(followUp, state, ctx, followUp.transcript);
        }

        case 'NEXT_BATTER': {
            if (ctx.vacantBatterSlot === null) {
                return { type: 'CANCELLED', transcript: '' };
            }
            if (ctx.eligibleBatters.length === 0) {
                return {
                    type: 'BLOCKED',
                    code: 'ROSTER_INCOMPLETE',
                    reason: 'No eligible batters available in the roster.',
                    transcript: ''
                };
            }
            if (selection.kind !== 'SELECT_BATTER') {
                return { type: 'NEEDS_FOLLOW_UP', followUp, transcript: '' };
            }
            const name = selection.name;
            if (isUnsafeObjectKey(name) || !ctx.eligibleBatters.includes(name)) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript: '',
                    followUp: {
                        kind: 'NEXT_BATTER',
                        slot: ctx.vacantBatterSlot,
                        prompt: buildBatterIneligibilityPrompt(name, state, ctx, []),
                        candidates: ctx.eligibleBatters,
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }
            return {
                type: 'APPLY_ACTION',
                action: { type: 'CHANGE_BATSMAN', payload: { slot: ctx.vacantBatterSlot, name } },
                summary: `Selected ${name} as batter`,
                transcript: name
            };
        }

        case 'NEXT_BOWLER': {
            if (ctx.bowler) {
                return { type: 'CANCELLED', transcript: '' };
            }
            if (ctx.bowlingExhausted) {
                return {
                    type: 'BLOCKED',
                    code: 'BOWLING_EXHAUSTED',
                    reason: `Every bowler has bowled their maximum of ${ctx.settings.maxOversPerBowler} over(s). Use End Innings to conclude the innings.`,
                    transcript: ''
                };
            }
            if (ctx.selectableBowlers.length === 0) {
                return {
                    type: 'BLOCKED',
                    code: 'ROSTER_INCOMPLETE',
                    reason: 'No bowlers available in the bowling roster.',
                    transcript: ''
                };
            }
            if (selection.kind !== 'SELECT_BOWLER') {
                return { type: 'NEEDS_FOLLOW_UP', followUp, transcript: '' };
            }
            const name = selection.name;
            if (isUnsafeObjectKey(name) || !ctx.selectableBowlers.includes(name)) {
                return {
                    type: 'NEEDS_FOLLOW_UP',
                    transcript: '',
                    followUp: {
                        kind: 'NEXT_BOWLER',
                        prompt: buildBowlerIneligibilityPrompt(name, state, ctx, []),
                        candidates: ctx.selectableBowlers,
                        relaxed: ctx.bowlerRuleRelaxed,
                        exhausted: false,
                        stateFingerprint: ctx.stateFingerprint
                    }
                };
            }
            return {
                type: 'APPLY_ACTION',
                action: { type: 'CHANGE_BOWLER', payload: { name } },
                summary: `Selected ${name} to bowl`,
                transcript: name
            };
        }

        case 'CLARIFY_UNMAPPED': {
            return { type: 'NEEDS_FOLLOW_UP', followUp, transcript: followUp.transcript };
        }
    }
}

function getOutcomeSemanticKey(outcome: VoiceParseOutcome): string | null {
    if (outcome.type === 'APPLY_ACTION') {
        return `ACTION:${JSON.stringify(outcome.action)}|${outcome.dismissalKind ?? ''}`;
    }
    if (outcome.type === 'BLOCKED') {
        return `BLOCKED:${outcome.code}`;
    }
    if (outcome.type === 'CANCELLED') {
        return 'CANCELLED';
    }

    const fu = outcome.followUp;
    switch (fu.kind) {
        case 'CLARIFY_UNMAPPED':
            return null;
        case 'CONFIRM_DELIVERY': {
            const dismissalKey = fu.dismissalKind ?? '';
            if (fu.reason === 'LOW_CONFIDENCE') {
                return `ACTION:${JSON.stringify(fu.action)}|${dismissalKey}`;
            }
            return `CONFIRM:${fu.reason}|${JSON.stringify(fu.action)}|${dismissalKey}`;
        }
        case 'EXTRA_RUNS_COUNT':
            return `EXTRA_RUNS_COUNT:${fu.deliveryType}`;
        case 'NOBALL_ACCRUAL':
            return `NOBALL_ACCRUAL:${fu.extraRuns}`;
        case 'DISAMBIGUATE_WIDE':
            return `DISAMBIGUATE_WIDE:${fu.spokenNumber}|${JSON.stringify(fu.options.map(o => o.extraRuns))}`;
        case 'WICKET_DISMISSAL_TYPE':
            return 'WICKET_DISMISSAL_TYPE';
        case 'RUN_OUT_DETAILS':
            return `RUN_OUT_DETAILS:${String(fu.isStriker)}|${String(fu.extraRuns)}|${fu.accrueTo}`;
        case 'NEXT_BATTER':
            return `NEXT_BATTER:${fu.slot}|${fu.candidates.join(',')}`;
        case 'NEXT_BOWLER':
            return `NEXT_BOWLER:${fu.candidates.join(',')}|${String(fu.relaxed)}|${String(fu.exhausted)}`;
    }
}

function trySingleDistinctAlternativeOutcome(outcomes: VoiceParseOutcome[]): VoiceParseOutcome | null {
    const distinctOutcomes = new Map<string, VoiceParseOutcome>();

    for (const outcome of outcomes) {
        const key = getOutcomeSemanticKey(outcome);
        if (key === null) continue;

        const existing = distinctOutcomes.get(key);
        if (!existing) {
            distinctOutcomes.set(key, outcome);
        } else if (
            existing.type === 'NEEDS_FOLLOW_UP' &&
            existing.followUp.kind === 'CONFIRM_DELIVERY' &&
            existing.followUp.reason === 'LOW_CONFIDENCE' &&
            outcome.type === 'APPLY_ACTION'
        ) {
            distinctOutcomes.set(key, outcome);
        }
    }

    if (distinctOutcomes.size === 1) {
        const only = distinctOutcomes.values().next().value;
        return only ?? null;
    }
    return null;
}

function didFollowUpMakeProgress(activeFollowUp: VoiceFollowUp, resolved: VoiceParseOutcome): boolean {
    if (resolved.type === 'APPLY_ACTION' || resolved.type === 'CANCELLED' || resolved.type === 'BLOCKED') {
        return true;
    }
    if (resolved.type === 'NEEDS_FOLLOW_UP') {
        if (resolved.followUp.kind === 'CLARIFY_UNMAPPED') {
            return false;
        }
        const activeKey = getOutcomeSemanticKey({
            type: 'NEEDS_FOLLOW_UP',
            followUp: activeFollowUp,
            transcript: ''
        });
        const resolvedKey = getOutcomeSemanticKey(resolved);
        return activeKey !== resolvedKey;
    }
    return false;
}

function hasAnyDismissalToken(text: string): boolean {
    return /\b(?:bowled|caught|catch|lbw|leg\s+before(?:\s+wicket)?|stumped|stumping|hit\s*wicket|hitwicket|run\s*outs?|wicket|out|dismissed|gone|howzat|howz\s*that)\b/.test(text);
}

function hasExplicitNegationOrUncertainty(
    primaryTranscript: string,
    state: GameState,
    ctx: VoiceMatchContext,
    activeFollowUp?: VoiceFollowUp | null
): boolean {
    const rawNorm = normalizeTranscript(primaryTranscript);
    if (!rawNorm) return false;

    if (CANCEL_RE.test(rawNorm)) {
        return true;
    }

    if (activeFollowUp && (activeFollowUp.kind === 'NEXT_BATTER' || activeFollowUp.kind === 'NEXT_BOWLER')) {
        return (
            NEGATION_NOT_OUT_RE.test(rawNorm) ||
            NEGATIVE_WORD_RE.test(rawNorm) ||
            UNCERTAINTY_RE.test(rawNorm) ||
            FOLLOWUP_NEGATION_RE.test(rawNorm)
        );
    }

    const dictatedNorm = stripLeadingFillers(normalizeTranscript(preprocessDeliveryDictation(primaryTranscript)));
    if (!dictatedNorm) return false;

    if (
        NEGATION_NOT_OUT_RE.test(dictatedNorm) ||
        NEGATIVE_WORD_RE.test(dictatedNorm) ||
        UNCERTAINTY_RE.test(dictatedNorm)
    ) {
        return true;
    }

    const dictatedNoBallStripped = dictatedNorm
        .replace(/\bno\s*balls?\b/g, ' ')
        .replace(/\bno\s+runs?\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (STRONG_NEGATION_RE.test(dictatedNoBallStripped)) {
        return true;
    }

    if (activeFollowUp && activeFollowUp.kind !== 'CLARIFY_UNMAPPED') {
        if (activeFollowUp.kind === 'WICKET_DISMISSAL_TYPE') {
            return DISMISSAL_NEGATION_RE.test(dictatedNoBallStripped);
        }
        return FOLLOWUP_NEGATION_RE.test(dictatedNoBallStripped);
    }

    const asrNorm = normalizeDeliveryAsrTranscript(dictatedNorm, state, ctx);
    const asrNoBallStripped = asrNorm
        .replace(/\bno\s*balls?\b/g, ' ')
        .replace(/\bno\s+runs?\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (
        NEGATION_NOT_OUT_RE.test(asrNoBallStripped) ||
        NEGATIVE_WORD_RE.test(asrNoBallStripped) ||
        UNCERTAINTY_RE.test(asrNoBallStripped) ||
        STRONG_NEGATION_RE.test(asrNoBallStripped)
    ) {
        return true;
    }

    const hasDismissal = hasAnyDismissalToken(dictatedNoBallStripped) || hasAnyDismissalToken(asrNoBallStripped);
    if (hasDismissal && (DISMISSAL_NEGATION_RE.test(dictatedNoBallStripped) || DISMISSAL_NEGATION_RE.test(asrNoBallStripped))) {
        return true;
    }

    if (/\bno\b/.test(asrNoBallStripped)) {
        if (
            /^no$/.test(asrNoBallStripped) ||
            extractAllNumbers(asrNoBallStripped).length > 0 ||
            /\b(?:wides?|byes?|leg\s*byes?|lbs?)\b/.test(asrNoBallStripped)
        ) {
            return true;
        }
    }

    return false;
}

function evaluateTopLevelAlternatives(
    alternatives: VoiceAlternative[],
    state: GameState
): VoiceParseOutcome | null {
    const altOutcomes: VoiceParseOutcome[] = [];
    for (let i = 1; i < alternatives.length; i++) {
        const alt = alternatives[i];
        if (!alt || typeof alt.transcript !== 'string' || !alt.transcript.trim()) continue;
        altOutcomes.push(parseVoiceUtterance(alt.transcript, state, { confidence: alt.confidence }));
    }
    return trySingleDistinctAlternativeOutcome(altOutcomes);
}

export function interpretVoiceAlternatives(
    alternatives: VoiceAlternative[],
    state: GameState,
    activeFollowUp?: VoiceFollowUp | null
): VoiceParseOutcome {
    const ctx = extractVoiceMatchContext(state);
    const hasValidFollowUp = Boolean(
        activeFollowUp && activeFollowUp.stateFingerprint === ctx.stateFingerprint
    );

    if (!Array.isArray(alternatives) || alternatives.length === 0) {
        if (hasValidFollowUp && activeFollowUp) {
            return { type: 'NEEDS_FOLLOW_UP', followUp: activeFollowUp, transcript: '' };
        }
        return parseVoiceUtterance('', state);
    }

    const primaryAlt = alternatives[0];
    const primaryTranscript = typeof primaryAlt?.transcript === 'string' ? primaryAlt.transcript : '';
    const primaryConfidence = primaryAlt?.confidence;

    if (hasValidFollowUp && activeFollowUp) {
        const resolved = resolveVoiceFollowUpUtterance(
            activeFollowUp,
            primaryTranscript,
            state,
            { confidence: primaryConfidence }
        );
        if (
            !didFollowUpMakeProgress(activeFollowUp, resolved) &&
            alternatives.length > 1 &&
            !hasExplicitNegationOrUncertainty(primaryTranscript, state, ctx, activeFollowUp)
        ) {
            const progressedOutcomes: VoiceParseOutcome[] = [];
            for (let i = 1; i < alternatives.length; i++) {
                const alt = alternatives[i];
                if (!alt || typeof alt.transcript !== 'string' || !alt.transcript.trim()) continue;
                const altOutcome = resolveVoiceFollowUpUtterance(
                    activeFollowUp,
                    alt.transcript,
                    state,
                    { confidence: alt.confidence }
                );
                if (didFollowUpMakeProgress(activeFollowUp, altOutcome)) {
                    progressedOutcomes.push(altOutcome);
                }
            }
            const recovered = trySingleDistinctAlternativeOutcome(progressedOutcomes);
            if (recovered) return recovered;
        }
        return resolved;
    }

    const primaryOutcome = parseVoiceUtterance(primaryTranscript, state, { confidence: primaryConfidence });
    if (
        primaryOutcome.type === 'NEEDS_FOLLOW_UP' &&
        primaryOutcome.followUp.kind === 'CLARIFY_UNMAPPED' &&
        alternatives.length > 1 &&
        !hasExplicitNegationOrUncertainty(primaryTranscript, state, ctx)
    ) {
        const fallback = evaluateTopLevelAlternatives(alternatives, state);
        if (fallback) return fallback;
    }

    return primaryOutcome;
}

export function evaluatePostDeliveryFollowUp(state: GameState): VoiceFollowUp | null {
    const ctx = extractVoiceMatchContext(state);
    if (ctx.phase !== 'PLAYING_INNINGS' || ctx.matchOver) {
        return null;
    }

    if (ctx.vacantBatterSlot !== null) {
        if (ctx.eligibleBatters.length === 0) {
            return null;
        }
        return {
            kind: 'NEXT_BATTER',
            slot: ctx.vacantBatterSlot,
            prompt: `Select incoming batter for slot ${ctx.vacantBatterSlot}: tap a player or say their name.`,
            candidates: ctx.eligibleBatters,
            stateFingerprint: ctx.stateFingerprint
        };
    }

    if (!ctx.bowler) {
        if (ctx.bowlingExhausted) {
            return {
                kind: 'NEXT_BOWLER',
                prompt: `Every bowler has reached the ${ctx.settings.maxOversPerBowler}-over maximum. Use End Innings to conclude the innings.`,
                candidates: [],
                relaxed: false,
                exhausted: true,
                stateFingerprint: ctx.stateFingerprint
            };
        }
        if (ctx.selectableBowlers.length === 0) {
            return null;
        }
        return {
            kind: 'NEXT_BOWLER',
            prompt: ctx.bowlerRuleRelaxed
                ? 'Over complete. Clause 12/13 consecutive-over rule relaxed to finish the innings. Select the next bowler by tapping or speaking their name.'
                : 'Over complete. Select the next bowler by tapping or speaking their name.',
            candidates: ctx.selectableBowlers,
            relaxed: ctx.bowlerRuleRelaxed,
            exhausted: false,
            stateFingerprint: ctx.stateFingerprint
        };
    }

    return null;
}
