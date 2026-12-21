/**
 * Push-to-Talk Voice Scoring Controller for Cricket Scorecard PWA.
 * Connects browser-native Web Speech API recognition (zero external services or API keys)
 * to the pure voice parser and scorecard reducer with 4-layer spectator lockout,
 * stale follow-up invalidation, and colorblind-accessible inline UI rendering.
 */

import { gameState, dispatch } from './state.js';
import { getLiveSession, subscribeLiveSession, onUmpireDemoted } from './sync.js';
import { haptics, audioSynth } from './v2/hardware.js';
import { Action } from './types.js';
import {
    VoiceAlternative,
    VoiceFollowUp,
    VoiceFollowUpSelection,
    VoiceParseOutcome,
    VoiceStandardDismissalKind,
    buildStateFingerprint,
    extractVoiceMatchContext,
    interpretVoiceAlternatives,
    resolveVoiceFollowUpSelection,
    evaluatePostDeliveryFollowUp
} from './voice_parser.js';

export interface SpeechRecognitionAlternativeLike {
    transcript: string;
    confidence?: number;
}

export interface SpeechRecognitionResultLike {
    isFinal: boolean;
    length: number;
    [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultEventLike {
    resultIndex?: number;
    results: {
        length: number;
        [index: number]: SpeechRecognitionResultLike;
    };
}

export interface SpeechRecognitionErrorEventLike {
    error: string;
    message?: string;
}

export interface SpeechRecognitionLike {
    lang: string;
    continuous: boolean;
    interimResults: boolean;
    maxAlternatives: number;
    onstart: (() => void) | null;
    onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
    onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
    onend: (() => void) | null;
    start(): void;
    stop(): void;
    abort(): void;
}

export type VoiceRecognitionFactory = () => SpeechRecognitionLike | null;

export type VoiceUIStatus =
    | 'IDLE'
    | 'LISTENING'
    | 'PROCESSING'
    | 'FOLLOW_UP'
    | 'APPLIED'
    | 'ERROR'
    | 'UNSUPPORTED';

export interface VoiceControllerSnapshot {
    status: VoiceUIStatus;
    transcript: string;
    feedbackMessage: string;
    followUp: VoiceFollowUp | null;
    isSupported: boolean;
    isLocked: boolean;
}

export interface VoiceExecutionResult {
    applied: boolean;
    status: VoiceUIStatus;
    action?: Action;
    followUp: VoiceFollowUp | null;
    message: string;
}

const DEFAULT_TRANSCRIPT_HINT = 'Say e.g. "2 runs", "dot ball", "wide plus 1", "bowled"';
const UNSUPPORTED_TRANSCRIPT_NOTICE = 'Browser voice recognition unavailable. Use manual keypad buttons below.';
const EXHAUSTED_BOWLING_PROMPT = 'All bowlers have reached the maximum over quota. Use End Innings to conclude the innings.';

const STATUS_BADGE_META: Record<VoiceUIStatus, { text: string; stateClass: string; pttClass: string }> = {
    IDLE: { text: '[MIC READY]', stateClass: 'voice-state-idle', pttClass: 'voice-ptt-idle' },
    LISTENING: { text: '[LISTENING]', stateClass: 'voice-state-listening', pttClass: 'voice-ptt-listening' },
    PROCESSING: { text: '⏳ [PROCESSING]', stateClass: 'voice-state-processing', pttClass: 'voice-ptt-processing' },
    FOLLOW_UP: { text: '[FOLLOW-UP]', stateClass: 'voice-state-followup', pttClass: 'voice-ptt-followup' },
    APPLIED: { text: '[APPLIED]', stateClass: 'voice-state-applied', pttClass: 'voice-ptt-applied' },
    ERROR: { text: '[ERROR]', stateClass: 'voice-state-error', pttClass: 'voice-ptt-error' },
    UNSUPPORTED: { text: '[VOICE UNAVAILABLE]', stateClass: 'voice-state-unsupported', pttClass: 'voice-ptt-unsupported' }
};

const ALL_STATE_CLASSES = Object.values(STATUS_BADGE_META).map(m => m.stateClass);
const ALL_PTT_CLASSES = Object.values(STATUS_BADGE_META).map(m => m.pttClass);

const STANDARD_DISMISSAL_BUTTONS: ReadonlyArray<{ label: string; dismissal: VoiceStandardDismissalKind | 'runout' }> = [
    { label: 'Bowled', dismissal: 'bowled' },
    { label: 'Caught', dismissal: 'caught' },
    { label: 'LBW', dismissal: 'lbw' },
    { label: 'Stumped', dismissal: 'stumped' },
    { label: 'Hit Wicket', dismissal: 'hitwicket' },
    { label: 'Run Out', dismissal: 'runout' }
];

let customRecognitionFactory: VoiceRecognitionFactory | null = null;
let customFactorySupport: boolean | null = null;
let cachedProbedInstance: SpeechRecognitionLike | null = null;

let activeRecognition: SpeechRecognitionLike | null = null;
let captureSessionId = 0;
let sessionFinalConsumed = false;
let sessionAborted = false;
let lastSessionInterim = '';

let voiceStatus: VoiceUIStatus = 'IDLE';
let lastTranscript = '';
let feedbackMessage = '';
let activeFollowUp: VoiceFollowUp | null = null;
let followUpRenderToken = 0;
let lastAppliedFingerprint: string | null = null;
let lastFollowUpRenderKey: string | null = null;

let uiRefreshCallback: (() => void) | null = null;
let syncListenersBound = false;
let visibilityListenerBound = false;
let boundPttButton: HTMLElement | null = null;

const getEl = <T extends HTMLElement = HTMLElement>(id: string): T | null =>
    typeof document !== 'undefined' ? (document.getElementById(id) as T | null) : null;

function isSpectatorSession(): boolean {
    const session = getLiveSession();
    return !!(session && session.isLive && session.role === 'SPECTATOR');
}

function isPreDeliveryFollowUp(followUp: VoiceFollowUp): boolean {
    return followUp.kind !== 'NEXT_BATTER' && followUp.kind !== 'NEXT_BOWLER';
}

function setActiveFollowUp(next: VoiceFollowUp | null): void {
    if (next !== activeFollowUp) {
        activeFollowUp = next;
        followUpRenderToken++;
    }
}

function stopActiveCaptureIfRunning(): void {
    if (activeRecognition || voiceStatus === 'LISTENING' || voiceStatus === 'PROCESSING') {
        captureSessionId++;
        sessionFinalConsumed = false;
        sessionAborted = true;
        lastSessionInterim = '';
        detachActiveRecognition(true);
    }
}

function blurFocusedDescendant(container: HTMLElement | null): void {
    if (!container || typeof document === 'undefined') return;
    const active = (document as unknown as { activeElement?: HTMLElement | null }).activeElement;
    if (
        active &&
        typeof (container as unknown as { contains?: (node: unknown) => boolean }).contains === 'function' &&
        container.contains(active) &&
        typeof active.blur === 'function'
    ) {
        active.blur();
    }
}

function getNativeRecognitionConstructor(): (new () => SpeechRecognitionLike) | null {
    if (typeof window === 'undefined') return null;
    const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    return typeof ctor === 'function' ? ctor : null;
}

function probeCustomFactorySupport(): boolean {
    if (!customRecognitionFactory) return false;
    if (customFactorySupport !== null) return customFactorySupport;
    try {
        const instance = customRecognitionFactory();
        if (instance) {
            cachedProbedInstance = instance;
            customFactorySupport = true;
            return true;
        }
        cachedProbedInstance = null;
        customFactorySupport = false;
        return false;
    } catch (err: any) {
        console.warn('[VoiceScoring] Speech recognition factory probe failed:', {
            errorType: err?.name || 'Error',
            message: err?.message || String(err)
        });
        cachedProbedInstance = null;
        customFactorySupport = false;
        return false;
    }
}

function createRecognitionInstance(): SpeechRecognitionLike | null {
    if (customRecognitionFactory) {
        if (cachedProbedInstance) {
            const inst = cachedProbedInstance;
            cachedProbedInstance = null;
            return inst;
        }
        try {
            const inst = customRecognitionFactory();
            if (!inst) {
                customFactorySupport = false;
            }
            return inst;
        } catch (err: any) {
            console.warn('[VoiceScoring] Speech recognition factory threw:', {
                errorType: err?.name || 'Error',
                message: err?.message || String(err)
            });
            customFactorySupport = false;
            return null;
        }
    }

    const NativeCtor = getNativeRecognitionConstructor();
    if (!NativeCtor) return null;
    try {
        return new NativeCtor();
    } catch (err: any) {
        console.warn('[VoiceScoring] Failed to construct SpeechRecognition:', {
            errorType: err?.name || 'Error',
            message: err?.message || String(err)
        });
        return null;
    }
}

function detachActiveRecognition(shouldAbort: boolean): void {
    const rec = activeRecognition;
    activeRecognition = null;
    if (!rec) return;

    rec.onstart = null;
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;

    if (shouldAbort) {
        try {
            rec.abort();
        } catch (err: any) {
            console.warn('[VoiceScoring] Error aborting speech recognition:', {
                errorType: err?.name || 'Error',
                message: err?.message || String(err)
            });
        }
    }
}

function getPreferredEnglishLocale(): string {
    if (typeof navigator !== 'undefined' && typeof navigator.language === 'string') {
        const lang = navigator.language.trim();
        if (/^en\b/i.test(lang)) {
            return lang;
        }
    }
    return 'en-US';
}

function playDeliveryFeedback(action: Action): void {
    if (action.type === 'ADD_RUNS') {
        if (action.payload.runs === 4) {
            haptics.boundary4();
            audioSynth.playBoundary();
            return;
        }
        if (action.payload.runs === 6) {
            haptics.maximum6();
            audioSynth.playBoundary();
            return;
        }
    }
    if (action.type === 'ADD_WICKET' || (action.type === 'FINALIZE_DELIVERY' && action.payload.type === 'runout')) {
        haptics.wicket();
        audioSynth.playWicket();
        return;
    }
    haptics.single();
    audioSynth.playKeyClick();
}

function createFollowUpButton(
    label: string,
    selection: VoiceFollowUpSelection,
    options?: { variant?: 'default' | 'primary' | 'secondary'; active?: boolean; actionTag?: string }
): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.classList.add('voice-followup-btn');
    if (options?.variant === 'primary') {
        btn.classList.add('voice-followup-btn-primary');
    } else if (options?.variant === 'secondary') {
        btn.classList.add('voice-followup-btn-secondary');
    }
    if (options?.active) {
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
    } else if (options?.active === false) {
        btn.setAttribute('aria-pressed', 'false');
    }
    if (options?.actionTag) {
        btn.setAttribute('data-voice-action', options.actionTag);
    }
    const expectedToken = followUpRenderToken;
    const expectedFp = activeFollowUp?.stateFingerprint ?? '';
    btn.textContent = label;
    btn.addEventListener('click', (e?: Event) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!activeFollowUp || followUpRenderToken !== expectedToken || activeFollowUp.stateFingerprint !== expectedFp) {
            return;
        }
        handleVoiceFollowUpAction(selection);
    });
    return btn;
}

