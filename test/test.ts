// test.ts (Runner)

// Mock DOM with state retention
const elements: Record<string, any> = {};
(global as any).elements = elements;

function createClassListMock(elem: any): any {
    return {
        add: function(...classes: string[]) { classes.forEach(c => elem.classes.add(c)); },
        remove: function(...classes: string[]) { classes.forEach(c => elem.classes.delete(c)); },
        contains: function(c: string) { return elem.classes.has(c); },
        toggle: function(c: string, force?: boolean) {
            if (force === true) {
                elem.classes.add(c);
                return true;
            }
            if (force === false) {
                elem.classes.delete(c);
                return false;
            }
            if (elem.classes.has(c)) {
                elem.classes.delete(c);
                return false;
            }
            elem.classes.add(c);
            return true;
        }
    };
}

function matchesSimpleSelector(el: any, selector: string): boolean {
    if (!el || !selector) return false;
    return selector.split(',').some(rawPart => {
        const part = rawPart.trim();
        if (!part) return false;
        if (part.startsWith('.')) {
            return Boolean(el.classes && el.classes.has(part.slice(1)));
        }
        if (part.startsWith('#')) {
            return el.id === part.slice(1);
        }
        if (/^[a-zA-Z0-9_-]+$/.test(part)) {
            return String(el.tagName || '').toUpperCase() === part.toUpperCase();
        }
        return false;
    });
}

function collectMatchingDescendants(root: any, selector: string, out: any[] = []): any[] {
    const kids: any[] = Array.isArray(root?.appendedChildren) ? root.appendedChildren : [];
    for (const child of kids) {
        if (matchesSimpleSelector(child, selector)) {
            out.push(child);
        }
        collectMatchingDescendants(child, selector, out);
    }
    return out;
}

function createMockElement(id?: string, tagName?: string): any {
    const attributes: Record<string, string> = {};
    const listeners: Record<string, Array<(ev: any) => void>> = {};
    const elem: any = {
        id: id || '',
        tagName: (tagName || 'DIV').toUpperCase(),
        value: '',
        textContent: '',
        checked: false,
        disabled: false,
        _innerHTML: '',
        get innerHTML() { return this._innerHTML; },
        set innerHTML(val: string) {
            this._innerHTML = val;
            if (val === '') {
                this.appendedChildren = [];
                this.children = [];
            }
        },
        classes: new Set<string>(),
        get className() { return Array.from(this.classes).join(' '); },
        set className(val: string) {
            this.classes.clear();
            String(val || '').split(/\s+/).filter(Boolean).forEach((c: string) => this.classes.add(c));
        },
        appendedChildren: [] as any[],
        children: [] as any[],
        dataset: {},
        style: {},
        isConnected: true,
        appendChild: function(child: any) {
            this.appendedChildren.push(child);
            this.children.push(child);
            if (child && typeof child === 'object' && child !== this) {
                child.parentElement = this;
            }
            return child;
        },
        replaceChildren: function(...nodes: any[]) {
            this.appendedChildren = [];
            this.children = [];
            nodes.forEach(n => this.appendChild(n));
        },
        remove: function() {},
        setAttribute: function(k: string, v: string) {
            attributes[k] = v;
        },
        getAttribute: function(k: string) {
            return attributes[k] !== undefined ? attributes[k] : null;
        },
        removeAttribute: function(k: string) {
            delete attributes[k];
        },
        contains: function(target: any) {
            return this.appendedChildren.includes(target) || this.children.includes(target) || this === target;
        },
        closest: function(selector: string) {
            let curr: any = this;
            while (curr && typeof curr === 'object') {
                if (matchesSimpleSelector(curr, selector)) return curr;
                curr = curr.parentElement;
            }
            return null;
        },
        focus: function() {},
        blur: function() {},
        addEventListener: function(type: string, fn: (ev: any) => void) {
            if (typeof fn !== 'function') return;
            if (!listeners[type]) listeners[type] = [];
            if (!listeners[type].includes(fn)) listeners[type].push(fn);
        },
        removeEventListener: function(type: string, fn: (ev: any) => void) {
            if (!listeners[type]) return;
            listeners[type] = listeners[type].filter(cb => cb !== fn);
        },
        dispatchEvent: function(event: any) {
            const ev = event && typeof event === 'object' ? event : { type: String(event) };
            if (!ev.target) ev.target = this;
            ev.currentTarget = this;
            if (typeof ev.preventDefault !== 'function') ev.preventDefault = () => {};
            if (typeof ev.stopPropagation !== 'function') {
                ev._stopped = false;
                ev.stopPropagation = () => { ev._stopped = true; };
            }
            const cbs = listeners[ev.type] ? [...listeners[ev.type]] : [];
            for (const cb of cbs) {
                cb.call(this, ev);
            }
            if (!ev._stopped && ev.bubbles && this.parentElement && typeof this.parentElement.dispatchEvent === 'function') {
                this.parentElement.dispatchEvent(ev);
            }
            return true;
        },
        click: function() {
            if (this.disabled) return;
            this.dispatchEvent({ type: 'click', bubbles: true });
        },
        querySelector: function(selector: string) {
            const found = collectMatchingDescendants(this, selector);
            return found.length > 0 ? found[0] : createMockElement();
        },
        querySelectorAll: function(selector: string) {
            if (selector === '.roster-item') return this.children;
            return collectMatchingDescendants(this, selector);
        },
        parentElement: {
            classList: {
                add: () => {},
                remove: () => {},
                contains: () => false
            }
        }
    };
    elem.classList = createClassListMock(elem);
    return elem;
}