function combineSegmentConfidences(confs: Array<number | undefined>): number | undefined {
    let minPositive = Infinity;
    let sawZero = false;
    for (const c of confs) {
        if (typeof c !== 'number' || !Number.isFinite(c)) continue;
        if (c > 0 && c < minPositive) {
            minPositive = c;
        } else if (c === 0) {
            sawZero = true;
        }
    }
    if (minPositive < Infinity) return minPositive;
    return sawZero ? 0 : undefined;
}

function combineFinalRecognitionSegments(segments: SpeechRecognitionResultLike[]): VoiceAlternative[] {
    if (!Array.isArray(segments) || segments.length === 0) return [];

    if (segments.length === 1) {
        const seg = segments[0];
        const out: VoiceAlternative[] = [];
        for (let j = 0; j < seg.length; j++) {
            const alt = seg[j];
            if (!alt || typeof alt.transcript !== 'string') continue;
            const trimmed = alt.transcript.trim();
            if (!trimmed) continue;
            out.push({
                transcript: trimmed,
                confidence: typeof alt.confidence === 'number' && Number.isFinite(alt.confidence) ? alt.confidence : undefined
            });
        }
        return out;
    }

    const segAlternatives: Array<Array<{ transcript: string; confidence?: number }>> = [];
    for (const seg of segments) {
        const alts: Array<{ transcript: string; confidence?: number }> = [];
        const seenSeg = new Set<string>();
        for (let j = 0; j < seg.length; j++) {
            const alt = seg[j];
            if (!alt || typeof alt.transcript !== 'string') continue;
            const trimmed = alt.transcript.trim();
            if (!trimmed) continue;
            const key = trimmed.toLowerCase();
            if (seenSeg.has(key)) continue;
            seenSeg.add(key);
            alts.push({
                transcript: trimmed,
                confidence: typeof alt.confidence === 'number' && Number.isFinite(alt.confidence) ? alt.confidence : undefined
            });
        }
        if (alts.length > 0) {
            segAlternatives.push(alts);
        }
    }

    if (segAlternatives.length === 0) return [];
    if (segAlternatives.length === 1) return segAlternatives[0];

    const MAX_COMBINED_ALTERNATIVES = 5;
    const out: VoiceAlternative[] = [];
    const seenCombined = new Set<string>();

    const pushCombination = (indices: number[]): void => {
        const parts: string[] = [];
        const confs: Array<number | undefined> = [];
        for (let s = 0; s < segAlternatives.length; s++) {
            const chosen = segAlternatives[s][indices[s]];
            parts.push(chosen.transcript);
            confs.push(chosen.confidence);
        }
        const transcript = parts.join(' ').trim();
        if (!transcript) return;
        const dedupKey = transcript.toLowerCase();
        if (seenCombined.has(dedupKey)) return;
        seenCombined.add(dedupKey);
        out.push({
            transcript,
            confidence: combineSegmentConfidences(confs)
        });
    };

    const queue: Array<{ indices: number[]; startSeg: number }> = [
        { indices: new Array<number>(segAlternatives.length).fill(0), startSeg: 0 }
    ];
    let head = 0;
    const MAX_EXPANSIONS = 64;

    while (head < queue.length && out.length < MAX_COMBINED_ALTERNATIVES && head < MAX_EXPANSIONS) {
        const { indices, startSeg } = queue[head++];
        pushCombination(indices);
        if (out.length >= MAX_COMBINED_ALTERNATIVES) break;
        for (let s = startSeg; s < segAlternatives.length; s++) {
            if (indices[s] + 1 < segAlternatives[s].length) {
                const next = indices.slice();
                next[s] = indices[s] + 1;
                queue.push({ indices: next, startSeg: s });
            }
        }
    }

    return out;
}

function buildFollowUpRenderKey(followUp: VoiceFollowUp | null, token: number, spectator: boolean): string {
    if (spectator || !followUp) return 'HIDDEN';

    let detail: unknown = null;
    switch (followUp.kind) {
        case 'WICKET_DISMISSAL_TYPE':
            detail = 'WICKET_DISMISSAL_TYPE';
            break;
        case 'RUN_OUT_DETAILS':
            detail = {
                isStriker: followUp.isStriker,
                extraRuns: followUp.extraRuns,
                accrueTo: followUp.accrueTo,
                strikerName: followUp.strikerName,
                nonStrikerName: followUp.nonStrikerName
            };
            break;
        case 'DISAMBIGUATE_WIDE':
            detail = {
                spokenNumber: followUp.spokenNumber,
                options: followUp.options
            };
            break;
        case 'NOBALL_ACCRUAL':
            detail = { extraRuns: followUp.extraRuns };
            break;
        case 'EXTRA_RUNS_COUNT':
            detail = { deliveryType: followUp.deliveryType };
            break;
        case 'CONFIRM_DELIVERY':
            detail = {
                summary: followUp.summary,
                reason: followUp.reason,
                dismissalKind: followUp.dismissalKind,
                action: followUp.action
            };
            break;
        case 'CLARIFY_UNMAPPED':
            detail = { reason: followUp.reason };
            break;
        case 'NEXT_BATTER':
            detail = {
                slot: followUp.slot,
                candidates: followUp.candidates
            };
            break;
        case 'NEXT_BOWLER':
            detail = {
                candidates: followUp.candidates,
                relaxed: followUp.relaxed,
                exhausted: followUp.exhausted
            };
            break;
    }

    return JSON.stringify({
        token,
        kind: followUp.kind,
        fp: followUp.stateFingerprint,
        prompt: followUp.prompt,
        detail
    });
}