(global as any).document = {
    createElement: function(tagName: string) {
        return createMockElement(undefined, tagName);
    },
    getElementById: function(id: string) {
        if (!elements[id]) {
            elements[id] = createMockElement(id);
        }
        return elements[id];
    },

    querySelector: function(selector: string) {
        if (selector === '.flip-container') {
             if (!elements['flip-container']) {
                 elements['flip-container'] = createMockElement('flip-container');
             }
             return elements['flip-container'];
        }
        return createMockElement();
    },
    querySelectorAll: function(selector: string) {
        if (selector === '.modal.show' || selector.includes('.modal.show')) {
            const result: any[] = [];
            for (const id in elements) {
                if (elements[id].classes && elements[id].classes.has('modal') && elements[id].classes.has('show')) {
                    result.push(elements[id]);
                }
            }
            return result;
        }
        if (selector === '.modal-backdrop' || selector.includes('.modal-backdrop')) {
            const result: any[] = [];
            for (const id in elements) {
                if (elements[id].classes && elements[id].classes.has('modal-backdrop')) {
                    result.push(elements[id]);
                }
            }
            return result;
        }
        return [];
    },
    documentElement: {
        setAttribute: () => {},
        getAttribute: () => 'light',
        style: {} as Record<string, string>,
        classes: new Set<string>(),
        classList: {
            add: function(c: string) { (global as any).document.documentElement.classes.add(c); },
            remove: function(c: string) { (global as any).document.documentElement.classes.delete(c); },
            contains: function(c: string) { return (global as any).document.documentElement.classes.has(c); }
        }
    },
    body: {
        style: {} as Record<string, string>,
        classList: {
            add: function(c: string) { (global as any).document.body.classes.add(c); },
            remove: function(c: string) { (global as any).document.body.classes.delete(c); },
            contains: function(c: string) { return (global as any).document.body.classes.has(c); }
        },
        classes: new Set<string>(),
        appendChild: function(c: any) {
            if (c && c.classes && c.classes.has('modal-backdrop')) {
                const id = 'backdrop_' + Math.random();
                c.id = id;
                elements[id] = c;
            }
        },
        contains: function(t: any) { return true; }
    }
};

(global as any).window = {
    location: { search: '', pathname: '', origin: '' },
    history: { replaceState: () => {}, pushState: () => {} },
    addEventListener: () => {},
    __TEST_ENV__: true
};