function renderFollowUpCard(): void {
    if (typeof document === 'undefined') return;
    const cardEl = getEl('voice-followup-card');
    const promptEl = getEl('voice-followup-prompt');
    const actionsEl = getEl('voice-followup-actions');
    if (!cardEl || !promptEl || !actionsEl) return;

    const spectator = isSpectatorSession();
    if (spectator || !activeFollowUp) {
        const alreadyHidden =
            lastFollowUpRenderKey === 'HIDDEN' &&
            cardEl.classList.contains('d-none') &&
            cardEl.getAttribute('aria-hidden') === 'true' &&
            actionsEl.children.length === 0 &&
            promptEl.textContent === '';
        if (alreadyHidden) return;

        blurFocusedDescendant(cardEl);
        promptEl.textContent = '';
        actionsEl.innerHTML = '';
        cardEl.classList.add('d-none');
        cardEl.setAttribute('aria-hidden', 'true');
        lastFollowUpRenderKey = 'HIDDEN';
        return;
    }

    const fu = activeFollowUp;
    const nextKey = buildFollowUpRenderKey(fu, followUpRenderToken, spectator);
    const hasRenderedContent =
        fu.kind === 'NEXT_BOWLER' && fu.exhausted
            ? (promptEl.textContent || '').length > 0
            : actionsEl.children.length > 0;
    if (
        lastFollowUpRenderKey === nextKey &&
        !cardEl.classList.contains('d-none') &&
        cardEl.getAttribute('aria-hidden') === null &&
        hasRenderedContent
    ) {
        return;
    }

    cardEl.classList.remove('d-none');
    cardEl.removeAttribute('aria-hidden');
    actionsEl.innerHTML = '';
    lastFollowUpRenderKey = nextKey;
    switch (fu.kind) {
        case 'WICKET_DISMISSAL_TYPE': {
            promptEl.textContent = fu.prompt;
            for (const item of STANDARD_DISMISSAL_BUTTONS) {
                actionsEl.appendChild(
                    createFollowUpButton(item.label, { kind: 'DISMISSAL_TYPE', dismissal: item.dismissal }, {
                        actionTag: `dismissal:${item.dismissal}`
                    })
                );
            }
            actionsEl.appendChild(
                createFollowUpButton('Cancel', { kind: 'CANCEL' }, { variant: 'secondary', actionTag: 'cancel' })
            );
            break;
        }
        case 'RUN_OUT_DETAILS': {
            promptEl.textContent = fu.prompt;
            const strikerLabel = fu.strikerName ? `Striker: ${fu.strikerName}` : 'Striker';
            actionsEl.appendChild(
                createFollowUpButton(
                    strikerLabel,
                    { kind: 'RUN_OUT_BATTER', isStriker: true },
                    { active: fu.isStriker === true, actionTag: 'runout-batter:striker' }
                )
            );
            if (fu.nonStrikerName) {
                actionsEl.appendChild(
                    createFollowUpButton(
                        `Non-Striker: ${fu.nonStrikerName}`,
                        { kind: 'RUN_OUT_BATTER', isStriker: false },
                        { active: fu.isStriker === false, actionTag: 'runout-batter:nonstriker' }
                    )
                );
            }
            for (const runs of [0, 1, 2, 3] as const) {
                const runLabel = runs === 1 ? '1 Run' : `${runs} Runs`;
                actionsEl.appendChild(
                    createFollowUpButton(
                        runLabel,
                        { kind: 'RUN_OUT_RUNS', runs, accrueTo: fu.accrueTo },
                        { active: fu.extraRuns === runs, actionTag: `runout-runs:${runs}` }
                    )
                );
            }
            actionsEl.appendChild(
                createFollowUpButton(
                    '🏏 Bat Runs',
                    { kind: 'RUN_OUT_ACCRUAL', accrueTo: 'batsman' },
                    { active: fu.accrueTo === 'batsman', actionTag: 'runout-accrual:batsman' }
                )
            );
            actionsEl.appendChild(
                createFollowUpButton(
                    '🏃 Byes',
                    { kind: 'RUN_OUT_ACCRUAL', accrueTo: 'byes' },
                    { active: fu.accrueTo === 'byes', actionTag: 'runout-accrual:byes' }
                )
            );
            actionsEl.appendChild(
                createFollowUpButton('Cancel', { kind: 'CANCEL' }, { variant: 'secondary', actionTag: 'cancel' })
            );
            break;
        }
        case 'DISAMBIGUATE_WIDE': {
            promptEl.textContent = fu.prompt;
            for (const opt of fu.options) {
                actionsEl.appendChild(
                    createFollowUpButton(
                        opt.label,
                        { kind: 'WIDE_EXTRA_RUNS', extraRuns: opt.extraRuns },
                        { actionTag: `wide-extra:${opt.extraRuns}` }
                    )
                );
            }
            actionsEl.appendChild(
                createFollowUpButton('Cancel', { kind: 'CANCEL' }, { variant: 'secondary', actionTag: 'cancel' })
            );
            break;
        }
        case 'NOBALL_ACCRUAL': {
            promptEl.textContent = fu.prompt;
            actionsEl.appendChild(
                createFollowUpButton(
                    `🏏 Batsman (+${fu.extraRuns})`,
                    { kind: 'NOBALL_ACCRUAL', accrueTo: 'batsman' },
                    { variant: 'primary', actionTag: 'noball-accrual:batsman' }
                )
            );
            actionsEl.appendChild(
                createFollowUpButton(
                    `🏃 Byes (+${fu.extraRuns})`,
                    { kind: 'NOBALL_ACCRUAL', accrueTo: 'byes' },
                    { actionTag: 'noball-accrual:byes' }
                )
            );
            actionsEl.appendChild(
                createFollowUpButton('Cancel', { kind: 'CANCEL' }, { variant: 'secondary', actionTag: 'cancel' })
            );
            break;
        }
        case 'EXTRA_RUNS_COUNT': {
            promptEl.textContent = fu.prompt;
            for (const runs of [1, 2, 3, 4, 5, 6] as const) {
                actionsEl.appendChild(
                    createFollowUpButton(
                        runs === 1 ? '1 Run' : `${runs} Runs`,
                        { kind: 'EXTRA_RUNS_COUNT', runs },
                        { actionTag: `extra-runs:${runs}` }
                    )
                );
            }
            actionsEl.appendChild(
                createFollowUpButton('Cancel', { kind: 'CANCEL' }, { variant: 'secondary', actionTag: 'cancel' })
            );
            break;
        }
        case 'CONFIRM_DELIVERY': {
            promptEl.textContent = fu.prompt;
            actionsEl.appendChild(
                createFollowUpButton(
                    `✓ Apply: ${fu.summary}`,
                    { kind: 'CONFIRM_APPLY' },
                    { variant: 'primary', actionTag: 'confirm-apply' }
                )
            );
            actionsEl.appendChild(
                createFollowUpButton('Cancel', { kind: 'CANCEL' }, { variant: 'secondary', actionTag: 'cancel' })
            );
            break;
        }
        case 'CLARIFY_UNMAPPED': {
            promptEl.textContent = fu.prompt;
            actionsEl.appendChild(
                createFollowUpButton('🎤 Try Again', { kind: 'RETRY' }, { variant: 'primary', actionTag: 'retry' })
            );
            actionsEl.appendChild(
                createFollowUpButton('Cancel', { kind: 'CANCEL' }, { variant: 'secondary', actionTag: 'cancel' })
            );
            break;
        }
        case 'NEXT_BATTER': {
            promptEl.textContent = fu.prompt;
            for (const name of fu.candidates) {
                actionsEl.appendChild(
                    createFollowUpButton(name, { kind: 'SELECT_BATTER', name }, { actionTag: `select-batter:${name}` })
                );
            }
            actionsEl.appendChild(
                createFollowUpButton('Cancel', { kind: 'CANCEL' }, { variant: 'secondary', actionTag: 'cancel' })
            );
            break;
        }
        case 'NEXT_BOWLER': {
            if (fu.exhausted) {
                promptEl.textContent = fu.prompt.startsWith('[WARN]') ? fu.prompt : `[WARN] ${fu.prompt}`;
            } else if (fu.relaxed) {
                promptEl.textContent = /\[WARN\]|Clause 12\/13/i.test(fu.prompt)
                    ? fu.prompt
                    : `[WARN] Clause 12/13 relaxed — ${fu.prompt}`;
            } else {
                promptEl.textContent = fu.prompt;
            }
            if (!fu.exhausted) {
                for (const name of fu.candidates) {
                    actionsEl.appendChild(
                        createFollowUpButton(name, { kind: 'SELECT_BOWLER', name }, { actionTag: `select-bowler:${name}` })
                    );
                }
                actionsEl.appendChild(
                    createFollowUpButton('Cancel', { kind: 'CANCEL' }, { variant: 'secondary', actionTag: 'cancel' })
                );
            }
            break;
        }
    }
}

function renderVoiceUI(): void {
    if (typeof document === 'undefined') return;

    const spectator = isSpectatorSession();
    const ctx = extractVoiceMatchContext(gameState);
    const inActivePlay = ctx.phase === 'PLAYING_INNINGS' && !ctx.matchOver;
    const isBowlingBlocked = !ctx.bowler && ctx.bowlingExhausted;
    const supported = isVoiceRecognitionSupported();

    const panelEl = getEl('voice-scoring-panel');
    const pttBtn = getEl<HTMLButtonElement>('voice-ptt-btn');
    const pttLabel = getEl('voice-ptt-label');
    const badgeEl = getEl('voice-status-badge');
    const transcriptEl = getEl('voice-transcript-display');
    const feedbackEl = getEl('voice-feedback-banner');

    getEl('app-container')?.classList[spectator ? 'add' : 'remove']('spectator-locked');

    if (panelEl) {
        if (spectator) {
            blurFocusedDescendant(panelEl);
            panelEl.classList.add('d-none');
            panelEl.setAttribute('aria-hidden', 'true');
        } else {
            panelEl.classList.remove('d-none');
            panelEl.removeAttribute('aria-hidden');
        }
        panelEl.setAttribute('data-voice-status', voiceStatus);
    }

    const meta = STATUS_BADGE_META[voiceStatus];

    if (pttBtn) {
        pttBtn.disabled = spectator || !inActivePlay || !supported || isBowlingBlocked;
        pttBtn.setAttribute('aria-pressed', voiceStatus === 'LISTENING' ? 'true' : 'false');
        if (spectator) {
            pttBtn.setAttribute('aria-hidden', 'true');
        } else {
            pttBtn.removeAttribute('aria-hidden');
        }
        for (const cls of ALL_PTT_CLASSES) {
            pttBtn.classList.remove(cls);
        }
        pttBtn.classList.add(meta.pttClass);
    }

    if (pttLabel) {
        if (voiceStatus === 'LISTENING') {
            pttLabel.textContent = 'Tap to Stop';
        } else if (voiceStatus === 'PROCESSING') {
            pttLabel.textContent = 'Processing...';
        } else if (voiceStatus === 'UNSUPPORTED') {
            pttLabel.textContent = 'Voice Unavailable';
        } else {
            pttLabel.textContent = 'Tap to Speak';
        }
    }

    if (badgeEl) {
        badgeEl.textContent = meta.text;
        for (const cls of ALL_STATE_CLASSES) {
            badgeEl.classList.remove(cls);
        }
        badgeEl.classList.add(meta.stateClass);
    }

    if (transcriptEl) {
        if (voiceStatus === 'UNSUPPORTED') {
            transcriptEl.textContent = UNSUPPORTED_TRANSCRIPT_NOTICE;
        } else if (voiceStatus === 'LISTENING') {
            transcriptEl.textContent = lastTranscript
                ? `"${lastTranscript}"`
                : 'Listening... speak a delivery (e.g. "2 runs", "wide plus 1", "bowled")';
        } else if (lastTranscript) {
            transcriptEl.textContent = `"${lastTranscript}"`;
        } else {
            transcriptEl.textContent = DEFAULT_TRANSCRIPT_HINT;
        }
    }

    if (feedbackEl) {
        if (spectator || !feedbackMessage) {
            feedbackEl.textContent = '';
            feedbackEl.classList.add('d-none');
            feedbackEl.classList.remove('voice-feedback-applied', 'voice-feedback-error');
        } else {
            const isError = voiceStatus === 'ERROR' || feedbackMessage.includes('[ERROR]');
            feedbackEl.classList.remove('d-none', 'voice-feedback-applied', 'voice-feedback-error');
            feedbackEl.classList.add(isError ? 'voice-feedback-error' : 'voice-feedback-applied');
            if (isError) {
                feedbackEl.textContent = feedbackMessage.startsWith('!') ? feedbackMessage : `! ${feedbackMessage}`;
            } else {
                feedbackEl.textContent = feedbackMessage.startsWith('✓') ? feedbackMessage : `✓ ${feedbackMessage}`;
            }
        }
    }

    renderFollowUpCard();
}

function handlePttButtonClick(e?: Event): void {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    toggleVoicePushToTalk();
}

function ensureSyncListeners(): void {
    if (syncListenersBound) return;
    syncListenersBound = true;
    subscribeLiveSession(() => {
        syncVoiceScoringVisibility();
    });
    onUmpireDemoted(() => {
        abortVoiceCapture(true);
        syncVoiceScoringVisibility();
    });
}

function ensureVisibilityListener(): void {
    if (visibilityListenerBound) return;
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    visibilityListenerBound = true;
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && activeRecognition) {
            abortVoiceCapture(false);
        }
    });
}

function applyParsedAction(action: Action, summary: string): VoiceExecutionResult {
    const beforeFp = buildStateFingerprint(gameState);
    dispatch(action);
    const afterFp = buildStateFingerprint(gameState);

    if (afterFp === beforeFp) {
        uiRefreshCallback?.();
        syncVoiceScoringVisibility();
        const postFollowUp = evaluatePostDeliveryFollowUp(gameState);
        setActiveFollowUp(postFollowUp);
        lastAppliedFingerprint = null;
        voiceStatus = 'ERROR';
        feedbackMessage = '[ERROR] Action could not be applied in the current match state.';
        renderVoiceUI();
        return {
            applied: false,
            status: 'ERROR',
            followUp: activeFollowUp,
            message: feedbackMessage
        };
    }

    playDeliveryFeedback(action);

    setActiveFollowUp(null);
    lastAppliedFingerprint = null;
    uiRefreshCallback?.();

    const postFollowUp = evaluatePostDeliveryFollowUp(gameState);
    setActiveFollowUp(postFollowUp);
    feedbackMessage = summary.startsWith('✓') ? summary : `✓ ${summary}`;
    voiceStatus = postFollowUp ? 'FOLLOW_UP' : 'APPLIED';
    lastAppliedFingerprint = postFollowUp ? null : buildStateFingerprint(gameState);
    renderVoiceUI();

    return {
        applied: true,
        status: voiceStatus,
        action,
        followUp: activeFollowUp,
        message: summary
    };
}