const localStorageStore: Record<string, string> = {};
const mockLocalStorage = {
    getItem: (key: string) => localStorageStore[key] !== undefined ? localStorageStore[key] : null,
    setItem: (key: string, val: string) => { localStorageStore[key] = String(val); },
    removeItem: (key: string) => { delete localStorageStore[key]; },
    clear: () => { Object.keys(localStorageStore).forEach(k => delete localStorageStore[k]); }
};
Object.defineProperty(globalThis, 'localStorage', {
    get: () => mockLocalStorage,
    configurable: true
});
(global as any).window.localStorage = mockLocalStorage;

Object.defineProperty(global, 'navigator', {
    value: {
        clipboard: { writeText: () => Promise.resolve() },
        serviceWorker: { register: () => Promise.resolve() }
    },
    configurable: true,
    writable: true
});

(global as any).alert = () => {};

// Load ES modules dynamically and set up globals
async function loadModulesAndRun() {
    const stateMod = await import('../src/state.js');
    const storageMod = await import('../src/storage.js');
    const uiMod = await import('../src/ui.js');
    const feedbackMod = await import('../src/feedback.js');

    // Make gameState global
    (global as any).gameState = stateMod.gameState;
    (global as any).setGameState = stateMod.setGameState;
    (global as any).updateUI = uiMod.updateUI;

    // Bind functions to global scope for tests
    (global as any).addRuns = uiMod.addRuns;
    (global as any).addLegBye = uiMod.addLegBye;
    (global as any).addWicket = uiMod.addWicket;
    (global as any).finalizeDelivery = uiMod.finalizeDelivery;
    (global as any).endInnings = () => {
        stateMod.dispatch({ type: 'FORCE_END_INNINGS' });
        stateMod.dispatch({ type: 'START_NEXT_INNINGS' });
    };

    (global as any).loadFromLocalStorage = () => {
        try {
            const loaded = storageMod.loadState();
            if (loaded) {
                stateMod.setGameState(loaded);
            }
        } catch (e: any) {
            (global as any).alert(e.message);
        }
    };
    (global as any).saveToLocalStorage = () => storageMod.saveState(stateMod.gameState);
    (global as any).minifyState = storageMod.minifyState;
    (global as any).unminifyState = storageMod.unminifyState;
    (global as any).healInningsOvers = storageMod.healInningsOvers;
    (global as any).generatePermalink = storageMod.generatePermalink;
    (global as any).lzCompressToEncodedURIComponent = storageMod.lzCompressToEncodedURIComponent;
    (global as any).lzDecompressFromEncodedURIComponent = storageMod.lzDecompressFromEncodedURIComponent;
    (global as any).archiveCompletedMatch = storageMod.archiveCompletedMatch;
    (global as any).getCompletedMatches = storageMod.getCompletedMatches;
    (global as any).clearState = storageMod.clearState;

    (global as any).resetMatch = uiMod.resetMatch;
    (global as any).startMatch = uiMod.startMatch;
    (global as any).startNextInnings = uiMod.startNextInnings;
    (global as any).handleNewMatchClick = uiMod.handleNewMatchClick;
    (global as any).executeNewMatch = uiMod.executeNewMatch;
    (global as any).isSpectator = uiMod.isSpectator;
    (global as any).generateSummaryView = uiMod.generateSummaryView;
    (global as any).parseBallLog = uiMod.parseBallLog;
    (global as any).toggleScreenshotMode = uiMod.toggleScreenshotMode;
    (global as any).triggerExtraRunsModal = uiMod.triggerExtraRunsModal;
    (global as any).triggerRunOutModal = uiMod.triggerRunOutModal;
    (global as any).processRunOut = uiMod.processRunOut;
    (global as any).updateUI = uiMod.updateUI;
    (global as any).handleBatsmanChange = uiMod.handleBatsmanChange;
    (global as any).handleBowlerChange = uiMod.handleBowlerChange;
    (global as any).generateTextSummary = uiMod.generateTextSummary;
    (global as any).executeEndInnings = uiMod.executeEndInnings;
    (global as any).executeStartMatch = uiMod.executeStartMatch;
    (global as any).openBulkImportModal = uiMod.openBulkImportModal;
    (global as any).handleBulkImport = uiMod.handleBulkImport;
    (global as any).renderRosters = uiMod.renderRosters;
    (global as any).dispatch = stateMod.dispatch;

    const modalMod = await import('../src/modal.js');
    (global as any).openModal = modalMod.openModal;
    (global as any).closeModal = modalMod.closeModal;
    (global as any).cleanupModalScrollLock = modalMod.cleanupModalScrollLock;

    // Feedback & Bug Reporting globals
    (global as any).generateBugReportMarkdown = feedbackMod.generateBugReportMarkdown;
    (global as any).recordRuntimeError = feedbackMod.recordRuntimeError;
    (global as any).getRuntimeErrors = feedbackMod.getRuntimeErrors;
    (global as any).clearRuntimeErrors = feedbackMod.clearRuntimeErrors;
    (global as any).getGitHubIssueUrl = feedbackMod.getGitHubIssueUrl;
    (global as any).copyBugReportToClipboard = feedbackMod.copyBugReportToClipboard;
    (global as any).updateFeedbackPreview = uiMod.updateFeedbackPreview;
    (global as any).handleCopyFeedbackReport = uiMod.handleCopyFeedbackReport;
    (global as any).handleOpenGithubIssue = uiMod.handleOpenGithubIssue;

    // Live Streaming & 1-Year Sync globals
    const syncMod = await import('../src/sync.js');
    (global as any).startLiveSession = syncMod.startLiveSession;
    (global as any).resumeUmpireSession = syncMod.resumeUmpireSession;
    (global as any).stopLiveSync = syncMod.stopLiveSync;
    (global as any).joinSpectatorSession = syncMod.joinSpectatorSession;
    (global as any).onUmpireDemoted = syncMod.onUmpireDemoted;
    (global as any).demoteUmpireToSpectator = syncMod.demoteUmpireToSpectator;
    (global as any).checkUmpireTakeover = syncMod.checkUmpireTakeover;
    (global as any).startUmpirePolling = syncMod.startUmpirePolling;
    (global as any).getLiveSession = syncMod.getLiveSession;
    (global as any).updateLiveSession = syncMod.updateLiveSession;
    (global as any).createLiveMatchPacket = syncMod.createLiveMatchPacket;
    (global as any).setLiveStorageProvider = syncMod.setLiveStorageProvider;
    (global as any).getLiveStorageProvider = syncMod.getLiveStorageProvider;
    (global as any).MemoryStorageProvider = syncMod.MemoryStorageProvider;
    (global as any).CloudflareKVStorageProvider = syncMod.CloudflareKVStorageProvider;
    (global as any).GoogleSheetsStorageProvider = syncMod.GoogleSheetsStorageProvider;
    (global as any).RestKVStorageProvider = syncMod.RestKVStorageProvider;
    (global as any).generateMatchId = syncMod.generateMatchId;
    (global as any).generateWriteKey = syncMod.generateWriteKey;
    (global as any).hashWriteKey = syncMod.hashWriteKey;
    (global as any).getSpectatorUrl = syncMod.getSpectatorUrl;
    (global as any).getUmpireUrl = syncMod.getUmpireUrl;
    (global as any).parseLiveUrlParams = syncMod.parseLiveUrlParams;
    (global as any).initLiveProviderFromUrlOrStorage = syncMod.initLiveProviderFromUrlOrStorage;
    (global as any).syncStateIfLive = syncMod.syncStateIfLive;
    (global as any).ONE_YEAR_SECONDS = syncMod.ONE_YEAR_SECONDS;
    (global as any).ONE_YEAR_MS = syncMod.ONE_YEAR_MS;
    (global as any).DEFAULT_TTL_SECONDS = syncMod.DEFAULT_TTL_SECONDS;
    (global as any).DEFAULT_TTL_MS = syncMod.DEFAULT_TTL_MS;
    (global as any).FOUR_WEEKS_SECONDS = syncMod.FOUR_WEEKS_SECONDS;
    (global as any).FOUR_WEEKS_MS = syncMod.FOUR_WEEKS_MS;
    (global as any).ACTIVE_POLL_INTERVAL_MS = syncMod.ACTIVE_POLL_INTERVAL_MS;
    (global as any).BACKGROUND_POLL_INTERVAL_MS = syncMod.BACKGROUND_POLL_INTERVAL_MS;
    (global as any).DEBOUNCE_SYNC_MS = syncMod.DEBOUNCE_SYNC_MS;

    (global as any).triggerLiveModal = uiMod.triggerLiveModal;
    (global as any).handleStartLiveStream = uiMod.handleStartLiveStream;
    (global as any).handleStopLiveStream = uiMod.handleStopLiveStream;
    (global as any).handleCopySpectatorUrl = uiMod.handleCopySpectatorUrl;
    (global as any).handleCopyUmpireUrl = uiMod.handleCopyUmpireUrl;
    (global as any).handleSpectatorManualRefresh = uiMod.handleSpectatorManualRefresh;
    (global as any).updateLiveIndicators = uiMod.updateLiveIndicators;

    // Version & Release Management globals
    const versionMod = await import('../src/version.js');
    (global as any).APP_VERSION = versionMod.APP_VERSION;
    (global as any).APP_RELEASE_DATE = versionMod.APP_RELEASE_DATE;
    (global as any).APP_RELEASE_TIMESTAMP = versionMod.APP_RELEASE_TIMESTAMP;
    (global as any).RELEASE_HISTORY = versionMod.RELEASE_HISTORY;
    (global as any).parseSemanticVersion = versionMod.parseSemanticVersion;
    (global as any).formatSemanticVersion = versionMod.formatSemanticVersion;
    (global as any).getNextSemanticVersion = versionMod.getNextSemanticVersion;
    (global as any).categorizeCommitMessage = versionMod.categorizeCommitMessage;
    (global as any).getLatestRelease = versionMod.getLatestRelease;
    (global as any).getAllReleases = versionMod.getAllReleases;

    const releaseNotesMod = await import('../src/release_notes.js');
    (global as any).renderReleaseNotesHTML = releaseNotesMod.renderReleaseNotesHTML;
    (global as any).openReleaseNotesModal = releaseNotesMod.openReleaseNotesModal;
    (global as any).initReleaseNotesModal = releaseNotesMod.initReleaseNotesModal;

    // Umpire God Mode & synthetic over-log reconciliation globals
    const reducerMod: any = await import('../src/reducer.js');
    const rulesMod: any = await import('../src/rules.js');
    (global as any).buildGodModeDraftFromState = reducerMod.buildGodModeDraftFromState;
    (global as any).validateGodModePayload = reducerMod.validateGodModePayload;
    (global as any).parseSyntheticDeliveryToken = rulesMod.parseSyntheticDeliveryToken;

    const godModeMod = await import('../src/god_mode.js');
    (global as any).initGodModeUI = godModeMod.initGodModeUI;
    (global as any).openGodModeModal = godModeMod.openGodModeModal;
    (global as any).applyGodModeModal = godModeMod.applyGodModeModal;
    (global as any).swapGodModeStrike = godModeMod.swapGodModeStrike;
    (global as any).handleGodModeBowlerInput = godModeMod.handleGodModeBowlerInput;
    (global as any).handleGodModeBatterInput = godModeMod.handleGodModeBatterInput;
    (global as any).handleGodModeInningsChange = godModeMod.handleGodModeInningsChange;
    (global as any).handleGodModePhaseOrInningsChange = godModeMod.handleGodModePhaseOrInningsChange;
    (global as any).syncGodModeVisibility = godModeMod.syncGodModeVisibility;
    godModeMod.initGodModeUI(() => {
        uiMod.renderRosters();
        uiMod.updateUI();
    });

    const voiceControllerMod = await import('../src/voice_controller.js');
    voiceControllerMod.initVoiceScoringUI(() => {
        uiMod.updateUI();
    });

    // Run tests - dynamic import for ESM compatibility
    await import('./test_cases.js');
}

loadModulesAndRun().catch(err => {
    console.error("Failed to run test suite:", err);
    process.exit(1);
});