function processParseOutcome(outcome: VoiceParseOutcome): VoiceExecutionResult {
    switch (outcome.type) {
        case 'APPLY_ACTION':
            return applyParsedAction(outcome.action, outcome.summary);

        case 'NEEDS_FOLLOW_UP':
            setActiveFollowUp(outcome.followUp);
            lastAppliedFingerprint = null;
            voiceStatus = 'FOLLOW_UP';
            feedbackMessage = '';
            renderVoiceUI();
            return {
                applied: false,
                status: 'FOLLOW_UP',
                followUp: activeFollowUp,
                message: outcome.followUp.prompt
            };

        case 'BLOCKED': {
            lastAppliedFingerprint = null;
            if (outcome.code === 'INVALID_PHASE') {
                setActiveFollowUp(null);
            } else if (outcome.code === 'BOWLING_EXHAUSTED') {
                const postFollowUp = evaluatePostDeliveryFollowUp(gameState);
                if (postFollowUp && postFollowUp.kind === 'NEXT_BOWLER' && postFollowUp.exhausted) {
                    setActiveFollowUp(postFollowUp);
                } else {
                    setActiveFollowUp({
                        kind: 'NEXT_BOWLER',
                        prompt: EXHAUSTED_BOWLING_PROMPT,
                        candidates: [],
                        relaxed: false,
                        exhausted: true,
                        stateFingerprint: buildStateFingerprint(gameState)
                    });
                }
            }
            voiceStatus = 'ERROR';
            feedbackMessage = outcome.reason.startsWith('[ERROR]') ? outcome.reason : `[ERROR] ${outcome.reason}`;
            renderVoiceUI();
            return {
                applied: false,
                status: 'ERROR',
                followUp: activeFollowUp,
                message: outcome.reason
            };
        }

        case 'CANCELLED':
            setActiveFollowUp(null);
            lastAppliedFingerprint = null;
            voiceStatus = isVoiceRecognitionSupported() ? 'IDLE' : 'UNSUPPORTED';
            feedbackMessage = '';
            renderVoiceUI();
            return {
                applied: false,
                status: voiceStatus,
                followUp: null,
                message: 'Cancelled.'
            };
    }
}

export function setVoiceRecognitionFactory(factory: VoiceRecognitionFactory | null): void {
    customRecognitionFactory = factory;
    customFactorySupport = null;
    cachedProbedInstance = null;

    if (voiceStatus === 'UNSUPPORTED' && isVoiceRecognitionSupported()) {
        voiceStatus = activeFollowUp ? 'FOLLOW_UP' : 'IDLE';
    }
}

export function isVoiceRecognitionSupported(): boolean {
    if (customRecognitionFactory) {
        return probeCustomFactorySupport();
    }
    return getNativeRecognitionConstructor() !== null;
}

export function getVoiceControllerState(): VoiceControllerSnapshot {
    const spectator = isSpectatorSession();
    return {
        status: voiceStatus,
        transcript: lastTranscript,
        feedbackMessage,
        followUp: activeFollowUp,
        isSupported: isVoiceRecognitionSupported(),
        isLocked: spectator
    };
}

export function abortVoiceCapture(silent: boolean = false): void {
    captureSessionId++;
    sessionFinalConsumed = false;
    sessionAborted = true;
    lastSessionInterim = '';
    detachActiveRecognition(true);

    const supported = isVoiceRecognitionSupported();
    if (silent) {
        setActiveFollowUp(null);
        lastAppliedFingerprint = null;
        lastTranscript = '';
        feedbackMessage = '';
        voiceStatus = supported ? 'IDLE' : 'UNSUPPORTED';
    } else if (voiceStatus === 'LISTENING' || voiceStatus === 'PROCESSING') {
        voiceStatus = activeFollowUp ? 'FOLLOW_UP' : (supported ? 'IDLE' : 'UNSUPPORTED');
    }

    renderVoiceUI();
}

export function syncVoiceScoringVisibility(): void {
    ensureSyncListeners();

    const spectator = isSpectatorSession();
    const ctx = extractVoiceMatchContext(gameState);
    const inActivePlay = ctx.phase === 'PLAYING_INNINGS' && !ctx.matchOver;
    const isBowlingBlocked = !ctx.bowler && ctx.bowlingExhausted;
    const supported = isVoiceRecognitionSupported();

    if (spectator) {
        abortVoiceCapture(true);
        voiceStatus = 'IDLE';
        lastAppliedFingerprint = null;
        renderVoiceUI();
        return;
    }

    if (voiceStatus === 'APPLIED' && lastAppliedFingerprint !== null && ctx.stateFingerprint !== lastAppliedFingerprint) {
        voiceStatus = supported ? 'IDLE' : 'UNSUPPORTED';
        feedbackMessage = '';
        lastAppliedFingerprint = null;
    }

    if (!inActivePlay) {
        if (activeRecognition || activeFollowUp || voiceStatus === 'LISTENING' || voiceStatus === 'PROCESSING' || voiceStatus === 'FOLLOW_UP') {
            abortVoiceCapture(true);
        }
        setActiveFollowUp(null);
        if (!supported) {
            voiceStatus = 'UNSUPPORTED';
            lastAppliedFingerprint = null;
        } else if (voiceStatus !== 'APPLIED') {
            voiceStatus = 'IDLE';
            lastAppliedFingerprint = null;
        }
        renderVoiceUI();
        return;
    }

    if (activeFollowUp && activeFollowUp.stateFingerprint !== ctx.stateFingerprint) {
        if (isPreDeliveryFollowUp(activeFollowUp)) {
            setActiveFollowUp(null);
            if (voiceStatus === 'FOLLOW_UP') {
                voiceStatus = supported ? 'IDLE' : 'UNSUPPORTED';
                feedbackMessage = '';
            }
        } else {
            const refreshed = evaluatePostDeliveryFollowUp(gameState);
            setActiveFollowUp(refreshed);
            if (refreshed) {
                if (voiceStatus !== 'LISTENING' && voiceStatus !== 'PROCESSING') {
                    voiceStatus = 'FOLLOW_UP';
                }
            } else if (voiceStatus === 'FOLLOW_UP') {
                voiceStatus = supported ? 'IDLE' : 'UNSUPPORTED';
                feedbackMessage = '';
            }
        }
    }

    if (isBowlingBlocked) {
        if (activeRecognition) {
            abortVoiceCapture(false);
        }
        const postFollowUp = evaluatePostDeliveryFollowUp(gameState);
        if (postFollowUp && postFollowUp.kind === 'NEXT_BOWLER' && postFollowUp.exhausted) {
            setActiveFollowUp(postFollowUp);
        } else {
            setActiveFollowUp({
                kind: 'NEXT_BOWLER',
                prompt: EXHAUSTED_BOWLING_PROMPT,
                candidates: [],
                relaxed: false,
                exhausted: true,
                stateFingerprint: ctx.stateFingerprint
            });
        }
        if (voiceStatus !== 'ERROR') {
            voiceStatus = supported ? 'FOLLOW_UP' : 'UNSUPPORTED';
            lastAppliedFingerprint = null;
        }
        renderVoiceUI();
        return;
    }

    if (!supported) {
        if (!activeFollowUp || (activeFollowUp.kind === 'NEXT_BOWLER' && activeFollowUp.exhausted)) {
            voiceStatus = 'UNSUPPORTED';
        }
    } else if (voiceStatus === 'UNSUPPORTED') {
        voiceStatus = activeFollowUp ? 'FOLLOW_UP' : 'IDLE';
    }

    renderVoiceUI();
}

export function initVoiceScoringUI(onRefresh?: () => void): void {
    lastFollowUpRenderKey = null;
    if (onRefresh) {
        uiRefreshCallback = onRefresh;
    }
    ensureSyncListeners();
    ensureVisibilityListener();

    if (typeof document !== 'undefined') {
        const pttBtn = getEl('voice-ptt-btn');
        if (pttBtn && pttBtn !== boundPttButton) {
            boundPttButton = pttBtn;
            pttBtn.addEventListener('click', handlePttButtonClick);
        }
    }

    syncVoiceScoringVisibility();
}

export function toggleVoicePushToTalk(): boolean {
    ensureSyncListeners();
    ensureVisibilityListener();

    if (isSpectatorSession()) {
        abortVoiceCapture(true);
        syncVoiceScoringVisibility();
        return false;
    }

    const ctx = extractVoiceMatchContext(gameState);
    const isBowlingBlocked = !ctx.bowler && ctx.bowlingExhausted;
    if (ctx.phase !== 'PLAYING_INNINGS' || ctx.matchOver || isBowlingBlocked) {
        syncVoiceScoringVisibility();
        return false;
    }

    if (voiceStatus === 'LISTENING' && activeRecognition) {
        voiceStatus = 'PROCESSING';
        lastAppliedFingerprint = null;
        feedbackMessage = '';
        renderVoiceUI();
        try {
            activeRecognition.stop();
        } catch (err: any) {
            console.warn('[VoiceScoring] Error stopping speech recognition:', {
                errorType: err?.name || 'Error',
                message: err?.message || String(err)
            });
            captureSessionId++;
            detachActiveRecognition(false);
            voiceStatus = 'ERROR';
            feedbackMessage = '[ERROR] Unable to finalize voice capture. Tap to retry or use keypad buttons.';
            renderVoiceUI();
        }
        return false;
    }

    if (voiceStatus === 'PROCESSING' && activeRecognition) {
        abortVoiceCapture(false);
        return false;
    }

    if (!isVoiceRecognitionSupported()) {
        syncVoiceScoringVisibility();
        return false;
    }

    const recognition = createRecognitionInstance();
    if (!recognition) {
        syncVoiceScoringVisibility();
        return false;
    }

    const sessionId = ++captureSessionId;
    sessionFinalConsumed = false;
    sessionAborted = false;
    lastSessionInterim = '';
    activeRecognition = recognition;

    recognition.lang = getPreferredEnglishLocale();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;

    recognition.onstart = () => {
        if (sessionId !== captureSessionId) return;
        if (isSpectatorSession()) {
            abortVoiceCapture(true);
            syncVoiceScoringVisibility();
            return;
        }
        voiceStatus = 'LISTENING';
        renderVoiceUI();
    };

    recognition.onresult = (event: SpeechRecognitionResultEventLike) => {
        if (sessionId !== captureSessionId || sessionFinalConsumed) return;
        if (isSpectatorSession()) {
            abortVoiceCapture(true);
            syncVoiceScoringVisibility();
            return;
        }

        const results = event?.results;
        if (!results || typeof results.length !== 'number' || results.length === 0) return;

        const finalSegments: SpeechRecognitionResultLike[] = [];
        const interimParts: string[] = [];

        for (let i = 0; i < results.length; i++) {
            const res = results[i];
            if (!res) continue;
            if (res.isFinal) {
                finalSegments.push(res);
            } else if (res.length > 0 && res[0] && typeof res[0].transcript === 'string') {
                interimParts.push(res[0].transcript);
            }
        }

        if (finalSegments.length > 0) {
            sessionFinalConsumed = true;
            lastSessionInterim = '';
            const alternatives = combineFinalRecognitionSegments(finalSegments);
            voiceStatus = 'PROCESSING';
            detachActiveRecognition(false);
            handleVoiceRecognitionAlternatives(alternatives);
            return;
        }

        const interimText = interimParts.join(' ').trim();
        if (interimText) {
            lastSessionInterim = interimText;
            lastTranscript = interimText;
            renderVoiceUI();
        }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (sessionId !== captureSessionId) return;
        sessionAborted = true;
        lastSessionInterim = '';
        detachActiveRecognition(false);

        const code = String(event?.error || 'unknown');
        if (code === 'aborted') {
            voiceStatus = activeFollowUp ? 'FOLLOW_UP' : (isVoiceRecognitionSupported() ? 'IDLE' : 'UNSUPPORTED');
            feedbackMessage = '';
            renderVoiceUI();
            return;
        }

        if (code === 'no-speech') {
            voiceStatus = 'ERROR';
            feedbackMessage = '[ERROR] No speech detected. Tap the mic and try again.';
            renderVoiceUI();
            return;
        }

        if (code === 'not-allowed' || code === 'service-not-allowed') {
            voiceStatus = 'ERROR';
            feedbackMessage = '[ERROR] Microphone permission denied. Enable mic access or use keypad buttons.';
            renderVoiceUI();
            return;
        }

        if (code === 'audio-capture') {
            voiceStatus = 'ERROR';
            feedbackMessage = '[ERROR] No microphone detected. Use keypad buttons to score.';
            renderVoiceUI();
            return;
        }

        console.warn('[VoiceScoring] Speech recognition error:', {
            error: code,
            message: event?.message || ''
        });
        voiceStatus = 'ERROR';
        feedbackMessage = `[ERROR] Voice recognition error (${code}). Tap to retry or use keypad buttons.`;
        renderVoiceUI();
    };

    recognition.onend = () => {
        if (sessionId !== captureSessionId) return;
        const pendingInterim = !sessionFinalConsumed && !sessionAborted ? lastSessionInterim.trim() : '';
        lastSessionInterim = '';
        detachActiveRecognition(false);

        if (
            pendingInterim &&
            !isSpectatorSession() &&
            (voiceStatus === 'LISTENING' || voiceStatus === 'PROCESSING') &&
            gameState.phase === 'PLAYING_INNINGS' &&
            !gameState.match.matchOver
        ) {
            sessionFinalConsumed = true;
            handleVoiceRecognitionAlternatives([{ transcript: pendingInterim, confidence: 0.4 }]);
            return;
        }

        if (voiceStatus === 'LISTENING' || voiceStatus === 'PROCESSING') {
            voiceStatus = activeFollowUp ? 'FOLLOW_UP' : (isVoiceRecognitionSupported() ? 'IDLE' : 'UNSUPPORTED');
            renderVoiceUI();
        }
    };

    voiceStatus = 'LISTENING';
    lastAppliedFingerprint = null;
    feedbackMessage = '';
    lastTranscript = '';

    try {
        recognition.start();
    } catch (err: any) {
        console.warn('[VoiceScoring] Failed to start speech recognition:', {
            errorType: err?.name || 'Error',
            message: err?.message || String(err)
        });
        captureSessionId++;
        sessionAborted = true;
        lastSessionInterim = '';
        detachActiveRecognition(false);
        voiceStatus = 'ERROR';
        feedbackMessage = `[ERROR] Unable to start voice capture (${err?.name || 'Error'}). Tap to retry or use keypad buttons.`;
        renderVoiceUI();
        return false;
    }

    if (sessionId === captureSessionId && activeRecognition === recognition) {
        haptics.tap();
        renderVoiceUI();
    }
    return true;
}

export function handleVoiceRecognitionAlternatives(alternatives: VoiceAlternative[]): VoiceExecutionResult {
    ensureSyncListeners();

    if (isSpectatorSession()) {
        abortVoiceCapture(true);
        syncVoiceScoringVisibility();
        return {
            applied: false,
            status: 'IDLE',
            followUp: null,
            message: 'Voice scoring is locked in spectator mode.'
        };
    }

    const safeAlternatives = Array.isArray(alternatives) ? alternatives : [];
    lastTranscript = (safeAlternatives[0]?.transcript ?? '').trim();

    const currentFp = buildStateFingerprint(gameState);
    if (activeFollowUp && activeFollowUp.stateFingerprint !== currentFp) {
        setActiveFollowUp(
            isPreDeliveryFollowUp(activeFollowUp)
                ? null
                : evaluatePostDeliveryFollowUp(gameState)
        );
    }

    const outcome = interpretVoiceAlternatives(safeAlternatives, gameState, activeFollowUp);
    return processParseOutcome(outcome);
}

export function handleVoiceFollowUpAction(selection: VoiceFollowUpSelection): VoiceExecutionResult {
    ensureSyncListeners();

    if (isSpectatorSession()) {
        abortVoiceCapture(true);
        syncVoiceScoringVisibility();
        return {
            applied: false,
            status: 'IDLE',
            followUp: null,
            message: 'Voice scoring is locked in spectator mode.'
        };
    }

    stopActiveCaptureIfRunning();
    lastAppliedFingerprint = null;

    if (selection.kind === 'CANCEL') {
        dismissVoiceFollowUp();
        return {
            applied: false,
            status: voiceStatus,
            followUp: null,
            message: 'Cancelled.'
        };
    }

    if (selection.kind === 'RETRY') {
        setActiveFollowUp(null);
        feedbackMessage = '';
        voiceStatus = isVoiceRecognitionSupported() ? 'IDLE' : 'UNSUPPORTED';
        renderVoiceUI();
        const started = toggleVoicePushToTalk();
        return {
            applied: false,
            status: voiceStatus,
            followUp: activeFollowUp,
            message: started ? 'Listening for voice command...' : (feedbackMessage || 'Ready to retry.')
        };
    }

    if (!activeFollowUp) {
        if (voiceStatus === 'LISTENING' || voiceStatus === 'PROCESSING') {
            voiceStatus = isVoiceRecognitionSupported() ? 'IDLE' : 'UNSUPPORTED';
        }
        syncVoiceScoringVisibility();
        return {
            applied: false,
            status: voiceStatus,
            followUp: null,
            message: 'No active voice follow-up.'
        };
    }

    const currentFp = buildStateFingerprint(gameState);
    if (activeFollowUp.stateFingerprint !== currentFp) {
        if (isPreDeliveryFollowUp(activeFollowUp)) {
            setActiveFollowUp(null);
            voiceStatus = isVoiceRecognitionSupported() ? 'IDLE' : 'UNSUPPORTED';
            feedbackMessage = '[ERROR] Match state changed before follow-up was confirmed. Prompt cleared.';
            renderVoiceUI();
            return {
                applied: false,
                status: voiceStatus,
                followUp: null,
                message: feedbackMessage
            };
        }
        const refreshed = evaluatePostDeliveryFollowUp(gameState);
        setActiveFollowUp(refreshed);
        if (!activeFollowUp) {
            voiceStatus = isVoiceRecognitionSupported() ? 'IDLE' : 'UNSUPPORTED';
            feedbackMessage = '';
            renderVoiceUI();
            return {
                applied: false,
                status: voiceStatus,
                followUp: null,
                message: 'Player selection is no longer required.'
            };
        }
    }

    const outcome = resolveVoiceFollowUpSelection(activeFollowUp, selection, gameState);
    return processParseOutcome(outcome);
}

export function dismissVoiceFollowUp(): void {
    stopActiveCaptureIfRunning();
    setActiveFollowUp(null);
    lastAppliedFingerprint = null;
    if (
        voiceStatus === 'FOLLOW_UP' ||
        voiceStatus === 'ERROR' ||
        voiceStatus === 'LISTENING' ||
        voiceStatus === 'PROCESSING'
    ) {
        voiceStatus = isVoiceRecognitionSupported() ? 'IDLE' : 'UNSUPPORTED';
        feedbackMessage = '';
    }
    renderVoiceUI();
}
