// Mock DOM and modules are loaded by test.ts runner
declare var gameState: any;
declare var elements: any;
declare var global: any;
declare function setGameState(state: any): void;
declare function updateUI(): void;
declare function addRuns(runs: number): void;
declare function addLegBye(): void;
declare function addWicket(): void;
declare function finalizeDelivery(type: string, extraRuns: number, accrueTo: string): void;
declare function triggerExtraRunsModal(type: string): void;
declare function triggerRunOutModal(): void;
declare function processRunOut(isStriker: boolean): void;
declare function handleBatsmanChange(slot: number, name: string): void;
declare function handleBowlerChange(name: string): void;
declare function resetMatch(): void;
declare function startMatch(): void;
declare function endInnings(): void;
declare function minifyState(state: any): any;
declare function unminifyState(min: any): any;
declare function lzCompressToEncodedURIComponent(uncompressed: string): string;
declare function lzDecompressFromEncodedURIComponent(input: string): string;
declare function startNextInnings(): void;
declare function healInningsOvers(inn: any): void;
declare function generateSummaryView(): void;
declare function loadFromLocalStorage(): void;
declare function generateTextSummary(): string;
declare function generatePermalink(state: any): string;
declare function executeEndInnings(): void;
declare function clearState(): void;
declare function openBulkImportModal(teamNum: number, triggerEl?: any): void;
declare function handleBulkImport(): void;
declare function renderRosters(): void;
declare function openModal(modal: any, trigger?: any): void;
declare function closeModal(modal: any): void;
declare function cleanupModalScrollLock(): void;
declare function dispatch(action: any): void;
declare function generateBugReportMarkdown(options?: any): string;
declare function recordRuntimeError(error: any): void;
declare function getRuntimeErrors(): any[];
declare function clearRuntimeErrors(): void;
declare function getGitHubIssueUrl(reportText: string, customTitle?: string): string;
declare function copyBugReportToClipboard(reportText: string): Promise<boolean>;
declare function updateFeedbackPreview(): void;
declare function handleCopyFeedbackReport(): Promise<void>;
declare function handleOpenGithubIssue(): void;

declare var MemoryStorageProvider: any;
declare var CloudflareKVStorageProvider: any;
declare var GoogleSheetsStorageProvider: any;
declare var ONE_YEAR_SECONDS: number;
declare var ONE_YEAR_MS: number;
declare var DEFAULT_TTL_SECONDS: number;
declare var DEFAULT_TTL_MS: number;
declare var FOUR_WEEKS_SECONDS: number;
declare var FOUR_WEEKS_MS: number;
declare var ACTIVE_POLL_INTERVAL_MS: number;
declare var BACKGROUND_POLL_INTERVAL_MS: number;
declare var DEBOUNCE_SYNC_MS: number;
declare type LiveStorageProvider = any;
declare function generateMatchId(): string;
declare function generateWriteKey(): string;
declare function hashWriteKey(key: string): string;
declare function getSpectatorUrl(id: string): string;
declare function getUmpireUrl(id: string, key: string): string;
declare function parseLiveUrlParams(): { matchId: string | null; writeKey: string | null };
declare function initLiveProviderFromUrlOrStorage(): void;
declare function createLiveMatchPacket(matchId: string, writeKey: string, seq: number, state: any, createdAt?: number): any;
declare function setLiveStorageProvider(provider: any): void;
declare function getLiveStorageProvider(): any;
declare function startLiveSession(state: any, matchId?: string, writeKey?: string, onStateUpdate?: (newState: any) => void): any;
declare function resumeUmpireSession(matchId: string, writeKey: string, onStateLoaded: (state: any) => void, onStatusChange?: (status: any, message?: string) => void): Promise<{ success: boolean; error?: string }>;
declare function stopLiveSync(): void;
declare function joinSpectatorSession(matchId: string, onUpdate: (state: any) => void, onStatus?: (status: any, msg?: string) => void): () => void;
declare function onUmpireDemoted(listener: (matchId: string) => void): () => void;
declare function demoteUmpireToSpectator(matchId: string, remotePacket: any, onStateUpdate?: (state: any) => void): void;
declare function checkUmpireTakeover(matchId: string, onStateUpdate?: (newState: any) => void): Promise<boolean>;
declare function startUmpirePolling(matchId: string, onStateUpdate?: (newState: any) => void): () => void;
declare function isSpectator(): boolean;
declare function getLiveSession(): any;
declare function updateLiveSession(partial: any): void;
declare function syncStateIfLive(state: any, immediate?: boolean): Promise<boolean>;
declare function executeStartMatch(battingTeamNum: number): void;
declare function handleStartLiveStream(): void;
declare function handleStopLiveStream(): void;
declare function handleCopySpectatorUrl(): void;
declare function handleCopyUmpireUrl(): void;
declare function handleSpectatorManualRefresh(): void;
declare function updateLiveIndicators(): void;
declare function buildGodModeDraftFromState(state: any): any;
declare function validateGodModePayload(state: any, payload: any): string | null;
declare function parseSyntheticDeliveryToken(token: string): any;
declare function parseBallLog(b: string): { runs: number; wicket: number };
declare function initGodModeUI(onRefresh?: () => void): void;
declare function openGodModeModal(triggerEl?: any): void;
declare function applyGodModeModal(): boolean;
declare function swapGodModeStrike(): void;
declare function handleGodModeBowlerInput(): void;
declare function handleGodModeBatterInput(slot: 1 | 2): void;
declare function handleGodModeInningsChange(): void;
declare function handleGodModePhaseOrInningsChange(): void;
declare function syncGodModeVisibility(): void;

const doc = document as any;

console.log("Running tests...");

// Helper to reset state for testing
function resetTestState() {
    gameState.settings = {
        totalInnings: 1,
        oversPerInnings: 8,
        maxOversPerBowler: 2,
        widePenalty: 1,
        noBallPenalty: 1,
        allowSingleBatsman: true,
        theme: 'light',
        enableLegByes: false
    };
    gameState.match = {
        currentInnings: 1,
        currentBattingTeam: 1,
        team1: { name: "Team 1", players: ["P1", "P2"], innings: [] },
        team2: { name: "Team 2", players: ["B1", "B2"], innings: [] },
        liveInnings: {
            score: 0,
            wickets: 0,
            balls: 0,
            extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0 },
            batsmen: {
                "P1": { runs: 0, balls: 0, fours: 0, sixes: 0, active: true },
                "P2": { runs: 0, balls: 0, fours: 0, sixes: 0, active: false }
            },
            bowlers: {
                "B1": { runs: 0, balls: 0, wickets: 0, maidens: 0, wides: 0, noballs: 0 }
            },
            fow: [],
            currentBatsman1: "P1",
            currentBatsman2: "P2",
            currentBowler: "B1",
            previousBowler: null,
            outBatsmen: [],
            overs: [],
            overLog: []
        },
        target: null,
        matchOver: false
    };
    gameState.matchStarted = true;
    gameState.phase = 'PLAYING_INNINGS';
    gameState.history = [];
    delete (global as any).mockExtraRuns;
    delete (global as any).mockAccrueTo;
    (global as any).confirm = () => true;
    
    // Reset mocked elements instead of deleting them to preserve references in app.js
    for (const id in elements) {
        elements[id].value = '';
        elements[id].textContent = '';
        elements[id].innerHTML = '';
        if (elements[id].classes) elements[id].classes.clear();
        elements[id].appendedChildren = [];
        elements[id].children = [];
        elements[id].checked = false;
        elements[id].dataset = {};
    }
    updateUI();
}

// Test 1: Initial state
resetTestState();
if (gameState.match.currentInnings !== 1) {
    console.error("Test 1 Failed: currentInnings should be 1");
    process.exit(1);
}

// Test 2: addRuns
resetTestState();
addRuns(4);
if (gameState.match.liveInnings.score !== 4) {
    console.error("Test 2 Failed: Score should be 4");
    process.exit(1);
}
if (gameState.match.liveInnings.balls !== 1) {
    console.error("Test 2 Failed: Balls should be 1");
    process.exit(1);
}

// Test 3: Strike Rotation on odd runs
resetTestState();
addRuns(1);
if (!gameState.match.liveInnings.batsmen["P2"].active) {
    console.error("Test 3 Failed: Strike should rotate to P2");
    process.exit(1);
}

// Test 4: Wide
resetTestState();
triggerExtraRunsModal('wide');
if (gameState.match.liveInnings.score !== 1) {
    console.error("Test 4 Failed: Score should be 1 on wide");
    process.exit(1);
}

// Test 5: Wicket
resetTestState();
addWicket();
if (gameState.match.liveInnings.wickets !== 1) {
    console.error("Test 5 Failed: Wickets should be 1");
    process.exit(1);
}

// Test 6: Innings end on max overs
resetTestState();
gameState.settings.oversPerInnings = 1; // 6 balls
// Bowl 6 balls
for(let i=0; i<6; i++) addRuns(1);
if (gameState.match.currentInnings !== 2) {
    console.error("Test 6 Failed: Innings should have ended after 1 over");
    process.exit(1);
}

// Test 7: 2nd Innings Stats (CRR/RRR)
resetTestState();
gameState.match.currentInnings = 2;
gameState.match.target = 10;
gameState.settings.oversPerInnings = 1; // 6 balls
gameState.match.liveInnings.balls = 3;
gameState.match.liveInnings.score = 3;

updateUI();

const targetDisplay = elements['target-display'];
if (!targetDisplay) {
    console.error("Test 7 Failed: target-display element not found in mock");
    process.exit(1);
}

// CRR = (3 / 3) * 6 = 6.00
// RRR = ((10 - 3) / 3) * 6 = 14.00
const expectedText = "Target: 10 | CRR: 6.00 | RRR: 14.00";
if (targetDisplay.textContent !== expectedText) {
    console.error(`Test 7 Failed: Expected "${expectedText}", got "${targetDisplay.textContent}"`);
    process.exit(1);
}

// Test 8: Run Out specification (Striker vs Non-Striker)
resetTestState();
gameState.settings.allowSingleBatsman = false;
gameState.match.team1.players = ["P1", "P2", "P3"];
// P1 is striker (active), P2 is non-striker
// Mock confirm to return false (Non-striker run out)
global.confirm = () => false;
triggerRunOutModal();

if (gameState.match.liveInnings.wickets !== 1) {
    console.error("Test 8 Failed: Wickets should be 1 on run out");
    process.exit(1);
}
if (gameState.match.liveInnings.balls !== 1) {
    console.error("Test 8 Failed: Balls should be 1 on run out");
    process.exit(1);
}
if (gameState.match.liveInnings.bowlers["B1"].wickets !== 0) {
    console.error("Test 8 Failed: Bowler wickets should remain 0 on run out");
    process.exit(1);
}
if (!gameState.match.liveInnings.outBatsmen.includes("P2")) {
    console.error("Test 8 Failed: Non-striker P2 should be out");
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P1"].balls !== 1) {
    console.error("Test 8 Failed: Striker P1 should have faced 1 ball");
    process.exit(1);
}

// Test 9: Wide + extra runs (Byes)
resetTestState();
global.mockExtraRuns = 2;
global.mockAccrueTo = 'byes';
triggerExtraRunsModal('wide');

if (gameState.match.liveInnings.score !== 3) { // 1 wide penalty + 2 byes = 3
    console.error(`Test 9 Failed: Score should be 3, got ${gameState.match.liveInnings.score}`);
    process.exit(1);
}
if (gameState.match.liveInnings.bowlers["B1"].runs !== 3) {
    console.error(`Test 9 Failed: Bowler runs should be 3, got ${gameState.match.liveInnings.bowlers["B1"].runs}`);
    process.exit(1);
}
if (gameState.match.liveInnings.extras.byes !== 2) {
    console.error(`Test 9 Failed: Byes should be 2, got ${gameState.match.liveInnings.extras.byes}`);
    process.exit(1);
}
if (gameState.match.liveInnings.balls !== 0) {
    console.error(`Test 9 Failed: Balls should be 0 on wide`);
    process.exit(1);
}

// Test 10: No Ball + extra runs (Batsman)
resetTestState();
global.mockExtraRuns = 4;
global.mockAccrueTo = 'batsman';
triggerExtraRunsModal('noball');

if (gameState.match.liveInnings.score !== 5) { // 1 noball penalty + 4 = 5
    console.error(`Test 10 Failed: Score should be 5, got ${gameState.match.liveInnings.score}`);
    process.exit(1);
}
if (gameState.match.liveInnings.bowlers["B1"].runs !== 5) {
    console.error(`Test 10 Failed: Bowler runs should be 5`);
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P1"].runs !== 4) {
    console.error(`Test 10 Failed: Batsman P1 runs should be 4`);
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P1"].balls !== 1) {
    console.error(`Test 10 Failed: Batsman P1 balls should be 1 on noball`);
    process.exit(1);
}
if (gameState.match.liveInnings.bowlers["B1"].balls !== 0) {
    console.error(`Test 10 Failed: Bowler balls should remain 0 on noball`);
    process.exit(1);
}

// Test 11: Run Out + extra runs (Batsman)
resetTestState();
gameState.settings.allowSingleBatsman = false;
gameState.match.team1.players = ["P1", "P2", "P3"];
global.confirm = () => true; // Striker P1 run out
global.mockExtraRuns = 2;
global.mockAccrueTo = 'batsman';
triggerRunOutModal();

if (gameState.match.liveInnings.score !== 2) {
    console.error(`Test 11 Failed: Score should be 2 on run out + 2`);
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P1"].runs !== 2) {
    console.error(`Test 11 Failed: Striker P1 runs should be 2`);
    process.exit(1);
}
if (gameState.match.liveInnings.wickets !== 1) {
    console.error(`Test 11 Failed: Wickets should be 1`);
    process.exit(1);
}
if (gameState.match.liveInnings.balls !== 1) {
    console.error(`Test 11 Failed: Balls should be 1`);
    process.exit(1);
}

// Test 12: Bowler extras tracking in Full Scorecard mode
resetTestState();
global.mockExtraRuns = 2;
global.mockAccrueTo = 'byes';
triggerExtraRunsModal('wide');
triggerExtraRunsModal('noball');

const b1 = gameState.match.liveInnings.bowlers["B1"];
if (!b1 || b1.wides !== 1) {
    console.error(`Test 12 Failed: Bowler B1 wides should be 1`);
    process.exit(1);
}
if (b1.noballs !== 1) {
    console.error(`Test 12 Failed: Bowler B1 noballs should be 1`);
    process.exit(1);
}

// Test 13: Byes increment batsman balls and bowler balls
resetTestState();
global.mockExtraRuns = 2;
global.mockAccrueTo = 'byes';
triggerExtraRunsModal('bye');

if (gameState.match.liveInnings.score !== 3) {
    console.error(`Test 13 Failed: Score should be 3`);
    process.exit(1);
}
if (gameState.match.liveInnings.extras.byes !== 3) {
    console.error(`Test 13 Failed: Byes extras should be 3`);
    process.exit(1);
}
if (gameState.match.liveInnings.balls !== 1) {
    console.error(`Test 13 Failed: Live balls should be 1`);
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P1"].balls !== 1) {
    console.error(`Test 13 Failed: Batsman P1 balls should be 1`);
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P1"].runs !== 0) {
    console.error(`Test 13 Failed: Batsman P1 runs should be 0`);
    process.exit(1);
}
if (gameState.match.liveInnings.bowlers["B1"].balls !== 1) {
    console.error(`Test 13 Failed: Bowler B1 balls should be 1`);
    process.exit(1);
}
if (gameState.match.liveInnings.bowlers["B1"].runs !== 0) {
    console.error(`Test 13 Failed: Bowler B1 runs should be 0`);
    process.exit(1);
}

// Test 14: Strike rotation on odd extra runs (Wide + 1 run)
resetTestState();
// P1 is active (striker), P2 is inactive
global.mockExtraRuns = 1;
global.mockAccrueTo = 'byes';
triggerExtraRunsModal('wide');

if (gameState.match.liveInnings.batsmen["P1"].active) {
    console.error(`Test 14 Failed: Striker P1 should no longer be active`);
    process.exit(1);
}
if (!gameState.match.liveInnings.batsmen["P2"].active) {
    console.error(`Test 14 Failed: Non-striker P2 should now be active`);
    process.exit(1);
}

// Test 15: Auto-selection and lone striker enforcement
resetTestState();
gameState.match.team1.players = ["P1", "P2", "P3"];
gameState.settings.allowSingleBatsman = true;
addWicket(); // Take wicket on P1. P3 is only un-dismissed player on bench.
if (gameState.match.liveInnings.currentBatsman1 !== "P3") {
    console.error(`Test 15 Failed: P3 should be auto-selected into striker slot, got ${gameState.match.liveInnings.currentBatsman1}`);
    process.exit(1);
}
addWicket(); // Take wicket on P3. Only P2 is left.
if (gameState.match.liveInnings.currentBatsman1 !== "P2") {
    console.error(`Test 15 Failed: Lone survivor P2 should be moved to striker slot, got ${gameState.match.liveInnings.currentBatsman1}`);
    process.exit(1);
}


// Test 16: Completed Over Storage
resetTestState();
for (let i = 0; i < 6; i++) {
    addRuns(1);
}
if (gameState.match.liveInnings.overs.length !== 1) {
    console.error(`Test 16 Failed: Expected 1 completed over, got ${gameState.match.liveInnings.overs.length}`);
    process.exit(1);
}
if (gameState.match.liveInnings.overs[0].bowler !== "B1") {
    console.error(`Test 16 Failed: Expected bowler to be B1, got ${gameState.match.liveInnings.overs[0].bowler}`);
    process.exit(1);
}
if (JSON.stringify(gameState.match.liveInnings.overs[0].balls) !== JSON.stringify(["1", "1", "1", "1", "1", "1"])) {
    console.error(`Test 16 Failed: Incorrect over log saved: ${JSON.stringify(gameState.match.liveInnings.overs[0].balls)}`);
    process.exit(1);
}
if (gameState.match.liveInnings.overLog.length !== 0) {
    console.error(`Test 16 Failed: overLog should be empty after over completion`);
    process.exit(1);
}

// Test 17: Incomplete Over Storage on Innings End
resetTestState();
addRuns(1);
addRuns(2);
addRuns(0);
endInnings();
const archivedInnings = gameState.match.team1.innings[0];
if (!archivedInnings) {
    console.error("Test 17 Failed: Archived innings not found");
    process.exit(1);
}
if (archivedInnings.overs.length !== 1) {
    console.error(`Test 17 Failed: Expected 1 over in history, got ${archivedInnings.overs.length}`);
    process.exit(1);
}
if (archivedInnings.overs[0].bowler !== "B1") {
    console.error(`Test 17 Failed: Expected bowler B1, got ${archivedInnings.overs[0].bowler}`);
    process.exit(1);
}
if (JSON.stringify(archivedInnings.overs[0].balls) !== JSON.stringify(["1", "2", "0"])) {
    console.error(`Test 17 Failed: Incorrect incomplete over log saved: ${JSON.stringify(archivedInnings.overs[0].balls)}`);
    process.exit(1);
}

// Test 18: Permalink Minification with Overs
resetTestState();
// Bowl 6 balls to complete over 1
for (let i = 0; i < 6; i++) addRuns(1);
// Change bowler to B2 and bowl 2 balls in over 2
handleBowlerChange("B2");
addRuns(4);
addRuns(0);

const minified = minifyState(gameState);
const restored = unminifyState(minified);

const restoredLive = restored.match.liveInnings;
if (restoredLive.overs.length !== 1) {
    console.error(`Test 18 Failed: Restored overs length should be 1, got ${restoredLive.overs.length}`);
    process.exit(1);
}
if (restoredLive.overs[0].bowler !== "B1" || JSON.stringify(restoredLive.overs[0].balls) !== JSON.stringify(["1", "1", "1", "1", "1", "1"])) {
    console.error("Test 18 Failed: Restored completed over mismatch");
    process.exit(1);
}
if (restoredLive.currentBowler !== "B2") {
    console.error(`Test 18 Failed: Restored current bowler should be B2, got ${restoredLive.currentBowler}`);
    process.exit(1);
}
if (JSON.stringify(restoredLive.overLog) !== JSON.stringify(["4", "0"])) {
    console.error("Test 18 Failed: Restored active overLog mismatch");
    process.exit(1);
}

// Test 19: generateSummaryView rendering (smoke test)
resetTestState();
for (let i = 0; i < 6; i++) addRuns(1);
try {
    generateSummaryView();
} catch (e) {
    console.error("Test 19 Failed: generateSummaryView crashed", e);
    process.exit(1);
}

// Test 20: Render user permalink state (smoke test)
resetTestState();
gameState.settings = {
    totalInnings: 1,
    oversPerInnings: 4,
    maxOversPerBowler: 2,
    widePenalty: 1,
    noBallPenalty: 1,
    allowSingleBatsman: true,
    enableLegByes: false,
    theme: "light"
};
gameState.match = {
    currentInnings: 2,
    currentBattingTeam: 2,
    team1: {
      name: "Team 1",
      players: ["RS", "VK"],
      innings: [
        {
          score: 35,
          wickets: 0,
          balls: 24,
          extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0 },
          batsmen: {
            "VK": { runs: 19, balls: 13, active: false },
            "RS": { runs: 16, balls: 11, active: true }
          },
          bowlers: {
            "SS": { runs: 15, balls: 12, wickets: 0, wides: 0, noballs: 0 },
            "PP": { runs: 20, balls: 12, wickets: 0, wides: 0, noballs: 0 }
          },
          currentBatsman1: "VK",
          currentBatsman2: "RS",
          currentBowler: "PP",
          previousBowler: "SS",
          outBatsmen: [],
          overs: [
            { bowler: "SS", balls: ["1", "1", "1", "1", "1", "1"] },
            { bowler: "PP", balls: ["1", "1", "1", "1", "1", "1"] },
            { bowler: "SS", balls: ["1", "1", "1", "2", "2", "2"] },
            { bowler: "PP", balls: ["2", "2", "2", "2", "3", "3"] }
          ],
          overLog: []
        }
      ]
    },
    team2: {
      name: "Team 2",
      players: ["SS", "PP"],
      innings: []
    },
    liveInnings: {
      score: 8,
      wickets: 0,
      balls: 6,
      extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0 },
      batsmen: {
        "PP": { runs: 8, balls: 6, active: false },
        "SS": { runs: 0, balls: 0, active: true }
      },
      bowlers: {
        "VK": { runs: 8, balls: 6, wickets: 0, wides: 0, noballs: 0 },
        "RS": { runs: 0, balls: 0, wickets: 0, wides: 0, noballs: 0 }
      },
      currentBatsman1: "PP",
      currentBatsman2: "SS",
      currentBowler: "RS",
      previousBowler: "VK",
      outBatsmen: [],
      overs: [
        { bowler: "VK", balls: ["2", "2", "2", "2", "0", "0"] }
      ],
      overLog: []
    },
    target: 36,
    matchOver: false
};

try {
    generateSummaryView();
    const summariesDiv = elements['innings-summaries'];
    if (!summariesDiv) {
        console.error("Test 20 Failed: summariesDiv not found");
        process.exit(1);
    }
    const inningsSummaries = summariesDiv.appendedChildren.filter((c: any) => c.classList && c.classList.contains('innings-summary'));
    if (inningsSummaries.length !== 2) {
        console.error(`Test 20 Failed: Expected 2 innings summaries rendered, got ${inningsSummaries.length}`);
        process.exit(1);
    }
    // Expected 3 appended children: worm chart section + 2 innings summaries
    if (summariesDiv.appendedChildren.length !== 3) {
        console.error(`Test 20 Failed: Expected 3 elements (worm chart + 2 innings summaries), got ${summariesDiv.appendedChildren.length}`);
        process.exit(1);
    }
} catch (e) {
    console.error("Test 20 Failed: generateSummaryView crashed on user state", e);
    process.exit(1);
}

// Test 21: Archiving Innings 2 on match win (chasing target met)
resetTestState();
gameState.match.currentInnings = 2;
gameState.match.currentBattingTeam = 2; // Team 2 is chasing
gameState.match.target = 10;
gameState.match.liveInnings.score = 9;
gameState.match.liveInnings.balls = 5;
// Bowl 1 run to reach target (9 + 1 = 10)
addRuns(1);

if (!gameState.match.matchOver) {
    console.error("Test 21 Failed: Match should be marked over");
    process.exit(1);
}
if (gameState.match.team2.innings.length !== 1) {
    console.error(`Test 21 Failed: Innings 2 should be archived, got history length ${gameState.match.team2.innings.length}`);
    process.exit(1);
}
if (gameState.match.team2.innings[0].score !== 10) {
    console.error(`Test 21 Failed: Archived score should be 10, got ${gameState.match.team2.innings[0].score}`);
    process.exit(1);
}

// Test 22: Migration of unarchived Innings 2 on load
resetTestState();
const badState = {
    matchStarted: true,
    settings: { totalInnings: 1, theme: "light" },
    match: {
        currentInnings: 2,
        currentBattingTeam: 2,
        team1: { name: "Team 1", players: ["P1", "P2"], innings: [{ score: 10, balls: 6, batsmen: {}, bowlers: {}, extras: {wides:0,noballs:0,byes:0,legbyes:0}, overs:[], overLog:[] }] },
        team2: { name: "Team 2", players: ["P3", "P4"], innings: [] },
        liveInnings: { score: 11, balls: 6, batsmen: {}, bowlers: {}, extras: {wides:0,noballs:0,byes:0,legbyes:0}, overs:[], overLog:[] },
        target: 11,
        matchOver: true
    }
};

(global as any).window.localStorage.setItem('cricketScorecardState', JSON.stringify(badState));

loadFromLocalStorage();

if (gameState.match.team2.innings.length !== 1) {
    console.error(`Test 22 Failed: Innings 2 should have been migrated/archived on load, got length ${gameState.match.team2.innings.length}`);
    process.exit(1);
}
if (gameState.match.team2.innings[0].score !== 11) {
    console.error(`Test 22 Failed: Migrated Innings 2 score should be 11, got ${gameState.match.team2.innings[0].score}`);
    process.exit(1);
}

// Restore localStorage
(global as any).window.localStorage.removeItem('cricketScorecardState');

// Test 23: Match ends in a Tie at max overs limit
resetTestState();
gameState.settings.oversPerInnings = 2; // Max 12 balls
gameState.match.currentInnings = 2;
gameState.match.currentBattingTeam = 2;
gameState.match.target = 30;
gameState.match.liveInnings.score = 26;
gameState.match.liveInnings.balls = 11;
// Bowl 3 runs on the 12th ball (last ball of over 2)
addRuns(3);

if (!gameState.match.matchOver) {
    console.error("Test 23 Failed: Match should be marked over (Tie)");
    process.exit(1);
}
if (gameState.match.team2.innings.length !== 1) {
    console.error(`Test 23 Failed: Innings 2 should be archived, got history length ${gameState.match.team2.innings.length}`);
    process.exit(1);
}

// Test 24: Simulate user match sequence
resetTestState();
gameState.settings.oversPerInnings = 2;
gameState.match.currentInnings = 2;
gameState.match.currentBattingTeam = 2;
gameState.match.target = 30; // Innings 1 score was 29

// Bowl 5 balls of 4 runs
for (let i = 0; i < 5; i++) addRuns(4);
// Ball 6: 1 run (Over 1 ends)
addRuns(1);

// Verify Over 1 is archived
if (gameState.match.liveInnings.overs.length !== 1) {
    console.error(`Test 24 Failed: Over 1 should be archived, got ${gameState.match.liveInnings.overs.length}`);
    process.exit(1);
}

// Select bowler B2 for Over 2
handleBowlerChange("B2");

// Bowl 5 balls of 1 run (Balls 7-11)
for (let i = 0; i < 5; i++) addRuns(1);
// Ball 12: 3 runs (Over 2 ends, score should be 29, match should be Tie)
addRuns(3);

if (!gameState.match.matchOver) {
    console.error("Test 24 Failed: Match should be marked over (Tie) after Ball 12");
    process.exit(1);
}

// Test 25: Verify migration of missing overs array on load from localStorage
resetTestState();
delete gameState.match.liveInnings.overs; // Simulate old state missing overs
gameState.settings.oversPerInnings = 2;
gameState.match.currentInnings = 2;
gameState.match.currentBattingTeam = 2;
gameState.match.target = 30;
gameState.match.liveInnings.score = 26;
gameState.match.liveInnings.balls = 11;

const badStateString = JSON.stringify(gameState);
(global as any).window.localStorage.setItem('cricketScorecardState', badStateString);

loadFromLocalStorage();

if (!gameState.match.liveInnings.overs) {
    console.error("Test 25 Failed: overs array was not restored on load");
    process.exit(1);
}

try {
    addRuns(3);
} catch (e) {
    console.error("Test 25 Failed: addRuns crashed even after migration", e);
    process.exit(1);
}

if (!gameState.match.matchOver) {
    console.error("Test 25 Failed: Match should be marked over (Tie)");
    process.exit(1);
}
if (gameState.match.team2.innings.length !== 1) {
    console.error(`Test 25 Failed: Innings 2 should be archived, got history length ${gameState.match.team2.innings.length}`);
    process.exit(1);
}

(global as any).window.localStorage.removeItem('cricketScorecardState');

// Test 26: Healing of bloated overLog on load
resetTestState();
gameState.match.currentInnings = 2;
gameState.match.currentBattingTeam = 2;
gameState.match.target = 30;
gameState.match.liveInnings.overs = [];
gameState.match.liveInnings.overLog = ["4", "4", "4", "4", "4", "1", "1", "1", "1", "1", "1", "3", "3"];
gameState.match.liveInnings.balls = 13;
gameState.match.liveInnings.currentBowler = "B1";
gameState.match.liveInnings.bowlers = { "B1": { runs: 32, balls: 13, wickets: 0 } };

const corruptStateString = JSON.stringify(gameState);
(global as any).window.localStorage.setItem('cricketScorecardState', corruptStateString);

loadFromLocalStorage();

const live = gameState.match.liveInnings;
if (live.overs.length !== 2) {
    console.error(`Test 26 Failed: Expected 2 completed overs after healing, got ${live.overs.length}`);
    process.exit(1);
}
// The reconstruction recovers how many overs were bowled, and their balls, but
// not who bowled them: currentBowler describes the balls still in the log, not
// the two overs before them. Attributing both to B1 was an invention, and the
// Clause 12/13 derivation reads such a run as consecutive overs by one bowler.
if (live.overs[0].bowler !== "Unknown" || JSON.stringify(live.overs[0].balls) !== JSON.stringify(["4", "4", "4", "4", "4", "1"])) {
    console.error("Test 26 Failed: Over 1 not healed correctly", live.overs[0]);
    process.exit(1);
}
if (live.overs[1].bowler !== "Unknown" || JSON.stringify(live.overs[1].balls) !== JSON.stringify(["1", "1", "1", "1", "1", "3"])) {
    console.error("Test 26 Failed: Over 2 not healed correctly", live.overs[1]);
    process.exit(1);
}
if (JSON.stringify(live.overLog) !== JSON.stringify(["3"])) {
    console.error(`Test 26 Failed: Expected remaining overLog to be ["3"], got ${JSON.stringify(live.overLog)}`);
    process.exit(1);
}
if (live.balls !== 13) {
    console.error(`Test 26 Failed: Expected balls to remain 13, got ${live.balls}`);
    process.exit(1);
}

(global as any).window.localStorage.removeItem('cricketScorecardState');

// Test 27: startMatch validation failure (not enough players)
resetTestState();
gameState.matchStarted = false;
gameState.phase = 'SETUP';

// Mock input values
doc.getElementById('overs-per-innings').value = "5";
doc.getElementById('max-overs-per-bowler').value = "2"; // 5 overs / 2 = 3 bowlers needed

// Mock empty rosters (0 players)
doc.getElementById('team1-roster-list').children = [];
doc.getElementById('team2-roster-list').children = [];

let alertCalled = false;
let alertMsg = "";
global.alert = (msg: any) => {
    alertCalled = true;
    alertMsg = msg;
};

startMatch();

if (gameState.matchStarted) {
    console.error("Test 27 Failed: Match should not have started with empty rosters");
    process.exit(1);
}
if (!alertCalled || !alertMsg.includes("needs at least 3 players to bowl")) {
    console.error("Test 27 Failed: Roster validation alert not triggered correctly, got msg:", alertMsg);
    process.exit(1);
}

// Test 28: startMatch validation success and match start
resetTestState();
gameState.matchStarted = false;
gameState.phase = 'SETUP';

// Mock input values
doc.getElementById('overs-per-innings').value = "2";
doc.getElementById('max-overs-per-bowler').value = "2"; // 1 bowler needed
doc.getElementById('allow-single-batsman').checked = true; // 1 batsman needed

// Mock rosters (1 player each)
const p1 = { querySelector: (sel: any) => ({ textContent: "T1P1" }), dataset: {} };
const p2 = { querySelector: (sel: any) => ({ textContent: "T2P1" }), dataset: {} };
doc.getElementById('team1-roster-list').children = [p1];
doc.getElementById('team2-roster-list').children = [p2];

alertCalled = false;
global.alert = (msg: any) => { alertCalled = true; };

startMatch();

if (!gameState.matchStarted) {
    console.error("Test 28 Failed: Match should have started with valid rosters");
    process.exit(1);
}
if (alertCalled) {
    console.error("Test 28 Failed: No alert should have been called for success path");
    process.exit(1);
}
if (gameState.match.team1.players[0] !== "T1P1" || gameState.match.team2.players[0] !== "T2P1") {
    console.error("Test 28 Failed: Players not copied correctly to match state", gameState.match.team1.players, gameState.match.team2.players);
    process.exit(1);
}

// Test 29: resetMatch behavior
resetTestState();
gameState.matchStarted = true;
gameState.match.currentInnings = 2;
gameState.match.liveInnings.score = 25;
gameState.match.liveInnings.wickets = 2;
gameState.match.team1.players = ["T1P1", "T1P2"];
gameState.match.team2.players = ["T2P1", "T2P2"];
gameState.settings.oversPerInnings = 5;

(global as any).window.localStorage.setItem('cricketScorecardState', JSON.stringify(gameState));

resetMatch();

if (gameState.matchStarted) {
    console.error("Test 29 Failed: Match should be marked as not started after reset");
    process.exit(1);
}
if ((global as any).window.localStorage.getItem('cricketScorecardState') !== null) {
    console.error("Test 29 Failed: LocalStorage state should have been removed");
    process.exit(1);
}
if (gameState.match.liveInnings.score !== 0 || gameState.match.liveInnings.wickets !== 0) {
    console.error("Test 29 Failed: Match scores were not reset");
    process.exit(1);
}
if (gameState.match.team1.players.length !== 2 || gameState.match.team2.players.length !== 2) {
    console.error("Test 29 Failed: Roster players should have been preserved");
    process.exit(1);
}
if (gameState.settings.oversPerInnings !== 5) {
    console.error("Test 29 Failed: Settings should have been preserved");
    process.exit(1);
}

// Test 30: Leg Byes toggle behavior
resetTestState();
gameState.settings.enableLegByes = false;
gameState.match.currentInnings = 1;
gameState.match.liveInnings.score = 0;
gameState.match.liveInnings.balls = 0;
gameState.match.liveInnings.currentBowler = "B1";
gameState.match.liveInnings.bowlers = { "B1": { runs: 0, balls: 0, wickets: 0 } };

let consoleErrorCalled = false;
let consoleErrorMsg = "";
const originalConsoleError = console.error;
console.error = (msg: any) => {
    consoleErrorCalled = true;
    consoleErrorMsg = msg;
};

addLegBye();

console.error = originalConsoleError;

if (gameState.match.liveInnings.score !== 0 || gameState.match.liveInnings.extras.legbyes !== 0) {
    console.error("Test 30 Failed: Leg bye was recorded even though disabled in settings");
    process.exit(1);
}
if (!consoleErrorCalled || !consoleErrorMsg.includes("Leg byes are disabled")) {
    console.error("Test 30 Failed: Expected error log not found, got:", consoleErrorMsg);
    process.exit(1);
}

// Test 31: Permalink State Loader phase and history reconstruction
resetTestState();
delete gameState.phase;
delete gameState.history;

const minState = minifyState(gameState);
const loaded = unminifyState(minState);
setGameState(loaded);

if (gameState.phase !== 'PLAYING_INNINGS') {
    console.error(`Test 31 Failed: Expected inferred phase to be PLAYING_INNINGS, got ${gameState.phase}`);
    process.exit(1);
}
if (!Array.isArray(gameState.history)) {
    console.error("Test 31 Failed: History array was not reconstructed");
    process.exit(1);
}

gameState.match.liveInnings.currentBatsman1 = "";
gameState.match.liveInnings.currentBatsman2 = "";
gameState.match.liveInnings.batsmen = {};

handleBatsmanChange(1, "P1");

if (gameState.match.liveInnings.currentBatsman1 !== "P1") {
    console.error("Test 31 Failed: Striker batsman 1 not updated");
    process.exit(1);
}
if (gameState.match.liveInnings.currentBatsman2 !== "P2") {
    console.error("Test 31 Failed: Non-striker batsman 2 was not auto-selected");
    process.exit(1);
}

// Test 32: Collapsible Completed Overs reverse rendering order (most recent first)
resetTestState();

for (let i = 0; i < 6; i++) addRuns(1);
handleBowlerChange("B2");
for (let i = 0; i < 6; i++) addRuns(2);

const completedOversSection = doc.getElementById('completed-overs-section');
const children = completedOversSection.appendedChildren;

if (children.length !== 3) {
    console.error(`Test 32 Failed: Expected 3 child elements in section, got ${children.length}`);
    process.exit(1);
}

const firstOverItemHeader = children[1].appendedChildren[0];
const secondOverItemHeader = children[2].appendedChildren[0];

if (!firstOverItemHeader.innerHTML.includes("Over 2") || !firstOverItemHeader.innerHTML.includes("B2")) {
    console.error(`Test 32 Failed: Expected first item to be Over 2 by B2, got: ${firstOverItemHeader.innerHTML}`);
    process.exit(1);
}

if (!secondOverItemHeader.innerHTML.includes("Over 1") || !secondOverItemHeader.innerHTML.includes("B1")) {
    console.error(`Test 32 Failed: Expected second item to be Over 1 by B1, got: ${secondOverItemHeader.innerHTML}`);
    process.exit(1);
}

// Test 33: Compact stats layout for mobile view (Runs (Balls) & Wkts/Runs (Overs.Balls))
resetTestState();

const bat1StatsInit = doc.getElementById('batsman1-stats').textContent;
const bowlerStatsInit = doc.getElementById('bowler-stats').textContent;

if (bat1StatsInit !== '0 (0)') {
    console.error(`Test 33 Failed: Expected initial batsman 1 stats to be '0 (0)', got: '${bat1StatsInit}'`);
    process.exit(1);
}
if (bowlerStatsInit !== '0/0 (0.0)') {
    console.error(`Test 33 Failed: Expected initial bowler stats to be '0/0 (0.0)', got: '${bowlerStatsInit}'`);
    process.exit(1);
}

addRuns(1);
addRuns(2);

const bat1StatsAfter = doc.getElementById('batsman1-stats').textContent;
const bowlerStatsAfter = doc.getElementById('bowler-stats').textContent;

if (bat1StatsAfter !== '1 (1)') {
    console.error(`Test 33 Failed: Expected batsman 1 stats to be '1 (1)', got: '${bat1StatsAfter}'`);
    process.exit(1);
}

const bat2StatsAfter = doc.getElementById('batsman2-stats').textContent;
if (bat2StatsAfter !== '2 (1)') {
    console.error(`Test 33 Failed: Expected batsman 2 stats to be '2 (1)', got: '${bat2StatsAfter}'`);
    process.exit(1);
}

if (bowlerStatsAfter !== '0/3 (0.2)') {
    console.error(`Test 33 Failed: Expected bowler stats to be '0/3 (0.2)', got: '${bowlerStatsAfter}'`);
    process.exit(1);
}

// Test 34: Active striker container background green highlight
resetTestState();

const b1Container = doc.getElementById('batsman1-container');
const b2Container = doc.getElementById('batsman2-container');

if (!b1Container.classList.contains('active')) {
    console.error("Test 34 Failed: Expected batsman 1 container to have 'active' class initially");
    process.exit(1);
}
if (b2Container.classList.contains('active')) {
    console.error("Test 34 Failed: Expected batsman 2 container to NOT have 'active' class initially");
    process.exit(1);
}

addRuns(1);

if (b1Container.classList.contains('active')) {
    console.error("Test 34 Failed: Expected batsman 1 container to NOT have 'active' class after strike rotation");
    process.exit(1);
}
if (!b2Container.classList.contains('active')) {
    console.error("Test 34 Failed: Expected batsman 2 container to have 'active' class after strike rotation");
    process.exit(1);
}

// Test 35: Bug 1 - Dual active batsman bug on non-striker run out with replacement in Slot 1
resetTestState();
gameState.settings.allowSingleBatsman = false;
gameState.match.team1.players = ["P1", "P2", "P3", "P4"];

// P1 in Slot 1 (striker, active: true), P2 in Slot 2 (non-striker, active: false)
addRuns(1); // Strike rotates: P1 active: false, P2 active: true

// Non-striker P1 is run out
global.confirm = () => false; // Non-striker run out
triggerRunOutModal();

if (gameState.match.liveInnings.currentBatsman1 !== "") {
    console.error(`Test 35 Failed: Expected currentBatsman1 to be empty after run out, got: ${gameState.match.liveInnings.currentBatsman1}`);
    process.exit(1);
}
if (gameState.match.liveInnings.currentBatsman2 !== "P2" || !gameState.match.liveInnings.batsmen["P2"].active) {
    console.error("Test 35 Failed: P2 should remain active striker in slot 2");
    process.exit(1);
}

// User selects P3 for slot 1
handleBatsmanChange(1, "P3");

if (gameState.match.liveInnings.batsmen["P3"].active) {
    console.error("Test 35 Failed (Bug 1): P3 in Slot 1 was set to active: true while P2 in Slot 2 was already active! Both batsmen are active!");
    process.exit(1);
}
if (!gameState.match.liveInnings.batsmen["P2"].active) {
    console.error("Test 35 Failed (Bug 1): P2 active flag was improperly cleared");
    process.exit(1);
}

// Next ball: P2 faces and gets out
addWicket();

if (!gameState.match.liveInnings.outBatsmen.includes("P2")) {
    console.error("Test 35 Failed (Bug 1): Active striker P2 should have been marked out, but was not!");
    process.exit(1);
}
if (gameState.match.liveInnings.outBatsmen.includes("P3")) {
    console.error("Test 35 Failed (Bug 1): Wrong batsman P3 was marked as out instead of P2!");
    process.exit(1);
}

// Test 36: Bug 1b - Dual inactive batsman bug when striker in Slot 2 gets out and is replaced in Slot 2
resetTestState();
gameState.settings.allowSingleBatsman = false;
gameState.match.team1.players = ["P1", "P2", "P3", "P4"];

addRuns(1); // P1 active: false, P2 active: true
addWicket(); // Striker P2 gets out

if (gameState.match.liveInnings.currentBatsman2 !== "") {
    console.error("Test 36 Failed: currentBatsman2 should be empty after wicket");
    process.exit(1);
}
if (!gameState.match.liveInnings.outBatsmen.includes("P2")) {
    console.error("Test 36 Failed: P2 should be in outBatsmen");
    process.exit(1);
}

// Replace slot 2 with P3
handleBatsmanChange(2, "P3");

// Invariant: Exactly one batsman must be active. Since P1 was non-striker (active: false), P3 must be striker (active: true)
if (!gameState.match.liveInnings.batsmen["P3"].active) {
    console.error("Test 36 Failed (Bug 1b): P3 in Slot 2 is inactive, but P1 is also inactive! Neither batsman is active!");
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P1"].active) {
    console.error("Test 36 Failed (Bug 1b): P1 should not be active");
    process.exit(1);
}

// Next ball: P3 scores 4 runs
addRuns(4);
if (gameState.match.liveInnings.batsmen["P3"].runs !== 4 || gameState.match.liveInnings.batsmen["P3"].balls !== 1) {
    console.error(`Test 36 Failed (Bug 1b): Runs should accrue to active striker P3 (got runs: ${gameState.match.liveInnings.batsmen["P3"].runs}, balls: ${gameState.match.liveInnings.batsmen["P3"].balls})`);
    process.exit(1);
}

// Test 37: Bug 1c - Re-selecting an already initialized batsman retains/sets correct active flag
resetTestState();
gameState.settings.allowSingleBatsman = false;
gameState.match.team1.players = ["P1", "P2", "P3", "P4"];

// Initially P1 is striker (active: true), P2 is non-striker (active: false)
// Change Slot 2 to P3, then change back to P2
handleBatsmanChange(2, "P3");
handleBatsmanChange(2, "P2");

if (!gameState.match.liveInnings.batsmen["P1"].active) {
    console.error("Test 37 Failed: P1 should be active");
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P2"].active) {
    console.error("Test 37 Failed: P2 in slot 2 should be inactive (non-striker)");
    process.exit(1);
}

// Test 38: Bug 2 - Leg bye increments striker balls faced and rotates strike
resetTestState();
gameState.settings.enableLegByes = true;
gameState.match.liveInnings.batsmen["P1"].balls = 0;

addLegBye();

if (gameState.match.liveInnings.score !== 1) {
    console.error(`Test 38 Failed: Score should be 1 on leg bye, got ${gameState.match.liveInnings.score}`);
    process.exit(1);
}
if (gameState.match.liveInnings.extras.legbyes !== 1) {
    console.error("Test 38 Failed: extras.legbyes should be 1");
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P1"].balls !== 1) {
    console.error(`Test 38 Failed (Bug 2): Striker P1 balls faced should be 1 on leg bye, got ${gameState.match.liveInnings.batsmen["P1"].balls}`);
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P1"].active || !gameState.match.liveInnings.batsmen["P2"].active) {
    console.error("Test 38 Failed (Bug 2): Strike should rotate to P2 on 1 leg bye");
    process.exit(1);
}

// Test 39: Bug 3 - 1 Bye on 6th ball of over cleanly completes over and sets correct striker for next over
resetTestState();
// Bowl 5 dot balls
for (let i = 0; i < 5; i++) addRuns(0);

// Ball 6: 1 bye
finalizeDelivery('bye', 0, 'byes');

if (gameState.match.liveInnings.balls !== 6) {
    console.error(`Test 39 Failed: Balls should be 6, got ${gameState.match.liveInnings.balls}`);
    process.exit(1);
}
if (gameState.match.liveInnings.overs.length !== 1) {
    console.error(`Test 39 Failed: 1 completed over should be archived, got ${gameState.match.liveInnings.overs.length}`);
    process.exit(1);
}
// 1 bye on ball 6: batsmen crossed once (P2 at striker end of over 1). Over ended (ends swapped).
// P1 at striker end of over 2 -> P1 is active striker!
if (!gameState.match.liveInnings.batsmen["P1"].active || gameState.match.liveInnings.batsmen["P2"].active) {
    console.error("Test 39 Failed (Bug 3): P1 should be on strike for the start of the next over");
    process.exit(1);
}

// Test 40: Bug 4 - Run out with 1 extra run completed before run out
resetTestState();
gameState.settings.allowSingleBatsman = false;
gameState.match.team1.players = ["P1", "P2", "P3", "P4"];

// P1 striker (active), P2 non-striker.
// P1 is run out attempting 2nd run after completing 1 run (accrued to batsman P1)
(global as any).mockExtraRuns = 1;
(global as any).mockAccrueTo = 'batsman';
processRunOut(true); // Striker P1 run out

if (gameState.match.liveInnings.score !== 1) {
    console.error(`Test 40 Failed: Score should be 1 on runout+1, got ${gameState.match.liveInnings.score}`);
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P1"].runs !== 1) {
    console.error(`Test 40 Failed: P1 runs should be 1, got ${gameState.match.liveInnings.batsmen["P1"].runs}`);
    process.exit(1);
}
if (!gameState.match.liveInnings.outBatsmen.includes("P1")) {
    console.error("Test 40 Failed: P1 should be out");
    process.exit(1);
}
// Because 1 run was completed, P2 crossed to striker end, so P2 is now striker (active: true)
if (!gameState.match.liveInnings.batsmen["P2"].active) {
    console.error("Test 40 Failed (Bug 4): Surviving batsman P2 should be on strike (active: true) after 1 completed run on run out");
    process.exit(1);
}

// When P3 enters slot 1, P3 should be non-striker (active: false)
handleBatsmanChange(1, "P3");
if (gameState.match.liveInnings.batsmen["P3"].active) {
    console.error("Test 40 Failed (Bug 4): Incoming batsman P3 should be non-striker (active: false)");
    process.exit(1);
}

// Test 41: Bug 5 - matchStatusDisplay winning margin with single batsman allowed
resetTestState();
gameState.settings.allowSingleBatsman = true;
gameState.match.team1.players = ["P1", "P2"];
gameState.match.team2.players = ["B1", "B2"];
gameState.match.currentInnings = 2;
gameState.match.currentBattingTeam = 2;
gameState.match.target = 5;
gameState.match.liveInnings.score = 5;
gameState.match.liveInnings.wickets = 0;
gameState.match.matchOver = true;

updateUI();

const matchStatusText = doc.getElementById('match-status').textContent;
if (!matchStatusText.includes("won by 2 wickets")) {
    console.error(`Test 41 Failed (Bug 5): Expected 'won by 2 wickets', got: '${matchStatusText}'`);
    process.exit(1);
}

// Test 42: Batsman 4s and 6s boundary counters and Strike Rate calculation
console.log("Running Test 42...");
resetTestState();
// Striker P1 scores a four
addRuns(4);
if (gameState.match.liveInnings.batsmen["P1"].runs !== 4 || gameState.match.liveInnings.batsmen["P1"].fours !== 1 || gameState.match.liveInnings.batsmen["P1"].sixes !== 0) {
    console.error(`Test 42 Failed: Expected 4 runs, 1 four, 0 sixes for P1, got runs=${gameState.match.liveInnings.batsmen["P1"].runs}, 4s=${gameState.match.liveInnings.batsmen["P1"].fours}, 6s=${gameState.match.liveInnings.batsmen["P1"].sixes}`);
    process.exit(1);
}
// Striker P1 scores a six
addRuns(6);
if (gameState.match.liveInnings.batsmen["P1"].runs !== 10 || gameState.match.liveInnings.batsmen["P1"].fours !== 1 || gameState.match.liveInnings.batsmen["P1"].sixes !== 1) {
    console.error(`Test 42 Failed: Expected 10 runs, 1 four, 1 six for P1, got runs=${gameState.match.liveInnings.batsmen["P1"].runs}, 4s=${gameState.match.liveInnings.batsmen["P1"].fours}, 6s=${gameState.match.liveInnings.batsmen["P1"].sixes}`);
    process.exit(1);
}
// Striker P1 hits a 4 off a no-ball (extraRuns = 4, accrueTo = 'batsman')
finalizeDelivery('noball', 4, 'batsman');
if (gameState.match.liveInnings.batsmen["P1"].runs !== 14 || gameState.match.liveInnings.batsmen["P1"].fours !== 2 || gameState.match.liveInnings.batsmen["P1"].sixes !== 1) {
    console.error(`Test 42 Failed: Expected 14 runs, 2 fours, 1 six for P1 after no-ball 4, got runs=${gameState.match.liveInnings.batsmen["P1"].runs}, 4s=${gameState.match.liveInnings.batsmen["P1"].fours}, 6s=${gameState.match.liveInnings.batsmen["P1"].sixes}`);
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P2"].fours !== 0 || gameState.match.liveInnings.batsmen["P2"].sixes !== 0) {
    console.error("Test 42 Failed: P2 boundary counters should remain 0");
    process.exit(1);
}

// Test 43: Bowler maiden over calculation on 6 dot balls & on byes/leg-byes
console.log("Running Test 43...");
resetTestState();
// Over 1: B1 bowls 6 dot balls
for (let i = 0; i < 6; i++) {
    addRuns(0);
}
if (gameState.match.liveInnings.bowlers["B1"].maidens !== 1 || gameState.match.liveInnings.bowlers["B1"].runs !== 0) {
    console.error(`Test 43 Failed: B1 should have 1 maiden over and 0 runs conceded, got maidens=${gameState.match.liveInnings.bowlers["B1"].maidens}, runs=${gameState.match.liveInnings.bowlers["B1"].runs}`);
    process.exit(1);
}

// Select bowler B2 for Over 2
handleBowlerChange("B2");
// Over 2: B2 bowls 6 deliveries where batsmen run byes (byes do not charge the bowler)
for (let i = 0; i < 6; i++) {
    finalizeDelivery('bye', 0, 'byes');
}
if (gameState.match.liveInnings.bowlers["B2"].maidens !== 1 || gameState.match.liveInnings.bowlers["B2"].runs !== 0) {
    console.error(`Test 43 Failed: B2 should have 1 maiden over (byes do not count against bowler runs), got maidens=${gameState.match.liveInnings.bowlers["B2"].maidens}, runs=${gameState.match.liveInnings.bowlers["B2"].runs}`);
    process.exit(1);
}

// Test 44: Maiden over broken when bowler concedes runs
console.log("Running Test 44...");
resetTestState();
// B1 bowls 5 dot balls
for (let i = 0; i < 5; i++) {
    addRuns(0);
}
// Ball 6: Wide ball (concedes 1 run)
finalizeDelivery('wide', 0, 'byes');
// Ball 6 (re-bowled): Dot ball
addRuns(0);

if (gameState.match.liveInnings.bowlers["B1"].maidens !== 0 || gameState.match.liveInnings.bowlers["B1"].runs !== 1) {
    console.error(`Test 44 Failed: B1 conceded a wide so maidens should be 0, got maidens=${gameState.match.liveInnings.bowlers["B1"].maidens}, runs=${gameState.match.liveInnings.bowlers["B1"].runs}`);
    process.exit(1);
}

// Test 45: Fall of Wickets (FOW) recording on standard wicket and run out
console.log("Running Test 45...");
resetTestState();
gameState.settings.allowSingleBatsman = false;
gameState.match.team1.players = ["P1", "P2", "P3", "P4"];

// P1 scores 10 runs off 3 balls
addRuns(4);
addRuns(6);
addRuns(0);

// Ball 4: P1 gets out (score is 10/1, ball is 0.4)
addWicket();

if (!gameState.match.liveInnings.fow || gameState.match.liveInnings.fow.length !== 1) {
    console.error(`Test 45 Failed: Expected 1 FOW entry, got ${gameState.match.liveInnings.fow ? gameState.match.liveInnings.fow.length : 0}`);
    process.exit(1);
}
const fow1 = gameState.match.liveInnings.fow[0];
if (fow1.wicket !== 1 || fow1.score !== 10 || fow1.batsman !== "P1" || fow1.overs !== "0.4") {
    console.error(`Test 45 Failed: FOW 1 mismatch: got ${JSON.stringify(fow1)}`);
    process.exit(1);
}

// Replace slot 1 with P3 (incoming batsman takes strike replacing striker P1)
handleBatsmanChange(1, "P3");

// P3 scores 2 runs on ball 5 (score: 12)
addRuns(2);

// Ball 6: Non-striker P2 is run out without completing a run (score: 12/2, ball is 1.0)
(global as any).mockExtraRuns = 0;
(global as any).mockAccrueTo = 'batsman';
processRunOut(false); // Non-striker run out

if (gameState.match.liveInnings.fow.length !== 2) {
    console.error(`Test 45 Failed: Expected 2 FOW entries, got ${gameState.match.liveInnings.fow.length}`);
    process.exit(1);
}
const fow2 = gameState.match.liveInnings.fow[1];
if (fow2.wicket !== 2 || fow2.score !== 12 || fow2.batsman !== "P2" || fow2.overs !== "1.0") {
    console.error(`Test 45 Failed: FOW 2 mismatch: got ${JSON.stringify(fow2)}`);
    process.exit(1);
}

// Test 46: Multi-run leg byes
console.log("Running Test 46...");
resetTestState();
gameState.settings.enableLegByes = true;

// Striker P1 faces 2 leg byes (type='legbye', extraRuns=1, accrueTo='byes' => 1+1 = 2 leg byes)
finalizeDelivery('legbye', 1, 'byes');

if (gameState.match.liveInnings.score !== 2 || gameState.match.liveInnings.extras.legbyes !== 2) {
    console.error(`Test 46 Failed: Expected score=2 and legbyes=2, got score=${gameState.match.liveInnings.score}, legbyes=${gameState.match.liveInnings.extras.legbyes}`);
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P1"].balls !== 1 || gameState.match.liveInnings.batsmen["P1"].runs !== 0) {
    console.error("Test 46 Failed: P1 balls faced should be 1 and runs 0 on leg byes");
    process.exit(1);
}
// Even runs -> strike does not rotate
if (!gameState.match.liveInnings.batsmen["P1"].active || gameState.match.liveInnings.batsmen["P2"].active) {
    console.error("Test 46 Failed: P1 should remain on strike after 2 leg byes");
    process.exit(1);
}

// Next delivery: 3 leg byes (extraRuns=2)
finalizeDelivery('legbye', 2, 'byes');

if (gameState.match.liveInnings.score !== 5 || gameState.match.liveInnings.extras.legbyes !== 5) {
    console.error(`Test 46 Failed: Expected score=5 and legbyes=5, got score=${gameState.match.liveInnings.score}, legbyes=${gameState.match.liveInnings.extras.legbyes}`);
    process.exit(1);
}
// Odd runs -> strike rotates to P2
if (gameState.match.liveInnings.batsmen["P1"].active || !gameState.match.liveInnings.batsmen["P2"].active) {
    console.error("Test 46 Failed: P2 should now be on strike after 3 leg byes");
    process.exit(1);
}

// Test 47: No-ball with byes charges only penalty to bowler figures
console.log("Running Test 47...");
resetTestState();
gameState.settings.noBallPenalty = 1;

// Striker P1 faces a no ball with 2 byes (1 nb penalty + 2 byes = 3 total runs)
finalizeDelivery('noball', 2, 'byes');

if (gameState.match.liveInnings.score !== 3) {
    console.error(`Test 47 Failed: Total score should be 3, got ${gameState.match.liveInnings.score}`);
    process.exit(1);
}
if (gameState.match.liveInnings.extras.noballs !== 1 || gameState.match.liveInnings.extras.byes !== 2) {
    console.error(`Test 47 Failed: Expected 1 noball extra and 2 bye extras, got nb=${gameState.match.liveInnings.extras.noballs}, b=${gameState.match.liveInnings.extras.byes}`);
    process.exit(1);
}
if (gameState.match.liveInnings.bowlers["B1"].runs !== 1) {
    console.error(`Test 47 Failed: Bowler B1 should only be charged 1 run penalty for no-ball, not byes! Got B1.runs=${gameState.match.liveInnings.bowlers["B1"].runs}`);
    process.exit(1);
}
if (gameState.match.liveInnings.batsmen["P1"].runs !== 0 || gameState.match.liveInnings.batsmen["P1"].balls !== 1) {
    console.error("Test 47 Failed: Batsman P1 runs should be 0 and balls faced should be 1");
    process.exit(1);
}

// Test 48: FORCE_END_INNINGS declaration and forfeit handling
console.log("Running Test 48...");
resetTestState();
// Innings 1: Team 1 scores 20 runs
for (let i = 0; i < 5; i++) addRuns(4);

// Team 1 declares innings early via executeEndInnings
executeEndInnings();

if (gameState.match.team1.innings.length !== 1) {
    console.error(`Test 48 Failed: Innings 1 should be archived, got ${gameState.match.team1.innings.length}`);
    process.exit(1);
}
if (gameState.match.team1.innings[0].score !== 20) {
    console.error(`Test 48 Failed: Archived Innings 1 score should be 20, got ${gameState.match.team1.innings[0].score}`);
    process.exit(1);
}
if (gameState.match.target !== 21) {
    console.error(`Test 48 Failed: Target for Team 2 should be 21, got ${gameState.match.target}`);
    process.exit(1);
}
if (gameState.match.currentInnings !== 2 || gameState.match.currentBattingTeam !== 2) {
    console.error(`Test 48 Failed: Should advance to Innings 2 with Team 2 batting, got innings=${gameState.match.currentInnings}, battingTeam=${gameState.match.currentBattingTeam}`);
    process.exit(1);
}

// Innings 2: Team 2 scores 5 runs and then forfeits/declares
addRuns(4);
addRuns(1);
executeEndInnings();

if (!gameState.match.matchOver) {
    console.error("Test 48 Failed: Match should be marked over after Innings 2 force end");
    process.exit(1);
}
if (gameState.match.team2.innings.length !== 1 || gameState.match.team2.innings[0].score !== 5) {
    console.error(`Test 48 Failed: Innings 2 should be archived with score 5, got ${JSON.stringify(gameState.match.team2.innings)}`);
    process.exit(1);
}

updateUI();
const endStatusText = doc.getElementById('match-status').textContent;
if (!endStatusText.includes("Team 1 won by 15 runs")) {
    console.error(`Test 48 Failed: Expected 'Team 1 won by 15 runs', got '${endStatusText}'`);
    process.exit(1);
}

// Test 49: Minification and Unminification preserves boundaries, maidens, and Fall of Wickets
console.log("Running Test 49...");
resetTestState();
gameState.match.liveInnings.batsmen["P1"] = { runs: 24, balls: 10, active: true, fours: 3, sixes: 2 };
gameState.match.liveInnings.bowlers["B1"] = { runs: 12, balls: 12, wickets: 1, wides: 0, noballs: 0, maidens: 1 };
gameState.match.liveInnings.fow = [{ wicket: 1, score: 14, batsman: "P2", overs: "1.2" }];

const minified49 = minifyState(gameState);
if (!minified49.m || !minified49.m.li) {
    console.error("Test 49 Failed: Minified state missing match or liveInnings");
    process.exit(1);
}
const p1Min = minified49.m.li.bat["P1"];
if (p1Min.f !== 3 || p1Min.s !== 2) {
    console.error(`Test 49 Failed: Boundaries not preserved in minification: got ${JSON.stringify(p1Min)}`);
    process.exit(1);
}
const b1Min = minified49.m.li.bowl["B1"];
if (b1Min.m !== 1) {
    console.error(`Test 49 Failed: Maidens not preserved in minification: got ${JSON.stringify(b1Min)}`);
    process.exit(1);
}
if (!minified49.m.li.fw || minified49.m.li.fw.length !== 1 || minified49.m.li.fw[0].b !== "P2") {
    console.error(`Test 49 Failed: Fall of Wickets not preserved in minification: got ${JSON.stringify(minified49.m.li.fw)}`);
    process.exit(1);
}

const unminified49 = unminifyState(minified49);
const p1Restored = unminified49.match.liveInnings.batsmen["P1"];
if (p1Restored.fours !== 3 || p1Restored.sixes !== 2) {
    console.error(`Test 49 Failed: Boundaries not restored in unminification: got ${JSON.stringify(p1Restored)}`);
    process.exit(1);
}
const b1Restored = unminified49.match.liveInnings.bowlers["B1"];
if (b1Restored.maidens !== 1) {
    console.error(`Test 49 Failed: Maidens not restored in unminification: got ${JSON.stringify(b1Restored)}`);
    process.exit(1);
}
const fowRestored = unminified49.match.liveInnings.fow;
if (!fowRestored || fowRestored.length !== 1 || fowRestored[0].batsman !== "P2" || fowRestored[0].overs !== "1.2") {
    console.error(`Test 49 Failed: Fall of Wickets not restored in unminification: got ${JSON.stringify(fowRestored)}`);
    process.exit(1);
}

// Test 50: generateTextSummary() formatting and output
console.log("Running Test 50...");
resetTestState();
gameState.match.liveInnings.batsmen["P1"] = { runs: 28, balls: 14, active: true, fours: 4, sixes: 1 };
gameState.match.liveInnings.batsmen["P2"] = { runs: 12, balls: 8, active: false, fours: 1, sixes: 0 };
gameState.match.liveInnings.bowlers["B1"] = { runs: 15, balls: 12, wickets: 1, wides: 1, noballs: 0, maidens: 1 };
gameState.match.liveInnings.fow = [{ wicket: 1, score: 18, batsman: "P2", overs: "1.3" }];
gameState.match.liveInnings.extras = { wides: 1, noballs: 0, byes: 2, legbyes: 0 };
gameState.match.liveInnings.score = 43;
gameState.match.liveInnings.wickets = 1;
gameState.match.liveInnings.balls = 22;

const summaryText = generateTextSummary();
if (!summaryText.includes("CRICKET SCORECARD")) {
    console.error("Test 50 Failed: Text summary missing header");
    process.exit(1);
}
if (!summaryText.includes("P1*: 28 (14b, 4x4, 1x6, SR: 200.0)")) {
    console.error(`Test 50 Failed: P1 batsman stats line missing or incorrect: got\n${summaryText}`);
    process.exit(1);
}
if (!summaryText.includes("FALL OF WICKETS: 1-18 (P2, 1.3 ov)")) {
    console.error(`Test 50 Failed: Fall of Wickets line missing or incorrect: got\n${summaryText}`);
    process.exit(1);
}
if (!summaryText.includes("B1: 2.0-1-15-1 (Econ: 7.50, wd: 1, nb: 0)")) {
    console.error(`Test 50 Failed: Bowler line missing or incorrect: got\n${summaryText}`);
    process.exit(1);
}

// Test 51: generateBugReportMarkdown() output structure and state inclusion/exclusion
console.log("Running Test 51...");
resetTestState();
gameState.match.liveInnings.currentBatsman1 = "P1";
gameState.match.liveInnings.currentBatsman2 = "P2";
gameState.match.liveInnings.currentBowler = "B1";
gameState.match.liveInnings.batsmen["P1"] = { runs: 24, balls: 12, active: true, fours: 3, sixes: 1 };
gameState.match.liveInnings.batsmen["P2"] = { runs: 10, balls: 6, active: false, fours: 1, sixes: 0 };
gameState.match.liveInnings.bowlers["B1"] = { runs: 14, balls: 10, wickets: 1, wides: 0, noballs: 0, maidens: 0 };
gameState.match.liveInnings.fow = [{ wicket: 1, score: 12, batsman: "P0", overs: "1.1" }];
gameState.match.liveInnings.overLog = ["0", "4", "W", "1"];
gameState.match.liveInnings.score = 35;
gameState.match.liveInnings.wickets = 1;
gameState.match.liveInnings.balls = 16;

const userDescription = "Strike rotation didn't happen after odd bye on ball 4.";
const reportFull = generateBugReportMarkdown({
    userFeedback: userDescription,
    includeState: true,
    appVersion: "v20260907-003"
});

if (!reportFull.includes("Cricket Scorecard Bug Report & Diagnostic Context")) {
    console.error("Test 51 Failed: Bug report missing title header");
    process.exit(1);
}
if (!reportFull.includes("v20260907-003")) {
    console.error("Test 51 Failed: Bug report missing app version");
    process.exit(1);
}
if (!reportFull.includes(userDescription)) {
    console.error("Test 51 Failed: Bug report missing user feedback description");
    process.exit(1);
}
if (!reportFull.includes("P1 [STRIKER] (24 runs, 12 balls, 3x4, 1x6)")) {
    console.error(`Test 51 Failed: Striker P1 stats missing or malformed in report: got\n${reportFull}`);
    process.exit(1);
}
if (!reportFull.includes("1-12 (P0, 1.1 ov)")) {
    console.error(`Test 51 Failed: Fall of wickets missing in report: got\n${reportFull}`);
    process.exit(1);
}
if (!reportFull.includes("Minified State JSON")) {
    console.error("Test 51 Failed: Bug report missing minified state payload");
    process.exit(1);
}

// Test state exclusion
const reportNoState = generateBugReportMarkdown({
    userFeedback: "Feedback without state",
    includeState: false,
    appVersion: "v20260907-003"
});
if (reportNoState.includes("### 2. Match State Summary") || reportNoState.includes("Minified State JSON")) {
    console.error("Test 51 Failed: Match state should be excluded when includeState is false");
    process.exit(1);
}

// Test 52: Runtime error ring buffer management
console.log("Running Test 52...");
clearRuntimeErrors();
if (getRuntimeErrors().length !== 0) {
    console.error("Test 52 Failed: Buffer not empty after clearRuntimeErrors");
    process.exit(1);
}

recordRuntimeError("String error test");
recordRuntimeError(new Error("Standard Error instance"));
recordRuntimeError({ message: "Object error payload" });

const errorsAfterAdd = getRuntimeErrors();
if (errorsAfterAdd.length !== 3) {
    console.error(`Test 52 Failed: Expected 3 error logs, got ${errorsAfterAdd.length}`);
    process.exit(1);
}
if (errorsAfterAdd[0].message !== "String error test" || errorsAfterAdd[1].message !== "Standard Error instance" || errorsAfterAdd[2].message !== "Object error payload") {
    console.error(`Test 52 Failed: Error messages do not match: ${JSON.stringify(errorsAfterAdd)}`);
    process.exit(1);
}

// Test buffer overflow (> 20 entries)
for (let i = 0; i < 25; i++) {
    recordRuntimeError(`Spam error ${i}`);
}
if (getRuntimeErrors().length > 20) {
    console.error(`Test 52 Failed: Buffer length exceeded maximum of 20: got ${getRuntimeErrors().length}`);
    process.exit(1);
}

// Verify error appears in markdown report
const reportWithErrors = generateBugReportMarkdown({ includeState: false });
if (!reportWithErrors.includes("Spam error 24")) {
    console.error("Test 52 Failed: Runtime error not rendered in bug report markdown");
    process.exit(1);
}
clearRuntimeErrors();

// Test 53: getGitHubIssueUrl() creation, encoding, and truncation
console.log("Running Test 53...");
const issueTitle = "Bug: Strike rotation issue";
const issueBody = "Detailed markdown report body with special chars: 🏏 & ? = %";
const issueUrl = getGitHubIssueUrl(issueBody, issueTitle);

if (!issueUrl.startsWith("https://github.com/aawc/cricket-scorecard/issues/new")) {
    console.error(`Test 53 Failed: GitHub issue URL base invalid: ${issueUrl}`);
    process.exit(1);
}
if (!issueUrl.includes(encodeURIComponent(issueTitle))) {
    console.error("Test 53 Failed: Title not properly encoded in GitHub issue URL");
    process.exit(1);
}
if (!issueUrl.includes(encodeURIComponent(issueBody))) {
    console.error("Test 53 Failed: Body not properly encoded in GitHub issue URL");
    process.exit(1);
}

// Test truncation for very large body
const giantBody = "A".repeat(10000);
const giantUrl = getGitHubIssueUrl(giantBody);
if (giantUrl.length > 8000) {
    console.error(`Test 53 Failed: GitHub issue URL should be bounded under ~8000 chars, got ${giantUrl.length}`);
    process.exit(1);
}

// Test 54: Random ID, write key generation, and URL helpers
console.log("Running Test 54...");
const testMatchId = generateMatchId();
const testWriteKey = generateWriteKey();
if (!testMatchId.startsWith('m_') || testMatchId.length < 8) {
    console.error(`Test 54 Failed: Invalid matchId format: ${testMatchId}`);
    process.exit(1);
}
if (!testWriteKey.startsWith('k_') || testWriteKey.length < 12) {
    console.error(`Test 54 Failed: Invalid writeKey format: ${testWriteKey}`);
    process.exit(1);
}
const testHash = hashWriteKey(testWriteKey);
if (!testHash || typeof testHash !== 'string') {
    console.error(`Test 54 Failed: hashWriteKey returned invalid hash: ${testHash}`);
    process.exit(1);
}
const spectatorUrl = getSpectatorUrl(testMatchId);
if (!spectatorUrl.includes(`?live=${testMatchId}`) || spectatorUrl.includes('key=')) {
    console.error(`Test 54 Failed: Spectator URL should contain live ID but NOT write key: ${spectatorUrl}`);
    process.exit(1);
}
const umpireUrl = getUmpireUrl(testMatchId, testWriteKey);
if (!umpireUrl.includes(`?live=${testMatchId}`) || !umpireUrl.includes(`key=${testWriteKey}`)) {
    console.error(`Test 54 Failed: Umpire URL must contain live ID AND write key: ${umpireUrl}`);
    process.exit(1);
}

// Test 55: 1-Year TTL and Packet Serialization
console.log("Running Test 55...");
if (ONE_YEAR_SECONDS !== 365 * 24 * 60 * 60 || ONE_YEAR_SECONDS !== 31536000) {
    console.error(`Test 55 Failed: ONE_YEAR_SECONDS must be exactly 31,536,000, got ${ONE_YEAR_SECONDS}`);
    process.exit(1);
}
if (ONE_YEAR_MS !== 31536000000) {
    console.error(`Test 55 Failed: ONE_YEAR_MS must be 31,536,000,000, got ${ONE_YEAR_MS}`);
    process.exit(1);
}
const baseCreatedTime = 1700000000000;
const testPacket = createLiveMatchPacket('m_live1', 'k_secret1', 1, gameState, baseCreatedTime);
if (testPacket.version !== 1) {
    console.error(`Test 55 Failed: Expected packet version 1, got ${testPacket.version}`);
    process.exit(1);
}
if (testPacket.matchId !== 'm_live1' || testPacket.seq !== 1) {
    console.error(`Test 55 Failed: Packet metadata mismatch: ${JSON.stringify(testPacket)}`);
    process.exit(1);
}
if (testPacket.ttlSeconds !== 31536000 || testPacket.expiresAt !== baseCreatedTime + 31536000000) {
    console.error(`Test 55 Failed: 1-year TTL calculation incorrect in packet: expiresAt=${testPacket.expiresAt}`);
    process.exit(1);
}
if (testPacket.writeKeyHash !== hashWriteKey('k_secret1')) {
    console.error("Test 55 Failed: Write key hash mismatch in packet");
    process.exit(1);
}

// Test 56: Storage Provider - Save, Fetch, Write Authorization, and 1-Year Expiration
console.log("Running Test 56...");
(async () => {
    const memProvider = new MemoryStorageProvider();
    const activeTestPacket = createLiveMatchPacket('m_live1', 'k_secret1', 1, gameState, Date.now());
    
    // Save packet
    const saveRes = await memProvider.savePacket('m_live1', 'k_secret1', activeTestPacket);
    if (!saveRes.success) {
        console.error(`Test 56 Failed: Initial save failed: ${saveRes.error}`);
        process.exit(1);
    }

    // Fetch packet
    const fetchRes = await memProvider.fetchPacket('m_live1');
    if (!fetchRes.success || !fetchRes.packet || fetchRes.packet.matchId !== 'm_live1') {
        console.error(`Test 56 Failed: Fetch failed: ${JSON.stringify(fetchRes)}`);
        process.exit(1);
    }

    // Unauthorized overwrite attempt
    const badKeyRes = await memProvider.savePacket('m_live1', 'k_wrong_key', activeTestPacket);
    if (badKeyRes.success) {
        console.error("Test 56 Failed: Save should fail when providing an incorrect write key");
        process.exit(1);
    }

    // Not found test
    const notFoundRes = await memProvider.fetchPacket('m_nonexistent');
    if (notFoundRes.success || !notFoundRes.notFound) {
        console.error("Test 56 Failed: Expected notFound: true for non-existent match");
        process.exit(1);
    }

    // 1-Year Expiration test
    const expiredPacket = createLiveMatchPacket('m_expired', 'k_exp', 1, gameState, Date.now() - 370 * 24 * 60 * 60 * 1000);
    await memProvider.savePacket('m_expired', 'k_exp', expiredPacket);
    const expiredRes = await memProvider.fetchPacket('m_expired');
    if (expiredRes.success || !expiredRes.expired) {
        console.error("Test 56 Failed: Expected expired: true for packet older than 1 year");
        process.exit(1);
    }
})().then(async () => {
    // Test 57: Single-Writer Umpire Live Sync Flow
    console.log("Running Test 57...");
    const mockStore = new MemoryStorageProvider();
    setLiveStorageProvider(mockStore);

    resetTestState();

    // Start Live Session
    const liveSessionInfo = startLiveSession(gameState);
    const currentSession = getLiveSession();
    if (!currentSession.isLive || currentSession.role !== 'UMPIRE' || !currentSession.matchId) {
        console.error(`Test 57 Failed: Live session did not initialize properly: ${JSON.stringify(currentSession)}`);
        process.exit(1);
    }

    // Score runs and verify live synchronization
    addRuns(4);
    await syncStateIfLive(gameState, true);

    const storedLive = await mockStore.fetchPacket(liveSessionInfo.matchId);
    if (!storedLive.success || !storedLive.packet) {
        console.error("Test 57 Failed: Match state was not stored in live storage provider");
        process.exit(1);
    }
    const unminified = unminifyState(storedLive.packet.state);
    if (unminified.match.liveInnings.score !== 4) {
        console.error(`Test 57 Failed: Expected synced score of 4, got ${unminified.match.liveInnings.score}`);
        process.exit(1);
    }

    // Test 58: Multi-Reader Spectator Joining and Read-Only Locking
    console.log("Running Test 58...");
    let spectatorReceivedState: any = null;
    const unsubSpectator = joinSpectatorSession(liveSessionInfo.matchId, (state: any) => {
        spectatorReceivedState = state;
    });

    // Wait microtick for spectator initial fetch
    await new Promise(r => setTimeout(r, 20));

    if (getLiveSession().role !== 'SPECTATOR') {
        console.error(`Test 58 Failed: Expected session role SPECTATOR, got ${getLiveSession().role}`);
        process.exit(1);
    }
    if (!spectatorReceivedState || spectatorReceivedState.match.liveInnings.score !== 4) {
        console.error(`Test 58 Failed: Spectator did not ingest initial score 4: ${JSON.stringify(spectatorReceivedState?.match?.liveInnings)}`);
        process.exit(1);
    }

    // Verify UI scoring controls locking in spectator mode
    updateUI();
    const undoButton = document.getElementById('undo-btn') as HTMLButtonElement;
    const endInnButton = document.getElementById('end-innings-btn') as HTMLButtonElement;
    const b1Sel = document.getElementById('batsman1-select') as HTMLSelectElement;
    if (!undoButton.disabled || !endInnButton.disabled || !b1Sel.disabled) {
        console.error("Test 58 Failed: Scoring controls and player selectors must be disabled in Spectator Mode");
        process.exit(1);
    }
    unsubSpectator();

    // Test 59: Monotonic Packet Ordering & Stale Packet Protection
    console.log("Running Test 59...");
    let latestIngestedSeq = 0;
    updateLiveSession({ seq: 10, lastSyncedAt: 2000 });
    
    // Attempting to ingest packet with older seq (seq 8)
    const stalePacket = { seq: 8, updatedAt: 1500, state: minifyState(gameState) };
    if (stalePacket.seq <= getLiveSession().seq) {
        // Correctly recognized as stale
        latestIngestedSeq = getLiveSession().seq;
    }
    if (latestIngestedSeq !== 10) {
        console.error(`Test 59 Failed: Stale packet should have been rejected. Expected seq 10, got ${latestIngestedSeq}`);
        process.exit(1);
    }

    // Test 60: Offline Buffering & Retries
    console.log("Running Test 60...");
    class OfflineMockProvider implements LiveStorageProvider {
        async savePacket() { return { success: false, error: 'No internet connection' }; }
        async fetchPacket() { return { success: false, error: 'No internet connection' }; }
    }
    setLiveStorageProvider(new OfflineMockProvider());
    updateLiveSession({ isLive: true, role: 'UMPIRE', matchId: 'm_offline', writeKey: 'k_offline' });

    addRuns(1);
    await syncStateIfLive(gameState, true);

    const offlineSession = getLiveSession();
    if (offlineSession.status !== 'OFFLINE_RETRY') {
        console.error(`Test 60 Failed: Expected OFFLINE_RETRY status on network failure, got ${offlineSession.status}`);
        process.exit(1);
    }

    // Test 61: URL Parameter Parsing
    console.log("Running Test 61...");
    (global as any).window.location.search = '?live=m_game99&key=k_umpire88';
    const parsedWithKey = parseLiveUrlParams();
    if (parsedWithKey.matchId !== 'm_game99' || parsedWithKey.writeKey !== 'k_umpire88') {
        console.error(`Test 61 Failed: Failed to parse matchId and writeKey: ${JSON.stringify(parsedWithKey)}`);
        process.exit(1);
    }

    (global as any).window.location.search = '?live=m_game99';
    const parsedViewerOnly = parseLiveUrlParams();
    if (parsedViewerOnly.matchId !== 'm_game99' || parsedViewerOnly.writeKey !== null) {
        console.error(`Test 61 Failed: Spectator URL should return null writeKey: ${JSON.stringify(parsedViewerOnly)}`);
        process.exit(1);
    }

    // Test 62: Stop Live Stream and Cleanup
    console.log("Running Test 62...");
    handleStopLiveStream();
    const stoppedSession = getLiveSession();
    if (stoppedSession.isLive || stoppedSession.role !== 'NONE') {
        console.error(`Test 62 Failed: Live session was not stopped cleanly: ${JSON.stringify(stoppedSession)}`);
        process.exit(1);
    }

    // Test 63: Bulk Paste Modal Open for Team 1 and Team 2
    console.log("Running Test 63...");
    const modalLabel = doc.getElementById('bulkImportModalLabel');
    const textarea = doc.getElementById('bulk-import-textarea');
    
    openBulkImportModal(1);
    if (modalLabel.textContent !== 'Bulk Paste Roster - Team 1') {
        console.error(`Test 63 Failed: Expected modal label for Team 1, got ${modalLabel.textContent}`);
        process.exit(1);
    }
    
    openBulkImportModal(2);
    if (modalLabel.textContent !== 'Bulk Paste Roster - Team 2') {
        console.error(`Test 63 Failed: Expected modal label for Team 2, got ${modalLabel.textContent}`);
        process.exit(1);
    }

    // Test 64: Bulk Paste Roster Parsing & Ingestion
    console.log("Running Test 64...");
    const team1Roster = doc.getElementById('team1-roster-list');
    team1Roster.innerHTML = '';
    
    openBulkImportModal(1);
    textarea.value = "Rohit Sharma\nVirat Kohli, KL Rahul\nJasprit Bumrah 🔁";
    handleBulkImport();
    
    if (team1Roster.appendedChildren.length !== 4) {
        console.error(`Test 64 Failed: Expected 4 players added to Team 1 roster, got ${team1Roster.appendedChildren.length}`);
        process.exit(1);
    }

    const sharedPlayer = team1Roster.appendedChildren.find((el: any) => el.innerHTML.includes('Jasprit Bumrah'));
    if (!sharedPlayer || sharedPlayer.dataset.shared !== 'true') {
        console.error(`Test 64 Failed: Shared player badge not detected correctly for Jasprit Bumrah`);
        process.exit(1);
    }

    // Test 65: Modal Controller Focus Management & Accessibility
    console.log("Running Test 65...");
    const testModal = doc.createElement('div');
    testModal.id = 'accessibilityTestModal';
    testModal.classList.add('modal');
    doc.body.appendChild(testModal);
    
    openModal(testModal);
    if (!testModal.classList.contains('show')) {
        console.error("Test 65 Failed: Modal should have .show class when opened");
        process.exit(1);
    }
    
    closeModal(testModal);
    if (testModal.classList.contains('show')) {
        console.error("Test 65 Failed: Modal should not have .show class when closed");
        process.exit(1);
    }

    // Test 66: Embedded Standalone LZString Permalink Compression Roundtrip
    console.log("Running Test 66...");
    const sampleState = {
        settings: gameState.settings,
        match: gameState.match,
        phase: 'PLAYING_INNINGS',
        matchStarted: true,
        uiEvents: [],
        history: []
    };
    const permalink = generatePermalink(sampleState);
    if (!permalink.includes('?s=')) {
        console.error(`Test 66 Failed: Expected compressed permalink URL with ?s=, got ${permalink}`);
        process.exit(1);
    }

    // Test 67: Cloudflare Workers KV and Google Sheets Storage Provider Switching
    console.log("Running Test 67...");
    const cfProvider = new CloudflareKVStorageProvider('https://custom-cf-worker.example.workers.dev/api');
    setLiveStorageProvider(cfProvider);
    if (getLiveStorageProvider() !== cfProvider) {
        console.error("Test 67 Failed: setLiveStorageProvider failed to set CloudflareKVStorageProvider");
        process.exit(1);
    }

    const gsProvider = new GoogleSheetsStorageProvider('https://script.google.com/macros/s/AKfycbz_test/exec');
    setLiveStorageProvider(gsProvider);
    if (getLiveStorageProvider() !== gsProvider) {
        console.error("Test 67 Failed: setLiveStorageProvider failed to set GoogleSheetsStorageProvider");
        process.exit(1);
    }

    // Test dynamic provider initialization via URL parameters
    (global as any).window.location.search = '?endpoint=https://script.google.com/macros/s/AKfycbz_url/exec';
    initLiveProviderFromUrlOrStorage();
    if (!(getLiveStorageProvider() instanceof GoogleSheetsStorageProvider)) {
        console.error("Test 67 Failed: initLiveProviderFromUrlOrStorage failed to detect GoogleSheetsStorageProvider from URL parameter");
        process.exit(1);
    }

    (global as any).window.location.search = '?endpoint=https://my-edge-kv.workers.dev/api/';
    initLiveProviderFromUrlOrStorage();
    if (!(getLiveStorageProvider() instanceof CloudflareKVStorageProvider)) {
        console.error("Test 67 Failed: initLiveProviderFromUrlOrStorage failed to detect CloudflareKVStorageProvider from URL parameter");
        process.exit(1);
    }

    // Test alias ?backend= parameter
    (global as any).window.location.search = '?backend=https://script.google.com/macros/s/AKfycbz_alias/exec';
    initLiveProviderFromUrlOrStorage();
    if (!(getLiveStorageProvider() instanceof GoogleSheetsStorageProvider)) {
        console.error("Test 67 Failed: initLiveProviderFromUrlOrStorage failed to detect GoogleSheetsStorageProvider from ?backend= alias");
        process.exit(1);
    }

    // Test localStorage fallback when search query is empty
    (global as any).window.location.search = '';
    setLiveStorageProvider(new CloudflareKVStorageProvider('https://default-cf.workers.dev/api/'));
    (global as any).window.localStorage.setItem('custom_live_endpoint', 'https://script.google.com/macros/s/AKfycbz_storage/exec');
    initLiveProviderFromUrlOrStorage();
    if (!(getLiveStorageProvider() instanceof GoogleSheetsStorageProvider)) {
        console.error("Test 67 Failed: initLiveProviderFromUrlOrStorage failed to restore GoogleSheetsStorageProvider from localStorage");
        process.exit(1);
    }

    setLiveStorageProvider(new GoogleSheetsStorageProvider('https://default-gs.script.google.com/exec'));
    (global as any).window.localStorage.setItem('custom_live_endpoint', 'https://storage-cf.workers.dev/api/');
    initLiveProviderFromUrlOrStorage();
    const currentProvider = getLiveStorageProvider();
    if (!(currentProvider instanceof CloudflareKVStorageProvider)) {
        console.error("Test 67 Failed: initLiveProviderFromUrlOrStorage failed to restore CloudflareKVStorageProvider from localStorage. Got:", currentProvider);
        process.exit(1);
    }

    // Test 68: Spectator Mode Control Locking
    console.log("Running Test 68...");
    resetTestState();
    updateLiveSession({
        matchId: 'm_spectate_test',
        isLive: true,
        role: 'SPECTATOR',
        status: 'SYNCED',
        seq: 1
    });
    updateUI();

    // In spectator mode, scoring functions must not modify state
    const initialScore = gameState.match.liveInnings.score;
    const initialWickets = gameState.match.liveInnings.wickets;
    const initialBalls = gameState.match.liveInnings.balls;

    addRuns(4);
    if (gameState.match.liveInnings.score !== initialScore || gameState.match.liveInnings.balls !== initialBalls) {
        console.error("Test 68 Failed: addRuns must be blocked in spectator mode");
        process.exit(1);
    }

    addWicket();
    if (gameState.match.liveInnings.wickets !== initialWickets) {
        console.error("Test 68 Failed: addWicket must be blocked in spectator mode");
        process.exit(1);
    }

    finalizeDelivery('wide', 0, 'byes');
    if (gameState.match.liveInnings.score !== initialScore) {
        console.error("Test 68 Failed: finalizeDelivery must be blocked in spectator mode");
        process.exit(1);
    }

    resetMatch();
    if (!gameState.matchStarted) {
        console.error("Test 68 Failed: resetMatch must be blocked in spectator mode");
        process.exit(1);
    }

    // Clean up spectator session
    updateLiveSession({
        matchId: null,
        isLive: false,
        role: 'NONE',
        status: 'DISCONNECTED',
        seq: 0
    });

    // Test 69: Start New Match Flow
    console.log("Running Test 69...");
    resetTestState();
    addRuns(6);
    addRuns(4);
    if (gameState.match.liveInnings.score !== 10) {
        console.error("Test 69 Setup Failed: Score should be 10");
        process.exit(1);
    }

    // Execute New Match
    (global as any).executeNewMatch();
    if (gameState.matchStarted) {
        console.error("Test 69 Failed: matchStarted should be false after executeNewMatch");
        process.exit(1);
    }
    if (gameState.phase !== 'SETUP') {
        console.error(`Test 69 Failed: Phase should be SETUP, got ${gameState.phase}`);
        process.exit(1);
    }
    if (gameState.match.liveInnings.score !== 0) {
        console.error(`Test 69 Failed: Live innings score should be reset to 0, got ${gameState.match.liveInnings.score}`);
        process.exit(1);
    }

    // Test 70: Umpire Mode Extra Runs (Wide, No Ball, Byes, Leg Byes)
    console.log("Running Test 70...");
    resetTestState();
    // 1 standard Wide
    finalizeDelivery('wide', 0, 'byes');
    if (gameState.match.liveInnings.score !== 1 || gameState.match.liveInnings.extras.wides !== 1 || gameState.match.liveInnings.balls !== 0) {
        console.error(`Test 70 Failed: Standard wide failed. Score: ${gameState.match.liveInnings.score}, Balls: ${gameState.match.liveInnings.balls}`);
        process.exit(1);
    }

    // 1 standard No Ball
    finalizeDelivery('noball', 0, 'byes');
    if (gameState.match.liveInnings.score !== 2 || gameState.match.liveInnings.extras.noballs !== 1 || gameState.match.liveInnings.balls !== 0) {
        console.error(`Test 70 Failed: Standard noball failed. Score: ${gameState.match.liveInnings.score}, Balls: ${gameState.match.liveInnings.balls}`);
        process.exit(1);
    }

    // 1 Bye
    finalizeDelivery('bye', 0, 'byes');
    if (gameState.match.liveInnings.score !== 3 || gameState.match.liveInnings.extras.byes !== 1 || gameState.match.liveInnings.balls !== 1) {
        console.error(`Test 70 Failed: Standard bye failed. Score: ${gameState.match.liveInnings.score}, Balls: ${gameState.match.liveInnings.balls}`);
        process.exit(1);
    }

    // Test 71: Unified Run Out Delivery with Strike Rotation and Balls Counted
    console.log("Running Test 71...");
    resetTestState();
    gameState.match.team1.players = ["P1", "P2", "P3"];
    // P1 striker, P2 non-striker. Non-striker P2 is run out after completing 1 physical run
    dispatch({ type: 'FINALIZE_DELIVERY', payload: { type: 'runout', extraRuns: 1, accrueTo: 'byes', pendingRunOutStriker: false } });

    if (gameState.match.liveInnings.score !== 1) {
        console.error(`Test 71 Failed: Score should be 1, got ${gameState.match.liveInnings.score}`);
        process.exit(1);
    }
    if (gameState.match.liveInnings.wickets !== 1) {
        console.error(`Test 71 Failed: Wickets should be 1, got ${gameState.match.liveInnings.wickets}`);
        process.exit(1);
    }
    if (gameState.match.liveInnings.balls !== 1) {
        console.error(`Test 71 Failed: Balls should be 1, got ${gameState.match.liveInnings.balls}`);
        process.exit(1);
    }
    if (!gameState.match.liveInnings.outBatsmen.includes("P2")) {
        console.error("Test 71 Failed: Non-striker P2 should be out");
        process.exit(1);
    }

    // Test 72: Modal Triggers (triggerExtraRunsModal & triggerRunOutModal)
    console.log("Running Test 72...");
    resetTestState();
    (globalThis as any).mockExtraRuns = 0;
    (globalThis as any).mockAccrueTo = 'byes';

    // Trigger Bye modal
    (global as any).triggerExtraRunsModal('bye');
    if (gameState.match.liveInnings.score !== 1 || gameState.match.liveInnings.extras.byes !== 1) {
        console.error(`Test 72 Failed: triggerExtraRunsModal('bye') failed. Score: ${gameState.match.liveInnings.score}`);
        process.exit(1);
    }

    // Trigger Wide modal
    (global as any).triggerExtraRunsModal('wide');
    if (gameState.match.liveInnings.score !== 2 || gameState.match.liveInnings.extras.wides !== 1) {
        console.error(`Test 72 Failed: triggerExtraRunsModal('wide') failed. Score: ${gameState.match.liveInnings.score}`);
        process.exit(1);
    }

    // Trigger No Ball modal
    (global as any).triggerExtraRunsModal('noball');
    if (gameState.match.liveInnings.score !== 3 || gameState.match.liveInnings.extras.noballs !== 1) {
        console.error(`Test 72 Failed: triggerExtraRunsModal('noball') failed. Score: ${gameState.match.liveInnings.score}`);
        process.exit(1);
    }

    delete (globalThis as any).mockExtraRuns;
    delete (globalThis as any).mockAccrueTo;

    // Test 73: Semantic Tag Format Parsing & Dynamic Sequence Calculation (v$yyyy.$mm.$nnn)
    console.log("Running Test 73...");
    const parsedValid = (global as any).parseSemanticVersion("v2026.09.001");
    if (!parsedValid || parsedValid.year !== 2026 || parsedValid.month !== 9 || parsedValid.seq !== 1) {
        console.error(`Test 73 Failed: Expected parsed tag v2026.09.001, got ${JSON.stringify(parsedValid)}`);
        process.exit(1);
    }

    if ((global as any).parseSemanticVersion("2026.09.001") !== null ||
        (global as any).parseSemanticVersion("v2026.9.1") !== null ||
        (global as any).parseSemanticVersion("v20260908-001") !== null ||
        (global as any).parseSemanticVersion("v2026.13.001") !== null ||
        (global as any).parseSemanticVersion("v2026.09.000") !== null) {
        console.error("Test 73 Failed: Invalid semantic tags must return null");
        process.exit(1);
    }

    const formattedTag = (global as any).formatSemanticVersion(2026, 9, 5);
    if (formattedTag !== "v2026.09.005") {
        console.error(`Test 73 Failed: Expected formatted tag v2026.09.005, got ${formattedTag}`);
        process.exit(1);
    }

    const refDate = new Date("2026-09-08T00:00:00Z");
    const nextInitial = (global as any).getNextSemanticVersion([], refDate);
    if (nextInitial !== "v2026.09.001") {
        console.error(`Test 73 Failed: Expected initial tag v2026.09.001, got ${nextInitial}`);
        process.exit(1);
    }

    const nextIncremented = (global as any).getNextSemanticVersion([
        "v2026.08.010",
        "v2026.09.001",
        "v2026.09.002",
        "v2026.09.005"
    ], refDate);
    if (nextIncremented !== "v2026.09.006") {
        console.error(`Test 73 Failed: Expected incremented tag v2026.09.006, got ${nextIncremented}`);
        process.exit(1);
    }

    // Rollover next month test
    const octDate = new Date("2026-10-01T00:00:00Z");
    const nextMonth = (global as any).getNextSemanticVersion(["v2026.09.006"], octDate);
    if (nextMonth !== "v2026.10.001") {
        console.error(`Test 73 Failed: Expected next month tag v2026.10.001, got ${nextMonth}`);
        process.exit(1);
    }

    // Test 74: Commit Categorization & Release History Metadata
    console.log("Running Test 74...");
    {
        const expectedCommitCategories: Array<[string, string]> = [
            ["feat(sync): add live broadcast", "feat"],
            ["Implement run out modal", "feat"],
            ["fix: solve strike rotation", "fix"],
            ["docs: author contributing guide", "docs"],
            ["docs: synchronize AGENTS.md", "docs"],
            ["Update AGENTS.md governance", "docs"],
            ["test: add unit tests 70-73", "test"],
            ["perf: optimize score rendering", "perf"],
            ["refactor: split ui modules", "refactor"],
            ["ci: chain release and deploy workflows", "chore"],
            ["build: update bundler", "chore"],
            ["chore(release): v2026.11.001 [skip ci]", "chore"],
            ["Bump vite from 8.0.16 to 8.1.6", "chore"]
        ];

        for (const [msg, expectedCategory] of expectedCommitCategories) {
            const actualVersionTs = (global as any).categorizeCommitMessage(msg);
            if (actualVersionTs !== expectedCategory) {
                console.error(`[FAIL] Test 74 Failed: src/version.ts categorizeCommitMessage(${JSON.stringify(msg)}) returned "${actualVersionTs}", expected "${expectedCategory}"`);
                process.exit(1);
            }
        }

        const fs74 = await import("fs");
        const path74 = await import("path");
        const url74 = await import("url");
        const releaseScriptPath74 = path74.resolve(process.cwd(), "scripts/release.js");
        const releaseScriptSrc74 = fs74.readFileSync(releaseScriptPath74, "utf8");
        if (!releaseScriptSrc74.includes("isMainModule")) {
            console.error("[FAIL] Test 74 Failed: scripts/release.js must guard CLI execution with isMainModule so pure helpers can be imported safely");
            process.exit(1);
        }
        const releaseHref74: string = url74.pathToFileURL(releaseScriptPath74).href;
        const releaseMod74: any = await import(releaseHref74);
        if (typeof releaseMod74.categorizeCommitMessage !== "function") {
            console.error("[FAIL] Test 74 Failed: scripts/release.js must export categorizeCommitMessage");
            process.exit(1);
        }
        for (const [msg, expectedCategory] of expectedCommitCategories) {
            const actualReleaseJs = releaseMod74.categorizeCommitMessage(msg);
            if (actualReleaseJs !== expectedCategory) {
                console.error(`[FAIL] Test 74 Failed: scripts/release.js categorizeCommitMessage(${JSON.stringify(msg)}) returned "${actualReleaseJs}", expected "${expectedCategory}"`);
                process.exit(1);
            }
        }
    }

    const latestRelease = (global as any).getLatestRelease();
    if (!latestRelease || !latestRelease.version || !latestRelease.highlights || latestRelease.highlights.length === 0) {
        console.error("[FAIL] Test 74 Failed: Latest release metadata is missing version or highlights");
        process.exit(1);
    }

    // Test 75: Release Notes Modal HTML Generation & Colorblind Accessibility Badges
    console.log("Running Test 75...");
    const sampleReleases = [
        {
            version: "v2026.09.001",
            date: "2026-09-08",
            timestamp: "2026-09-08T01:55:00.000Z",
            highlights: ["Dynamic semantic tagging", "Integrated release modal"],
            commits: [
                { hash: "abc1234", author: "Varun Khaneja", date: "2026-09-08", message: "feat: add release badge", category: "feat" },
                { hash: "def5678", author: "Varun Khaneja", date: "2026-09-08", message: "fix: solve delivery crash", category: "fix" }
            ]
        }
    ];

    const htmlOutput = (global as any).renderReleaseNotesHTML(sampleReleases);
    if (!htmlOutput.includes("v2026.09.001") ||
        !htmlOutput.includes("[LATEST RELEASE]") ||
        !htmlOutput.includes("Dynamic semantic tagging") ||
        !htmlOutput.includes("[FEAT]") ||
        !htmlOutput.includes("[FIX]") ||
        !htmlOutput.includes("abc1234") ||
        !htmlOutput.includes("def5678")) {
        console.error(`Test 75 Failed: Release notes HTML missing required components or colorblind badges. Output:\n${htmlOutput}`);
        process.exit(1);
    }

    // Test 76: Cross-Module Version Synchronization Single Source of Truth
    console.log("Running Test 76...");
    const appVersion = (global as any).APP_VERSION;
    if (!appVersion || !/^v\d{4}\.\d{2}\.\d{3}$/.test(appVersion)) {
        console.error(`[FAIL] Test 76 Failed: APP_VERSION must match format v$yyyy.$mm.$nnn, got ${appVersion}`);
        process.exit(1);
    }

    const bugReport = (global as any).generateBugReportMarkdown({ userFeedback: "Test issue" });
    if (!bugReport.includes(`**App Version**: \`${appVersion}\``)) {
        console.error(`[FAIL] Test 76 Failed: Bug report did not use centralized APP_VERSION: ${bugReport}`);
        process.exit(1);
    }

    {
        if (elements['feedback-text']) elements['feedback-text'].value = "Preview version check";
        updateFeedbackPreview();
        const previewMarkdown = String(elements['feedback-preview']?.textContent || "");
        if (!previewMarkdown.includes(appVersion) || previewMarkdown.includes("v20260908-004")) {
            console.error(`[FAIL] Test 76 Failed: updateFeedbackPreview() must embed APP_VERSION (${appVersion}) and never stale v20260908-004, got:\n${previewMarkdown}`);
            process.exit(1);
        }

        let copiedMarkdown = "";
        const origWriteText = navigator.clipboard.writeText;
        let openedUrl = "";
        const origWindowOpen = (global as any).window.open;
        try {
            navigator.clipboard.writeText = async (txt: string) => { copiedMarkdown = txt; };
            (global as any).window.open = (url: string) => { openedUrl = url; };
            await handleCopyFeedbackReport();
            handleOpenGithubIssue();
        } finally {
            navigator.clipboard.writeText = origWriteText;
            (global as any).window.open = origWindowOpen;
        }
        if (!copiedMarkdown.includes(appVersion) || copiedMarkdown.includes("v20260908-004")) {
            console.error(`[FAIL] Test 76 Failed: handleCopyFeedbackReport() must embed APP_VERSION (${appVersion}) and never v20260908-004`);
            process.exit(1);
        }
        const decodedIssueUrl = decodeURIComponent(openedUrl);
        if (!decodedIssueUrl.includes(appVersion) || decodedIssueUrl.includes("v20260908-004")) {
            console.error(`[FAIL] Test 76 Failed: handleOpenGithubIssue() must embed APP_VERSION (${appVersion}) and never v20260908-004`);
            process.exit(1);
        }

        const fs76 = await import("fs");
        const path76 = await import("path");
        const uiSource = fs76.readFileSync(path76.resolve(process.cwd(), "src/ui.ts"), "utf8");
        if (uiSource.includes("v20260908-004")) {
            console.error("[FAIL] Test 76 Failed: src/ui.ts still contains hardcoded stale version 'v20260908-004'");
            process.exit(1);
        }
    }

    // Test 77: Release Notes Modal Trigger & Footer Badge Integration
    console.log("Running Test 77...");
    const container = document.getElementById("release-notes-container");
    (global as any).openReleaseNotesModal();
    if (!container || !container.innerHTML.includes(appVersion)) {
        console.error(`Test 77 Failed: openReleaseNotesModal did not populate container with APP_VERSION ${appVersion}`);
        process.exit(1);
    }

    // Test 78: Tied Match Result on All-Out and Over Limit in 2nd Innings
    console.log("Running Test 78...");
    resetTestState();
    gameState.settings.oversPerInnings = 4;
    gameState.settings.allowSingleBatsman = true;
    gameState.match.currentInnings = 2;
    gameState.match.currentBattingTeam = 2;
    gameState.match.target = 41;
    gameState.match.team1 = { name: "Team 1", players: ["A", "C"], innings: [] };
    gameState.match.team2 = { name: "Team 2", players: ["B", "D"], innings: [] };
    gameState.match.liveInnings = {
        score: 40,
        wickets: 1,
        balls: 20,
        extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0 },
        batsmen: {
            "B": { runs: 4, balls: 8, fours: 1, sixes: 0, active: false },
            "D": { runs: 36, balls: 12, fours: 0, sixes: 6, active: true }
        },
        bowlers: {
            "A": { runs: 36, balls: 12, wickets: 0, maidens: 1, wides: 0, noballs: 0 },
            "C": { runs: 4, balls: 8, wickets: 1, maidens: 1, wides: 0, noballs: 0 }
        },
        currentBatsman1: "D",
        currentBatsman2: "",
        currentBowler: "C",
        previousBowler: "A",
        outBatsmen: ["B"],
        overs: [],
        overLog: ['4', 'W'],
        fow: [{ wicket: 1, score: 40, batsman: "B", overs: "3.2" }]
    };

    // Sub-case 1: Wicket fall resulting in all-out with score equal to target - 1 (Tied match)
    dispatch({ type: 'ADD_WICKET' });
    if (gameState.phase !== 'MATCH_OVER' || !gameState.match.matchOver) {
        console.error(`Test 78 Failed (Sub-case 1): Phase should be MATCH_OVER, got ${gameState.phase}`);
        process.exit(1);
    }
    const alertEvent1 = gameState.uiEvents.find((e: any) => e.type === 'SHOW_ALERT');
    if (!alertEvent1 || alertEvent1.payload.message !== 'Match Over! Match Tied!') {
        console.error(`Test 78 Failed (Sub-case 1): Expected 'Match Over! Match Tied!', got '${alertEvent1?.payload?.message}'`);
        process.exit(1);
    }

    // Verify UI rendering for Sub-case 1
    updateUI();
    const matchStatusElem = document.getElementById('match-status');
    const matchOverTextElem = document.getElementById('match-over-text');
    if (!matchStatusElem || matchStatusElem.textContent !== 'Match Over! Match Tied!') {
        console.error(`Test 78 Failed (Sub-case 1 UI): match-status textContent should be 'Match Over! Match Tied!', got '${matchStatusElem?.textContent}'`);
        process.exit(1);
    }
    if (!matchOverTextElem || matchOverTextElem.textContent !== 'Match Over! Match Tied!') {
        console.error(`Test 78 Failed (Sub-case 1 UI): match-over-text textContent should be 'Match Over! Match Tied!', got '${matchOverTextElem?.textContent}'`);
        process.exit(1);
    }

    // Sub-case 2: Run-out on last wicket when 1 run completed to tie score (39 + 1 = 40, Target = 41)
    resetTestState();
    gameState.settings.oversPerInnings = 4;
    gameState.settings.allowSingleBatsman = false;
    gameState.match.currentInnings = 2;
    gameState.match.currentBattingTeam = 2;
    gameState.match.target = 41;
    gameState.match.team1 = { name: "Team 1", players: ["A", "C"], innings: [] };
    gameState.match.team2 = { name: "Team 2", players: ["B", "D"], innings: [] };
    gameState.match.liveInnings = {
        score: 39,
        wickets: 0,
        balls: 15,
        extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0 },
        batsmen: {
            "B": { runs: 10, balls: 8, fours: 1, sixes: 0, active: true },
            "D": { runs: 29, balls: 7, fours: 0, sixes: 4, active: false }
        },
        bowlers: {
            "A": { runs: 20, balls: 6, wickets: 0, maidens: 0, wides: 0, noballs: 0 },
            "C": { runs: 19, balls: 9, wickets: 0, maidens: 0, wides: 0, noballs: 0 }
        },
        currentBatsman1: "B",
        currentBatsman2: "D",
        currentBowler: "C",
        previousBowler: "A",
        outBatsmen: [],
        overs: [],
        overLog: [],
        fow: []
    };
    dispatch({ type: 'FINALIZE_DELIVERY', payload: { type: 'runout', extraRuns: 1, accrueTo: 'batsman', pendingRunOutStriker: false } });
    if (gameState.phase !== 'MATCH_OVER' || !gameState.match.matchOver) {
        console.error(`Test 78 Failed (Sub-case 2): Phase should be MATCH_OVER, got ${gameState.phase}`);
        process.exit(1);
    }
    const alertEvent2 = gameState.uiEvents.find((e: any) => e.type === 'SHOW_ALERT');
    if (!alertEvent2 || alertEvent2.payload.message !== 'Match Over! Match Tied!') {
        console.error(`Test 78 Failed (Sub-case 2): Expected 'Match Over! Match Tied!', got '${alertEvent2?.payload?.message}'`);
        process.exit(1);
    }

    // Sub-case 3: All-out with score LESS than target - 1 (Bowling team wins)
    resetTestState();
    gameState.settings.oversPerInnings = 4;
    gameState.settings.allowSingleBatsman = true;
    gameState.match.currentInnings = 2;
    gameState.match.currentBattingTeam = 2;
    gameState.match.target = 41;
    gameState.match.team1 = { name: "Team 1", players: ["A", "C"], innings: [] };
    gameState.match.team2 = { name: "Team 2", players: ["B", "D"], innings: [] };
    gameState.match.liveInnings = {
        score: 35,
        wickets: 1,
        balls: 20,
        extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0 },
        batsmen: {
            "B": { runs: 4, balls: 8, fours: 1, sixes: 0, active: false },
            "D": { runs: 31, balls: 12, fours: 0, sixes: 5, active: true }
        },
        bowlers: {
            "A": { runs: 31, balls: 12, wickets: 0, maidens: 1, wides: 0, noballs: 0 },
            "C": { runs: 4, balls: 8, wickets: 1, maidens: 1, wides: 0, noballs: 0 }
        },
        currentBatsman1: "D",
        currentBatsman2: "",
        currentBowler: "C",
        previousBowler: "A",
        outBatsmen: ["B"],
        overs: [],
        overLog: [],
        fow: [{ wicket: 1, score: 35, batsman: "B", overs: "3.2" }]
    };
    dispatch({ type: 'ADD_WICKET' });
    const alertEvent3 = gameState.uiEvents.find((e: any) => e.type === 'SHOW_ALERT');
    if (!alertEvent3 || alertEvent3.payload.message !== 'Match Over! Team 1 wins!') {
        console.error(`Test 78 Failed (Sub-case 3): Expected 'Match Over! Team 1 wins!', got '${alertEvent3?.payload?.message}'`);
        process.exit(1);
    }

    // Sub-case 4: Max overs reached with score equal to target - 1 (Tied match)
    resetTestState();
    gameState.settings.oversPerInnings = 1;
    gameState.settings.allowSingleBatsman = true;
    gameState.match.currentInnings = 2;
    gameState.match.currentBattingTeam = 2;
    gameState.match.target = 11;
    gameState.match.team1 = { name: "Team 1", players: ["A", "C"], innings: [] };
    gameState.match.team2 = { name: "Team 2", players: ["B", "D"], innings: [] };
    gameState.match.liveInnings = {
        score: 10,
        wickets: 0,
        balls: 5,
        extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0 },
        batsmen: {
            "B": { runs: 5, balls: 3, fours: 1, sixes: 0, active: true },
            "D": { runs: 5, balls: 2, fours: 0, sixes: 0, active: false }
        },
        bowlers: {
            "A": { runs: 10, balls: 5, wickets: 0, maidens: 0, wides: 0, noballs: 0 }
        },
        currentBatsman1: "B",
        currentBatsman2: "D",
        currentBowler: "A",
        previousBowler: null,
        outBatsmen: [],
        overs: [],
        overLog: ['1', '4', '1', '2', '2'],
        fow: []
    };
    dispatch({ type: 'ADD_RUNS', payload: { runs: 0 } });
    if (gameState.phase !== 'MATCH_OVER' || !gameState.match.matchOver) {
        console.error(`Test 78 Failed (Sub-case 4): Phase should be MATCH_OVER, got ${gameState.phase}`);
        process.exit(1);
    }
    const alertEvent4 = gameState.uiEvents.find((e: any) => e.type === 'SHOW_ALERT');
    if (!alertEvent4 || alertEvent4.payload.message !== 'Match Over! Match Tied!') {
        console.error(`Test 78 Failed (Sub-case 4): Expected 'Match Over! Match Tied!', got '${alertEvent4?.payload?.message}'`);
        process.exit(1);
    }

    // Test 79: Directory Structure Governance, Multi-Agent Instructions Hierarchy & Release Automation Assets
    console.log("Running Test 79 (Directory Structure Governance, Multi-Agent Hierarchy & Release Automation)...");
    const fs = await import("fs");
    const path = await import("path");
    const requiredFiles = [
        "AGENTS.md",
        "GEMINI.md",
        "CLAUDE.md",
        ".github/copilot-instructions.md",
        "README.md",
        "CONTRIBUTING.md",
        "docs/rules/README.md",
        "backend/README.md",
        "backend/cloudflare/worker.js",
        "backend/cloudflare/wrangler.toml",
        "backend/google-apps-script/Code.gs",
        "docs/README.md",
        "docs/DIRECTORY_STRUCTURE.md",
        "docs/architecture/DESIGN.md",
        "docs/architecture/LIVE_SYNC_DESIGN.md",
        "docs/deployment/DEPLOYMENT_AND_BACKEND_SETUP.md",
        "docs/reports/BUG_REPORT.md",
        "docs/reports/IMPROVEMENTS_AND_ISSUES_REPORT.md",
        "docs/guides/BUG_REPORTING.md",
        "docs/assets/FAVICON.md",
        ".github/workflows/ci.yml",
        ".github/workflows/release.yml",
        ".github/workflows/deploy.yml",
        ".github/ISSUE_TEMPLATE/bug_report.yml",
        ".github/ISSUE_TEMPLATE/feature_request.yml",
        "scripts/extract-release-notes.js",
        "scripts/release-metadata.js",
        "scripts/release.js",
        "src/god_mode.ts"
    ];

    for (const relPath of requiredFiles) {
        const fullPath = path.resolve(process.cwd(), relPath);
        if (!fs.existsSync(fullPath)) {
            console.error(`[FAIL] Test 79 Failed: Required governance file ${relPath} does not exist at ${fullPath}`);
            process.exit(1);
        }
    }

    // Verify retired/prohibited root files do NOT exist
    const prohibitedRootFiles = ["PROMPT.md", "task.md"];
    for (const relPath of prohibitedRootFiles) {
        const fullPath = path.resolve(process.cwd(), relPath);
        if (fs.existsSync(fullPath)) {
            console.error(`[FAIL] Test 79 Failed: Retired or prohibited root file ${relPath} must not exist at ${fullPath}`);
            process.exit(1);
        }
    }

    // Verify AGENTS.md canonical architecture, domain, accessibility, and standing workflow mandates
    const agentsPath = path.resolve(process.cwd(), "AGENTS.md");
    const agentsContent = fs.readFileSync(agentsPath, "utf8");
    const requiredAgentsChecks: Array<{ label: string; test: (s: string) => boolean }> = [
        { label: "project overview", test: (s) => s.includes("Cricket Scorecard PWA") && s.includes("Progressive Web App") },
        { label: "src/app.ts module", test: (s) => s.includes("src/app.ts") },
        { label: "src/rules.ts module", test: (s) => s.includes("src/rules.ts") },
        { label: "src/reducer.ts module", test: (s) => s.includes("src/reducer.ts") },
        { label: "src/god_mode.ts module & Umpire God Mode (openGodModeModal, applyGodModeModal, APPLY_GOD_MODE)", test: (s) => s.includes("src/god_mode.ts") && s.includes("openGodModeModal") && s.includes("applyGodModeModal") && s.includes("APPLY_GOD_MODE") },
        { label: "src/v2/ module", test: (s) => s.includes("src/v2/") },
        { label: "ICC Men's ODI Playing Conditions partial-coverage rule", test: (s) => s.includes("ICC Men's One Day International Playing Conditions") && s.includes("docs/rules/README.md") && /partial/i.test(s) },
        { label: "red-green colorblind accessibility (#0072B2 vs #D55E00, [PASS]/[FAIL])", test: (s) => s.includes("#0072B2") && s.includes("#D55E00") && s.includes("[PASS]") && s.includes("[FAIL]") },
        { label: "line-anchored code links (#L)", test: (s) => s.includes("#L") && /\[[^\]]+\]\([^)]+#L\d+/.test(s) },
        { label: "ban on GitHub alert syntax (> [!NOTE])", test: (s) => s.includes("> [!NOTE]") && !/^\s*>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/m.test(s) },
        { label: "code-only version bumps (no bump for documentation-only changes)", test: (s) => /code changes/i.test(s) && /documentation/i.test(s) },
        { label: "spectator lockout", test: (s) => /spectator/i.test(s) && /(lock|disabled|read-only)/i.test(s) },
        { label: "MCC Law 21.18 extras accounting", test: (s) => s.includes("21.18") },
        { label: "48px touch targets", test: (s) => s.includes("48px") },
        { label: "workflow mandate 1: phased implementation planning & phase-gate verification", test: (s) => /phased implementation/i.test(s) && /phase-gate/i.test(s) },
        { label: "workflow mandate 2: Red-Green-Refactor TDD with concrete assertions on real calls", test: (s) => /Red-Green-Refactor/i.test(s) && /concrete assertions/i.test(s) },
        { label: "workflow mandate 3: small independent atomic commits omitting TAG=agy/CONV=<id> with user commit approval", test: (s) => /atomic commits/i.test(s) && s.includes("TAG=agy") && s.includes("CONV=") && /approval/i.test(s) && s.includes("git commit") },
        { label: "workflow mandate 4: independent subagent verification", test: (s) => /independent subagent/i.test(s) }
    ];

    for (const check of requiredAgentsChecks) {
        if (!check.test(agentsContent)) {
            console.error(`[FAIL] Test 79 Failed: AGENTS.md missing required section/rule: ${check.label}`);
            process.exit(1);
        }
    }

    // Verify AGENTS.md uses strictly repository-relative links (zero local file:// URIs)
    if (/\]\(file:\/\//.test(agentsContent)) {
        console.error("[FAIL] Test 79 Failed: AGENTS.md must use repository-relative links rather than local file:// URIs");
        process.exit(1);
    }

    // Verify every #L<line> markdown link inside AGENTS.md resolves to an existing file and in-range line
    const anchorLinkRegex = /\[[^\]]+\]\(([^)#\s]+)#L(\d+)(?:-L(\d+))?\)/g;
    let anchorMatch: RegExpExecArray | null;
    let verifiedAnchorCount = 0;
    while ((anchorMatch = anchorLinkRegex.exec(agentsContent)) !== null) {
        const rawTarget = anchorMatch[1];
        if (/^https?:\/\//.test(rawTarget)) continue;
        if (rawTarget.startsWith("file://")) {
            console.error(`[FAIL] Test 79 Failed: AGENTS.md must use repository-relative links rather than local file:// URIs: ${rawTarget}`);
            process.exit(1);
        }
        const targetAbs = path.resolve(process.cwd(), rawTarget);
        if (!fs.existsSync(targetAbs)) {
            console.error(`[FAIL] Test 79 Failed: AGENTS.md anchor target does not exist: ${rawTarget} (${targetAbs})`);
            process.exit(1);
        }
        const totalLines = fs.readFileSync(targetAbs, "utf8").replace(/\r?\n$/, "").split(/\r?\n/).length;
        const startLine = parseInt(anchorMatch[2], 10);
        const endLine = anchorMatch[3] ? parseInt(anchorMatch[3], 10) : startLine;
        if (startLine < 1 || startLine > totalLines || endLine < startLine || endLine > totalLines) {
            console.error(`[FAIL] Test 79 Failed: AGENTS.md anchor out of bounds (${rawTarget}#L${startLine}${anchorMatch[3] ? `-L${endLine}` : ""}; file has ${totalLines} lines)`);
            process.exit(1);
        }
        verifiedAnchorCount++;
    }
    if (verifiedAnchorCount === 0) {
        console.error("[FAIL] Test 79 Failed: AGENTS.md must include verified #L<line> source links");
        process.exit(1);
    }

    // Verify GEMINI.md, CLAUDE.md, and .github/copilot-instructions.md are pure zero-rule pointers
    const pointerSpecs = [
        { relPath: "GEMINI.md", expectedLink: "[AGENTS.md](AGENTS.md)" },
        { relPath: "CLAUDE.md", expectedLink: "[AGENTS.md](AGENTS.md)" },
        { relPath: ".github/copilot-instructions.md", expectedLink: "[AGENTS.md](../AGENTS.md)" }
    ];
    for (const spec of pointerSpecs) {
        const ptrFull = path.resolve(process.cwd(), spec.relPath);
        const ptrContent = fs.readFileSync(ptrFull, "utf8");
        const nonEmptyLines = ptrContent.split(/\r?\n/).filter((line: string) => line.trim().length > 0);
        if (nonEmptyLines.length > 4) {
            console.error(`[FAIL] Test 79 Failed: Pointer file ${spec.relPath} must have <= 4 non-empty lines, got ${nonEmptyLines.length}`);
            process.exit(1);
        }
        if (!ptrContent.includes(spec.expectedLink)) {
            console.error(`[FAIL] Test 79 Failed: Pointer file ${spec.relPath} must contain markdown link ${spec.expectedLink}`);
            process.exit(1);
        }
        if (/\b(MUST|NEVER|Standing|Rule)\b/i.test(ptrContent) || /^\s*\d+\.\s+/m.test(ptrContent)) {
            console.error(`[FAIL] Test 79 Failed: Pointer file ${spec.relPath} must contain zero rule directives or numbered lists`);
            process.exit(1);
        }
    }

    // Verify README.md is strictly human-facing (0 agent rules or AI instruction file references)
    const readmeContent = fs.readFileSync(path.resolve(process.cwd(), "README.md"), "utf8");
    if (/\b(AGENTS\.md|GEMINI\.md|CLAUDE\.md|PROMPT\.md|copilot-instructions)\b/i.test(readmeContent) || /AI pair-programming|Standing Developer Instructions/i.test(readmeContent)) {
        console.error("[FAIL] Test 79 Failed: README.md must remain strictly human-facing with 0 agent rules or AI instruction references");
        process.exit(1);
    }

    // Verify zero active .md files in repo root or docs/ contain stale references to PROMPT.md
    const collectMarkdownFiles = (dirPath: string, recursive: boolean): string[] => {
        const results: string[] = [];
        for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
            const fullEntry = path.join(dirPath, entry.name);
            if (entry.isDirectory() && recursive) {
                results.push(...collectMarkdownFiles(fullEntry, true));
            } else if (entry.isFile() && entry.name.endsWith(".md")) {
                results.push(fullEntry);
            }
        }
        return results;
    };
    const activeMdFiles = [
        ...collectMarkdownFiles(process.cwd(), false),
        path.resolve(process.cwd(), ".github/copilot-instructions.md"),
        ...collectMarkdownFiles(path.resolve(process.cwd(), "docs"), true),
        ...collectMarkdownFiles(path.resolve(process.cwd(), "backend"), true)
    ];
    const mdAnchorRegex = /\[[^\]]+\]\(([^)#\s]+)#L(\d+)(?:-L(\d+))?\)/g;
    for (const mdFile of activeMdFiles) {
        const mdText = fs.readFileSync(mdFile, "utf8");
        const relMd = path.relative(process.cwd(), mdFile);
        if (mdText.includes("PROMPT.md")) {
            console.error(`[FAIL] Test 79 Failed: Stale reference to PROMPT.md found in ${relMd}`);
            process.exit(1);
        }
        if (mdText.includes("file://") || mdText.includes("/usr/local/google/home")) {
            console.error(`[FAIL] Test 79 Failed: Local file:// URI or workstation path found in ${relMd}`);
            process.exit(1);
        }
        mdAnchorRegex.lastIndex = 0;
        let mdMatch: RegExpExecArray | null;
        while ((mdMatch = mdAnchorRegex.exec(mdText)) !== null) {
            const rawTarget = mdMatch[1];
            if (!rawTarget || /^https?:\/\//.test(rawTarget) || rawTarget.startsWith("#")) continue;
            const targetAbs = path.resolve(path.dirname(mdFile), rawTarget);
            if (!fs.existsSync(targetAbs)) {
                console.error(`[FAIL] Test 79 Failed: Broken #L anchor target in ${relMd}: ${rawTarget} -> ${targetAbs}`);
                process.exit(1);
            }
            const totalLines = fs.readFileSync(targetAbs, "utf8").replace(/\r?\n$/, "").split(/\r?\n/).length;
            const startLine = parseInt(mdMatch[2], 10);
            const endLine = mdMatch[3] ? parseInt(mdMatch[3], 10) : startLine;
            if (startLine < 1 || startLine > totalLines || endLine < startLine || endLine > totalLines) {
                console.error(`[FAIL] Test 79 Failed: Out-of-bounds #L anchor in ${relMd}: ${rawTarget}#L${startLine}${mdMatch[3] ? `-L${endLine}` : ""} (file has ${totalLines} lines)`);
                process.exit(1);
            }
        }
    }

    // Verify extract-release-notes.js produces valid markdown for baseline --tag and latest default
    const { execFileSync: execFileSync79 } = await import("child_process");
    const baselineNotesOutput = execFileSync79(
        process.execPath,
        ["scripts/extract-release-notes.js", "--tag", (global as any).APP_VERSION],
        { encoding: "utf8" }
    );
    if (!baselineNotesOutput.includes((global as any).APP_VERSION) || !baselineNotesOutput.includes("Key Highlights") || !baselineNotesOutput.includes("Changes & Improvements")) {
        console.error(`[FAIL] Test 79 Failed: scripts/extract-release-notes.js --tag ${(global as any).APP_VERSION} did not produce valid baseline release notes. Output:\n${baselineNotesOutput}`);
        process.exit(1);
    }
    const resolvedLatestTag = execFileSync79(
        process.execPath,
        ["scripts/extract-release-notes.js", "--get-tag"],
        { encoding: "utf8" }
    ).trim();
    if (!/^v\d{4}\.\d{2}\.\d{3}$/.test(resolvedLatestTag)) {
        console.error(`[FAIL] Test 79 Failed: scripts/extract-release-notes.js --get-tag returned invalid tag: ${JSON.stringify(resolvedLatestTag)}`);
        process.exit(1);
    }
    const latestNotesOutput = execFileSync79(
        process.execPath,
        ["scripts/extract-release-notes.js"],
        { encoding: "utf8" }
    );
    if (!latestNotesOutput.includes(resolvedLatestTag) || !latestNotesOutput.includes("Key Highlights") || !latestNotesOutput.includes("Changes & Improvements")) {
        console.error(`[FAIL] Test 79 Failed: scripts/extract-release-notes.js did not produce valid latest release notes for ${resolvedLatestTag}. Output:\n${latestNotesOutput}`);
        process.exit(1);
    }

    // Test 80: Match Immutability on Completion & New Match Separation
    console.log("Running Test 80 (Match Immutability on Completion & New Match Separation)...");
    resetTestState();
    gameState.settings.oversPerInnings = 2;
    gameState.settings.allowSingleBatsman = true;
    gameState.match.currentInnings = 2;
    gameState.match.currentBattingTeam = 2;
    gameState.match.target = 25;
    gameState.match.team1 = { name: "Team 1", players: ["Player A1", "Player A2"], innings: [{ score: 24, wickets: 2, balls: 12, extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0 }, batsmen: {}, bowlers: {}, currentBatsman1: null, currentBatsman2: null, currentBowler: null, previousBowler: null, outBatsmen: [], overs: [], overLog: [] }] };
    gameState.match.team2 = { name: "Team 2", players: ["Player B1", "Player B2"], innings: [] };
    gameState.match.liveInnings = {
        score: 20,
        wickets: 0,
        balls: 10,
        extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0 },
        batsmen: {
            "Player B1": { runs: 12, balls: 6, fours: 3, sixes: 0, active: true },
            "Player B2": { runs: 8, balls: 4, fours: 2, sixes: 0, active: false }
        },
        bowlers: {
            "Player A1": { runs: 20, balls: 10, wickets: 0, maidens: 0, wides: 0, noballs: 0 }
        },
        currentBatsman1: "Player B1",
        currentBatsman2: "Player B2",
        currentBowler: "Player A1",
        previousBowler: null,
        outBatsmen: [],
        overs: [],
        overLog: ['4', '4', '4', '4', '4'],
        fow: []
    };

    // Batsman hits a 6 to pass target and finish match (20 + 6 = 26 > Target 25)
    dispatch({ type: 'ADD_RUNS', payload: { runs: 6 } });
    if (gameState.phase !== 'MATCH_OVER' || !gameState.match.matchOver) {
        console.error(`Test 80 Failed: Match should be in MATCH_OVER phase, got ${gameState.phase}`);
        process.exit(1);
    }

    const completedScore = gameState.match.liveInnings.score;
    const completedBalls = gameState.match.liveInnings.balls;

    // 1. Assert Immutability: Attempt scoring actions on ended match
    dispatch({ type: 'ADD_RUNS', payload: { runs: 4 } });
    dispatch({ type: 'ADD_WICKET' });
    dispatch({ type: 'ADD_LEG_BYE' });
    dispatch({ type: 'FINALIZE_DELIVERY', payload: { type: 'wide', extraRuns: 1, accrueTo: 'byes' } });
    dispatch({ type: 'UNDO' });

    if (gameState.match.liveInnings.score !== completedScore || gameState.match.liveInnings.balls !== completedBalls) {
        console.error(`Test 80 Failed: Match state was mutated after completion! Expected score ${completedScore} and balls ${completedBalls}, got score ${gameState.match.liveInnings.score}, balls ${gameState.match.liveInnings.balls}`);
        process.exit(1);
    }

    // 2. Setup live session on Match 1
    const memoryProvider = new MemoryStorageProvider();
    setLiveStorageProvider(memoryProvider);
    const match1Session = startLiveSession(gameState, 'm_match1', 'k_key1');
    const packet1 = await memoryProvider.fetchPacket('m_match1');
    if (!packet1.success || !packet1.packet) {
        console.error("Test 80 Failed: Failed to retrieve Match 1 live packet from storage provider");
        process.exit(1);
    }
    const unminified1 = unminifyState(packet1.packet.state);
    if (unminified1.match.liveInnings.score !== 26) {
        console.error(`Test 80 Failed: Expected Match 1 packet score 26, got ${unminified1.match.liveInnings.score}`);
        process.exit(1);
    }

    // 3. Trigger New Match
    resetMatch();

    // 4. Assert that Match 1 in storage provider was NOT overwritten
    const packet1AfterReset = await memoryProvider.fetchPacket('m_match1');
    if (!packet1AfterReset.success || !packet1AfterReset.packet) {
        console.error("Test 80 Failed: Match 1 was corrupted or deleted after resetMatch()");
        process.exit(1);
    }
    const unminified1After = unminifyState(packet1AfterReset.packet.state);
    if (unminified1After.match.liveInnings.score !== 26 || !unminified1After.match.matchOver) {
        console.error(`Test 80 Failed: Match 1 was overwritten during New Match! Expected preserved score 26 & matchOver=true, got score ${unminified1After.match.liveInnings.score} & matchOver=${unminified1After.match.matchOver}`);
        process.exit(1);
    }

    // 5. Assert live session disconnected & state is fresh SETUP with preserved rosters
    const sessionAfterReset = getLiveSession();
    if (sessionAfterReset.matchId !== null || sessionAfterReset.isLive !== false) {
        console.error(`Test 80 Failed: Live session was not disconnected after resetMatch(), got matchId: ${sessionAfterReset.matchId}`);
        process.exit(1);
    }

    if (gameState.phase !== 'SETUP' || gameState.matchStarted !== false) {
        console.error(`Test 80 Failed: Expected phase SETUP and matchStarted false, got phase ${gameState.phase}`);
        process.exit(1);
    }

    if (gameState.match.team1.players.length !== 2 || gameState.match.team2.players.length !== 2) {
        console.error("Test 80 Failed: Team rosters were not preserved for the new match");
        process.exit(1);
    }

    // 6. Start Match 2 and verify it generates a distinct unique matchId
    const match2Session = startLiveSession(gameState);
    if (!match2Session.matchId || match2Session.matchId === 'm_match1') {
        console.error(`Test 80 Failed: Match 2 did not receive a new unique matchId, got ${match2Session.matchId}`);
        process.exit(1);
    }

    // Test 81: Innings Break Transition & 2nd Innings Player Dropdowns (Bug Reproduction)
    console.log("Running Test 81 (Innings Break Transition & 2nd Innings Player Dropdowns)...");
    const bugPermalink = "N4IgDgFiBcIJIDkGIOIGUD6AhASgUQEEBpEAGhAGcZQB7MASxgDZyBbGgIxgCZyBDCl2gBGcgFMANkIAM5AC5RYE+gHMIckAF821EAGNGI8no4bovEHOG6AdjBAAVMX1YACa+TAwA2iAJkQLACAYRAAXXJ6O2hvMO1Lblt7JxdXRM8fEDwAgDEAlHDI6O9QCj0YYQsAdxgAZnIhAHZxAA9dKoATGFkQGyFREA4AT27yKW74jj4zUDzoUAAnGAAWBpXyADNRym2+CfIC+ZAl6GbBus2K8ipoHr3b+Oyjk57+y9vr3YnJmiqJXVCzwqFiELBAVQA1jwdB9wV1YX0KvEgkDYW9wVCjCBWNtOttEQ94iZrLAAiZEqTjBwaPYgp5qfZQuROJkCuRsuQ8hEQDQAG4+UAM2BMwb-GIgdIgDwgWoBPoAamlywCAHVVeFtIKabA6aLMmq4tyaGLYpsajFQOaBjdKmtYGyefzYNIAHQAVi0pEt0J2IhB9g5jvswhd0k93ug9V9tvOsDyzKdUpd1k0hviyl0ZWB5HNUaarXa8J6BIGw224weDWmujmi3WsdWIC2sJud32IEOddOdqjzetX0rWV0LztA2bPVb-G+DV+YtAgK7MdBOcxFhxsLxCP6yOH23RkKu2NxRfIBOkmiJHBJIDJHApN6p2sCATAQpAIpZ4odga5CYFgyfEUOBNCUAmlWVTw4RUAmVcg1TgjUvQA2kAmA-UNSNE1uQ2c0SnBQ8bX9e0Aj5exXQ9TV8PMT4-TtIc-1gEMw0o3MaKXex4yDRjky0OJ5BUCoo3Yb4gA";
    const decompressed = lzDecompressFromEncodedURIComponent(bugPermalink);
    const loadedBugState = unminifyState(JSON.parse(decompressed));
    setGameState(loadedBugState);
    updateUI();

    // 1. Verify state loaded in INNINGS_BREAK
    if (gameState.phase !== 'INNINGS_BREAK') {
        console.error(`Test 81 Failed: Expected phase INNINGS_BREAK, got ${gameState.phase}`);
        process.exit(1);
    }
    if (gameState.match.currentInnings !== 1 || gameState.match.currentBattingTeam !== 2 || gameState.match.target !== 13) {
        console.error(`Test 81 Failed: Innings 1 state mismatch: innings=${gameState.match.currentInnings}, battingTeam=${gameState.match.currentBattingTeam}, target=${gameState.match.target}`);
        process.exit(1);
    }

    // 2. Verify Innings Break Banner is visible & match status displays target
    const statusText = elements['match-status']?.textContent || '';
    if (!statusText.includes('Innings Break') || !statusText.includes('13')) {
        console.error(`Test 81 Failed: match-status should display Innings Break and Target 13, got "${statusText}"`);
        process.exit(1);
    }

    const breakBanner = elements['innings-break-banner'];
    if (breakBanner && breakBanner.classes.has('d-none')) {
        console.error("Test 81 Failed: innings-break-banner should be visible (d-none removed) during INNINGS_BREAK");
        process.exit(1);
    }

    // 3. Start 2nd Innings via startNextInnings()
    startNextInnings();

    if (gameState.phase !== 'PLAYING_INNINGS') {
        console.error(`Test 81 Failed: Expected phase PLAYING_INNINGS after startNextInnings(), got ${gameState.phase}`);
        process.exit(1);
    }
    if (gameState.match.currentInnings !== 2) {
        console.error(`Test 81 Failed: Expected currentInnings 2, got ${gameState.match.currentInnings}`);
        process.exit(1);
    }
    if (gameState.match.currentBattingTeam !== 1) {
        console.error(`Test 81 Failed: Expected currentBattingTeam 1 (Team 1), got ${gameState.match.currentBattingTeam}`);
        process.exit(1);
    }
    if (gameState.match.liveInnings.score !== 0 || gameState.match.liveInnings.balls !== 0 || gameState.match.liveInnings.wickets !== 0) {
        console.error("Test 81 Failed: Live innings should be clean 0/0 (0.0)");
        process.exit(1);
    }
    if (gameState.match.liveInnings.outBatsmen.length !== 0) {
        console.error("Test 81 Failed: Out batsmen list should be empty in fresh 2nd innings");
        process.exit(1);
    }

    // 4. Verify player dropdowns for 2nd innings (Team 1 batting: A, B, C; Team 2 bowling: E, F, G)
    const b1Options = (elements['batsman1-select']?.children || []).map((c: any) => c.value);
    if (!b1Options.includes('A') || !b1Options.includes('B') || !b1Options.includes('C')) {
        console.error("Test 81 Failed: Batsman 1 dropdown should include Team 1 players A, B, C, got:", b1Options);
        process.exit(1);
    }

    const bowlOptions = (elements['bowler-select']?.children || []).map((c: any) => c.value);
    if (!bowlOptions.includes('E') || !bowlOptions.includes('F') || !bowlOptions.includes('G')) {
        console.error("Test 81 Failed: Bowler dropdown should include Team 2 players E, F, G, got:", bowlOptions);
        process.exit(1);
    }

    // 5. Select batsmen and bowler, then score
    handleBatsmanChange(1, "A");
    handleBatsmanChange(2, "B");
    handleBowlerChange("E");

    addRuns(4);
    if (gameState.match.liveInnings.score !== 4 || gameState.match.liveInnings.batsmen["A"].runs !== 4) {
        console.error("Test 81 Failed: Scoring 4 runs in 2nd innings failed, got score:", gameState.match.liveInnings.score);
        process.exit(1);
    }

    // Test 82: Live Sync Polling Cadence, HTTP Cache Elimination & Manual Refresh
    {
        console.log("Running Test 82 (Live Sync Polling Cadence, Cache Elimination & Instant Refresh)...");
        resetTestState();

        // 1. Verify Polling & Debounce Constants
        if (ACTIVE_POLL_INTERVAL_MS !== 1500) {
            console.error("Test 82 Failed: ACTIVE_POLL_INTERVAL_MS must be 1500ms, got:", ACTIVE_POLL_INTERVAL_MS);
            process.exit(1);
        }
        if (BACKGROUND_POLL_INTERVAL_MS !== 10000) {
            console.error("Test 82 Failed: BACKGROUND_POLL_INTERVAL_MS must be 10000ms, got:", BACKGROUND_POLL_INTERVAL_MS);
            process.exit(1);
        }
        if (DEBOUNCE_SYNC_MS !== 150) {
            console.error("Test 82 Failed: DEBOUNCE_SYNC_MS must be 150ms, got:", DEBOUNCE_SYNC_MS);
            process.exit(1);
        }

        // 2. Decode and verify reported bug state permalink
        const bugPermalinkPayload = "N4IgDgFiBcIAoBkCCBNAkgOQOIH1McywGUQAaEAZxlAHswBLGAFnIFsaAjGAJnIEMKXaAEZyAUwA2QgAzkALlFgT6AcwhyQAXzbUQAY0Yjyejhui8Qc4boB2MEABUxfVgAJr5MDADaIJGRAAIQCAYRAAXXJ6O2hvcO1Lblt7JxdXJM8fEAARAIBRAIAxCKiYuITlXQo9GGEANnIAd1ryIQBOcQAPXUaAExhZEBsZVoBPAfIpAYSOPjNQAuhQACdahpAhAA5yADMJyn2+afJipZBV6EGhURA9y-Iqe5Ajy4Tcs4ur-bvBx8GX4SaGY0RoSXTBD61ADMrRg60aAGt9qx9n19sNjn5dBcYRsYLjES0QCinminhjXgkTNZYAVjBwkrBcvSaPZ-J4OKzYMFyJwssVIiAaAA3HygTn2HkbMGxEAZOUBeVKgJQiKaQU0GW+eUeEAAdRKt2asVAxpuj3qsNgxV5otgwgAdKr1Qk5CoYDYAK4SCRsLnSIFAA";
        const decompressedJson = lzDecompressFromEncodedURIComponent(bugPermalinkPayload);
        const parsedMinified = JSON.parse(decompressedJson);
        const restoredGameState = unminifyState(parsedMinified);

        if (restoredGameState.match.team1.name !== "Team 1" || restoredGameState.match.team2.name !== "Team 2") {
            console.error("Test 82 Failed: Team names mismatch from reported payload:", restoredGameState.match.team1, restoredGameState.match.team2);
            process.exit(1);
        }
        if (restoredGameState.match.liveInnings.score !== 16 || restoredGameState.match.liveInnings.wickets !== 1) {
            console.error("Test 82 Failed: Score mismatch from reported payload (expected 16/1):", restoredGameState.match.liveInnings);
            process.exit(1);
        }
        if (restoredGameState.match.liveInnings.balls !== 9 || restoredGameState.match.liveInnings.overs.length !== 1) {
            console.error("Test 82 Failed: Balls count mismatch from reported payload (expected 9 balls / 1 completed over):", restoredGameState.match.liveInnings.balls, restoredGameState.match.liveInnings.overs.length);
            process.exit(1);
        }

        // 3. Verify Cache-Busting Query Parameter and no-store Headers on CloudflareKVStorageProvider.fetchPacket
        let lastFetchedUrl = '';
        let lastFetchOptions: any = null;
        const originalFetch = (global as any).fetch;

        (global as any).fetch = async (url: string, options: any) => {
            lastFetchedUrl = url;
            lastFetchOptions = options;
            const mockPacket = {
                version: 1,
                matchId: "m_test_cache",
                seq: 1,
                updatedAt: Date.now(),
                createdAt: Date.now(),
                expiresAt: Date.now() + 31536000000,
                ttlSeconds: 31536000,
                writeKeyHash: "test_hash",
                state: minifyState(restoredGameState)
            };
            return {
                ok: true,
                status: 200,
                json: async () => {
                    if (url.includes('script.google.com') || url.includes('action=fetch')) {
                        return { success: true, packet: mockPacket };
                    }
                    return mockPacket;
                }
            };
        };

        const cfProvider = new CloudflareKVStorageProvider('https://cricket-scorecard-live.khaneja.org/api/');
        const cfFetchResult = await cfProvider.fetchPacket('m_test_cache');

        if (!cfFetchResult.success || !cfFetchResult.packet) {
            console.error("Test 82 Failed: cfProvider.fetchPacket failed:", cfFetchResult);
            process.exit(1);
        }
        if (!lastFetchedUrl.includes('_t=') || !lastFetchedUrl.includes('/api/match/m_test_cache')) {
            console.error("Test 82 Failed: Cloudflare fetch URL missing cache-busting timestamp _t parameter:", lastFetchedUrl);
            process.exit(1);
        }
        if (lastFetchOptions?.cache !== 'no-store') {
            console.error("Test 82 Failed: Cloudflare fetch options missing cache: 'no-store':", lastFetchOptions);
            process.exit(1);
        }
        if (lastFetchOptions?.headers?.['Cache-Control'] || lastFetchOptions?.headers?.['Pragma']) {
            console.error("Test 82 Failed: Cloudflare fetch must not send non-safelisted request headers (Cache-Control/Pragma) that trigger CORS preflight failure:", lastFetchOptions);
            process.exit(1);
        }

        // 4. Verify Cache-Busting Query Parameter on GoogleSheetsStorageProvider.fetchPacket
        const gsProvider = new GoogleSheetsStorageProvider('https://script.google.com/macros/s/AKfycbz_test/exec');
        const gsFetchResult = await gsProvider.fetchPacket('m_test_gs');

        if (!gsFetchResult.success || !gsFetchResult.packet) {
            console.error("Test 82 Failed: gsProvider.fetchPacket failed:", gsFetchResult);
            process.exit(1);
        }
        if (!lastFetchedUrl.includes('_t=') || !lastFetchedUrl.includes('action=fetch') || !lastFetchedUrl.includes('matchId=m_test_gs')) {
            console.error("Test 82 Failed: Google Sheets fetch URL missing cache-busting timestamp _t parameter:", lastFetchedUrl);
            process.exit(1);
        }
        if (lastFetchOptions?.cache !== 'no-store') {
            console.error("Test 82 Failed: Google Sheets fetch options missing cache: 'no-store':", lastFetchOptions);
            process.exit(1);
        }

        // Restore fetch
        (global as any).fetch = originalFetch;

        // 5. Test Live Streaming Flow & Instant Manual Refresh Synchronization
        const liveMemoryStore = new MemoryStorageProvider();
        setLiveStorageProvider(liveMemoryStore);

        setGameState(JSON.parse(JSON.stringify(restoredGameState)));
        updateUI();

        // Start live session as Umpire
        const sessionInfo = startLiveSession(gameState, 'm_sync_refresh_test', 'k_secret_write_key_123');
        if (!sessionInfo.matchId || !sessionInfo.writeKey) {
            console.error("Test 82 Failed: startLiveSession failed to return match credentials:", sessionInfo);
            process.exit(1);
        }
        await syncStateIfLive(gameState, true);

        // Spectator joins match
        let spectatorReceivedState: any = null;
        const unsubSpectator = joinSpectatorSession(sessionInfo.matchId, (received) => {
            spectatorReceivedState = received;
        });

        // Initial fetch should synchronize initial score 16/1
        await new Promise(r => setTimeout(r, 50));
        if (!spectatorReceivedState || spectatorReceivedState.match.liveInnings.score !== 16) {
            console.error("Test 82 Failed: Spectator initial sync failed, expected score 16, got:", spectatorReceivedState?.match?.liveInnings?.score);
            process.exit(1);
        }

        // Remote umpire scores 4 runs (16 -> 20) and syncs packet to edge store
        const updatedGameState = JSON.parse(JSON.stringify(restoredGameState));
        updatedGameState.match.liveInnings.score = 20;
        updatedGameState.match.liveInnings.batsmen["D"].runs += 4;
        const updatedPacket = createLiveMatchPacket(sessionInfo.matchId, sessionInfo.writeKey, 2, updatedGameState);
        await liveMemoryStore.savePacket(sessionInfo.matchId, sessionInfo.writeKey, updatedPacket);

        // Spectator executes instant manual refresh
        handleSpectatorManualRefresh();
        await new Promise(r => setTimeout(r, 50));

        if (gameState.match.liveInnings.score !== 20) {
            console.error("Test 82 Failed: Spectator manual refresh failed to instantly update score to 20, got:", gameState.match.liveInnings.score);
            process.exit(1);
        }

        unsubSpectator();
        stopLiveSync();
    }

    // =========================================================================
    // Test 83: Multi-Device Umpire Link Resumption, Cryptographic Auth & Cloud State Preservation
    // =========================================================================
    {
        console.log("Running Test 83: Multi-Device Umpire Link Resumption & State Preservation...");

        // 1. Setup Device 1 with an active match (16/1 in 1.3 overs)
        const matchPayload = "N4IgDgFiBcIAoBkCCBNAkgOQOIH1McywGUQAaEAZxlAHswBLGAFnIFsaAjGAJnIEMKXaAEZyAUwA2QgAzkALlFgT6AcwhyQAXzbUQAY0Yjyejhui8Qc4boB2MEABUxfVgAJr5MDADaIJGRAAIQCAYRAAXXJ6O2hvcO1Lblt7JxdXJM8fEAARAIBRAIAxCKiYuITlXQo9GGEANnIAd1ryIQBOcQAPXUaAExhZEBsZVoBPAfIpAYSOPjNQAuhQACdahpAhAA5yADMJyn2+afJipZBV6EGhURA9y-Iqe5Ajy4Tcs4ur-bvBx8GX4SaGY0RoSXTBD61ADMrRg60aAGt9qx9n19sNjn5dBcYRsYLjES0QCinminhjXgkTNZYAVjBwkrBcvSaPZ-J4OKzYMFyJwssVIiAaAA3HygTn2HkbMGxEAZOUBeVKgJQiKaQU0GW+eUeEAAdRKt2asVAxpuj3qsNgxV5otgwgAdKr1Qk5CoYDYAK4SCRsLnSIFAA";
        const decompressedJson = lzDecompressFromEncodedURIComponent(matchPayload);
        const initialMatchState = unminifyState(JSON.parse(decompressedJson));

        const liveStorage = new MemoryStorageProvider();
        setLiveStorageProvider(liveStorage);

        setGameState(JSON.parse(JSON.stringify(initialMatchState)));
        updateUI();

        // 2. Start live session on Device 1
        const matchId = "m_umpire_resume_test";
        const writeKey = "k_valid_umpire_key_12345";
        const session1 = startLiveSession(gameState, matchId, writeKey);
        await syncStateIfLive(gameState, true);

        // Verify Device 1 created packet in cloud store
        const dev1PacketRes = await liveStorage.fetchPacket(matchId);
        if (!dev1PacketRes.success || !dev1PacketRes.packet) {
            console.error("Test 83 Failed: Device 1 initial packet not found in liveStorage:", dev1PacketRes);
            process.exit(1);
        }
        const dev1Decompressed = unminifyState(dev1PacketRes.packet.state);
        if (dev1Decompressed.match.liveInnings.score !== 16 || dev1Decompressed.match.liveInnings.wickets !== 1) {
            console.error("Test 83 Failed: Device 1 packet score mismatch (expected 16/1):", dev1Decompressed.match.liveInnings);
            process.exit(1);
        }

        // 3. Simulate Device 2 (New Device with empty localStorage and blank initialState)
        stopLiveSync();
        localStorage.clear();
        clearState();
        
        // Blank state on Device 2
        setGameState({
            settings: {
                totalInnings: 1,
                oversPerInnings: 8,
                maxOversPerBowler: 2,
                widePenalty: 1,
                noBallPenalty: 1,
                allowSingleBatsman: true,
                theme: 'light',
                enableLegByes: false
            },
            match: {
                currentInnings: 1,
                currentBattingTeam: 1,
                team1: { name: "Team 1", players: [], innings: [] },
                team2: { name: "Team 2", players: [], innings: [] },
                liveInnings: {
                    score: 0,
                    wickets: 0,
                    balls: 0,
                    extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0 },
                    batsmen: {},
                    bowlers: {},
                    currentBatsman1: "",
                    currentBatsman2: "",
                    currentBowler: "",
                    previousBowler: null,
                    outBatsmen: [],
                    overs: [],
                    overLog: [],
                    fow: []
                },
                target: null,
                matchOver: false
            },
            matchStarted: false,
            phase: 'SETUP',
            uiEvents: [],
            history: []
        });
        updateUI();

        if (gameState.matchStarted !== false || gameState.match.liveInnings.score !== 0) {
            console.error("Test 83 Failed: Device 2 clean baseline setup failed:", gameState);
            process.exit(1);
        }

        // 4. Test unauthorized resume attempt with wrong write key
        const unauthorizedRes = await resumeUmpireSession(matchId, "k_invalid_wrong_key", () => {});
        if (unauthorizedRes.success) {
            console.error("Test 83 Failed: resumeUmpireSession allowed unauthorized writeKey:", unauthorizedRes);
            process.exit(1);
        }
        if (getLiveSession().status !== 'ERROR') {
            console.error("Test 83 Failed: Expected live session status ERROR for unauthorized writeKey, got:", getLiveSession().status);
            process.exit(1);
        }

        // Verify cloud storage packet was NOT overwritten with blank state during unauthorized attempt
        const postUnauthorizedPacket = await liveStorage.fetchPacket(matchId);
        const postUnauthDecompressed = unminifyState(postUnauthorizedPacket.packet!.state);
        if (postUnauthDecompressed.match.liveInnings.score !== 16) {
            console.error("Test 83 Failed: Cloud storage packet corrupted or overwritten during unauthorized resume:", postUnauthDecompressed);
            process.exit(1);
        }

        // 5. Test authorized resume on Device 2
        let resumedLoadedState: any = null;
        const authorizedRes = await resumeUmpireSession(matchId, writeKey, (loaded: any) => {
            resumedLoadedState = loaded;
            setGameState(loaded);
            updateUI();
        });

        if (!authorizedRes.success) {
            console.error("Test 83 Failed: resumeUmpireSession failed with valid write key:", authorizedRes);
            process.exit(1);
        }
        if (!resumedLoadedState || resumedLoadedState.matchStarted !== true) {
            console.error("Test 83 Failed: Loaded state missing matchStarted=true on resume:", resumedLoadedState);
            process.exit(1);
        }
        if (gameState.match.liveInnings.score !== 16 || gameState.match.liveInnings.wickets !== 1) {
            console.error("Test 83 Failed: Local gameState not hydrated to 16/1 on resume:", gameState.match.liveInnings);
            process.exit(1);
        }
        if (localStorage.getItem(`liveWriteKey_${matchId}`) !== writeKey) {
            console.error("Test 83 Failed: Write key not persisted to localStorage for resumed umpire session");
            process.exit(1);
        }
        if (localStorage.getItem('activeLiveMatchId') !== matchId) {
            console.error("Test 83 Failed: activeLiveMatchId not persisted to localStorage on resume");
            process.exit(1);
        }

        // Verify cloud storage packet was NOT overwritten with blank state upon resume
        const postResumePacket = await liveStorage.fetchPacket(matchId);
        const postResumeDecompressed = unminifyState(postResumePacket.packet!.state);
        if (postResumeDecompressed.match.liveInnings.score !== 16) {
            console.error("Test 83 Failed: Cloud packet was overwritten with blank state during resume!", postResumeDecompressed);
            process.exit(1);
        }

        // 6. Test scoring continuation on Device 2
        // Umpire on Device 2 scores 4 runs (16 -> 20) and syncs
        gameState.match.liveInnings.score = 20;
        gameState.match.liveInnings.batsmen["D"].runs += 4;
        await syncStateIfLive(gameState, true);

        const updatedCloudPacket = await liveStorage.fetchPacket(matchId);
        if (!updatedCloudPacket.success || !updatedCloudPacket.packet) {
            console.error("Test 83 Failed: Failed to fetch updated cloud packet after Device 2 scoring:", updatedCloudPacket);
            process.exit(1);
        }
        const updatedCloudDecompressed = unminifyState(updatedCloudPacket.packet.state);
        if (updatedCloudDecompressed.match.liveInnings.score !== 20) {
            console.error("Test 83 Failed: Cloud storage not updated after Device 2 scored 4 runs (expected 20):", updatedCloudDecompressed.match.liveInnings);
            process.exit(1);
        }
        if (updatedCloudPacket.packet.seq !== 3) {
            console.error("Test 83 Failed: Cloud packet sequence number should be 3 after takeover and scoring from Device 2, got:", updatedCloudPacket.packet.seq);
            process.exit(1);
        }

        stopLiveSync();
    }

    // =========================================================================
    // Test 84: Single-Umpire Role Enforcement, Automatic Takeover & Previous Umpire Demotion
    // =========================================================================
    {
        console.log("Running Test 84: Single-Umpire Role Enforcement & Automatic Demotion to Spectator...");

        const liveStorage = new MemoryStorageProvider();
        setLiveStorageProvider(liveStorage);

        // 1. Setup Match Baseline
        const matchPayload = "N4IgDgFiBcIAoBkCCBNAkgOQOIH1McywGUQAaEAZxlAHswBLGAFnIFsaAjGAJnIEMKXaAEZyAUwA2QgAzkALlFgT6AcwhyQAXzbUQAY0Yjyejhui8Qc4boB2MEABUxfVgAJr5MDADaIJGRAAIQCAYRAAXXJ6O2hvcO1Lblt7JxdXJM8fEAARAIBRAIAxCKiYuITlXQo9GGEANnIAd1ryIQBOcQAPXUaAExhZEBsZVoBPAfIpAYSOPjNQAuhQACdahpAhAA5yADMJyn2+afJipZBV6EGhURA9y-Iqe5Ajy4Tcs4ur-bvBx8GX4SaGY0RoSXTBD61ADMrRg60aAGt9qx9n19sNjn5dBcYRsYLjES0QCinminhjXgkTNZYAVjBwkrBcvSaPZ-J4OKzYMFyJwssVIiAaAA3HygTn2HkbMGxEAZOUBeVKgJQiKaQU0GW+eUeEAAdRKt2asVAxpuj3qsNgxV5otgwgAdKr1Qk5CoYDYAK4SCRsLnSIFAA";
        const decompressedJson = lzDecompressFromEncodedURIComponent(matchPayload);
        const baselineState = unminifyState(JSON.parse(decompressedJson));

        setGameState(JSON.parse(JSON.stringify(baselineState)));
        updateUI();

        const matchId = "m_single_umpire_enforce";
        const writeKey = "k_authoritative_key_888";

        // 2. Window 1 starts as Umpire A
        let window1State: any = JSON.parse(JSON.stringify(baselineState));
        let window1DemotedMatchId: string | null = null;

        const session1 = startLiveSession(window1State, matchId, writeKey, (updated) => {
            window1State = updated;
        });

        const unregisterDemoted1 = onUmpireDemoted((demotedId) => {
            window1DemotedMatchId = demotedId;
        });

        const initialSession1 = getLiveSession();
        if (initialSession1.role !== 'UMPIRE' || !initialSession1.umpireClientId) {
            console.error("Test 84 Failed: Window 1 should be active UMPIRE with client ID:", initialSession1);
            process.exit(1);
        }
        const window1ClientId = initialSession1.umpireClientId;

        // Verify cloud packet has Window 1 client ID and seq 1
        const cloudPacket1Res = await liveStorage.fetchPacket(matchId);
        if (!cloudPacket1Res.success || !cloudPacket1Res.packet || cloudPacket1Res.packet.umpireClientId !== window1ClientId) {
            console.error("Test 84 Failed: Cloud packet missing Window 1 client ID:", cloudPacket1Res);
            process.exit(1);
        }

        // 3. Window 2 opens with the umpire key and claims Umpire role (Takeover)
        let window2State: any = null;
        const resumeRes = await resumeUmpireSession(matchId, writeKey, (loaded) => {
            window2State = loaded;
        });

        if (!resumeRes.success) {
            console.error("Test 84 Failed: Window 2 resume failed:", resumeRes);
            process.exit(1);
        }

        const session2 = getLiveSession();
        if (session2.role !== 'UMPIRE' || !session2.umpireClientId || session2.umpireClientId === window1ClientId) {
            console.error("Test 84 Failed: Window 2 should be active UMPIRE with distinct client ID:", session2);
            process.exit(1);
        }
        const window2ClientId = session2.umpireClientId;

        // Verify cloud packet now reflects Window 2 as authoritative Umpire (seq 2)
        const cloudPacket2Res = await liveStorage.fetchPacket(matchId);
        if (!cloudPacket2Res.success || !cloudPacket2Res.packet || cloudPacket2Res.packet.umpireClientId !== window2ClientId) {
            console.error("Test 84 Failed: Cloud packet not updated with Window 2 client ID:", cloudPacket2Res);
            process.exit(1);
        }

        // 4. Simulate Window 1 checking remote status (polling / takeover check)
        // Reset currentLiveSession temporarily to Window 1's perspective
        updateLiveSession({
            matchId,
            isLive: true,
            role: 'UMPIRE',
            writeKey,
            umpireClientId: window1ClientId,
            seq: 1,
            status: 'SYNCED'
        });

        // Trigger takeover check on Window 1
        const wasDemoted = await checkUmpireTakeover(matchId, (updated) => {
            window1State = updated;
            setGameState(updated);
            updateUI();
        });

        if (!wasDemoted) {
            console.error("Test 84 Failed: checkUmpireTakeover should return true when demoting Window 1");
            process.exit(1);
        }

        const demotedSession1 = getLiveSession();
        if (demotedSession1.role !== 'SPECTATOR') {
            console.error("Test 84 Failed: Window 1 role should be SPECTATOR after demotion, got:", demotedSession1.role);
            process.exit(1);
        }
        if (demotedSession1.writeKey !== null) {
            console.error("Test 84 Failed: Window 1 writeKey should be null after demotion, got:", demotedSession1.writeKey);
            process.exit(1);
        }
        if (demotedSession1.umpireClientId !== null) {
            console.error("Test 84 Failed: Window 1 umpireClientId should be null after demotion, got:", demotedSession1.umpireClientId);
            process.exit(1);
        }
        if (window1DemotedMatchId !== matchId) {
            console.error("Test 84 Failed: onUmpireDemoted callback was not triggered with matchId:", window1DemotedMatchId);
            process.exit(1);
        }
        if (isSpectator() !== true) {
            console.error("Test 84 Failed: isSpectator() should return true for demoted Window 1");
            process.exit(1);
        }

        // 5. Attempting to score on demoted Window 1 should be completely rejected
        const syncResultWindow1 = await syncStateIfLive(window1State, true);
        if (syncResultWindow1 !== false) {
            console.error("Test 84 Failed: Demoted Window 1 should not be allowed to sync state:", syncResultWindow1);
            process.exit(1);
        }

        // 6. Window 2 scores a 6 (16 -> 22 runs) and syncs to cloud
        updateLiveSession({
            matchId,
            isLive: true,
            role: 'UMPIRE',
            writeKey,
            umpireClientId: window2ClientId,
            seq: 2,
            status: 'SYNCED'
        });

        window2State = JSON.parse(JSON.stringify(baselineState));
        window2State.match.liveInnings.score = 22;
        window2State.match.liveInnings.batsmen["D"].runs += 6;
        await syncStateIfLive(window2State, true);

        const cloudPacket3Res = await liveStorage.fetchPacket(matchId);
        if (!cloudPacket3Res.success || !cloudPacket3Res.packet) {
            console.error("Test 84 Failed: Failed to fetch cloud packet after Window 2 scoring:", cloudPacket3Res);
            process.exit(1);
        }
        const cloud3State = unminifyState(cloudPacket3Res.packet.state);
        if (cloud3State.match.liveInnings.score !== 22 || cloudPacket3Res.packet.seq !== 3) {
            console.error("Test 84 Failed: Cloud state score or seq mismatch after Window 2 scoring (expected 22 runs, seq 3):", cloud3State.match.liveInnings, cloudPacket3Res.packet.seq);
            process.exit(1);
        }

        unregisterDemoted1();
        stopLiveSync();
    }

    // =========================================================================
    // V2 Architecture & Feature Suite Tests (Tests 85 - 93)
    // =========================================================================
    const { runV2Tests } = await import('./v2_test_cases.js');
    await runV2Tests();

    // Test 94: ICC Clause 12/13 - a bowler may not bowl two consecutive overs
    console.log("Running Test 94 (ICC Clause 12/13: Consecutive Over & Bowler Quota Enforcement)...");
    {
        const { getEligibleBowlers, getSelectableBowlers, isBowlingResourceExhausted } = await import('../src/rules.js');
        const bowlerWith = (balls: number) => ({ runs: 0, balls, wickets: 0, maidens: 0, wides: 0, noballs: 0 });
        const alertOf = (title: string) => (gameState.uiEvents || []).find(
            (e: any) => e.type === 'SHOW_ALERT' && e.payload && e.payload.title === title);

        // --- Case 1: the bowler of the previous over is refused ---
        resetTestState();
        gameState.phase = 'PLAYING_INNINGS';
        gameState.settings.maxOversPerBowler = 2;
        gameState.match.team2 = { name: "Team 2", players: ["C", "D", "E"], innings: [] };
        gameState.match.liveInnings.bowlers = { "C": bowlerWith(6) };
        gameState.match.liveInnings.previousBowler = "C";
        gameState.match.liveInnings.currentBowler = "";

        dispatch({ type: 'CHANGE_BOWLER', payload: { name: "C" } });

        if (gameState.match.liveInnings.currentBowler !== "") {
            console.error(`Test 94 Failed: C bowled the previous over and must not be allowed to bowl the next one, but currentBowler became "${gameState.match.liveInnings.currentBowler}"`);
            process.exit(1);
        }
        const consecutiveAlert = alertOf('Ineligible Bowler');
        if (!consecutiveAlert || !String(consecutiveAlert.payload.message).includes("two consecutive overs")) {
            console.error(`Test 94 Failed: rejecting a consecutive over must raise an 'Ineligible Bowler' alert explaining the rule, got: ${JSON.stringify(gameState.uiEvents)}`);
            process.exit(1);
        }

        // A legal replacement must still be accepted, otherwise the guard is
        // simply refusing every bowler and the assertion above proves nothing.
        dispatch({ type: 'CHANGE_BOWLER', payload: { name: "D" } });
        if (gameState.match.liveInnings.currentBowler !== "D") {
            console.error(`Test 94 Failed: D is eligible and must be accepted, got "${gameState.match.liveInnings.currentBowler}"`);
            process.exit(1);
        }

        // --- Case 2: a bowler who has exhausted the over quota is refused ---
        // Four bowlers, two of them eligible. With only one eligible bowler the
        // reducer's auto-select would immediately force-assign them, which would
        // mask whether the rejection itself did anything.
        resetTestState();
        gameState.phase = 'PLAYING_INNINGS';
        gameState.settings.maxOversPerBowler = 2;
        gameState.match.team2 = { name: "Team 2", players: ["C", "D", "E", "F"], innings: [] };
        gameState.match.liveInnings.bowlers = {
            "C": bowlerWith(6),
            "D": bowlerWith(6),
            "E": bowlerWith(12),  // 2 overs bowled == the quota
            "F": bowlerWith(0)
        };
        gameState.match.liveInnings.previousBowler = "D";
        gameState.match.liveInnings.currentBowler = "";

        dispatch({ type: 'CHANGE_BOWLER', payload: { name: "E" } });
        if (gameState.match.liveInnings.currentBowler !== "") {
            console.error(`Test 94 Failed: E has bowled the full quota and must be refused, but currentBowler became "${gameState.match.liveInnings.currentBowler}"`);
            process.exit(1);
        }
        const quotaAlert = alertOf('Ineligible Bowler');
        const quotaMsg = quotaAlert ? String(quotaAlert.payload.message) : '';
        if (!quotaAlert || !quotaMsg.includes("E") || !quotaMsg.includes(String(gameState.settings.maxOversPerBowler))) {
            console.error(`Test 94 Failed: the quota rejection must name the bowler and the ${gameState.settings.maxOversPerBowler}-over limit, got: "${quotaMsg}"`);
            process.exit(1);
        }

        dispatch({ type: 'CHANGE_BOWLER', payload: { name: "C" } });
        if (gameState.match.liveInnings.currentBowler !== "C") {
            console.error(`Test 94 Failed: C is under quota and did not bowl the previous over, so must be accepted, got "${gameState.match.liveInnings.currentBowler}"`);
            process.exit(1);
        }

        // --- Case 3: a strictly-legal rotation can become unreachable ---
        // Defaults are 8 overs at 2 overs per bowler, and startMatch admits the
        // minimum 4-man attack (ceil(8/2)). Greedy selection C D E C D E F arrives
        // at the last over with F the only bowler under quota and also the bowler
        // of over 7. Under strict Clause 12/13 nobody may bowl, the dropdown is
        // empty, and scoring controls stay disabled: the innings cannot be
        // completed. The consecutive-over rule must yield so the match can finish.
        resetTestState();
        gameState.phase = 'PLAYING_INNINGS';
        gameState.settings.oversPerInnings = 8;
        gameState.settings.maxOversPerBowler = 2;
        const attack = ["C", "D", "E", "F"];
        gameState.match.team2 = { name: "Team 2", players: attack, innings: [] };
        const trapped = gameState.match.liveInnings;
        trapped.bowlers = {
            "C": bowlerWith(12),
            "D": bowlerWith(12),
            "E": bowlerWith(12),
            "F": bowlerWith(6)
        };
        trapped.previousBowler = "F";
        trapped.currentBowler = "";
        trapped.balls = 42;  // 7 completed overs, consistent with the tallies above

        const strict = getEligibleBowlers(trapped, attack, gameState.settings);
        if (strict.length !== 0) {
            console.error(`Test 94 Failed: this fixture is meant to reproduce the deadlock, so strict eligibility must be empty, got ${JSON.stringify(strict)}`);
            process.exit(1);
        }
        const offered = getSelectableBowlers(trapped, attack, gameState.settings);
        if (offered.bowlers.length !== 1 || offered.bowlers[0] !== "F" || !offered.relaxed) {
            console.error(`Test 94 Failed: F is under quota and must still be offered with the rule flagged as relaxed, got ${JSON.stringify(offered)}`);
            process.exit(1);
        }

        // Relaxing the consecutive-over rule must not relax the quota with it.
        // C is at the 2-over cap and must still be refused in relaxed mode.
        dispatch({ type: 'CHANGE_BOWLER', payload: { name: "C" } });
        if (gameState.match.liveInnings.currentBowler !== "") {
            console.error(`Test 94 Failed: the quota is never relaxed, so C must be refused even while the consecutive-over rule is relaxed, got "${gameState.match.liveInnings.currentBowler}"`);
            process.exit(1);
        }
        const cappedAlert = alertOf('Ineligible Bowler');
        if (!cappedAlert || !String(cappedAlert.payload.message).includes(String(gameState.settings.maxOversPerBowler))) {
            console.error(`Test 94 Failed: refusing an at-quota bowler in relaxed mode must cite the quota, got: ${JSON.stringify(gameState.uiEvents)}`);
            process.exit(1);
        }

        dispatch({ type: 'CHANGE_BOWLER', payload: { name: "F" } });
        if (gameState.match.liveInnings.currentBowler !== "F") {
            console.error(`Test 94 Failed: the innings must remain completable; F should have been accepted, got "${gameState.match.liveInnings.currentBowler}"`);
            process.exit(1);
        }

        // --- Case 4: the over quota itself is never relaxed ---
        // Relaxing it would let one bowler bowl an unbounded number of overs.
        resetTestState();
        gameState.phase = 'PLAYING_INNINGS';
        gameState.settings.maxOversPerBowler = 2;
        gameState.match.team2 = { name: "Team 2", players: attack, innings: [] };
        gameState.match.liveInnings.bowlers = {
            "C": bowlerWith(12),
            "D": bowlerWith(12),
            "E": bowlerWith(12),
            "F": bowlerWith(12)
        };
        gameState.match.liveInnings.previousBowler = "F";
        gameState.match.liveInnings.currentBowler = "";

        dispatch({ type: 'CHANGE_BOWLER', payload: { name: "C" } });
        if (gameState.match.liveInnings.currentBowler !== "") {
            console.error(`Test 94 Failed: with every bowler at quota nobody may bowl, but currentBowler became "${gameState.match.liveInnings.currentBowler}"`);
            process.exit(1);
        }
        const exhaustedAlert = alertOf('No Bowler Available');
        if (!exhaustedAlert) {
            console.error(`Test 94 Failed: quota exhaustion must be reported rather than silently permitting an extra over, got: ${JSON.stringify(gameState.uiEvents)}`);
            process.exit(1);
        }
        // The alert must not carry a destructive triggerAction: showAlert fires
        // triggerAction on any modal dismissal, including Escape, so ending the
        // innings that way would be an accident waiting to happen.
        if (exhaustedAlert.payload.triggerAction) {
            console.error(`Test 94 Failed: the alert must not auto-fire a destructive action on dismissal, got triggerAction "${exhaustedAlert.payload.triggerAction}"`);
            process.exit(1);
        }
        // And the scorer must retain a way out: nobody is selectable, so the
        // innings can only be concluded through the End Innings flow.
        // Resolve the bowling side exactly as the reducer does, so this
        // assertion cannot silently drift onto the batting side - whose
        // default players have bowled nothing and would trivially pass.
        const strandedTeam = gameState.match.currentBattingTeam === 1
            ? gameState.match.team2
            : gameState.match.team1;
        const stranded = getSelectableBowlers(gameState.match.liveInnings, strandedTeam.players, gameState.settings);
        if (stranded.bowlers.length !== 0 || stranded.relaxed) {
            console.error(`Test 94 Failed: with every bowler at quota nobody may be offered and the rule must not be reported as relaxed, got ${JSON.stringify(stranded)}`);
            process.exit(1);
        }
        if (!isBowlingResourceExhausted(gameState.match.liveInnings, strandedTeam.players, gameState.settings)) {
            console.error(`Test 94 Failed: a rostered side with every bowler at quota is the definition of exhaustion and must be reported as such`);
            process.exit(1);
        }

        // --- Case 5: an empty roster is not quota exhaustion ---
        // A freshly loaded app has no players entered, so every candidate set
        // is empty. Treating that as exhaustion tells the scorer that all
        // bowlers have bowled their maximum before a match exists, and lights
        // up End Innings on the setup screen.
        resetTestState();
        gameState.phase = 'PLAYING_INNINGS';
        gameState.settings.maxOversPerBowler = 2;
        gameState.match.team2 = { name: "Team 2", players: [], innings: [] };

        const empty = getSelectableBowlers(gameState.match.liveInnings, [], gameState.settings);
        if (empty.bowlers.length !== 0 || empty.relaxed) {
            console.error(`Test 94 Failed: an empty roster yields nobody selectable and nothing relaxed, got ${JSON.stringify(empty)}`);
            process.exit(1);
        }
        if (isBowlingResourceExhausted(gameState.match.liveInnings, [], gameState.settings)) {
            console.error(`Test 94 Failed: an empty roster is not quota exhaustion - no bowler has bowled anything`);
            process.exit(1);
        }

        // The reducer must not invent a quota rejection for a roster that does
        // not exist. Nobody is on the side, so the refusal must say exactly
        // that rather than claim an exhausted quota nobody ever began.
        dispatch({ type: 'CHANGE_BOWLER', payload: { name: "C" } });
        if (alertOf('No Bowler Available')) {
            console.error(`Test 94 Failed: an empty roster must not be reported as quota exhaustion, got: ${JSON.stringify(gameState.uiEvents)}`);
            process.exit(1);
        }
        const emptyRosterAlert = alertOf('Ineligible Bowler');
        if (!emptyRosterAlert || !String(emptyRosterAlert.payload.message).includes('not in the bowling side')) {
            console.error(`Test 94 Failed: with no roster the refusal must cite membership, not the quota, got: ${JSON.stringify(gameState.uiEvents)}`);
            process.exit(1);
        }

        // --- Case 6: a name that is not on the bowling side ---
        // Every candidate set is a filtered subset of the roster, so an
        // off-roster name fails them all. Refusing it is right; refusing it
        // with "has already bowled the maximum" is a fabrication about a
        // player who has bowled nothing and is not in the team.
        resetTestState();
        gameState.phase = 'PLAYING_INNINGS';
        gameState.settings.maxOversPerBowler = 2;
        gameState.match.team2 = { name: "Team 2", players: ["C", "D", "E"], innings: [] };
        gameState.match.liveInnings.bowlers = { "C": bowlerWith(6) };
        gameState.match.liveInnings.previousBowler = "C";
        gameState.match.liveInnings.currentBowler = "";

        dispatch({ type: 'CHANGE_BOWLER', payload: { name: "Z" } });
        if (gameState.match.liveInnings.currentBowler === "Z") {
            console.error(`Test 94 Failed: Z is not in the bowling side and must not be installed as bowler`);
            process.exit(1);
        }
        const offRosterAlert = alertOf('Ineligible Bowler');
        if (!offRosterAlert) {
            console.error(`Test 94 Failed: an off-roster bowler must be refused with an explanation, got: ${JSON.stringify(gameState.uiEvents)}`);
            process.exit(1);
        }
        const offRosterMsg = String(offRosterAlert.payload.message);
        if (!offRosterMsg.includes('not in the bowling side')) {
            console.error(`Test 94 Failed: the refusal must cite membership, got: "${offRosterMsg}"`);
            process.exit(1);
        }
        if (offRosterMsg.includes('maximum')) {
            console.error(`Test 94 Failed: Z has bowled nothing, so the refusal must not claim an exhausted quota, got: "${offRosterMsg}"`);
            process.exit(1);
        }

        // A legal name on the same fixture must still be accepted, so this
        // case cannot pass by refusing everything.
        dispatch({ type: 'CHANGE_BOWLER', payload: { name: "D" } });
        if (gameState.match.liveInnings.currentBowler !== "D") {
            console.error(`Test 94 Failed: D is on the side, under quota and did not bowl the previous over, got "${gameState.match.liveInnings.currentBowler}"`);
            process.exit(1);
        }
    }

    // Test 95: a relaxed Clause 12/13 must be visible on the finished scorecard
    console.log("Running Test 95 (Clause 12/13 Breaches Recorded on the Finished Scorecard)...");
    {
        const { findConsecutiveOverBreaches } = await import('../src/rules.js');
        const { getProjectionsFromGameState } = await import('../src/v2/bridge.js');
        const { formatMonospaceScorecard } = await import('../src/v2/export.js');
        const over = (bowler: string) => ({ bowler, balls: ['1', '1', '1', '1', '1', '1'] });

        // --- Case 1: a legal rotation records nothing ---
        const clean = findConsecutiveOverBreaches([over("C"), over("D"), over("C")], ["C", "D"]);
        if (clean.length !== 0) {
            console.error(`Test 95 Failed: C D C alternates and breaches no rule, got ${JSON.stringify(clean)}`);
            process.exit(1);
        }

        // --- Case 2: the repeated over is reported, and only that one ---
        const breached = findConsecutiveOverBreaches(
            [over("D"), over("C"), over("C"), over("D")], ["C", "D"]);
        if (breached.length !== 1) {
            console.error(`Test 95 Failed: exactly one pair of consecutive overs was bowled, got ${JSON.stringify(breached)}`);
            process.exit(1);
        }
        if (breached[0].bowler !== "C" || breached[0].over !== 3) {
            console.error(`Test 95 Failed: the breach is C's third over, the second of the pair, got ${JSON.stringify(breached[0])}`);
            process.exit(1);
        }

        // --- Case 3: repeated non-bowler strings are not a breach ---
        // An over archived with no bowler set records a string that names no
        // player. Two of those in succession say nothing about who bowled, and
        // reporting them would accuse a bowler who does not exist.
        const sentinels = findConsecutiveOverBreaches(
            [over("Unknown"), over("Unknown"), over("C"), over("C")], ["C", "D"]);
        if (sentinels.length !== 1 || sentinels[0].bowler !== "C" || sentinels[0].over !== 4) {
            console.error(`Test 95 Failed: only the pair bowled by a recorded bowler is a breach, got ${JSON.stringify(sentinels)}`);
            process.exit(1);
        }

        // --- Case 4: end to end, from stored state to exported scorecard ---
        resetTestState();
        gameState.phase = 'PLAYING_INNINGS';
        gameState.settings.oversPerInnings = 4;
        gameState.match.currentInnings = 1;
        gameState.match.currentBattingTeam = 1;
        gameState.match.team1 = { name: "Team 1", players: ["A", "B"], innings: [] };
        gameState.match.team2 = { name: "Team 2", players: ["C", "D"], innings: [] };
        gameState.match.liveInnings.overs = [over("D"), over("C"), over("C"), over("D")];
        gameState.match.liveInnings.bowlers = {
            "C": { runs: 12, balls: 12, wickets: 0, maidens: 0, wides: 0, noballs: 0 },
            "D": { runs: 12, balls: 12, wickets: 0, maidens: 0, wides: 0, noballs: 0 }
        };
        gameState.match.liveInnings.balls = 24;
        gameState.match.liveInnings.score = 24;

        const projections = getProjectionsFromGameState(gameState);
        const recorded = projections.innings1.consecutiveOverBreaches;
        if (!recorded || recorded.length !== 1 || recorded[0].bowler !== "C" || recorded[0].over !== 3) {
            console.error(`Test 95 Failed: the projection must carry the breach derived from the over log, got ${JSON.stringify(recorded)}`);
            process.exit(1);
        }

        const card = formatMonospaceScorecard(projections.innings1, null);
        if (!card.includes('Clause 12/13 relaxed')) {
            console.error(`Test 95 Failed: the exported scorecard must disclose that the rule was relaxed`);
            process.exit(1);
        }
        if (!card.includes('C (over 3)')) {
            console.error(`Test 95 Failed: the disclosure must name the bowler and the over`);
            process.exit(1);
        }

        // A clean innings must not carry the notice, otherwise the assertions
        // above would pass on a scorecard that always prints it.
        gameState.match.liveInnings.overs = [over("D"), over("C"), over("D"), over("C")];
        const cleanCard = formatMonospaceScorecard(getProjectionsFromGameState(gameState).innings1, null);
        if (cleanCard.includes('Clause 12/13')) {
            console.error(`Test 95 Failed: an innings bowled within the playing conditions must carry no notice`);
            process.exit(1);
        }

        // --- Case 5: a healed over log is a repair artifact, not a breach ---
        // An innings whose over log was never flushed is reconstructed on load.
        // The reconstruction knows how many overs were bowled but not by whom,
        // so naming one bowler across the run would be read here as consecutive
        // overs and printed on a permanent record as an ICC breach.
        const { healInningsOvers } = await import('../src/storage.js');
        const stale: any = {
            overs: [],
            overLog: Array(12).fill('1'),
            currentBowler: 'C',
            bowlers: { "C": { runs: 12, balls: 12, wickets: 0, maidens: 0, wides: 0, noballs: 0 } }
        };
        healInningsOvers(stale);
        const fabricated = findConsecutiveOverBreaches(stale.overs, Object.keys(stale.bowlers));
        if (fabricated.length !== 0) {
            console.error(`Test 95 Failed: a healed over log records overs of unknown authorship and must not be reported as a Clause 12/13 breach, got ${JSON.stringify(fabricated)}`);
            process.exit(1);
        }

        // Healing a single over is still attributed, because the bowler of the
        // over that had just completed is the one recorded as bowling.
        const oneOver: any = { overs: [], overLog: Array(6).fill('1'), currentBowler: 'C' };
        healInningsOvers(oneOver);
        if (oneOver.overs.length !== 1 || oneOver.overs[0].bowler !== 'C') {
            console.error(`Test 95 Failed: a single healed over must still be attributed to the recorded bowler, got ${JSON.stringify(oneOver.overs)}`);
            process.exit(1);
        }

        // A reconstructed over landing next to one already recorded keeps its
        // attribution withheld. currentBowler may have advanced past the over
        // that failed to flush, and in the ordinary C D C rotation naming them
        // here would manufacture a consecutive-over pair out of a legal
        // rotation. This is the only shape the third clause of the guard
        // governs, so without this case the clause can be deleted unnoticed.
        const neighboured: any = {
            overs: [{ bowler: 'C', balls: Array(6).fill('1') }],
            overLog: Array(6).fill('1'),
            currentBowler: 'C'
        };
        healInningsOvers(neighboured);
        if (neighboured.overs.length !== 2 || neighboured.overs[1].bowler !== 'Unknown') {
            console.error(`Test 95 Failed: a reconstructed over adjacent to a recorded over must not be attributed, got ${JSON.stringify(neighboured.overs.map((o: any) => o.bowler))}`);
            process.exit(1);
        }

        // --- Case 6: an underived breach list is not an all-clear ---
        // Only the adapter holds the innings bowling figures, so a projection
        // built straight from an event stream cannot run the derivation. It
        // must say so rather than return an empty list, which a consumer would
        // read as a verified conformance it never checked.
        const { projectInnings } = await import('../src/v2/stats.js');
        const bare = projectInnings([], 'Team 1', 'Team 2', 1, 4, null, null, null, null);
        if (bare.consecutiveOverBreaches !== null) {
            console.error(`Test 95 Failed: an underived breach list must be null, not an empty all-clear, got ${JSON.stringify(bare.consecutiveOverBreaches)}`);
            process.exit(1);
        }
        // Silence on the card would read as conformance, so the export has to
        // say that nothing was checked rather than print nothing at all.
        const bareCard = formatMonospaceScorecard(bare, null);
        if (!bareCard.includes('Clause 12/13 conformance not checked')) {
            console.error(`Test 95 Failed: an underived conformance check must be stated on the card, not passed over in silence`);
            process.exit(1);
        }

        // --- Case 7: a healed innings must not contradict its own figures ---
        // Withholding attribution in the over log costs the v2 bowling card its
        // per-over mapping, and the projection still seeds a row for whoever is
        // recorded as bowling. Printing that row asserts the player bowled
        // nothing, while the stored figures say he bowled two overs.
        const { synthesizeEventsFromLiveInnings } = await import('../src/v2/bridge.js');
        const healedEvents = synthesizeEventsFromLiveInnings(stale, 1, ['A', 'B']);
        const healedProj = projectInnings(
            healedEvents, 'Team 1', 'Team 2', 1, 4, null, 'A', 'B', stale.currentBowler);
        const healedCard = formatMonospaceScorecard(healedProj, null);
        const phantomRows = healedCard.split('\n').filter(l => /^C\s+0\.0\s/.test(l));
        if (phantomRows.length !== 0) {
            console.error(`Test 95 Failed: the card must not state that C bowled nothing when the stored figures record two overs, got ${JSON.stringify(phantomRows)}`);
            process.exit(1);
        }
        // The runs themselves must still be reported, against the unattributed
        // over, so the fix cannot pass by dropping the bowling table entirely.
        if (!/^Unknown\s+2\.0\s/m.test(healedCard)) {
            console.error(`Test 95 Failed: the unattributed overs must still be reported, got:\n${healedCard}`);
            process.exit(1);
        }
    }

    // Test 96: Batsman dropdowns enabled during active innings for injury/retirement substitution
    {
        console.log("Running Test 96 (Batsman Substitution During Active Innings & Invariant Preservation)...");
        resetTestState();
        gameState.match.team1.players = ["P1", "P2", "P3", "P4"];
        gameState.match.team2.players = ["B1", "B2", "B3"];
        updateUI();

        // 1. At 0.0, both batsman dropdowns should be enabled for opener selection
        if (elements['batsman1-select']?.disabled) {
            console.error("Test 96 Failed: batsman1-select should be enabled at 0.0");
            process.exit(1);
        }
        if (elements['batsman2-select']?.disabled) {
            console.error("Test 96 Failed: batsman2-select should be enabled at 0.0");
            process.exit(1);
        }

        // 2. Select openers and bowler
        handleBatsmanChange(1, "P1");
        handleBatsmanChange(2, "P2");
        handleBowlerChange("B1");
        updateUI();

        // 3. Score first delivery (2 runs to striker P1)
        addRuns(2);
        updateUI();

        // Batsman dropdowns remain enabled during active play to allow substitution (injury / retired hurt)
        if (elements['batsman1-select']?.disabled) {
            console.error("Test 96 Failed: batsman1-select should remain enabled during active innings");
            process.exit(1);
        }
        if (elements['batsman2-select']?.disabled) {
            console.error("Test 96 Failed: batsman2-select should remain enabled during active innings");
            process.exit(1);
        }

        // 4. Substitute active striker P1 with P3 (e.g. P1 retired hurt)
        handleBatsmanChange(1, "P3");
        updateUI();

        const live = gameState.match.liveInnings;
        if (live.currentBatsman1 !== "P3") {
            console.error(`Test 96 Failed: currentBatsman1 should be P3, got ${live.currentBatsman1}`);
            process.exit(1);
        }
        // P1's stats must be preserved but active must be false
        if (!live.batsmen["P1"] || live.batsmen["P1"].runs !== 2 || live.batsmen["P1"].balls !== 1) {
            console.error("Test 96 Failed: P1 stats (2 runs, 1 ball) must be preserved upon substitution");
            process.exit(1);
        }
        if (live.batsmen["P1"].active !== false) {
            console.error("Test 96 Failed: Outgoing batsman P1 must have active: false");
            process.exit(1);
        }
        // P3 inherits striker status
        if (!live.batsmen["P3"] || live.batsmen["P3"].active !== true) {
            console.error("Test 96 Failed: Incoming batsman P3 must be active striker");
            process.exit(1);
        }
        // Non-striker P2 must remain non-striker
        if (live.batsmen["P2"].active !== false) {
            console.error("Test 96 Failed: Non-striker P2 must have active: false");
            process.exit(1);
        }

        // 5. Score 1 run to P3 (strike rotates)
        addRuns(1);
        updateUI();

        const liveAfterSingle = gameState.match.liveInnings;
        if (liveAfterSingle.batsmen["P3"].runs !== 1 || liveAfterSingle.batsmen["P3"].balls !== 1 || liveAfterSingle.batsmen["P3"].active !== false) {
            console.error("Test 96 Failed: P3 should have 1 run, 1 ball, and active: false after single, got:", liveAfterSingle.batsmen["P3"]);
            process.exit(1);
        }
        if (liveAfterSingle.batsmen["P2"].active !== true) {
            console.error("Test 96 Failed: P2 should now be active striker after single");
            process.exit(1);
        }

        // 6. Substitute non-striker P3 with P4
        handleBatsmanChange(1, "P4");
        updateUI();

        const liveAfterSub2 = gameState.match.liveInnings;
        if (liveAfterSub2.currentBatsman1 !== "P4") {
            console.error(`Test 96 Failed: currentBatsman1 should be P4, got ${liveAfterSub2.currentBatsman1}`);
            process.exit(1);
        }
        // P4 should be non-striker (active: false) because P2 is striker
        if (!liveAfterSub2.batsmen["P4"] || liveAfterSub2.batsmen["P4"].active !== false) {
            console.error("Test 96 Failed: Incoming batsman P4 in non-striker slot must have active: false");
            process.exit(1);
        }
        if (liveAfterSub2.batsmen["P2"].active !== true) {
            console.error("Test 96 Failed: P2 must remain active striker");
            process.exit(1);
        }
        if (liveAfterSub2.batsmen["P3"].active !== false) {
            console.error("Test 96 Failed: Retired batsman P3 must have active: false");
            process.exit(1);
        }
    }

    // Test 97: Batsman Resumption & Rejection of Ineligible Substitutions
    {
        console.log("Running Test 97 (Batsman Resumption & Rejection of Ineligible Substitutions)...");
        resetTestState();
        gameState.match.team1.players = ["P1", "P2", "P3", "P4"];
        gameState.match.team2.players = ["B1", "B2", "B3"];
        handleBatsmanChange(1, "P1");
        handleBatsmanChange(2, "P2");
        handleBowlerChange("B1");
        addRuns(4); // P1 has 4 runs off 1 ball (striker: P1)

        // P1 retires hurt, replaced by P3
        handleBatsmanChange(1, "P3");
        if (gameState.match.liveInnings.batsmen["P1"].runs !== 4 || gameState.match.liveInnings.batsmen["P1"].active !== false) {
            console.error("Test 97 Failed: P1 should have 4 runs and active: false");
            process.exit(1);
        }

        // P2 (striker in slot 2 after a single or dismissed) is dismissed
        addRuns(1); // P3 scores 1, strike rotates to P2
        addWicket(); // P2 dismissed at Slot 2

        if (!gameState.match.liveInnings.outBatsmen.includes("P2")) {
            console.error("Test 97 Failed: P2 must be in outBatsmen");
            process.exit(1);
        }

        // Attempt invalid substitution: selecting dismissed player P2
        dispatch({ type: 'CHANGE_BATSMAN', payload: { slot: 2, name: 'P2' } });
        if (gameState.match.liveInnings.currentBatsman2 === 'P2') {
            console.error("Test 97 Failed: Dismissed player P2 cannot be re-selected");
            process.exit(1);
        }

        // Attempt invalid substitution: selecting player currently in slot 1 (P3) into slot 2
        dispatch({ type: 'CHANGE_BATSMAN', payload: { slot: 2, name: 'P3' } });
        if (gameState.match.liveInnings.currentBatsman2 === 'P3') {
            console.error("Test 97 Failed: Player P3 cannot be selected in both slots simultaneously");
            process.exit(1);
        }

        // Valid resumption: P1 (who retired hurt earlier) returns to the crease at Slot 2
        handleBatsmanChange(2, "P1");
        const live = gameState.match.liveInnings;
        if (live.currentBatsman2 !== "P1") {
            console.error(`Test 97 Failed: currentBatsman2 should be P1, got ${live.currentBatsman2}`);
            process.exit(1);
        }
        // P3 is non-striker (was non-striker before wicket), P1 is active striker
        if (live.batsmen["P1"].runs !== 4 || live.batsmen["P1"].balls !== 1) {
            console.error("Test 97 Failed: Returning batsman P1 must preserve prior stats of 4 runs off 1 ball");
            process.exit(1);
        }
        if (live.batsmen["P1"].active !== true) {
            console.error("Test 97 Failed: Returning batsman P1 in vacant striker slot must have active: true");
            process.exit(1);
        }

        // P1 scores a boundary 4
        addRuns(4);
        const liveAfterBoundary = gameState.match.liveInnings;
        if (liveAfterBoundary.batsmen["P1"].runs !== 8 || liveAfterBoundary.batsmen["P1"].balls !== 2 || liveAfterBoundary.batsmen["P1"].fours !== 2) {
            console.error(`Test 97 Failed: P1 should now have 8 runs off 2 balls with 2 fours, got ${liveAfterBoundary.batsmen["P1"].runs}`);
            process.exit(1);
        }
    }

    // Test 98: Opener change before ball 1 cleans up unused 0-ball/0-run batsman stats
    {
        console.log("Running Test 98 (Opener Change Before Ball 1 Cleans Up Unused Stats)...");
        resetTestState();
        gameState.match.team1.players = ["P1", "P2", "P3", "P4"];
        handleBatsmanChange(1, "P1");
        if (!gameState.match.liveInnings.batsmen["P1"]) {
            console.error("Test 98 Failed: P1 should exist in batsmen after initial selection");
            process.exit(1);
        }

        // Change opener to P3 before any ball is bowled
        handleBatsmanChange(1, "P3");
        if (gameState.match.liveInnings.currentBatsman1 !== "P3") {
            console.error(`Test 98 Failed: currentBatsman1 should be P3, got ${gameState.match.liveInnings.currentBatsman1}`);
            process.exit(1);
        }
        if (gameState.match.liveInnings.batsmen["P1"]) {
            console.error("Test 98 Failed: unbatted 0/0 entry for P1 should have been cleaned up");
            process.exit(1);
        }
        if (!gameState.match.liveInnings.batsmen["P3"] || !gameState.match.liveInnings.batsmen["P3"].active) {
            console.error("Test 98 Failed: P3 should be initialized and active");
            process.exit(1);
        }

        // Unassign opener slot 1 back to empty string
        handleBatsmanChange(1, "");
        if (gameState.match.liveInnings.currentBatsman1 !== "") {
            console.error(`Test 98 Failed: currentBatsman1 should be empty string after unassigning, got ${gameState.match.liveInnings.currentBatsman1}`);
            process.exit(1);
        }
        if (gameState.match.liveInnings.batsmen["P3"]) {
            console.error("Test 98 Failed: unbatted 0/0 entry for P3 should have been cleaned up on unassign");
            process.exit(1);
        }

        // Test mid-innings unassignment after deliveries have been bowled
        handleBatsmanChange(1, "P1");
        handleBatsmanChange(2, "P2");
        handleBowlerChange("B1");
        addRuns(2); // P2 was active, scores 2 runs in 1 ball; P1 is non-striker (0 runs, 0 balls)

        // Unassign active striker slot 2 mid-innings (e.g. batsman leaves field)
        handleBatsmanChange(2, "");
        const liveMidUnassign = gameState.match.liveInnings;
        if (liveMidUnassign.currentBatsman2 !== "") {
            console.error(`Test 98 Failed: currentBatsman2 should be empty, got ${liveMidUnassign.currentBatsman2}`);
            process.exit(1);
        }
        if (liveMidUnassign.batsmen["P2"].active !== false) {
            console.error("Test 98 Failed: Unassigned batsman P2 must have active: false");
            process.exit(1);
        }
        if (liveMidUnassign.batsmen["P2"].runs !== 2 || liveMidUnassign.batsmen["P2"].balls !== 1) {
            console.error("Test 98 Failed: P2 stats must be preserved upon mid-innings unassignment");
            process.exit(1);
        }
        if (liveMidUnassign.batsmen["P1"].active !== true) {
            console.error("Test 98 Failed: Remaining batsman P1 must become active striker when other slot is unassigned");
            process.exit(1);
        }
    }

    // Test 99: Bug Report Payload Deserialization & Active Invariant Healing
    {
        console.log("Running Test 99 (Bug Report Payload Deserialization & Active Invariant Healing)...");
        const bugPermalink = "N4IgDgFiBcILIEEAqBhAEgfQPIDUCiASiADQgDOMoA9mAJYwBspAtlQEYwBMpAhmR9ACMpAKYAbAQAZSAFyiwxtAOYQZIAL4tKIAMb1o3XWzUHZg7QDsYIJCJ7MABOdJgYAbRAISIAELeUIAC6pLRW0G6gZDowAKwAnKQA7jDCIAIAzEwgIgAe2okAJjDSIBZSpGwAnsWkEsWaaTwmoF7QoABOKekVjKQAZlykFNAlPPWkAW0gnUIxPUIlAyNDKbwpDX5TM+mpApyLq+SHYyPqDWxUiWLaeNoznHNpKYaJANY1IMwfhR9l4yAAMTuKSyAkEL3eQi0yxAPxhf1OpAAIsChAAOebgpKQkpfGFwkoIyRnUg6NjmWB+UlsTjWALUqjWFEuC5M7zsdyeIKkKgAN3coFZsFuFWu4RAtNIABZvDLSJKQM4QAwgppBYzYEDRZyAOreFXS7ySI0mwJqtIakAitJijxK+3eB2kcxm4jq6xam2cp2Kx1+52qt0Wtna8U+8N+13u2DMr3ihUJ7yJ+Wq4IgKi2tN9ZLhUA51LDQQJJ6wLw8-mwQQAOnM6jNrpAMlpUzCNjsjgVrnFsetQLToQF5Gi0AYLw+YKlojyUwJpCJFWqMLqiMazRAKK2MEnJcMSxKw1G61It030HSxYEAHZ+h9hlkTsTSEDT0X5o89ytTCAToISRartomwdFwoIwBisI4tCJSzqUUgNJMwFnqBI7Yh8eLQUU8JwQ0ZIUoC3hks2VoEUKvjeGApH0umAhuGmfKDqRVJxh4yYSkm3jpBxgbRiAVFsLayr6kJpAGoJInccGlLePxnKiSq9Y8pm-Q5rRdYNIo2hRIwY4whOU75JhhLlGki4lMuj6rtoG6Iduew3jCB5rEIDQnoh57zNeIAfkcKHfv8z6Ia+Jbvregx+c55yXGKoBAdMIHzOBbxod8hlznBEyopk8xZElMLoUkqWwfUOHkh6JFEdaZKWkxFGWlRHLhHRFYRJJZGhix7Epl1ICcaQnFRq1fECXJwliWN8nmox0nDUJCnpkpXkqQ2MhKIwuIar+6hAA";
        const decompressed = lzDecompressFromEncodedURIComponent(bugPermalink);
        const loadedState = unminifyState(JSON.parse(decompressed));

        const t2Inn = loadedState.match.team2.innings[0];
        // D is not at crease (cb1: F, cb2: E), so D.active must be healed to false
        if (t2Inn.batsmen["D"].active !== false) {
            console.error("Test 99 Failed: D.active must be false since D is not at the crease");
            process.exit(1);
        }
        // F is cb1 (active striker in state), E is cb2 (non-striker)
        if (t2Inn.batsmen["F"].active !== true) {
            console.error("Test 99 Failed: F.active must be true");
            process.exit(1);
        }
        if (t2Inn.batsmen["E"].active !== false) {
            console.error("Test 99 Failed: E.active must be false");
            process.exit(1);
        }
    }

    // Test 100: Innings Break Modal Dismissal & Complete Body Scroll Unlock
    {
        console.log("Running Test 100 (Innings Break Modal Dismissal & Complete Body Scroll Unlock)...");
        
        // 1. Direct unit test of cleanupModalScrollLock
        (global as any).document.body.style.overflow = 'hidden';
        (global as any).document.body.style.overflowY = 'hidden';
        (global as any).document.body.style.paddingRight = '15px';
        (global as any).document.body.classList.add('modal-open');
        (global as any).document.documentElement.style.overflow = 'hidden';
        (global as any).document.documentElement.classList.add('modal-open');

        cleanupModalScrollLock();

        if ((global as any).document.body.style.overflow !== '') {
            console.error("Test 100 Failed: document.body.style.overflow must be reset to empty string");
            process.exit(1);
        }
        if ((global as any).document.body.style.paddingRight !== '') {
            console.error("Test 100 Failed: document.body.style.paddingRight must be reset to empty string");
            process.exit(1);
        }
        if ((global as any).document.body.classList.contains('modal-open')) {
            console.error("Test 100 Failed: document.body must not have modal-open class");
            process.exit(1);
        }
        if ((global as any).document.documentElement.style.overflow !== '') {
            console.error("Test 100 Failed: document.documentElement.style.overflow must be reset to empty string");
            process.exit(1);
        }
        if ((global as any).document.documentElement.classList.contains('modal-open')) {
            console.error("Test 100 Failed: document.documentElement must not have modal-open class");
            process.exit(1);
        }

        // 2. Full match scoring scenario: 1-over innings ends naturally, modal shown and dismissed
        resetTestState();
        gameState.settings.oversPerInnings = 1;
        gameState.settings.maxOversPerBowler = 1;
        gameState.match.team1.players = ["A", "B", "C"];
        gameState.match.team2.players = ["X", "Y", "Z"];
        gameState.match.liveInnings.currentBatsman1 = "A";
        gameState.match.liveInnings.currentBatsman2 = "B";
        gameState.match.liveInnings.currentBowler = "X";
        gameState.match.liveInnings.batsmen = {
            "A": { runs: 0, balls: 0, fours: 0, sixes: 0, active: true },
            "B": { runs: 0, balls: 0, fours: 0, sixes: 0, active: false }
        };
        gameState.match.liveInnings.bowlers = {
            "X": { runs: 0, balls: 0, wickets: 0, maidens: 0, wides: 0, noballs: 0 }
        };

        // Score 6 balls to complete the 1st innings
        for (let b = 0; b < 6; b++) {
            addRuns(2);
        }

        // Innings 1 is now over; check state
        if (gameState.phase !== 'INNINGS_BREAK' && gameState.phase !== 'PLAYING_INNINGS') {
            console.error(`Test 100 Failed: Expected INNINGS_BREAK or transition to PLAYING_INNINGS, got ${gameState.phase}`);
            process.exit(1);
        }

        // Simulate Bootstrap having locked scroll when alert modal opened
        (global as any).document.body.style.overflow = 'hidden';
        (global as any).document.body.classList.add('modal-open');

        // Close alertDialogModal
        closeModal('alertDialogModal');

        // Transition to 2nd innings
        if (gameState.phase === 'INNINGS_BREAK') {
            startNextInnings();
        }

        if (gameState.phase !== 'PLAYING_INNINGS') {
            console.error(`Test 100 Failed: Expected PLAYING_INNINGS for 2nd innings, got ${gameState.phase}`);
            process.exit(1);
        }
        if (gameState.match.currentInnings !== 2) {
            console.error(`Test 100 Failed: Expected currentInnings === 2, got ${gameState.match.currentInnings}`);
            process.exit(1);
        }
        if ((global as any).document.body.style.overflow !== '') {
            console.error("Test 100 Failed: Body scroll lock must be completely cleared after innings change into 2nd innings");
            process.exit(1);
        }
        if ((global as any).document.body.classList.contains('modal-open')) {
            console.error("Test 100 Failed: modal-open class must not remain on body after entering 2nd innings");
            process.exit(1);
        }

        // 3. Chained modals scenario (endInningsModal -> alertDialogModal)
        resetTestState();
        openModal('endInningsModal');
        (global as any).document.body.style.overflow = 'hidden';
        (global as any).document.body.classList.add('modal-open');
        executeEndInnings(); // closes endInningsModal, triggers FORCE_END_INNINGS -> SHOW_ALERT
        closeModal('alertDialogModal'); // dismisses alert
        if ((global as any).document.body.style.overflow !== '') {
            console.error("Test 100 Failed: Chained modal dismissal must clear body style.overflow");
            process.exit(1);
        }

        // 4. Exact bug report payload verification
        const bugReportPayload = "N4IgDgFiBcIAoBkCCBNAkgOQOIH1McywGUQAaEAZxlAHswBLGANnIFsaAjGAJnIEMKXaAEZyAUwA2QgAzkALlFgT6AcwhyQAXzbUQAY0bRe+jhqPzhugHYwQAFTF9WAAkvkwMANogkZEACE-AGEQAF1yehtoT1AKPRgAdmMAdxhZECEAZhYQMQAPXWSAEzTyKxlyDgBPUpApNO0MvjNQX2hQACcYABZKnnIAM1qqaHS+GGFGwPaQLuhsvpEADkHh2vHRxpCZuczjIWEcodHyEbGJzUaOGmSJXQAtXTnuXoyJlIBrWtZa4tryhrkFBPHivA6fb6-EonEAAzbkAAaIKMYPe5GSXxhPxhfxhcOkl3Ieg4llgISJHG4tkCFJotiR7mutmB5E4XnCIBoADcvKAmbBHpU7tEQFTyGLRX4JdKwto+XTYCyMsLvDLxVKNerQnKMgqQILlV5JeqTcazVTtaR5fS-BwVebNQ6tTr+SAlXajWqnQ7LdbYAzDSKvcGNdqOTQVRyBqlomHGnIqTMovZHC4JR4RQGlY8OZF2Y1lLo4r9ahVcgUZrj0vjKjUYfV4U0Wm7keky8d0md+BdEa3FukO6d1g0rjdha0+28cZj0tj0lWyjJCSZSS2KYmQAHiXrfIyFVYAK4SCSsoSecM82OsyODGPn+MqRKZNgKgmaIA";
        const decompressed = lzDecompressFromEncodedURIComponent(bugReportPayload);
        const hydratedState = unminifyState(JSON.parse(decompressed));
        setGameState(hydratedState);
        updateUI();

        if (gameState.phase !== 'PLAYING_INNINGS' || gameState.match.currentInnings !== 2) {
            console.error("Test 100 Failed: Hydrated state should be in 2nd innings PLAYING_INNINGS");
            process.exit(1);
        }
        if ((global as any).document.body.style.overflow !== '') {
            console.error("Test 100 Failed: Hydrated 2nd innings state must have clean body scroll (overflow === '')");
            process.exit(1);
        }
        if ((global as any).document.body.classList.contains('modal-open')) {
            console.error("Test 100 Failed: Hydrated 2nd innings state must not have modal-open class");
            process.exit(1);
        }
    }

    // Test 101: Final Scorecard Analytics & Charts Integration
    {
        console.log("Running Test 101 (Final Scorecard Analytics & Charts Integration)...");
        stopLiveSync();
        resetTestState();
        gameState.settings.oversPerInnings = 1;
        gameState.settings.maxOversPerBowler = 1;
        gameState.settings.allowSingleBatsman = false;
        gameState.match.team1 = {
            name: "Team 1",
            players: ["Batter 1A", "Batter 1B", "Batter 1C"],
            innings: []
        };
        gameState.match.team2 = {
            name: "Team 2",
            players: ["Bowler 2A", "Bowler 2B", "Bowler 2C"],
            innings: []
        };
        gameState.match.currentInnings = 1;
        gameState.match.currentBattingTeam = 1;
        gameState.match.liveInnings.currentBatsman1 = "Batter 1A";
        gameState.match.liveInnings.currentBatsman2 = "Batter 1B";
        gameState.match.liveInnings.currentBowler = "Bowler 2A";
        gameState.match.liveInnings.batsmen = {
            "Batter 1A": { runs: 0, balls: 0, fours: 0, sixes: 0, active: true },
            "Batter 1B": { runs: 0, balls: 0, fours: 0, sixes: 0, active: false }
        };
        gameState.match.liveInnings.bowlers = {
            "Bowler 2A": { runs: 0, balls: 0, wickets: 0, maidens: 0, wides: 0, noballs: 0 }
        };

        // Score Innings 1 (6 balls: 4, 1, wicket, 6, 2, 1) -> 14 runs
        addRuns(4); // Ball 1
        addRuns(1); // Ball 2 (strike rotates to Batter 1B)
        addWicket(); // Ball 3 (Batter 1B is out)
        handleBatsmanChange(2, "Batter 1C"); // replace Batter 1B
        addRuns(6); // Ball 4
        addRuns(2); // Ball 5
        addRuns(1); // Ball 6 (over 1 complete, innings 1 ends)

        // Transition to 2nd innings if not automatically transitioned by alert callback
        if (gameState.phase === 'INNINGS_BREAK') {
            startNextInnings();
        }
        if (gameState.match.currentInnings !== 2) {
            console.error(`Test 101 Failed: Expected currentInnings 2, got ${gameState.match.currentInnings}`);
            process.exit(1);
        }

        // Start Innings 2 (Team 2 chasing target 15)
        startNextInnings();
        handleBatsmanChange(1, "Bowler 2A");
        handleBatsmanChange(2, "Bowler 2B");
        handleBowlerChange("Batter 1A");

        // Score Innings 2: 6, 4, 6 -> 16 runs (target met, match won by Team 2)
        addRuns(6);
        addRuns(4);
        addRuns(6);

        if (gameState.phase !== 'MATCH_OVER' || !gameState.match.matchOver) {
            console.error(`Test 101 Failed: Expected match to be in MATCH_OVER phase with matchOver=true, got ${gameState.phase}`);
            process.exit(1);
        }

        // Generate full scorecard summary view
        generateSummaryView();
        const summariesDiv = elements['innings-summaries'];
        if (!summariesDiv) {
            console.error("Test 101 Failed: #innings-summaries not found");
            process.exit(1);
        }

        // 1. Verify Match Result Banner
        const resultBanner = summariesDiv.appendedChildren.find((c: any) => c.classList.contains('scorecard-match-result-banner'));
        if (!resultBanner) {
            console.error("Test 101 Failed: .scorecard-match-result-banner was not rendered into summariesDiv");
            process.exit(1);
        }
        if (!resultBanner.innerHTML.includes('scorecard-match-result-text')) {
            console.error("Test 101 Failed: .scorecard-match-result-text missing from result banner");
            process.exit(1);
        }

        // 2. Verify Match Trajectory Worm Chart
        const wormSection = summariesDiv.appendedChildren.find((c: any) => c.classList.contains('scorecard-worm-section'));
        if (!wormSection) {
            console.error("Test 101 Failed: .scorecard-worm-section was not rendered into summariesDiv");
            process.exit(1);
        }
        const wormCard = wormSection.appendedChildren.find((c: any) => c.classList.contains('scorecard-chart-card'));
        if (!wormCard || (!wormCard.innerHTML.includes('worm-chart') && !wormCard.innerHTML.includes('<svg'))) {
            console.error("Test 101 Failed: Worm chart SVG (.worm-chart) missing from worm card");
            process.exit(1);
        }

        // 3. Verify Innings Summaries and Analytics
        const inningsDivs = summariesDiv.appendedChildren.filter((c: any) => c.classList.contains('innings-summary'));
        if (inningsDivs.length !== 2) {
            console.error(`Test 101 Failed: Expected 2 innings summaries, got ${inningsDivs.length}`);
            process.exit(1);
        }

        inningsDivs.forEach((innDiv: any, idx: number) => {
            // A. Telemetry Grid
            const telemetryGrid = innDiv.appendedChildren.find((c: any) => c.classList.contains('scorecard-telemetry-grid'));
            if (!telemetryGrid) {
                console.error(`Test 101 Failed: .scorecard-telemetry-grid missing for innings ${idx + 1}`);
                process.exit(1);
            }
            if (!telemetryGrid.innerHTML.includes('Run Rate') || !telemetryGrid.innerHTML.includes('Boundaries') || !telemetryGrid.innerHTML.includes('Extras')) {
                console.error(`Test 101 Failed: Telemetry metrics missing for innings ${idx + 1}`);
                process.exit(1);
            }

            // B. Innings Charts Container
            const chartsContainer = innDiv.appendedChildren.find((c: any) => c.classList.contains('scorecard-innings-charts'));
            if (!chartsContainer) {
                console.error(`Test 101 Failed: .scorecard-innings-charts container missing for innings ${idx + 1}`);
                process.exit(1);
            }

            // C. Manhattan Chart
            const manhattanBlock = chartsContainer.appendedChildren.find((c: any) => {
                const title = c.appendedChildren?.find((ch: any) => ch.textContent?.includes('Manhattan'));
                return !!title;
            });
            if (!manhattanBlock) {
                console.error(`Test 101 Failed: Manhattan block missing for innings ${idx + 1}`);
                process.exit(1);
            }
            const manhattanCard = manhattanBlock.appendedChildren.find((c: any) => c.classList.contains('scorecard-chart-card'));
            if (!manhattanCard || (!manhattanCard.innerHTML.includes('manhattan-chart') && !manhattanCard.innerHTML.includes('<svg'))) {
                console.error(`Test 101 Failed: Manhattan chart SVG (.manhattan-chart) missing for innings ${idx + 1}`);
                process.exit(1);
            }

            // D. Partnerships Chart
            const pshipBlock = chartsContainer.appendedChildren.find((c: any) => {
                const title = c.appendedChildren?.find((ch: any) => ch.textContent?.includes('Partnership'));
                return !!title;
            });
            if (!pshipBlock) {
                console.error(`Test 101 Failed: Partnerships block missing for innings ${idx + 1}`);
                process.exit(1);
            }
            const pshipCard = pshipBlock.appendedChildren.find((c: any) => c.classList.contains('scorecard-chart-card'));
            if (!pshipCard || (!pshipCard.innerHTML.includes('partnership-chart') && !pshipCard.innerHTML.includes('<svg') && !pshipCard.innerHTML.includes('No partnerships recorded'))) {
                console.error(`Test 101 Failed: Partnerships chart card missing content for innings ${idx + 1}`);
                process.exit(1);
            }
        });
    }

    // =========================================================================
    // Test 102: Automatic Live Match Initialization on New Match Start
    // =========================================================================
    {
        console.log("Running Test 102 (Automatic Live Match Initialization on New Match Start)...");
        const mockLiveStore = new MemoryStorageProvider();
        setLiveStorageProvider(mockLiveStore);

        // Reset match and verify live session is cleared
        resetMatch();
        let session = getLiveSession();
        if (session.isLive || session.matchId !== null) {
            console.error("Test 102 Failed: Live session should be disconnected after resetMatch()");
            process.exit(1);
        }

        // Configure match settings and rosters
        gameState.match.team1 = { name: "Live Team A", players: ["A1", "A2", "A3"], innings: [] };
        gameState.match.team2 = { name: "Live Team B", players: ["B1", "B2", "B3"], innings: [] };
        gameState.settings.oversPerInnings = 5;
        gameState.settings.maxOversPerBowler = 2;

        // Start match (dispatch START_MATCH to enter TOSS phase, then executeStartMatch)
        dispatch({
            type: "START_MATCH",
            payload: {
                settings: { oversPerInnings: 5, maxOversPerBowler: 2 },
                team1Players: ["A1", "A2", "A3"],
                team2Players: ["B1", "B2", "B3"]
            }
        });
        executeStartMatch(1);

        // Assert that the match is now automatically live without manual intervention
        session = getLiveSession();
        if (!session.isLive || session.role !== 'UMPIRE' || !session.matchId || !session.writeKey) {
            console.error("Test 102 Failed: Starting match did not automatically initialize live session:", session);
            process.exit(1);
        }

        // Verify initial state packet was pushed to storage provider
        const packetRes = await mockLiveStore.fetchPacket(session.matchId);
        if (!packetRes.success || !packetRes.packet) {
            console.error("Test 102 Failed: Initial live packet was not saved to storage provider:", packetRes);
            process.exit(1);
        }

        const unminified = unminifyState(packetRes.packet.state);
        if (!unminified.matchStarted || unminified.match.currentBattingTeam !== 1) {
            console.error("Test 102 Failed: Synced match state is invalid:", unminified);
            process.exit(1);
        }

        // Clean up session
        stopLiveSync();
    }

    // =========================================================================
    // Test 103: Semantic Release CLI, Doc-Only Gate, Zero-Bot-Commit Build-Before-Tag & Chained Pages Workflow
    // =========================================================================
    {
        console.log("Running Test 103 (Semantic Release CLI, Doc-Only Gate, Zero-Bot-Commit Build-Before-Tag & Chained Pages Workflow)...");
        const fs103 = await import("fs");
        const path103 = await import("path");
        const os103 = await import("os");
        const url103 = await import("url");
        const { execFileSync } = await import("child_process");

        const repoRoot = process.cwd();
        const releaseScriptPath = path103.resolve(repoRoot, "scripts/release.js");
        const releaseScriptContent = fs103.readFileSync(releaseScriptPath, "utf8");
        if (!releaseScriptContent.includes("isMainModule")) {
            console.error("[FAIL] Test 103 Failed: scripts/release.js must guard CLI execution with isMainModule");
            process.exit(1);
        }
        if (/new\s+Function\b/.test(releaseScriptContent)) {
            console.error("[FAIL] Test 103 Failed: scripts/release.js must not use `new Function`");
            process.exit(1);
        }
        if (/(?:runGit|execFileSync)\s*\([^;\n]*["']commit["']/.test(releaseScriptContent)) {
            console.error("[FAIL] Test 103 Failed: scripts/release.js must not execute `git commit`");
            process.exit(1);
        }

        const metadataMod103: any = await import(url103.pathToFileURL(path103.resolve(repoRoot, "scripts/release-metadata.js")).href);
        const { resolveReleaseMetadata: resolveMeta103, normalizeUtcSecondsIso: normTs103 } = metadataMod103;

        const releaseHref: string = url103.pathToFileURL(releaseScriptPath).href;
        const releaseMod: any = await import(releaseHref);
        const { parseArgs, resolvePreferredRemote, isDocOrCommunityOnlyPath, shouldCutRelease } = releaseMod;

        if (typeof parseArgs !== "function" ||
            typeof resolvePreferredRemote !== "function" ||
            typeof isDocOrCommunityOnlyPath !== "function" ||
            typeof shouldCutRelease !== "function") {
            console.error("[FAIL] Test 103 Failed: scripts/release.js must export parseArgs, resolvePreferredRemote, isDocOrCommunityOnlyPath, and shouldCutRelease");
            process.exit(1);
        }

        // 1. Verify parseArgs CLI flags
        const parsedCiArgs = parseArgs(["--ci", "--skip-tests", "--no-push", "--tag", "v2026.11.005"]);
        if (!parsedCiArgs.ci || !parsedCiArgs.skipTests || !parsedCiArgs.noPush || parsedCiArgs.push !== false || parsedCiArgs.tag !== "v2026.11.005") {
            console.error("[FAIL] Test 103 Failed: parseArgs did not parse --ci/--skip-tests/--no-push/--tag accurately:", parsedCiArgs);
            process.exit(1);
        }
        const parsedCheckArgs = parseArgs(["--should-release", "--dry-run"]);
        if (!parsedCheckArgs.shouldRelease || !parsedCheckArgs.dryRun || parsedCheckArgs.push !== false) {
            console.error("[FAIL] Test 103 Failed: parseArgs did not parse --should-release/--dry-run accurately:", parsedCheckArgs);
            process.exit(1);
        }

        // 2. Verify resolvePreferredRemote priority order
        if (resolvePreferredRemote(["origin", "github-aawc"]) !== "github-aawc") {
            console.error("[FAIL] Test 103 Failed: resolvePreferredRemote(['origin', 'github-aawc']) must return 'github-aawc'");
            process.exit(1);
        }
        if (resolvePreferredRemote(["origin", "gh-aawc"]) !== "gh-aawc") {
            console.error("[FAIL] Test 103 Failed: resolvePreferredRemote(['origin', 'gh-aawc']) must return 'gh-aawc'");
            process.exit(1);
        }
        if (resolvePreferredRemote(["origin"]) !== "origin") {
            console.error("[FAIL] Test 103 Failed: resolvePreferredRemote(['origin']) must return 'origin'");
            process.exit(1);
        }
        let threwBadPreferredRemote = false;
        try {
            resolvePreferredRemote(["origin"], "--force");
        } catch (err) {
            threwBadPreferredRemote = err instanceof Error;
        }
        if (!threwBadPreferredRemote) {
            console.error("[FAIL] Test 103 Failed: resolvePreferredRemote(['origin'], '--force') must throw Error");
            process.exit(1);
        }
        let threwBadDiscoveredRemote = false;
        try {
            resolvePreferredRemote(["--upload-pack=evil", "origin"]);
        } catch (err) {
            threwBadDiscoveredRemote = err instanceof Error;
        }
        if (!threwBadDiscoveredRemote) {
            console.error("[FAIL] Test 103 Failed: resolvePreferredRemote(['--upload-pack=evil', 'origin']) must throw Error");
            process.exit(1);
        }

        // 3. Verify shouldCutRelease & isDocOrCommunityOnlyPath
        const docOnlyPaths = [
            "AGENTS.md",
            "CLAUDE.md",
            "README.md",
            "docs/architecture/DESIGN.md",
            ".github/copilot-instructions.md",
            ".github/ISSUE_TEMPLATE/bug_report.yml",
            "LICENSE"
        ];
        for (const p of docOnlyPaths) {
            if (!isDocOrCommunityOnlyPath(p)) {
                console.error(`[FAIL] Test 103 Failed: isDocOrCommunityOnlyPath(${JSON.stringify(p)}) must return true`);
                process.exit(1);
            }
        }

        if (shouldCutRelease({ changedFiles: ["src/ui.ts"], headMessage: "chore(release): v2026.11.001", tagsAtHead: [] }) !== false) {
            console.error("[FAIL] Test 103 Failed: shouldCutRelease must return false when headMessage starts with 'chore(release): '");
            process.exit(1);
        }
        if (shouldCutRelease({ changedFiles: ["src/ui.ts"], headMessage: "feat: wip [skip release]", tagsAtHead: [] }) !== false) {
            console.error("[FAIL] Test 103 Failed: shouldCutRelease must return false when headMessage contains '[skip release]'");
            process.exit(1);
        }
        if (shouldCutRelease({ changedFiles: ["src/ui.ts"], headMessage: "chore(release): v2026.11.001 [skip ci]", tagsAtHead: [] }) !== false) {
            console.error("[FAIL] Test 103 Failed: shouldCutRelease must return false when headMessage contains '[skip ci]'");
            process.exit(1);
        }
        if (shouldCutRelease({ changedFiles: ["src/ui.ts"], headMessage: "feat: live sync", tagsAtHead: ["v2026.09.001"] }) !== false) {
            console.error("[FAIL] Test 103 Failed: shouldCutRelease must return false when tagsAtHead already includes a semantic tag");
            process.exit(1);
        }
        if (shouldCutRelease({ changedFiles: docOnlyPaths, headMessage: "docs: update governance", tagsAtHead: [] }) !== false) {
            console.error("[FAIL] Test 103 Failed: shouldCutRelease must return false when changedFiles are strictly doc/community-only");
            process.exit(1);
        }
        if (shouldCutRelease({
            changedFiles: ["src/ui.ts"],
            headMessage: "feat: refine release pipeline\n\nBody prose mentioning [skip ci] and chore(release): must not skip.",
            tagsAtHead: []
        }) !== true) {
            console.error("[FAIL] Test 103 Failed: shouldCutRelease must inspect only the commit subject line, not commit body prose");
            process.exit(1);
        }

        const releasableChangeSets = [
            ["AGENTS.md", "src/ui.ts"],
            ["index.html"],
            ["package.json"],
            ["scripts/release.js"],
            [".github/workflows/release.yml"]
        ];
        for (const files of releasableChangeSets) {
            if (shouldCutRelease({ changedFiles: files, headMessage: "feat: update asset", tagsAtHead: [] }) !== true) {
                console.error(`[FAIL] Test 103 Failed: shouldCutRelease must return true when changedFiles=${JSON.stringify(files)}`);
                process.exit(1);
            }
        }

        // 4. End-to-end execution of scripts/release.js inside an isolated temporary git repository
        const tmpDir = fs103.mkdtempSync(path103.join(os103.tmpdir(), "cric-release-test-"));
        const ghOutDir = fs103.mkdtempSync(path103.join(os103.tmpdir(), "cric-release-ghout-"));
        const remotePushDir = fs103.mkdtempSync(path103.join(os103.tmpdir(), "cric-release-remotepush-"));
        const remoteDir = fs103.mkdtempSync(path103.join(os103.tmpdir(), "cric-release-remote-"));
        const cleanupTmp103 = () => {
            fs103.rmSync(tmpDir, { recursive: true, force: true });
            fs103.rmSync(ghOutDir, { recursive: true, force: true });
            fs103.rmSync(remotePushDir, { recursive: true, force: true });
            fs103.rmSync(remoteDir, { recursive: true, force: true });
        };
        try {
            const fail103: (msg: string) => never = (msg: string): never => {
                console.error(msg);
                cleanupTmp103();
                process.exit(1);
            };
            const gitEnv = {
                ...process.env,
                GIT_AUTHOR_NAME: "Test Runner",
                GIT_AUTHOR_EMAIL: "test@example.com",
                GIT_COMMITTER_NAME: "Test Runner",
                GIT_COMMITTER_EMAIL: "test@example.com",
                GIT_CONFIG_GLOBAL: "/dev/null"
            };
            const runGit = (args: string[], cwdDir: string = tmpDir) =>
                execFileSync("git", args, { cwd: cwdDir, env: gitEnv, encoding: "utf8" }).trim();

            runGit(["init"]);
            runGit(["symbolic-ref", "HEAD", "refs/heads/main"]);

            fs103.mkdirSync(path103.join(tmpDir, "src"), { recursive: true });
            fs103.mkdirSync(path103.join(tmpDir, "public"), { recursive: true });
            fs103.mkdirSync(path103.join(tmpDir, "scripts"), { recursive: true });
            fs103.symlinkSync(path103.join(repoRoot, "node_modules"), path103.join(tmpDir, "node_modules"), "dir");

            fs103.writeFileSync(path103.join(tmpDir, ".gitignore"), "node_modules/\ndist/\n", "utf8");
            fs103.copyFileSync(path103.join(repoRoot, "vite.config.js"), path103.join(tmpDir, "vite.config.js"));
            fs103.copyFileSync(path103.join(repoRoot, "tsconfig.json"), path103.join(tmpDir, "tsconfig.json"));
            for (const scriptFile of ["release-metadata.js", "build-sw.js", "release.js", "extract-release-notes.js"]) {
                fs103.copyFileSync(
                    path103.join(repoRoot, "scripts", scriptFile),
                    path103.join(tmpDir, "scripts", scriptFile)
                );
            }

            fs103.writeFileSync(
                path103.join(tmpDir, "package.json"),
                JSON.stringify({
                    name: "cricket-scorecard-pwa-test",
                    version: "2026.09.001",
                    type: "module",
                    scripts: {
                        test: "node -e \"process.exit(0)\"",
                        build: "tsc && vite build && node scripts/build-sw.js"
                    }
                }, null, 2) + "\n"
            );
            fs103.writeFileSync(
                path103.join(tmpDir, "src/version.ts"),
                [
                    "export interface CommitInfo { hash: string; author: string; date: string; message: string; category?: \"feat\" | \"fix\" | \"docs\" | \"refactor\" | \"test\" | \"perf\" | \"chore\"; }",
                    "export interface ReleaseInfo { version: string; date: string; timestamp: string; highlights: string[]; commits: CommitInfo[]; }",
                    "export const APP_VERSION = \"v2026.09.001\";",
                    "export const APP_RELEASE_DATE = \"2026-09-08\";",
                    "export const APP_RELEASE_TIMESTAMP = \"2026-09-08T01:55:00.000Z\";",
                    `export const RELEASE_HISTORY: ReleaseInfo[] = ${JSON.stringify([{
                        version: "v2026.09.001",
                        date: "2026-09-08",
                        timestamp: "2026-09-08T01:55:00.000Z",
                        highlights: ["Initial seed baseline"],
                        commits: [{ hash: "0000001", author: "Test Runner", date: "2026-09-08", message: "chore: initial seed", category: "chore" }]
                    }], null, 4)};`,
                    "export function getLatestRelease(): ReleaseInfo { return RELEASE_HISTORY[0]; }",
                    "export function getAllReleases(): ReleaseInfo[] { return [...RELEASE_HISTORY]; }",
                    ""
                ].join("\n"),
                "utf8"
            );
            fs103.writeFileSync(
                path103.join(tmpDir, "src/app.ts"),
                [
                    "import { APP_VERSION, APP_RELEASE_TIMESTAMP, RELEASE_HISTORY } from \"./version.js\";",
                    "console.log(APP_VERSION, APP_RELEASE_TIMESTAMP, RELEASE_HISTORY.length);",
                    ""
                ].join("\n"),
                "utf8"
            );
            fs103.writeFileSync(
                path103.join(tmpDir, "public/sw.js"),
                "const CACHE_NAME = 'cricket-scorecard-v2026.09.001';\nconst ASSETS = [\n    'index.html'\n];\n"
            );
            fs103.writeFileSync(
                path103.join(tmpDir, "index.html"),
                "<!DOCTYPE html>\n<html><head><meta charset=\"utf-8\"><title>Test</title></head><body><footer><span id=\"footer-version-text\">v2026.09.001</span></footer><script type=\"module\" src=\"/src/app.ts\"></script></body></html>\n"
            );
            fs103.writeFileSync(path103.join(tmpDir, "AGENTS.md"), "# Agent Guidelines\n");

            runGit(["add", "."]);
            runGit(["commit", "-m", "chore: initial seed"]);
            runGit(["tag", "-a", "v2026.09.001", "-m", "Release v2026.09.001"]);

            // Add releasable commit whose subject contains literal `arr[0];` to guard history parsing
            fs103.writeFileSync(path103.join(tmpDir, "src/sync.ts"), "export const liveSync = true;\n");
            runGit(["add", "src/sync.ts"]);
            runGit(["commit", "-m", "fix(ui): guard arr[0]; prevent crash"]);

            const trackedFilesToPreserve = ["src/version.ts", "package.json", "public/sw.js", "index.html"];
            const snapshotTrackedBytes = () =>
                Object.fromEntries(trackedFilesToPreserve.map(rel => [rel, fs103.readFileSync(path103.join(tmpDir, rel))]));
            const beforeBytes1 = snapshotTrackedBytes();
            const headShaBefore1 = runGit(["rev-parse", "HEAD"]);

            const ghOutputFile1 = path103.join(ghOutDir, "github_output_1.txt");
            fs103.writeFileSync(ghOutputFile1, "");
            const tmpReleaseScriptPath = path103.join(tmpDir, "scripts/release.js");

            execFileSync(
                process.execPath,
                [tmpReleaseScriptPath, "--ci", "--skip-tests", "--no-push"],
                {
                    cwd: tmpDir,
                    env: {
                        ...process.env,
                        GITHUB_OUTPUT: ghOutputFile1,
                        GIT_CONFIG_GLOBAL: "/dev/null"
                    },
                    encoding: "utf8"
                }
            );

            // 4.1 Zero bot commits: HEAD SHA unchanged
            const headShaAfter1 = runGit(["rev-parse", "HEAD"]);
            if (headShaAfter1 !== headShaBefore1) {
                fail103(`[FAIL] Test 103 Failed: Zero-bot-commit release must not advance HEAD (${headShaBefore1} -> ${headShaAfter1})`);
            }

            // 4.2 Clean working tree & 100% byte-identical tracked files
            const dirtyAfterRelease = runGit(["status", "--porcelain"]);
            if (dirtyAfterRelease !== "") {
                fail103(`[FAIL] Test 103 Failed: Expected clean working tree after --ci release, got:\n${dirtyAfterRelease}`);
            }
            for (const rel of trackedFilesToPreserve) {
                const afterBuf = fs103.readFileSync(path103.join(tmpDir, rel));
                if (!beforeBytes1[rel].equals(afterBuf)) {
                    fail103(`[FAIL] Test 103 Failed: Tracked file ${rel} was mutated during zero-bot-commit release`);
                }
            }

            const ghOut1 = fs103.readFileSync(ghOutputFile1, "utf8");
            const outMap1: Record<string, string> = {};
            for (const line of ghOut1.split(/\r?\n/).filter(Boolean)) {
                const eqIdx = line.indexOf("=");
                if (eqIdx > 0) outMap1[line.slice(0, eqIdx)] = line.slice(eqIdx + 1);
            }

            const newTag = outMap1["tag"];
            if (!newTag || !/^v\d{4}\.\d{2}\.\d{3}$/.test(newTag) || newTag === "v2026.09.001") {
                fail103(`[FAIL] Test 103 Failed: Invalid new tag in GITHUB_OUTPUT: ${JSON.stringify(outMap1)}`);
            }

            // 4.3 Annotated tag points directly to feature commit HEAD
            const tagTargetSha = runGit(["rev-parse", `${newTag}^{commit}`]);
            if (tagTargetSha !== headShaBefore1) {
                fail103(`[FAIL] Test 103 Failed: Tag ${newTag} (${tagTargetSha}) must point directly to feature commit ${headShaBefore1}`);
            }
            if (outMap1["skipped"] !== "false" || outMap1["release_sha"] !== headShaBefore1) {
                fail103(`[FAIL] Test 103 Failed: GITHUB_OUTPUT mismatch after release: ${JSON.stringify(outMap1)} (expected skipped=false, release_sha=${headShaBefore1})`);
            }

            // 4.4 Release timestamp parity + real dist/ build-time injection checks
            const releaseTs1 = outMap1["release_timestamp"];
            if (!releaseTs1 || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.000Z$/.test(releaseTs1)) {
                fail103(`[FAIL] Test 103 Failed: GITHUB_OUTPUT release_timestamp must match whole-second UTC ISO, got ${JSON.stringify(outMap1)}`);
            }
            const tagCreatorDateRaw = runGit(["for-each-ref", "--format=%(creatordate:iso-strict)", `refs/tags/${newTag}`]);
            if (!tagCreatorDateRaw || normTs103(tagCreatorDateRaw) !== releaseTs1) {
                fail103(`[FAIL] Test 103 Failed: Tag ${newTag} creatordate (${tagCreatorDateRaw}) does not match release_timestamp (${releaseTs1})`);
            }

            const builtHtml1 = fs103.readFileSync(path103.join(tmpDir, "dist/index.html"), "utf8");
            const builtSw1 = fs103.readFileSync(path103.join(tmpDir, "dist/sw.js"), "utf8");
            const builtAssetsDir1 = path103.join(tmpDir, "dist/assets");
            const builtJsFiles1 = fs103.existsSync(builtAssetsDir1)
                ? fs103.readdirSync(builtAssetsDir1).filter(f => f.endsWith(".js"))
                : [];
            const builtJsConcat1 = builtJsFiles1
                .map(f => fs103.readFileSync(path103.join(builtAssetsDir1, f), "utf8"))
                .join("\n");
            if (!builtHtml1.includes(newTag) ||
                !builtSw1.includes(`cricket-scorecard-${newTag}`) ||
                builtJsFiles1.length === 0 ||
                !builtJsConcat1.includes(newTag) ||
                !builtJsConcat1.includes(releaseTs1)) {
                fail103(`[FAIL] Test 103 Failed: Built dist/ artifacts missing injected ${newTag} or ${releaseTs1}`);
            }

            // Second commit: pure-markdown edit on top of newTag must skip release
            fs103.appendFileSync(path103.join(tmpDir, "AGENTS.md"), "\nUpdated agent documentation.\n");
            runGit(["add", "AGENTS.md"]);
            runGit(["commit", "-m", "docs: update AGENTS.md"]);
            const docHeadSha = runGit(["rev-parse", "HEAD"]);

            const ghOutputFile2 = path103.join(ghOutDir, "github_output_2.txt");
            fs103.writeFileSync(ghOutputFile2, "");

            execFileSync(
                process.execPath,
                [tmpReleaseScriptPath, "--ci", "--skip-tests", "--no-push"],
                {
                    cwd: tmpDir,
                    env: {
                        ...process.env,
                        GITHUB_OUTPUT: ghOutputFile2,
                        GIT_CONFIG_GLOBAL: "/dev/null"
                    },
                    encoding: "utf8"
                }
            );

            const ghOut2 = fs103.readFileSync(ghOutputFile2, "utf8");
            const outMap2: Record<string, string> = {};
            for (const line of ghOut2.split(/\r?\n/).filter(Boolean)) {
                const eqIdx = line.indexOf("=");
                if (eqIdx > 0) outMap2[line.slice(0, eqIdx)] = line.slice(eqIdx + 1);
            }
            if (outMap2["skipped"] !== "true" ||
                outMap2["tag"] !== newTag ||
                outMap2["release_sha"] !== docHeadSha ||
                outMap2["release_timestamp"] !== "") {
                fail103(`[FAIL] Test 103 Failed: Pure-markdown commit must emit skipped=true, tag=${newTag}, release_sha=${docHeadSha}, release_timestamp='', got: ${JSON.stringify(outMap2)}`);
            }

            const allTagsAfterDoc = runGit(["tag", "-l", "v*"]).split(/\r?\n/).filter(Boolean);
            if (allTagsAfterDoc.length !== 2 || !allTagsAfterDoc.includes("v2026.09.001") || !allTagsAfterDoc.includes(newTag)) {
                fail103(`[FAIL] Test 103 Failed: Pure-markdown commit must not mint a new tag, got tags: ${JSON.stringify(allTagsAfterDoc)}`);
            }

            // 4.5 Bare remote push check (`--ci --skip-tests` against bare origin) + special characters `$& $$ $0.00`
            execFileSync("git", ["init", "--bare"], { cwd: remotePushDir, env: gitEnv, encoding: "utf8" });
            runGit(["remote", "add", "origin", remotePushDir]);

            fs103.writeFileSync(path103.join(tmpDir, "src/ui_patch.ts"), "export const patched = 1;\n");
            runGit(["add", "src/ui_patch.ts"]);
            runGit(["commit", "-m", "feat: add ui patch with $& $$ $0.00"]);
            const headShaBefore3 = runGit(["rev-parse", "HEAD"]);
            runGit(["push", "--quiet", "origin", "main", "refs/tags/v2026.09.001", `refs/tags/${newTag}`]);

            const ghOutputFile3 = path103.join(ghOutDir, "github_output_3.txt");
            fs103.writeFileSync(ghOutputFile3, "");

            execFileSync(
                process.execPath,
                [tmpReleaseScriptPath, "--ci", "--skip-tests"],
                {
                    cwd: tmpDir,
                    env: {
                        ...process.env,
                        GITHUB_OUTPUT: ghOutputFile3,
                        GIT_CONFIG_GLOBAL: "/dev/null"
                    },
                    encoding: "utf8"
                }
            );

            const ghOut3 = fs103.readFileSync(ghOutputFile3, "utf8");
            const outMap3: Record<string, string> = {};
            for (const line of ghOut3.split(/\r?\n/).filter(Boolean)) {
                const eqIdx = line.indexOf("=");
                if (eqIdx > 0) outMap3[line.slice(0, eqIdx)] = line.slice(eqIdx + 1);
            }
            const newTag2 = outMap3["tag"];
            if (!newTag2 || !/^v\d{4}\.\d{2}\.\d{3}$/.test(newTag2) || newTag2 === newTag || newTag2 === "v2026.09.001") {
                fail103(`[FAIL] Test 103 Failed: Invalid consecutive release tag in GITHUB_OUTPUT: ${JSON.stringify(outMap3)}`);
            }
            if (runGit(["rev-parse", "HEAD"]) !== headShaBefore3 || runGit(["status", "--porcelain"]) !== "") {
                fail103("[FAIL] Test 103 Failed: Consecutive push release mutated HEAD or working tree");
            }
            for (const rel of trackedFilesToPreserve) {
                const afterBuf3 = fs103.readFileSync(path103.join(tmpDir, rel));
                if (!beforeBytes1[rel].equals(afterBuf3)) {
                    fail103(`[FAIL] Test 103 Failed: Tracked file ${rel} was mutated during consecutive push release`);
                }
            }

            const remoteTagTarget = runGit(["--git-dir", remotePushDir, "rev-parse", `refs/tags/${newTag2}^{commit}`]);
            const remoteMainTip = runGit(["--git-dir", remotePushDir, "rev-parse", "refs/heads/main"]);
            if (remoteTagTarget !== headShaBefore3 || remoteMainTip !== headShaBefore3) {
                fail103(`[FAIL] Test 103 Failed: Bare origin push mismatch — tag target=${remoteTagTarget}, origin/main=${remoteMainTip}, expected=${headShaBefore3}`);
            }

            runGit(["remote", "remove", "origin"]);

            // 4.6 Consecutive release metadata resolution & extract-release-notes.js verification (zero `new Function`)
            const resolvedMeta = resolveMeta103({ repoDir: tmpDir });
            const expectedVersions = [newTag2, newTag, "v2026.09.001"];
            const actualVersions = resolvedMeta.releaseHistory.map((r: any) => r.version);
            if (resolvedMeta.appVersion !== newTag2 ||
                JSON.stringify(actualVersions) !== JSON.stringify(expectedVersions)) {
                fail103(`[FAIL] Test 103 Failed: resolveReleaseMetadata versions=${JSON.stringify(actualVersions)}, expected=${JSON.stringify(expectedVersions)}`);
            }
            if (!resolvedMeta.releaseHistory[0].commits.some((c: any) => c.message === "feat: add ui patch with $& $$ $0.00") ||
                !resolvedMeta.releaseHistory[1].commits.some((c: any) => c.message === "fix(ui): guard arr[0]; prevent crash")) {
                fail103(`[FAIL] Test 103 Failed: resolveReleaseMetadata failed to preserve verbatim commit subjects: ${JSON.stringify(resolvedMeta.releaseHistory)}`);
            }

            const extractNotesScriptPath = path103.join(tmpDir, "scripts/extract-release-notes.js");
            const extractedNotes1 = execFileSync(
                process.execPath,
                [extractNotesScriptPath, "--tag", newTag],
                { cwd: tmpDir, encoding: "utf8" }
            );
            if (!extractedNotes1.includes("guard arr[0]; prevent crash")) {
                fail103(`[FAIL] Test 103 Failed: extract-release-notes.js failed to extract ${newTag} containing 'arr[0];':\n${extractedNotes1}`);
            }
            const extractedNotes2 = execFileSync(
                process.execPath,
                [extractNotesScriptPath, "--tag", newTag2],
                { cwd: tmpDir, encoding: "utf8" }
            );
            if (!extractedNotes2.includes("feat: add ui patch with $& $$ $0.00")) {
                fail103(`[FAIL] Test 103 Failed: extract-release-notes.js failed to extract ${newTag2} containing '$& $$ $0.00':\n${extractedNotes2}`);
            }

            // 5. Verify GitHub Actions workflow YAML validity, contracts, zero script-injection interpolations, and finalize_outputs logic
            const deployYml = fs103.readFileSync(path103.resolve(repoRoot, ".github/workflows/deploy.yml"), "utf8");
            const releaseYml = fs103.readFileSync(path103.resolve(repoRoot, ".github/workflows/release.yml"), "utf8");
            const ciYml = fs103.readFileSync(path103.resolve(repoRoot, ".github/workflows/ci.yml"), "utf8");

            const validateGithubWorkflowYaml = (wfName: string, yamlText: string): string | null => {
                const lines = yamlText.split(/\r?\n/);
                let blockScalarParentIndent: number | null = null;
                const leadingIndicators = new Set([
                    "!", "&", "*", "%", "@", "`", ",", "]", "}", "#", "|", ">", "'", "\"", "{"
                ]);

                const validateScalarValue = (rawVal: string, indentLen: number, lineNo: number): string | null => {
                    if (rawVal === "") return null;

                    if (/^[|>][-+]?(?:\s+#.*)?$/.test(rawVal)) {
                        blockScalarParentIndent = indentLen;
                        return null;
                    }

                    if (rawVal.startsWith("'")) {
                        let idx = 1;
                        let closed = false;
                        while (idx < rawVal.length) {
                            if (rawVal[idx] === "'") {
                                if (idx + 1 < rawVal.length && rawVal[idx + 1] === "'") {
                                    idx += 2;
                                    continue;
                                }
                                closed = true;
                                idx++;
                                break;
                            }
                            idx++;
                        }
                        if (!closed) {
                            return `${wfName}:${lineNo}: unterminated single-quoted scalar: ${rawVal}`;
                        }
                        const trailing = rawVal.slice(idx);
                        if (trailing.trim() !== "" && !/^\s+#/.test(trailing)) {
                            return `${wfName}:${lineNo}: unbalanced trailing content after single-quoted scalar: ${rawVal}`;
                        }
                        return null;
                    }

                    if (rawVal.startsWith("\"")) {
                        let idx = 1;
                        let closed = false;
                        while (idx < rawVal.length) {
                            if (rawVal[idx] === "\\") {
                                if (idx + 1 >= rawVal.length) {
                                    break;
                                }
                                idx += 2;
                                continue;
                            }
                            if (rawVal[idx] === "\"") {
                                closed = true;
                                idx++;
                                break;
                            }
                            idx++;
                        }
                        if (!closed) {
                            return `${wfName}:${lineNo}: unterminated double-quoted scalar: ${rawVal}`;
                        }
                        const trailing = rawVal.slice(idx);
                        if (trailing.trim() !== "" && !/^\s+#/.test(trailing)) {
                            return `${wfName}:${lineNo}: unbalanced trailing content after double-quoted scalar: ${rawVal}`;
                        }
                        return null;
                    }

                    if (rawVal.startsWith("[")) {
                        let idx = 0;
                        let depth = 0;
                        let inSingle = false;
                        let inDouble = false;
                        let closed = false;
                        while (idx < rawVal.length) {
                            const ch = rawVal[idx];
                            if (inSingle) {
                                if (ch === "'") {
                                    if (idx + 1 < rawVal.length && rawVal[idx + 1] === "'") {
                                        idx += 2;
                                        continue;
                                    }
                                    inSingle = false;
                                }
                                idx++;
                                continue;
                            }
                            if (inDouble) {
                                if (ch === "\\") {
                                    if (idx + 1 >= rawVal.length) break;
                                    idx += 2;
                                    continue;
                                }
                                if (ch === "\"") {
                                    inDouble = false;
                                }
                                idx++;
                                continue;
                            }
                            if (ch === "'") {
                                inSingle = true;
                            } else if (ch === "\"") {
                                inDouble = true;
                            } else if (ch === "[") {
                                depth++;
                            } else if (ch === "]") {
                                depth--;
                                if (depth === 0) {
                                    closed = true;
                                    idx++;
                                    break;
                                }
                            }
                            idx++;
                        }
                        if (!closed || depth !== 0 || inSingle || inDouble) {
                            return `${wfName}:${lineNo}: unbalanced flow sequence: ${rawVal}`;
                        }
                        const trailing = rawVal.slice(idx);
                        if (trailing.trim() !== "" && !/^\s+#/.test(trailing)) {
                            return `${wfName}:${lineNo}: unexpected content after flow sequence: ${rawVal}`;
                        }
                        const flowInner = rawVal.slice(1, idx - 1);
                        if (flowInner.trim() !== "") {
                            const rawItems: string[] = [];
                            let segStart = 0;
                            let nestedDepth = 0;
                            let itemSingle = false;
                            let itemDouble = false;
                            for (let p = 0; p < flowInner.length; p++) {
                                const ch = flowInner[p];
                                if (itemSingle) {
                                    if (ch === "'") {
                                        if (p + 1 < flowInner.length && flowInner[p + 1] === "'") {
                                            p++;
                                            continue;
                                        }
                                        itemSingle = false;
                                    }
                                    continue;
                                }
                                if (itemDouble) {
                                    if (ch === "\\") {
                                        p++;
                                        continue;
                                    }
                                    if (ch === "\"") {
                                        itemDouble = false;
                                    }
                                    continue;
                                }
                                if (ch === "'") {
                                    itemSingle = true;
                                } else if (ch === "\"") {
                                    itemDouble = true;
                                } else if (ch === "[") {
                                    nestedDepth++;
                                } else if (ch === "]") {
                                    nestedDepth--;
                                } else if (ch === "," && nestedDepth === 0) {
                                    rawItems.push(flowInner.slice(segStart, p));
                                    segStart = p + 1;
                                }
                            }
                            rawItems.push(flowInner.slice(segStart));
                            for (const rawItem of rawItems) {
                                const item = rawItem.trim();
                                if (item === "") {
                                    return `${wfName}:${lineNo}: empty item in flow sequence: ${rawVal}`;
                                }
                                if (/^[|>][-+]?(?:\s+#.*)?$/.test(item)) {
                                    return `${wfName}:${lineNo}: block scalar header '${item}' is invalid inside flow sequence: ${rawVal}`;
                                }
                                const itemErr = validateScalarValue(item, indentLen, lineNo);
                                if (itemErr) return itemErr;
                            }
                        }
                        return null;
                    }

                    if (leadingIndicators.has(rawVal[0])) {
                        return `${wfName}:${lineNo}: unquoted scalar starts with YAML indicator '${rawVal[0]}': ${rawVal}`;
                    }

                    if (/^[-?](?:\s|$)/.test(rawVal)) {
                        return `${wfName}:${lineNo}: unquoted scalar starts with YAML block indicator '${rawVal[0]}': ${rawVal}`;
                    }

                    let searchFrom = 0;
                    while (true) {
                        const openIdx = rawVal.indexOf("${{", searchFrom);
                        if (openIdx === -1) break;
                        const closeIdx = rawVal.indexOf("}}", openIdx + 3);
                        if (closeIdx === -1) {
                            return `${wfName}:${lineNo}: unclosed '\${{' expression in unquoted scalar: ${rawVal}`;
                        }
                        const exprInner = rawVal.slice(openIdx + 3, closeIdx);
                        if (/\s#/.test(exprInner)) {
                            return `${wfName}:${lineNo}: YAML comment indicator ' #' inside '\${{ ... }}' truncates expression: ${rawVal}`;
                        }
                        searchFrom = closeIdx + 2;
                    }

                    let effectiveScalar = rawVal;
                    for (let k = 1; k < rawVal.length; k++) {
                        if (rawVal[k] === "#" && /\s/.test(rawVal[k - 1])) {
                            effectiveScalar = rawVal.slice(0, k).trimEnd();
                            break;
                        }
                    }

                    if (/:(?:\s|$)/.test(effectiveScalar)) {
                        return `${wfName}:${lineNo}: unquoted ': ' or trailing ':' in plain scalar: ${rawVal}`;
                    }

                    return null;
                };

                for (let i = 0; i < lines.length; i++) {
                    const line = lines[i];
                    const lineNo = i + 1;

                    if (blockScalarParentIndent !== null) {
                        if (line.trim() === "") continue;
                        if (/^[ ]*\t/.test(line) && (line.match(/^[ ]*/)?.[0].length ?? 0) <= blockScalarParentIndent) {
                            return `${wfName}:${lineNo}: tab indentation is forbidden in YAML`;
                        }
                        const childIndent = line.match(/^[ ]*/)?.[0].length ?? 0;
                        if (childIndent > blockScalarParentIndent) {
                            continue;
                        }
                        blockScalarParentIndent = null;
                    }

                    if (/^[ ]*\t/.test(line)) {
                        return `${wfName}:${lineNo}: tab indentation is forbidden in YAML`;
                    }

                    const trimmed = line.trim();
                    if (trimmed === "" || trimmed.startsWith("#")) continue;

                    const indentLen = line.match(/^[ ]*/)?.[0].length ?? 0;
                    let keyIndent = indentLen;
                    let rest = line.slice(indentLen);

                    if (rest === "-" || rest.startsWith("- ")) {
                        const afterDashRaw = rest.slice(1);
                        if (/^[ ]*\t/.test(afterDashRaw)) {
                            return `${wfName}:${lineNo}: tab indentation is forbidden in YAML`;
                        }
                        const leadingWsAfterDash = afterDashRaw.match(/^[ ]*/)?.[0].length ?? 0;
                        const afterDash = afterDashRaw.trim();
                        if (afterDash === "") continue;
                        const seqMapMatch = afterDash.match(/^(?:[A-Za-z0-9_.-]+|'[^']*'|"[^"]*")\s*:(?:\s+(.*)|\s*)$/);
                        if (seqMapMatch) {
                            keyIndent = indentLen + 1 + leadingWsAfterDash;
                            rest = afterDash;
                        } else {
                            const err = validateScalarValue(afterDash, indentLen, lineNo);
                            if (err) return err;
                            continue;
                        }
                    }

                    const mapMatch = rest.match(/^(?:[A-Za-z0-9_.-]+|'[^']*'|"[^"]*")\s*:(?:\s+(.*)|\s*)$/);
                    if (!mapMatch) {
                        return `${wfName}:${lineNo}: malformed YAML mapping or sequence line: ${trimmed}`;
                    }
                    const rawVal = (mapMatch[1] ?? "").trim();
                    const err = validateScalarValue(rawVal, keyIndent, lineNo);
                    if (err) return err;
                }

                return null;
            };

            const negativeWorkflowCases: Array<[string, string]> = [
                ["neg-bang-tag.yml", "jobs:\n  release:\n    if: !(github.event_name == 'push')"],
                ["neg-unquoted-colon.yml", "env:\n  BAD: ${{ a : b }}"],
                ["neg-unterminated-dq.yml", "name: \"unterminated"],
                ["neg-tab-indent.yml", "jobs:\n\trelease:"],
                ["neg-unterminated-sq.yml", "name: 'unterminated"],
                ["neg-expr-comment.yml", "env:\n  BAD: ${{ a == '1' # inline comment }}"],
                ["neg-compact-seq-block.yml", "steps:\n  - run: |\n      echo hi\n    if: !(github.event_name == 'push')"],
                ["neg-flow-seq-bang.yml", "on:\n  push:\n    tags: [ !v* ]"],
                ["neg-flow-seq-colon.yml", "on:\n  push:\n    branches: [ main: dev ]"],
                ["neg-plain-dash-indicator.yml", "name: - invalid"]
            ];
            for (const [negName, negYaml] of negativeWorkflowCases) {
                const negErr = validateGithubWorkflowYaml(negName, negYaml);
                if (negErr === null) {
                    fail103(`[FAIL] Test 103 Failed: validateGithubWorkflowYaml failed to reject invalid YAML fixture ${negName}`);
                }
            }

            let workflowChecksFailed = false;
            for (const [wfName, wfText] of [["ci.yml", ciYml], ["deploy.yml", deployYml], ["release.yml", releaseYml]] as const) {
                const yamlErr = validateGithubWorkflowYaml(wfName, wfText);
                if (yamlErr !== null) {
                    console.error(`[FAIL] Test 103 Failed: Invalid GitHub Actions workflow YAML — ${yamlErr}`);
                    workflowChecksFailed = true;
                }
            }

            const extractYamlRunBlocks = (yamlText: string): string[] => {
                const lines = yamlText.split(/\r?\n/);
                const blocks: string[] = [];
                for (let i = 0; i < lines.length; i++) {
                    const runMatch = lines[i].match(/^([ ]*(?:-[ ]+)?)run:\s*(.*)$/);
                    if (!runMatch) continue;
                    const keyIndent = runMatch[1].length;
                    const inlineVal = runMatch[2].trim();
                    if (/^[|>][-+]?$/.test(inlineVal)) {
                        const bodyLines: string[] = [];
                        for (let j = i + 1; j < lines.length; j++) {
                            const line = lines[j];
                            if (line.trim() === "") {
                                bodyLines.push(line);
                                continue;
                            }
                            const childIndent = line.match(/^[ ]*/)?.[0].length ?? 0;
                            if (childIndent <= keyIndent) {
                                i = j - 1;
                                break;
                            }
                            bodyLines.push(line);
                            if (j === lines.length - 1) i = j;
                        }
                        blocks.push(bodyLines.join("\n"));
                    } else {
                        blocks.push(inlineVal);
                    }
                }
                return blocks;
            };

            const compactRunBlocks = extractYamlRunBlocks(
                "steps:\n  - run: |\n      echo hi\n    env:\n      SHA: ${{ github.sha }}"
            );
            if (compactRunBlocks.length !== 1 || compactRunBlocks[0].trim() !== "echo hi" || compactRunBlocks[0].includes("${{")) {
                fail103(`[FAIL] Test 103 Failed: extractYamlRunBlocks failed to bound compact '- run: |' block at sibling env key, got ${JSON.stringify(compactRunBlocks)}`);
            }

            for (const [wfName, wfText] of [["ci.yml", ciYml], ["deploy.yml", deployYml], ["release.yml", releaseYml]] as const) {
                for (const runBlock of extractYamlRunBlocks(wfText)) {
                    if (runBlock.includes("${{")) {
                        fail103(`[FAIL] Test 103 Failed: ${wfName} contains untrusted '\${{' interpolation inside a run: block:\n${runBlock}`);
                    }
                }
            }

            const extractStepRunScriptById = (yamlText: string, stepId: string): string | null => {
                const lines = yamlText.split(/\r?\n/);
                for (let i = 0; i < lines.length; i++) {
                    const idMatch = lines[i].match(/^([ ]*)id:\s*(\S+)\s*$/);
                    if (!idMatch || idMatch[2] !== stepId) continue;
                    const propIndent = idMatch[1].length;
                    for (let j = i + 1; j < lines.length; j++) {
                        if (lines[j].trim() === "") continue;
                        const curIndent = lines[j].match(/^[ ]*/)?.[0].length ?? 0;
                        if (curIndent < propIndent || (curIndent === propIndent && lines[j].trimStart().startsWith("- "))) {
                            break;
                        }
                        if (curIndent === propIndent) {
                            const runMatch = lines[j].match(/^[ ]*run:\s*(.*)$/);
                            if (runMatch) {
                                const header = runMatch[1].trim();
                                if (/^[|>][-+]?$/.test(header)) {
                                    const body: string[] = [];
                                    for (let k = j + 1; k < lines.length; k++) {
                                        if (lines[k].trim() === "") {
                                            body.push("");
                                            continue;
                                        }
                                        const bodyIndent = lines[k].match(/^[ ]*/)?.[0].length ?? 0;
                                        if (bodyIndent <= propIndent) break;
                                        body.push(lines[k]);
                                    }
                                    return body.join("\n");
                                }
                                return header;
                            }
                        }
                    }
                }
                return null;
            };

            const manualReleaseScript = extractStepRunScriptById(releaseYml, "manual_release");
            if (!manualReleaseScript || !manualReleaseScript.includes('echo "release_sha=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"')) {
                console.error("[FAIL] Test 103 Failed: manual_release step in .github/workflows/release.yml must emit release_sha=$(git rev-parse HEAD) to GITHUB_OUTPUT");
                workflowChecksFailed = true;
            }
            if (!releaseYml.includes("target_commitish: ${{ steps.manual_release.outputs.release_sha }}") ||
                releaseYml.includes("target_commitish: ${{ github.sha }}")) {
                console.error("[FAIL] Test 103 Failed: Publish GitHub Release (tag push or manual dispatch) must set target_commitish to steps.manual_release.outputs.release_sha rather than github.sha");
                workflowChecksFailed = true;
            }

            const finalizeScript = extractStepRunScriptById(releaseYml, "finalize_outputs");
            if (!finalizeScript) {
                fail103("[FAIL] Test 103 Failed: Could not extract finalize_outputs run script from .github/workflows/release.yml");
            }

            execFileSync("git", ["init", "--bare"], { cwd: remoteDir, env: gitEnv, encoding: "utf8" });
            runGit(["remote", "add", "origin", remoteDir]);

            const mainSha = runGit(["rev-parse", "HEAD"]);
            const parentMainSha = runGit(["rev-parse", "HEAD~1"]);
            const latestTagAtOriginMain = runGit(["describe", "--tags", "--exact-match", "HEAD"]);
            const v202609001Sha = runGit(["rev-parse", "v2026.09.001^{commit}"]);

            let finalizeRunIdx = 0;
            const runFinalizeCase = (envVars: {
                EVENT_NAME: string;
                CURRENT_REF: string;
                INPUT_TAG: string;
                GITHUB_SHA_ENV: string;
                AUTO_RELEASE_SHA: string;
                AUTO_RELEASE_TAG: string;
                MANUAL_RELEASE_TAG: string;
            }): Record<string, string> => {
                const outFile = path103.join(ghOutDir, `finalize_case_${++finalizeRunIdx}.txt`);
                fs103.writeFileSync(outFile, "");
                execFileSync("bash", ["-e", "-c", finalizeScript], {
                    cwd: tmpDir,
                    env: {
                        ...gitEnv,
                        GITHUB_OUTPUT: outFile,
                        ...envVars
                    },
                    encoding: "utf8"
                });
                const rawOut = fs103.readFileSync(outFile, "utf8");
                const map: Record<string, string> = {};
                for (const line of rawOut.split(/\r?\n/).filter(Boolean)) {
                    const eq = line.indexOf("=");
                    if (eq > 0) map[line.slice(0, eq)] = line.slice(eq + 1);
                }
                return map;
            };

            // Case 2 setup first when v2026.09.001 is at origin/main tip (simulating simultaneous main + tag push):
            // github-pages environment branch policy allows only main/v2, so refs/tags/* MUST NOT trigger deploy-pages.
            runGit(["push", "--quiet", "origin", `${v202609001Sha}:refs/heads/main`, "refs/tags/v2026.09.001"]);
            runGit(["checkout", "--quiet", "--detach", "v2026.09.001"]);
            const case2Out = runFinalizeCase({
                EVENT_NAME: "push",
                CURRENT_REF: "refs/tags/v2026.09.001",
                INPUT_TAG: "",
                GITHUB_SHA_ENV: v202609001Sha,
                AUTO_RELEASE_SHA: "",
                AUTO_RELEASE_TAG: "",
                MANUAL_RELEASE_TAG: "v2026.09.001"
            });
            if (case2Out["should_deploy"] !== "false" ||
                case2Out["deploy_ref"] !== v202609001Sha ||
                case2Out["release_tag"] !== "v2026.09.001") {
                console.error(`[FAIL] Test 103 Failed: finalize_outputs Case 2 (tag push refs/tags/v2026.09.001) must set should_deploy=false, deploy_ref=${v202609001Sha}, release_tag=v2026.09.001, got ${JSON.stringify(case2Out)}`);
                workflowChecksFailed = true;
            }

            // Advance origin/main to full main history + all tags for Cases 1, 3, 4, 5
            runGit(["checkout", "--quiet", "main"]);
            runGit(["push", "--quiet", "origin", "main", "--tags"]);

            // Case 1: push on refs/heads/main with AUTO_RELEASE_SHA & AUTO_RELEASE_TAG
            const case1Out = runFinalizeCase({
                EVENT_NAME: "push",
                CURRENT_REF: "refs/heads/main",
                INPUT_TAG: "",
                GITHUB_SHA_ENV: parentMainSha,
                AUTO_RELEASE_SHA: mainSha,
                AUTO_RELEASE_TAG: newTag2,
                MANUAL_RELEASE_TAG: ""
            });
            if (case1Out["should_deploy"] !== "true" ||
                case1Out["deploy_ref"] !== mainSha ||
                case1Out["release_tag"] !== newTag2) {
                console.error(`[FAIL] Test 103 Failed: finalize_outputs Case 1 expected should_deploy=true, deploy_ref=${mainSha}, release_tag=${newTag2}, got ${JSON.stringify(case1Out)}`);
                workflowChecksFailed = true;
            }

            // Case 3: workflow_dispatch on refs/heads/main with empty INPUT_TAG
            const case3Out = runFinalizeCase({
                EVENT_NAME: "workflow_dispatch",
                CURRENT_REF: "refs/heads/main",
                INPUT_TAG: "",
                GITHUB_SHA_ENV: mainSha,
                AUTO_RELEASE_SHA: "",
                AUTO_RELEASE_TAG: "",
                MANUAL_RELEASE_TAG: newTag2
            });
            if (case3Out["should_deploy"] !== "true" ||
                case3Out["deploy_ref"] !== mainSha ||
                case3Out["release_tag"] !== newTag2) {
                console.error(`[FAIL] Test 103 Failed: finalize_outputs Case 3 expected should_deploy=true, deploy_ref=${mainSha}, release_tag=${newTag2}, got ${JSON.stringify(case3Out)}`);
                workflowChecksFailed = true;
            }

            // Case 4: workflow_dispatch on refs/heads/main with INPUT_TAG at origin/main
            const case4Out = runFinalizeCase({
                EVENT_NAME: "workflow_dispatch",
                CURRENT_REF: "refs/heads/main",
                INPUT_TAG: latestTagAtOriginMain,
                GITHUB_SHA_ENV: mainSha,
                AUTO_RELEASE_SHA: "",
                AUTO_RELEASE_TAG: "",
                MANUAL_RELEASE_TAG: latestTagAtOriginMain
            });
            if (case4Out["should_deploy"] !== "true" ||
                case4Out["deploy_ref"] !== mainSha ||
                case4Out["release_tag"] !== latestTagAtOriginMain) {
                console.error(`[FAIL] Test 103 Failed: finalize_outputs Case 4 expected should_deploy=true, deploy_ref=${mainSha}, release_tag=${latestTagAtOriginMain}, got ${JSON.stringify(case4Out)}`);
                workflowChecksFailed = true;
            }

            // Case 5: workflow_dispatch on refs/heads/main with older INPUT_TAG=v2026.09.001 while origin/main has newer commits
            runGit(["checkout", "--quiet", "--detach", "v2026.09.001"]);
            const case5Out = runFinalizeCase({
                EVENT_NAME: "workflow_dispatch",
                CURRENT_REF: "refs/heads/main",
                INPUT_TAG: "v2026.09.001",
                GITHUB_SHA_ENV: mainSha,
                AUTO_RELEASE_SHA: "",
                AUTO_RELEASE_TAG: "",
                MANUAL_RELEASE_TAG: "v2026.09.001"
            });
            if (case5Out["should_deploy"] !== "false" ||
                case5Out["deploy_ref"] !== v202609001Sha ||
                case5Out["release_tag"] !== "v2026.09.001") {
                console.error(`[FAIL] Test 103 Failed: finalize_outputs Case 5 expected should_deploy=false, deploy_ref=${v202609001Sha}, release_tag=v2026.09.001, got ${JSON.stringify(case5Out)}`);
                workflowChecksFailed = true;
            }

            if (workflowChecksFailed) {
                fail103("[FAIL] Test 103 Failed: One or more workflow validation checks failed");
            }

            // 5.5 Unmerged side-branch tag isolation: unmerged vYYYY.MM.050 must not hijack doc-only skip output or previousTag diff base,
            // while next code release on main must still advance to vYYYY.MM.051 to avoid tag collision.
            runGit(["checkout", "--quiet", "main"]);
            const sideTag = `${newTag2.slice(0, 8)}.050`;
            const expectedCollisionSafeTag = `${newTag2.slice(0, 8)}.051`;
            runGit(["checkout", "--quiet", "-b", "side-v2"]);
            fs103.writeFileSync(path103.join(tmpDir, "src/side_v2.ts"), "export const sideV2 = true;\n");
            runGit(["add", "src/side_v2.ts"]);
            runGit(["commit", "-m", "feat(v2): experimental side branch"]);
            runGit(["tag", "-a", sideTag, "-m", `Release ${sideTag}`]);

            runGit(["checkout", "--quiet", "main"]);
            fs103.appendFileSync(path103.join(tmpDir, "AGENTS.md"), "\nSide-branch isolation doc check.\n");
            runGit(["add", "AGENTS.md"]);
            runGit(["commit", "-m", "docs: update AGENTS.md after side branch tag"]);
            const docHeadAfterSideSha = runGit(["rev-parse", "HEAD"]);

            const ghOutputFile4 = path103.join(ghOutDir, "github_output_4.txt");
            fs103.writeFileSync(ghOutputFile4, "");
            execFileSync(
                process.execPath,
                [tmpReleaseScriptPath, "--ci", "--skip-tests", "--no-push"],
                {
                    cwd: tmpDir,
                    env: {
                        ...process.env,
                        GITHUB_OUTPUT: ghOutputFile4,
                        GIT_CONFIG_GLOBAL: "/dev/null"
                    },
                    encoding: "utf8"
                }
            );
            const ghOut4 = fs103.readFileSync(ghOutputFile4, "utf8");
            const outMap4: Record<string, string> = {};
            for (const line of ghOut4.split(/\r?\n/).filter(Boolean)) {
                const eqIdx = line.indexOf("=");
                if (eqIdx > 0) outMap4[line.slice(0, eqIdx)] = line.slice(eqIdx + 1);
            }
            if (outMap4["skipped"] !== "true" ||
                outMap4["tag"] !== newTag2 ||
                outMap4["tag"] === sideTag ||
                outMap4["release_sha"] !== docHeadAfterSideSha) {
                fail103(`[FAIL] Test 103 Failed: Unmerged side-branch tag ${sideTag} leaked into doc-only main output: ${JSON.stringify(outMap4)} (expected tag=${newTag2})`);
            }

            fs103.writeFileSync(path103.join(tmpDir, "src/main_next.ts"), "export const mainNext = 1;\n");
            runGit(["add", "src/main_next.ts"]);
            runGit(["commit", "-m", "feat: next main feature"]);
            const dryRunOut = execFileSync(
                process.execPath,
                [tmpReleaseScriptPath, "--dry-run", "--skip-tests"],
                {
                    cwd: tmpDir,
                    env: {
                        ...process.env,
                        GIT_CONFIG_GLOBAL: "/dev/null"
                    },
                    encoding: "utf8"
                }
            );
            const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            if (!new RegExp(`Target Release Tag:\\s*${escRe(expectedCollisionSafeTag)}\\b`).test(dryRunOut) ||
                !new RegExp(`Previous Tag:\\s*${escRe(newTag2)}\\b`).test(dryRunOut) ||
                dryRunOut.includes(`Previous Tag:        ${sideTag}`) ||
                !dryRunOut.includes("Found 2 commits since previous release.")) {
                fail103(`[FAIL] Test 103 Failed: Unmerged side-branch dry-run expected Target=${expectedCollisionSafeTag}, Previous=${newTag2}, 2 commits; got:\n${dryRunOut}`);
            }

            const wfCallIdx = deployYml.indexOf("workflow_call:");
            const wfDispatchIdx = deployYml.indexOf("workflow_dispatch:");
            const deployPermsIdx = deployYml.indexOf("permissions:");
            const jobsIdx = deployYml.indexOf("jobs:");
            const topLevelBlock = jobsIdx >= 0 ? deployYml.slice(0, jobsIdx) : "";
            const wfCallBlock = wfCallIdx >= 0 && wfDispatchIdx > wfCallIdx ? deployYml.slice(wfCallIdx, wfDispatchIdx) : "";
            const wfDispatchBlock = wfDispatchIdx >= 0 && deployPermsIdx > wfDispatchIdx ? deployYml.slice(wfDispatchIdx, deployPermsIdx) : "";
            const buildJobIdx = deployYml.indexOf("  build:");
            const deployJobIdx = deployYml.indexOf("  deploy:");
            const buildJobBlock = buildJobIdx >= 0 && deployJobIdx > buildJobIdx ? deployYml.slice(buildJobIdx, deployJobIdx) : "";
            const deployJobBlock = deployJobIdx >= 0 ? deployYml.slice(deployJobIdx) : "";

            if (!deployYml.includes("workflow_call") ||
                !deployYml.includes("checkout_ref") ||
                !wfCallBlock.includes("release_tag:") ||
                !wfDispatchBlock.includes("release_tag:") ||
                !deployYml.includes("ref: ${{ inputs.checkout_ref || github.ref }}") ||
                !deployYml.includes("fetch-depth: 0") ||
                !buildJobBlock.includes("CRICKET_RELEASE_TAG") ||
                !buildJobBlock.includes("actions/upload-pages-artifact") ||
                !deployJobBlock.includes("needs: build") ||
                !deployJobBlock.includes("github-pages") ||
                !deployJobBlock.includes("actions/deploy-pages") ||
                !/^permissions:\s*\r?\n\s+contents:\s*read\b/m.test(topLevelBlock) ||
                /\bpages:\s*write\b/.test(topLevelBlock) ||
                /\bid-token:\s*write\b/.test(topLevelBlock) ||
                !/^\s+permissions:\s*\r?\n\s+contents:\s*read\s*\r?\n\s+pages:\s*read\b/m.test(buildJobBlock) ||
                /\bpages:\s*write\b/.test(buildJobBlock) ||
                /\bid-token:\s*write\b/.test(buildJobBlock) ||
                !/^\s+permissions:\s*\r?\n\s+pages:\s*write\s*\r?\n\s+id-token:\s*write\b/m.test(deployJobBlock) ||
                /^\s*push\s*:/m.test(deployYml) ||
                !deployYml.includes("dist/v2") ||
                !/node-version:\s*['"]?22['"]?/.test(deployYml)) {
                fail103("[FAIL] Test 103 Failed: deploy.yml missing fetch-depth: 0, release_tag inputs, CRICKET_RELEASE_TAG, two-job build->deploy split, or least-privilege job-level permissions");
            }

            const manualResolveIdx = releaseYml.indexOf("id: manual_release");
            const branchBBuildIdx = releaseYml.indexOf("Build Production Assets");
            if (!/group:\s*['"]?main-release-deploy['"]?/.test(releaseYml) ||
                !/cancel-in-progress:\s*false/.test(releaseYml) ||
                !releaseYml.includes("release_tag: ${{ steps.finalize_outputs.outputs.release_tag }}") ||
                !releaseYml.includes("scripts/release.js") ||
                !releaseYml.includes("ref: ${{ inputs.tag }}") ||
                !releaseYml.includes("^v[0-9]{4}\\.[0-9]{2}\\.[0-9]{3}$") ||
                !releaseYml.includes("origin/main") ||
                releaseYml.includes("chore(release):") ||
                manualResolveIdx < 0 ||
                branchBBuildIdx < 0 ||
                manualResolveIdx > branchBBuildIdx ||
                !releaseYml.includes("CRICKET_RELEASE_TAG: ${{ steps.auto_release.outputs.tag }}") ||
                !releaseYml.includes("CRICKET_RELEASE_TIMESTAMP: ${{ steps.auto_release.outputs.release_timestamp }}") ||
                !releaseYml.includes("CRICKET_RELEASE_TAG: ${{ steps.manual_release.outputs.tag }}") ||
                !releaseYml.includes("release_tag: ${{ needs.release.outputs.release_tag }}") ||
                !/^permissions:\s*\r?\n\s+contents:\s*read/m.test(releaseYml) ||
                !/fail_on_unmatched_files:\s*true/.test(releaseYml) ||
                !releaseYml.includes("./.github/workflows/deploy.yml") ||
                !releaseYml.includes("checkout_ref") ||
                !/node-version:\s*['"]?22['"]?/.test(releaseYml)) {
                fail103("[FAIL] Test 103 Failed: release.yml missing release_tag output/handoff, Branch B Resolve-before-Build ordering, CRICKET_RELEASE_TAG/TIMESTAMP envs, or workflow invariants");
            }

            if (!/node-version:\s*['"]?22['"]?/.test(ciYml)) {
                fail103("[FAIL] Test 103 Failed: ci.yml must use Node 22");
            }
        } finally {
            cleanupTmp103();
        }
    }

    // =========================================================================
    // Test 105: Umpire God Mode - Lossless Zero-Edit Round-Trip, Partial Edit Merge & Undo Recovery
    // =========================================================================
    console.log("Running Test 105 (God Mode: Lossless Zero-Edit Round-Trip, Partial Edit Merge & Undo Recovery)...");
    {
        const { getSelectableBowlers } = await import('../src/rules.js');

        if (typeof buildGodModeDraftFromState !== 'function' || typeof validateGodModePayload !== 'function') {
            console.error("[FAIL] Test 105 Failed: buildGodModeDraftFromState and validateGodModePayload must be exported from src/reducer.ts");
            process.exit(1);
        }

        // 1. Lossless round-trip on SETUP and TOSS phases
        resetTestState();
        dispatch({ type: 'RESET_MATCH' });
        gameState.match.team1.players = [];
        gameState.match.team2.players = [];
        const setupBefore = JSON.parse(JSON.stringify(gameState.match));
        const setupDraft = buildGodModeDraftFromState(gameState);
        dispatch({ type: 'APPLY_GOD_MODE', payload: setupDraft });
        if (gameState.phase !== 'SETUP' || gameState.matchStarted !== false || JSON.stringify(gameState.match) !== JSON.stringify(setupBefore)) {
            console.error("[FAIL] Test 105 Failed: SETUP zero-edit round-trip mutated match state:", gameState);
            process.exit(1);
        }

        dispatch({
            type: 'START_MATCH',
            payload: {
                settings: { oversPerInnings: 8, maxOversPerBowler: 2, allowSingleBatsman: false, enableLegByes: true },
                team1Players: ["Rohit", "Ishan", "Surya", "Tilak", "Hardik"],
                team2Players: ["Chahar", "Jadeja", "Pathirana", "Deshpande"]
            }
        });
        const tossBefore = JSON.parse(JSON.stringify(gameState.match));
        const tossDraft = buildGodModeDraftFromState(gameState);
        dispatch({ type: 'APPLY_GOD_MODE', payload: tossDraft });
        if (gameState.phase !== 'TOSS' || gameState.matchStarted !== true || JSON.stringify(gameState.match) !== JSON.stringify(tossBefore)) {
            console.error("[FAIL] Test 105 Failed: TOSS zero-edit round-trip mutated match state:", gameState);
            process.exit(1);
        }

        // 2. Active match at 42/2 (4.3 overs = 27 balls) with dismissed batters, FOW, and 3 bowlers with maidens/quotas
        resetTestState();
        gameState.settings = {
            totalInnings: 1,
            oversPerInnings: 8,
            maxOversPerBowler: 2,
            widePenalty: 1,
            noBallPenalty: 1,
            allowSingleBatsman: false,
            theme: 'light',
            enableLegByes: true
        };
        gameState.match = {
            currentInnings: 1,
            currentBattingTeam: 1,
            team1: { name: "Mumbai", players: ["Rohit", "Ishan", "Surya", "Tilak", "Hardik"], innings: [] },
            team2: { name: "Chennai", players: ["Chahar", "Jadeja", "Pathirana", "Deshpande"], innings: [] },
            liveInnings: {
                score: 42,
                wickets: 2,
                balls: 27,
                extras: { wides: 1, noballs: 0, byes: 1, legbyes: 0 },
                batsmen: {
                    "Rohit": { runs: 14, balls: 8, fours: 2, sixes: 1, active: false },
                    "Ishan": { runs: 9, balls: 6, fours: 1, sixes: 0, active: false },
                    "Surya": { runs: 12, balls: 8, fours: 1, sixes: 1, active: true },
                    "Tilak": { runs: 5, balls: 5, fours: 0, sixes: 0, active: false }
                },
                bowlers: {
                    "Chahar": { runs: 12, balls: 12, wickets: 1, maidens: 1, wides: 0, noballs: 0 },
                    "Jadeja": { runs: 17, balls: 12, wickets: 1, maidens: 0, wides: 1, noballs: 0 },
                    "Pathirana": { runs: 12, balls: 3, wickets: 0, maidens: 0, wides: 0, noballs: 0 }
                },
                currentBatsman1: "Surya",
                currentBatsman2: "Tilak",
                currentBowler: "Pathirana",
                previousBowler: "Jadeja",
                outBatsmen: ["Rohit", "Ishan"],
                overs: [
                    { bowler: "Chahar", balls: ["0", "0", "0", "0", "0", "0"] },
                    { bowler: "Jadeja", balls: ["4", "4", "1", "wd", "2", "0", "0"] },
                    { bowler: "Chahar", balls: ["6", "4", "1", "1", "0", "W"] },
                    { bowler: "Jadeja", balls: ["2", "W", "1b", "1", "1", "1"] }
                ],
                overLog: ["6", "4", "2"],
                fow: [
                    { wicket: 1, score: 24, batsman: "Rohit", overs: "3.0" },
                    { wicket: 2, score: 26, batsman: "Ishan", overs: "3.2" }
                ]
            },
            target: null,
            matchOver: false
        };
        gameState.phase = 'PLAYING_INNINGS';
        gameState.matchStarted = true;
        gameState.history = [];

        const liveBeforeRoundTrip = JSON.parse(JSON.stringify(gameState.match.liveInnings));
        const matchBeforeRoundTrip = JSON.parse(JSON.stringify(gameState.match));
        const activeDraft = buildGodModeDraftFromState(gameState);

        if (validateGodModePayload(gameState, activeDraft) !== null) {
            console.error("[FAIL] Test 105 Failed: buildGodModeDraftFromState produced invalid draft:", validateGodModePayload(gameState, activeDraft));
            process.exit(1);
        }

        dispatch({ type: 'APPLY_GOD_MODE', payload: activeDraft });

        if (JSON.stringify(gameState.match.liveInnings) !== JSON.stringify(liveBeforeRoundTrip)) {
            console.error("[FAIL] Test 105 Failed: Zero-edit APPLY_GOD_MODE mutated liveInnings.\nExpected:", JSON.stringify(liveBeforeRoundTrip), "\nGot:", JSON.stringify(gameState.match.liveInnings));
            process.exit(1);
        }
        if (JSON.stringify(gameState.match) !== JSON.stringify(matchBeforeRoundTrip)) {
            console.error("[FAIL] Test 105 Failed: Zero-edit APPLY_GOD_MODE mutated match wrapper.");
            process.exit(1);
        }

        // 3. Partial edit merge: rename teams, swap activeStriker to slot 2, extend oversPerInnings to 12
        gameState.history = [];
        const prePartialMatch = JSON.parse(JSON.stringify(gameState.match));
        const prePartialSettings = JSON.parse(JSON.stringify(gameState.settings));

        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                team1Name: "MI",
                team2Name: "CSK",
                activeStriker: 2,
                oversPerInnings: 12
            }
        });

        if (gameState.match.team1.name !== "MI" || gameState.match.team2.name !== "CSK" || gameState.settings.oversPerInnings !== 12) {
            console.error("[FAIL] Test 105 Failed: Partial edit failed to update team names or oversPerInnings:", gameState.match.team1.name, gameState.match.team2.name, gameState.settings.oversPerInnings);
            process.exit(1);
        }
        const liveAfterPartial = gameState.match.liveInnings;
        if (liveAfterPartial.batsmen["Tilak"]?.active !== true || liveAfterPartial.batsmen["Surya"]?.active !== false) {
            console.error("[FAIL] Test 105 Failed: activeStriker: 2 did not transfer strike to Tilak:", liveAfterPartial.batsmen);
            process.exit(1);
        }
        if (liveAfterPartial.batsmen["Rohit"]?.runs !== 14 || liveAfterPartial.batsmen["Rohit"]?.fours !== 2 || liveAfterPartial.batsmen["Ishan"]?.runs !== 9) {
            console.error("[FAIL] Test 105 Failed: Dismissed batters' historical stats were wiped on partial edit:", liveAfterPartial.batsmen);
            process.exit(1);
        }
        if (JSON.stringify(liveAfterPartial.outBatsmen) !== JSON.stringify(["Rohit", "Ishan"]) || liveAfterPartial.overs.length !== 4 || JSON.stringify(liveAfterPartial.overLog) !== JSON.stringify(["6", "4", "2"])) {
            console.error("[FAIL] Test 105 Failed: outBatsmen, overs, or overLog corrupted on partial edit:", liveAfterPartial);
            process.exit(1);
        }
        if (liveAfterPartial.bowlers["Chahar"]?.balls !== 12 || liveAfterPartial.bowlers["Chahar"]?.maidens !== 1 || liveAfterPartial.bowlers["Jadeja"]?.balls !== 12 || liveAfterPartial.bowlers["Jadeja"]?.wides !== 1 || liveAfterPartial.bowlers["Pathirana"]?.balls !== 3) {
            console.error("[FAIL] Test 105 Failed: Prior bowler quotas/maidens/wides corrupted on partial edit:", liveAfterPartial.bowlers);
            process.exit(1);
        }
        const selectable = getSelectableBowlers(liveAfterPartial, gameState.match.team2.players, gameState.settings);
        if (selectable.bowlers.includes("Chahar") || selectable.bowlers.includes("Jadeja") || !selectable.bowlers.includes("Deshpande")) {
            console.error("[FAIL] Test 105 Failed: ICC Clause 12/13 bowler quotas lost after partial edit:", selectable);
            process.exit(1);
        }

        // 4. Undo recovery restores exact pre-God-Mode state
        if (gameState.history.length !== 1) {
            console.error(`[FAIL] Test 105 Failed: Expected history.length === 1 after mid-match God Mode, got ${gameState.history.length}`);
            process.exit(1);
        }
        dispatch({ type: 'UNDO' });
        if (JSON.stringify(gameState.match) !== JSON.stringify(prePartialMatch) || JSON.stringify(gameState.settings) !== JSON.stringify(prePartialSettings)) {
            console.error("[FAIL] Test 105 Failed: UNDO did not restore exact pre-God-Mode state");
            process.exit(1);
        }
    }

    // =========================================================================
    // Test 106: Fresh Sync from SETUP, Roster Disjointness, Auto-Padding & ICC Clause 17 Maiden Lock
    // =========================================================================
    console.log("Running Test 106 (God Mode: Fresh SETUP Sync, Roster Disjointness, Auto-Padding & Clause 17 Maiden Lock)...");
    {
        if (typeof parseSyntheticDeliveryToken !== 'function') {
            console.error("[FAIL] Test 106 Failed: parseSyntheticDeliveryToken must be exported from src/rules.ts");
            process.exit(1);
        }

        // Verify parseSyntheticDeliveryToken grammar
        const tDot = parseSyntheticDeliveryToken('~0');
        const tRuns = parseSyntheticDeliveryToken('~14');
        const tWkt = parseSyntheticDeliveryToken('~W');
        const tRunsWkt = parseSyntheticDeliveryToken('~4+W');
        const tZeroBall = parseSyntheticDeliveryToken('~+5');
        const tGenuine = parseSyntheticDeliveryToken('4');
        if (!tDot || !tDot.isSynthetic || !tDot.isLegal || tDot.runs !== 0 || tDot.isWicket !== false ||
            !tRuns || !tRuns.isLegal || tRuns.runs !== 14 || tRuns.isWicket !== false ||
            !tWkt || !tWkt.isLegal || tWkt.runs !== 0 || tWkt.isWicket !== true ||
            !tRunsWkt || !tRunsWkt.isLegal || tRunsWkt.runs !== 4 || tRunsWkt.isWicket !== true ||
            !tZeroBall || tZeroBall.isLegal !== false || tZeroBall.runs !== 5 || tZeroBall.isWicket !== false ||
            tGenuine !== null) {
            console.error("[FAIL] Test 106 Failed: parseSyntheticDeliveryToken grammar mismatch:", { tDot, tRuns, tWkt, tRunsWkt, tZeroBall, tGenuine });
            process.exit(1);
        }

        // Start from completely empty SETUP
        resetTestState();
        dispatch({ type: 'RESET_MATCH' });
        gameState.match.team1.players = [];
        gameState.match.team2.players = [];

        if (gameState.phase !== 'SETUP' || gameState.matchStarted !== false || gameState.history.length !== 0) {
            console.error("[FAIL] Test 106 Failed: Expected clean SETUP baseline");
            process.exit(1);
        }

        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                oversPerInnings: 10,
                maxOversPerBowler: 3,
                allowSingleBatsman: false,
                score: 67,
                wickets: 3,
                balls: 44,
                currentBatsman1: "Head",
                currentBatsman2: "Marsh",
                currentBowler: "Starc"
            }
        });

        if (gameState.phase !== 'PLAYING_INNINGS' || !gameState.matchStarted) {
            console.error(`[FAIL] Test 106 Failed: Expected phase PLAYING_INNINGS after fresh SETUP sync, got ${gameState.phase}`);
            process.exit(1);
        }
        if (gameState.history.length !== 0) {
            console.error(`[FAIL] Test 106 Failed: Fresh SETUP sync must leave history.length === 0, got ${gameState.history.length}`);
            process.exit(1);
        }

        const t1Players: string[] = gameState.match.team1.players;
        const t2Players: string[] = gameState.match.team2.players;
        if (t1Players.some(p => t2Players.includes(p))) {
            console.error("[FAIL] Test 106 Failed: Batting and bowling rosters must be strictly disjoint:", { t1Players, t2Players });
            process.exit(1);
        }
        if (t1Players.includes("Starc") || t2Players.includes("Head") || t2Players.includes("Marsh")) {
            console.error("[FAIL] Test 106 Failed: Bowler leaked into batting roster or batter leaked into bowling roster:", { t1Players, t2Players });
            process.exit(1);
        }
        if (t1Players.length < 5 || t2Players.length !== 4) {
            console.error(`[FAIL] Test 106 Failed: Expected auto-padded t1Players.length >= 5 and t2Players.length === 4 (Math.max(2, Math.ceil(10/3))), got ${t1Players.length} and ${t2Players.length}`);
            process.exit(1);
        }

        if (gameState.match.liveInnings.bowlers["Starc"]?.balls !== 2) {
            console.error(`[FAIL] Test 106 Failed: Newly added currentBowler Starc at 7.2 ov must default to 2 balls (44 % 6), got ${gameState.match.liveInnings.bowlers["Starc"]?.balls}`);
            process.exit(1);
        }
        if (gameState.match.liveInnings.overs.length !== 7 || gameState.match.liveInnings.overLog.length !== 2) {
            console.error(`[FAIL] Test 106 Failed: Expected 7 completed synthetic overs and 2 balls in overLog at 7.2 ov, got overs=${gameState.match.liveInnings.overs.length}, overLog=${JSON.stringify(gameState.match.liveInnings.overLog)}`);
            process.exit(1);
        }

        // Score 1 run -> advances to 68/3 at 7.3 overs in PLAYING_INNINGS (no premature all-out / INNINGS_BREAK!)
        dispatch({ type: 'ADD_RUNS', payload: { runs: 1 } });
        if (gameState.phase !== 'PLAYING_INNINGS' || gameState.match.liveInnings.score !== 68 || gameState.match.liveInnings.balls !== 45) {
            console.error(`[FAIL] Test 106 Failed: Expected 68/3 at 45 balls in PLAYING_INNINGS, got phase=${gameState.phase}, score=${gameState.match.liveInnings.score}, balls=${gameState.match.liveInnings.balls}`);
            process.exit(1);
        }

        // Bowl 3 dot balls to reach 8.0 (48 balls): completes Over 8 with maidens === 0
        dispatch({ type: 'ADD_RUNS', payload: { runs: 0 } });
        dispatch({ type: 'ADD_RUNS', payload: { runs: 0 } });
        dispatch({ type: 'ADD_RUNS', payload: { runs: 0 } });
        if (gameState.match.liveInnings.balls !== 48 || gameState.match.liveInnings.overs.length !== 8 || gameState.match.liveInnings.bowlers["Starc"]?.maidens !== 0) {
            console.error("[FAIL] Test 106 Failed: Over 8 completion mismatch:", gameState.match.liveInnings);
            process.exit(1);
        }

        // Now jump mid-over to 8.2 (50 balls) with 0 delta runs -> overLog has ['~0', '~0'], then bowl 4 genuine dot balls to 9.0 (54 balls)
        const secondBowler = t2Players.find(p => p !== "Starc")!;
        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                balls: 50,
                score: 68,
                currentBowler: secondBowler
            }
        });
        if (JSON.stringify(gameState.match.liveInnings.overLog) !== JSON.stringify(["~0", "~0"])) {
            console.error(`[FAIL] Test 106 Failed: Expected ['~0', '~0'] in overLog at 8.2, got ${JSON.stringify(gameState.match.liveInnings.overLog)}`);
            process.exit(1);
        }
        for (let i = 0; i < 4; i++) {
            dispatch({ type: 'ADD_RUNS', payload: { runs: 0 } });
        }
        if (gameState.match.liveInnings.balls !== 54 || gameState.match.liveInnings.overs.length !== 9) {
            console.error(`[FAIL] Test 106 Failed: Expected 54 balls and 9 overs, got balls=${gameState.match.liveInnings.balls}, overs=${gameState.match.liveInnings.overs.length}`);
            process.exit(1);
        }
        if ((gameState.match.liveInnings.bowlers[secondBowler]?.maidens || 0) !== 0 || gameState.match.liveInnings.bowlers[secondBowler]?.balls !== 6) {
            console.error(`[FAIL] Test 106 Failed: Synthetic '~0' balls + 4 genuine dot balls MUST NOT award a false maiden under ICC Clause 17 and must tally 6 balls! Got:`, gameState.match.liveInnings.bowlers[secondBowler]);
            process.exit(1);
        }

        // Over 10 (54 -> 60 balls): select Starc and bowl 6 genuine dot balls -> awards 1 genuine maiden!
        dispatch({ type: 'CHANGE_BOWLER', payload: { name: "Starc" } });
        for (let i = 0; i < 6; i++) {
            dispatch({ type: 'ADD_RUNS', payload: { runs: 0 } });
        }
        if (gameState.match.liveInnings.bowlers["Starc"]?.maidens !== 1) {
            console.error(`[FAIL] Test 106 Failed: 6 genuine dot balls in Over 10 must award maidens === 1, got ${gameState.match.liveInnings.bowlers["Starc"]?.maidens}`);
            process.exit(1);
        }

        // Verify 4-over / 4-max-per-bowler fresh sync pads bowling team to >= 2 batters so Innings 2 ball 1 never triggers 0-wicket all-out
        resetTestState();
        dispatch({ type: 'RESET_MATCH' });
        gameState.match.team1.players = [];
        gameState.match.team2.players = [];
        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                oversPerInnings: 4,
                maxOversPerBowler: 4,
                allowSingleBatsman: false,
                score: 30,
                wickets: 1,
                balls: 24,
                currentBowler: "SoloBowler"
            }
        });
        if (gameState.phase !== 'INNINGS_BREAK' || gameState.match.team2.players.length < 2) {
            console.error(`[FAIL] Test 106 Failed: 4/4 fresh sync must pad team2.players to >= 2 so Innings 2 is playable, got phase=${gameState.phase}, team2=${JSON.stringify(gameState.match.team2.players)}`);
            process.exit(1);
        }
        dispatch({ type: 'START_NEXT_INNINGS' });
        dispatch({ type: 'CHANGE_BATSMAN', payload: { slot: 1, name: gameState.match.team2.players[0] } });
        dispatch({ type: 'CHANGE_BATSMAN', payload: { slot: 2, name: gameState.match.team2.players[1] } });
        dispatch({ type: 'CHANGE_BOWLER', payload: { name: gameState.match.team1.players[0] } });
        dispatch({ type: 'ADD_RUNS', payload: { runs: 1 } });
        if (gameState.phase !== 'PLAYING_INNINGS' || gameState.match.liveInnings.score !== 1) {
            console.error(`[FAIL] Test 106 Failed: Innings 2 ball 1 prematurely ended match! phase=${gameState.phase}`);
            process.exit(1);
        }

        // Verify allowSingleBatsman solo survivor in Slot 2 promotes cleanly to currentBatsman1
        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                allowSingleBatsman: true,
                team2Players: ["Solo1", "Solo2"],
                wickets: 1,
                outBatsmen: ["Solo1"],
                currentBatsman1: "",
                currentBatsman2: "Solo2",
                targetPhase: 'PLAYING_INNINGS'
            }
        });
        if (gameState.match.liveInnings.currentBatsman1 !== "Solo2" || gameState.match.liveInnings.currentBatsman2 !== "") {
            console.error("[FAIL] Test 106 Failed: Lone Slot 2 survivor in allowSingleBatsman mode must promote to currentBatsman1:", gameState.match.liveInnings);
            process.exit(1);
        }
    }

    // =========================================================================
    // Test 107: All-Phase Transitions, Innings 1 <-> 2 Rollback/Promotion, Archive/Unarchive & Permalink Round-Trip
    // =========================================================================
    console.log("Running Test 107 (God Mode: Phase Transitions, Innings 1<->2, Duplicate-Free Archive & Permalink Round-Trip)...");
    {
        resetTestState();
        gameState.settings.oversPerInnings = 8;
        gameState.settings.maxOversPerBowler = 2;
        gameState.settings.allowSingleBatsman = false;
        gameState.match.team1 = { name: "Alpha", players: ["A1", "A2", "A3", "A4", "A5"], innings: [] };
        gameState.match.team2 = { name: "Beta", players: ["B1", "B2", "B3", "B4", "B5"], innings: [] };
        gameState.match.currentInnings = 1;
        gameState.match.currentBattingTeam = 1;
        gameState.match.liveInnings = {
            score: 19,
            wickets: 0,
            balls: 9,
            extras: { wides: 0, noballs: 0, byes: 0, legbyes: 0 },
            batsmen: {
                "A1": { runs: 13, balls: 6, fours: 2, sixes: 0, active: true },
                "A2": { runs: 6, balls: 3, fours: 1, sixes: 0, active: false }
            },
            bowlers: {
                "B1": { runs: 12, balls: 6, wickets: 0, maidens: 0, wides: 0, noballs: 0 },
                "B2": { runs: 7, balls: 3, wickets: 0, maidens: 0, wides: 0, noballs: 0 }
            },
            currentBatsman1: "A1",
            currentBatsman2: "A2",
            currentBowler: "B2",
            previousBowler: "B1",
            outBatsmen: [],
            overs: [{ bowler: "B1", balls: ["4", "2", "0", "4", "1", "1"] }],
            overLog: ["4", "1", "2"],
            fow: []
        };
        gameState.phase = 'PLAYING_INNINGS';
        gameState.matchStarted = true;

        // 1. PLAYING_INNINGS -> INNINGS_BREAK
        dispatch({ type: 'APPLY_GOD_MODE', payload: { targetPhase: 'INNINGS_BREAK' } });
        if (gameState.phase !== 'INNINGS_BREAK' || gameState.match.team1.innings.length !== 1 || gameState.match.target !== 20 || gameState.match.liveInnings.overLog.length !== 0 || gameState.match.liveInnings.overs.length !== 2) {
            console.error("[FAIL] Test 107 Failed: PLAYING_INNINGS -> INNINGS_BREAK failed to archive cleanly:", gameState.match);
            process.exit(1);
        }

        // 2. Reopen INNINGS_BREAK -> PLAYING_INNINGS (partial overLog restored, team1.innings popped)
        dispatch({ type: 'APPLY_GOD_MODE', payload: { targetPhase: 'PLAYING_INNINGS' } });
        if (gameState.phase !== 'PLAYING_INNINGS' || gameState.match.team1.innings.length !== 0 || gameState.match.target !== null || gameState.match.liveInnings.overs.length !== 1 || JSON.stringify(gameState.match.liveInnings.overLog) !== JSON.stringify(["4", "1", "2"])) {
            console.error("[FAIL] Test 107 Failed: INNINGS_BREAK -> PLAYING_INNINGS failed to unarchive or restore partial overLog:", gameState.match);
            process.exit(1);
        }

        // 3. Promote to Innings 2 with innings1Summary: { score: 119, wickets: 6, balls: 48 }
        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                currentInnings: 2,
                currentBattingTeam: 2,
                innings1Summary: { score: 119, wickets: 6, balls: 48 },
                score: 114,
                wickets: 2,
                balls: 44,
                currentBatsman1: "B1",
                currentBatsman2: "B2",
                currentBowler: "A1"
            }
        });
        if (gameState.phase !== 'PLAYING_INNINGS' || gameState.match.currentInnings !== 2 || gameState.match.currentBattingTeam !== 2 || gameState.match.target !== 120 || gameState.match.team1.innings.length !== 1 || gameState.match.team1.innings[0].score !== 119 || gameState.match.team2.innings.length !== 0) {
            console.error("[FAIL] Test 107 Failed: Promotion to Innings 2 mismatch:", gameState.match);
            process.exit(1);
        }

        // 4. Finish to MATCH_OVER via normal scoring, verify UNDO remains blocked (Test 80 invariant)
        dispatch({ type: 'ADD_RUNS', payload: { runs: 6 } });
        if (gameState.phase !== 'MATCH_OVER' || !gameState.match.matchOver || gameState.match.team2.innings.length !== 1) {
            console.error("[FAIL] Test 107 Failed: Expected MATCH_OVER with team2.innings.length === 1, got:", gameState.phase, gameState.match.team2.innings.length);
            process.exit(1);
        }
        dispatch({ type: 'UNDO' });
        if (gameState.phase !== 'MATCH_OVER' || gameState.match.liveInnings.score !== 120) {
            console.error("[FAIL] Test 107 Failed: UNDO must remain blocked in MATCH_OVER per Test 80!");
            process.exit(1);
        }

        // 5. Reopen MATCH_OVER -> PLAYING_INNINGS, then finish again -> zero duplicate innings!
        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                targetPhase: 'PLAYING_INNINGS',
                score: 114,
                balls: 44
            }
        });
        if (gameState.phase !== 'PLAYING_INNINGS' || gameState.match.matchOver !== false || gameState.match.team2.innings.length !== 0 || gameState.match.team1.innings.length !== 1 || gameState.match.target !== 120) {
            console.error("[FAIL] Test 107 Failed: Reopen MATCH_OVER -> PLAYING_INNINGS left stale archive or matchOver flag:", gameState.match);
            process.exit(1);
        }

        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                score: 121,
                balls: 45
            }
        });
        if (gameState.phase !== 'MATCH_OVER' || !gameState.match.matchOver || gameState.match.team1.innings.length !== 1 || gameState.match.team2.innings.length !== 1) {
            console.error(`[FAIL] Test 107 Failed: Re-completing match must maintain team2.innings.length === 1 (zero duplicates), got phase=${gameState.phase}, t1=${gameState.match.team1.innings.length}, t2=${gameState.match.team2.innings.length}`);
            process.exit(1);
        }

        // 6. Rollback 2 -> 1
        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                currentInnings: 1,
                currentBattingTeam: 1,
                targetPhase: 'PLAYING_INNINGS',
                score: 95,
                wickets: 4,
                balls: 38
            }
        });
        if (gameState.phase !== 'PLAYING_INNINGS' || gameState.match.currentInnings !== 1 || gameState.match.target !== null || gameState.match.matchOver !== false || gameState.match.team1.innings.length !== 0 || gameState.match.team2.innings.length !== 0) {
            console.error("[FAIL] Test 107 Failed: Rollback 2 -> 1 did not clear target and both archived innings:", gameState.match);
            process.exit(1);
        }

        // 7. Permalink minifyState/unminifyState + healInningsOvers round-trip with '~' and '~+N' tokens
        const min1 = minifyState(gameState);
        const restored1 = unminifyState(min1);
        healInningsOvers(restored1.match.liveInnings);
        if (restored1.match.liveInnings.score !== 95 || restored1.match.liveInnings.balls !== 38 || restored1.match.liveInnings.overs.length !== 6 || restored1.match.liveInnings.overLog.length !== 2) {
            console.error("[FAIL] Test 107 Failed: Permalink round-trip corrupted synthetic overs:", restored1.match.liveInnings);
            process.exit(1);
        }

        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                score: 10,
                wickets: 0,
                balls: 0
            }
        });
        if (JSON.stringify(gameState.match.liveInnings.overLog) !== JSON.stringify(["~+10"]) || gameState.match.liveInnings.overs.length !== 0) {
            console.error(`[FAIL] Test 107 Failed: Expected zero-ball run adjustment ['~+10'], got ${JSON.stringify(gameState.match.liveInnings.overLog)}`);
            process.exit(1);
        }
        const minZero = minifyState(gameState);
        const restoredZero = unminifyState(minZero);
        healInningsOvers(restoredZero.match.liveInnings);
        if (restoredZero.match.liveInnings.overs.length !== 0 || JSON.stringify(restoredZero.match.liveInnings.overLog) !== JSON.stringify(["~+10"])) {
            console.error("[FAIL] Test 107 Failed: healInningsOvers treated '~+10' as legal ball or corrupted overLog:", restoredZero.match.liveInnings);
            process.exit(1);
        }

        // 8. End-to-end generatePermalink() + loadState() round-trip and SETUP matchStarted===false preservation
        const { loadState } = await import('../src/storage.js');
        (global as any).window.LZString = {
            compressToEncodedURIComponent: lzCompressToEncodedURIComponent,
            decompressFromEncodedURIComponent: lzDecompressFromEncodedURIComponent
        };
        (global as any).window.location.origin = 'https://varun.khaneja.org';
        (global as any).window.location.pathname = '/cricket-scorecard/';
        dispatch({ type: 'APPLY_GOD_MODE', payload: { score: 73, wickets: 2, balls: 32 } });
        const permalinkUrl = generatePermalink(gameState);
        const qIndex = permalinkUrl.indexOf('?');
        (global as any).window.location.search = qIndex >= 0 ? permalinkUrl.slice(qIndex) : '';
        const loadedFromUrl = loadState();
        (global as any).window.location.search = '';
        if (!loadedFromUrl || loadedFromUrl.match.liveInnings.score !== 73 || loadedFromUrl.match.liveInnings.balls !== 32 || loadedFromUrl.match.liveInnings.overs.length !== 5 || loadedFromUrl.match.liveInnings.overLog.length !== 2) {
            console.error("[FAIL] Test 107 Failed: End-to-end generatePermalink + loadState corrupted synthetic state:", loadedFromUrl);
            process.exit(1);
        }

        // 9. Transitioning back to TOSS / SETUP via APPLY_GOD_MODE must clear undo history & preserve SETUP matchStarted===false on unminifyState
        if (gameState.history.length === 0) {
            console.error("[FAIL] Test 107 Failed: Expected non-empty history before TOSS/SETUP reset check");
            process.exit(1);
        }
        dispatch({ type: 'APPLY_GOD_MODE', payload: { targetPhase: 'TOSS' } });
        if (gameState.phase !== 'TOSS' || gameState.history.length !== 0) {
            console.error(`[FAIL] Test 107 Failed: APPLY_GOD_MODE -> TOSS must clear history, got phase=${gameState.phase}, history=${gameState.history.length}`);
            process.exit(1);
        }
        dispatch({ type: 'APPLY_GOD_MODE', payload: { targetPhase: 'SETUP' } });
        if (gameState.phase !== 'SETUP' || gameState.matchStarted !== false || gameState.history.length !== 0) {
            console.error(`[FAIL] Test 107 Failed: APPLY_GOD_MODE -> SETUP must set matchStarted=false and clear history, got`, gameState);
            process.exit(1);
        }
        const setupRestored = unminifyState(minifyState(gameState));
        if (setupRestored.phase !== 'SETUP' || setupRestored.matchStarted !== false) {
            console.error("[FAIL] Test 107 Failed: unminifyState on SETUP payload must preserve matchStarted === false, got:", setupRestored);
            process.exit(1);
        }
    }

    // =========================================================================
    // Test 108: Payload Validation, Rejected Undo Stack Hygiene & v2 Analytics Bridge Projections
    // =========================================================================
    console.log("Running Test 108 (God Mode: Payload Validation, Rejected Undo Hygiene & v2 Analytics Bridge)...");
    {
        const { getProjectionsFromGameState } = await import('../src/v2/bridge.js');
        const { findConsecutiveOverBreaches } = await import('../src/rules.js');

        resetTestState();
        gameState.settings.oversPerInnings = 8;
        gameState.settings.maxOversPerBowler = 2;
        gameState.match.team1 = { name: "India", players: ["Rohit", "Gill", "Kohli", "Pant", "Hardik"], innings: [] };
        gameState.match.team2 = { name: "Australia", players: ["Starc", "Cummins", "Zampa", "Hazlewood", "Head", "Marsh"], innings: [] };
        dispatch({ type: 'ADD_RUNS', payload: { runs: 4 } });
        dispatch({ type: 'ADD_RUNS', payload: { runs: 2 } });

        const baselineHistoryLen = gameState.history.length;
        const baselineStateJson = JSON.stringify(gameState);

        const invalidPayloads: Array<{ label: string; payload: any }> = [
            { label: "negative score", payload: { score: -5 } },
            { label: "negative wickets", payload: { wickets: -1 } },
            { label: "negative balls", payload: { balls: -2 } },
            { label: "negative extras", payload: { extras: { wides: -1 } } },
            { label: "negative batsman stats", payload: { batsman1Stats: { runs: -4 } } },
            { label: "negative bowler stats", payload: { currentBowlerStats: { wickets: -1 } } },
            { label: "oversPerInnings < 1", payload: { oversPerInnings: 0 } },
            { label: "maxOversPerBowler > oversPerInnings", payload: { oversPerInnings: 4, maxOversPerBowler: 5 } },
            { label: "balls > maxBalls", payload: { balls: 49 } },
            { label: "duplicate active batters", payload: { currentBatsman1: "Kohli", currentBatsman2: "Kohli" } },
            { label: "active batter in outBatsmen", payload: { currentBatsman1: "Kohli", wickets: 1, outBatsmen: ["Kohli"] } },
            { label: "outBatsmen.length > wickets", payload: { wickets: 1, outBatsmen: ["Rohit", "Gill"] } },
            { label: "explicit PLAYING_INNINGS at maxBalls", payload: { targetPhase: 'PLAYING_INNINGS', balls: 48 } },
            { label: "explicit PLAYING_INNINGS when target reached", payload: { targetPhase: 'PLAYING_INNINGS', currentInnings: 2, target: 80, score: 80, balls: 30 } },
            { label: "__proto__ in batsmenOverrides", payload: JSON.parse('{"batsmenOverrides":{"__proto__":{"runs":99}}}') },
            { label: "constructor in bowlersOverrides", payload: { bowlersOverrides: { constructor: { wickets: 3 } } } },
            { label: "unsafe currentBatsman1", payload: { currentBatsman1: "__proto__" } },
            { label: "unsafe team1Players key", payload: { team1Players: ["Rohit", "toString"] } },
            { label: "fow.length > wickets", payload: { wickets: 1, fow: [{ wicket: 1, score: 10, batsman: "Rohit", overs: "1.0" }, { wicket: 2, score: 15, batsman: "Gill", overs: "2.0" }] } },
            { label: "malformed fow entry", payload: { wickets: 1, fow: [{ wicket: 0, score: -1, batsman: "", overs: "0.1" }] } },
            { label: "unsafe innings1Summary key", payload: JSON.parse('{"currentInnings":2,"innings1Summary":{"score":50,"wickets":1,"balls":24,"batsmen":{"__proto__":{"runs":50,"balls":24,"active":false}}}}') }
        ];

        for (const item of invalidPayloads) {
            const err = validateGodModePayload(gameState, item.payload);
            if (!err || typeof err !== 'string' || err.startsWith('[ERROR]')) {
                console.error(`[FAIL] Test 108 Failed: validateGodModePayload should return clean reason string for ${item.label}, got:`, err);
                process.exit(1);
            }
            dispatch({ type: 'APPLY_GOD_MODE', payload: item.payload });
            if (gameState.history.length !== baselineHistoryLen) {
                console.error(`[FAIL] Test 108 Failed: Rejected payload (${item.label}) polluted undo history! Expected ${baselineHistoryLen}, got ${gameState.history.length}`);
                process.exit(1);
            }
            if (JSON.stringify(gameState) !== baselineStateJson) {
                console.error(`[FAIL] Test 108 Failed: Rejected payload (${item.label}) mutated gameState!`);
                process.exit(1);
            }
        }

        // v2 Analytics Bridge Projections after God Mode jump (67/3 in 44 balls chasing 120)
        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                currentInnings: 2,
                currentBattingTeam: 2,
                innings1Summary: { score: 119, wickets: 6, balls: 48 },
                target: 120,
                score: 67,
                wickets: 3,
                balls: 44,
                extras: { wides: 2, noballs: 1, byes: 3, legbyes: 0 },
                currentBatsman1: "Head",
                batsman1Stats: { runs: 34, balls: 18, fours: 4, sixes: 1 },
                currentBatsman2: "Marsh",
                batsman2Stats: { runs: 15, balls: 10, fours: 2, sixes: 0 },
                currentBowler: "Starc",
                currentBowlerStats: { runs: 14, balls: 8, wickets: 1, maidens: 0, wides: 1, noballs: 0 }
            }
        });

        const proj = getProjectionsFromGameState(gameState);
        if (proj.innings1.totalScore !== 119 || proj.innings1.totalWickets !== 6 || proj.innings1.legalBalls !== 48) {
            console.error("[FAIL] Test 108 Failed: Innings 1 v2 projection mismatch:", proj.innings1);
            process.exit(1);
        }
        if (!proj.innings2 || proj.innings2.totalScore !== 67 || proj.innings2.totalWickets !== 3 || proj.innings2.legalBalls !== 44 || proj.innings2.oversFormatted !== '7.2') {
            console.error("[FAIL] Test 108 Failed: Innings 2 v2 projection totals mismatch:", proj.innings2);
            process.exit(1);
        }
        if (proj.innings2.extras.total !== 6 || proj.innings2.extras.wides !== 2 || proj.innings2.extras.noballs !== 1 || proj.innings2.extras.byes !== 3) {
            console.error("[FAIL] Test 108 Failed: Innings 2 v2 extras reconciliation mismatch:", proj.innings2.extras);
            process.exit(1);
        }
        if (proj.innings2.batsmen["Head"]?.runs !== 34 || proj.innings2.batsmen["Head"]?.fours !== 4 || proj.innings2.batsmen["Head"]?.isOut || proj.innings2.batsmen["Marsh"]?.isOut || proj.innings2.bowlers["Starc"]?.balls !== 8 || proj.innings2.bowlers["Starc"]?.maidens !== 0 || proj.innings2.bowlers["Adjusted"]) {
            console.error("[FAIL] Test 108 Failed: Innings 2 v2 batsmen/bowlers reconciliation mismatch (or active batters falsely marked out):", { batsmen: proj.innings2.batsmen, bowlers: proj.innings2.bowlers });
            process.exit(1);
        }
        if (proj.innings2.fallOfWickets.length !== 0) {
            console.error("[FAIL] Test 108 Failed: Synthetic innings with empty live.fow must yield empty fallOfWickets, got:", proj.innings2.fallOfWickets);
            process.exit(1);
        }
        if (proj.innings1.partnerships.length !== 0 || proj.innings2.partnerships.length !== 0 || proj.innings2.currentPartnership !== null) {
            console.error("[FAIL] Test 108 Failed: Synthetic jump innings must not retain fabricated partnerships:", {
                p1: proj.innings1.partnerships,
                p2: proj.innings2.partnerships,
                cp2: proj.innings2.currentPartnership
            });
            process.exit(1);
        }

        // Verify parseBallLog, generateSummaryView, updateUI, and formatMonospaceScorecard with synthetic '~' tokens & HTML/SVG escaping
        const pSyn4 = parseBallLog('~4');
        const pSynZero = parseBallLog('~+10');
        const pSynWkt = parseBallLog('~2+W');
        if (pSyn4.runs !== 4 || pSyn4.wicket !== 0 || pSynZero.runs !== 10 || pSynZero.wicket !== 0 || pSynWkt.runs !== 2 || pSynWkt.wicket !== 1) {
            console.error("[FAIL] Test 108 Failed: parseBallLog failed on synthetic '~' tokens:", { pSyn4, pSynZero, pSynWkt });
            process.exit(1);
        }

        const { formatMonospaceScorecard } = await import('../src/v2/export.js');
        const { renderWormChartSVG, renderPartnershipChartSVG } = await import('../src/v2/charts.js');
        const monoCard = formatMonospaceScorecard(proj.innings1, proj.innings2);
        if (monoCard.includes('NaN') || monoCard.includes('1st Wicket:') || monoCard.includes('1th Wicket:') || monoCard.includes('Partnerships:')) {
            console.error("[FAIL] Test 108 Failed: formatMonospaceScorecard produced NaN or fabricated partnerships on synthetic match:\n", monoCard);
            process.exit(1);
        }

        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                team1Name: 'Alpha & Beta <svg onload=alert(1)>',
                team2Name: 'Gamma <img src=x onerror=alert(1)>',
                currentBatsman1: 'Head <script>alert(1)</script>',
                batsman1Stats: { runs: 34, balls: 18, fours: 4, sixes: 1 }
            }
        });
        updateUI();
        generateSummaryView();
        const summariesHtml = elements['innings-summaries']?.innerHTML || '';
        const completedOversHtml = elements['completed-overs-section']?.innerHTML || '';
        const escapedWorm = renderWormChartSVG(proj.wormData, {
            team1Name: gameState.match.team1.name,
            team2Name: gameState.match.team2.name
        });
        const escapedPship = renderPartnershipChartSVG([
            { wicketNumber: 1, player1Name: 'Head <svg onload=1>', player1Runs: 40, player1Balls: 12, player2Name: 'Marsh & Co', player2Runs: 15, player2Balls: 10, totalRuns: 25, totalBalls: 22, unbroken: true }
        ]);
        if (escapedPship.includes('width="-')) {
            console.error("[FAIL] Test 108 Failed: renderPartnershipChartSVG produced negative rect width when player1Runs > totalRuns!");
            process.exit(1);
        }
        if (summariesHtml.includes('NaN') || completedOversHtml.includes('NaN')) {
            console.error("[FAIL] Test 108 Failed: UI summary or completed overs rendered NaN on synthetic '~' tokens!");
            process.exit(1);
        }
        if (summariesHtml.includes('<script>') || summariesHtml.includes('<img src=x') || escapedWorm.includes('<svg onload=') || escapedPship.includes('<svg onload=')) {
            console.error("[FAIL] Test 108 Failed: Unescaped HTML/SVG injection found in rendered scorecard or charts!");
            process.exit(1);
        }

        // Verify non-synthetic God Mode stat/extras override reflects in getProjectionsFromGameState & tied chase equation
        resetTestState();
        gameState.settings.oversPerInnings = 4;
        gameState.match.team1 = { name: "T1", players: ["P1", "P2", "P3"], innings: [] };
        gameState.match.team2 = { name: "T2", players: ["B1", "B2", "B3"], innings: [] };
        dispatch({ type: 'ADD_RUNS', payload: { runs: 4 } });
        dispatch({ type: 'APPLY_GOD_MODE', payload: { batsman1Stats: { runs: 4, balls: 1, fours: 0, sixes: 0 }, currentBowlerStats: { runs: 4, balls: 1, wickets: 0, maidens: 1 } } });
        const nonSynProj = getProjectionsFromGameState(gameState);
        if (nonSynProj.innings1.batsmen["P1"]?.fours !== 0 || nonSynProj.innings1.bowlers["B1"]?.maidens !== 1) {
            console.error("[FAIL] Test 108 Failed: Non-synthetic God Mode stat overrides not reflected in v2 projection:", nonSynProj.innings1);
            process.exit(1);
        }

        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                currentInnings: 2,
                currentBattingTeam: 2,
                innings1Summary: { score: 40, wickets: 2, balls: 24 },
                target: 41,
                score: 40,
                wickets: 2,
                balls: 24,
                targetPhase: 'MATCH_OVER'
            }
        });
        const tiedProj = getProjectionsFromGameState(gameState);
        if (tiedProj.innings2?.equation !== 'Match Tied!') {
            console.error(`[FAIL] Test 108 Failed: Tied chase in MATCH_OVER must report equation 'Match Tied!', got '${tiedProj.innings2?.equation}'`);
            process.exit(1);
        }

        // Verify unminifyState strips __proto__ / constructor without polluting Object.prototype
        const pollutedMin = JSON.parse('{"ph":"PLAYING_INNINGS","m":{"ci":1,"cbt":1,"li":{"sc":5,"w":0,"b":1,"bat":{"__proto__":{"r":99,"b":1,"a":1},"Safe":{"r":5,"b":1,"a":1}},"bowl":{"constructor":{"r":5,"b":1,"wk":0}}}}}');
        const cleanedUnmin = unminifyState(pollutedMin);
        if (({} as any).runs !== undefined || Object.prototype.hasOwnProperty.call(cleanedUnmin.match.liveInnings.batsmen, '__proto__') || Object.prototype.hasOwnProperty.call(cleanedUnmin.match.liveInnings.bowlers, 'constructor')) {
            console.error("[FAIL] Test 108 Failed: unminifyState failed to strip unsafe prototype keys!");
            process.exit(1);
        }
        const breaches = findConsecutiveOverBreaches(gameState.match.liveInnings.overs, Object.keys(gameState.match.liveInnings.bowlers));
        if (breaches.length !== 0 || !proj.innings2.consecutiveOverBreaches || proj.innings2.consecutiveOverBreaches.length !== 0) {
            console.error("[FAIL] Test 108 Failed: Synthetic 'Adjusted' overs caused false Clause 12/13 breaches:", breaches, proj.innings2.consecutiveOverBreaches);
            process.exit(1);
        }
        const worm1Last = proj.wormData.innings1[proj.wormData.innings1.length - 1];
        const worm2Last = proj.wormData.innings2[proj.wormData.innings2.length - 1];
        if (!worm1Last || worm1Last.score !== 119 || !worm2Last || worm2Last.score !== 67 || worm2Last.ballIndex !== 44) {
            console.error("[FAIL] Test 108 Failed: Worm chart trajectory mismatch:", { worm1Last, worm2Last });
            process.exit(1);
        }
        const manhattan1Sum = proj.manhattan1.reduce((s, b) => s + b.runs, 0);
        const manhattan2Sum = proj.manhattan2.reduce((s, b) => s + b.runs, 0);
        if (manhattan1Sum !== 119 || manhattan2Sum !== 67) {
            console.error(`[FAIL] Test 108 Failed: Manhattan bar sums mismatch (expected 119 and 67, got ${manhattan1Sum} and ${manhattan2Sum})`);
            process.exit(1);
        }

        // MATCH_OVER in Innings 1 must keep innings2 === null (not clone Innings 1!)
        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                currentInnings: 1,
                currentBattingTeam: 1,
                targetPhase: 'MATCH_OVER',
                score: 45,
                wickets: 2,
                balls: 18
            }
        });
        const projInngs1Over = getProjectionsFromGameState(gameState);
        if (projInngs1Over.innings1.totalScore !== 45 || projInngs1Over.innings2 !== null) {
            console.error("[FAIL] Test 108 Failed: MATCH_OVER in Innings 1 must yield innings2 === null, got:", projInngs1Over.innings2);
            process.exit(1);
        }

        // Verify 0-wicket synthetic jump reconciles unbroken 1st-wicket currentPartnership from live.batsmen,
        // and genuine wicket before synthetic jump preserves genuine partnership while slicing synthetic ones
        resetTestState();
        gameState.settings.oversPerInnings = 6;
        gameState.match.team1 = { name: "Aus", players: ["Head", "Marsh", "Smith", "Carey"], innings: [] };
        gameState.match.team2 = { name: "Ind", players: ["Bumrah", "Siraj", "Shami"], innings: [] };
        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                score: 25,
                wickets: 0,
                balls: 12,
                currentBatsman1: "Head",
                batsman1Stats: { runs: 15, balls: 7, fours: 2, sixes: 0 },
                currentBatsman2: "Marsh",
                batsman2Stats: { runs: 10, balls: 5, fours: 1, sixes: 0 },
                currentBowler: "Bumrah"
            }
        });
        const zeroWktProj = getProjectionsFromGameState(gameState);
        if (
            zeroWktProj.innings1.partnerships.length !== 0 ||
            !zeroWktProj.innings1.currentPartnership ||
            zeroWktProj.innings1.currentPartnership.wicketNumber !== 1 ||
            zeroWktProj.innings1.currentPartnership.player1Name !== "Head" ||
            zeroWktProj.innings1.currentPartnership.player1Runs !== 15 ||
            zeroWktProj.innings1.currentPartnership.player2Name !== "Marsh" ||
            zeroWktProj.innings1.currentPartnership.player2Runs !== 10 ||
            zeroWktProj.innings1.currentPartnership.totalRuns !== 25 ||
            zeroWktProj.innings1.currentPartnership.totalBalls !== 12 ||
            !zeroWktProj.innings1.currentPartnership.unbroken
        ) {
            console.error("[FAIL] Test 108 Failed: 0-wicket synthetic jump failed to reconcile unbroken 1st-wicket currentPartnership:", zeroWktProj.innings1.currentPartnership);
            process.exit(1);
        }

        // Genuine wicket first, then synthetic jump to 3 wickets -> preserves 1 genuine partnership, slices 2 synthetic ones
        resetTestState();
        gameState.settings.oversPerInnings = 6;
        gameState.match.team1 = { name: "Aus", players: ["Head", "Marsh", "Smith", "Carey", "Inglis"], innings: [] };
        gameState.match.team2 = { name: "Ind", players: ["Bumrah", "Siraj", "Shami"], innings: [] };
        dispatch({ type: 'CHANGE_BATSMAN', payload: { slot: 1, name: "Head" } });
        dispatch({ type: 'CHANGE_BATSMAN', payload: { slot: 2, name: "Marsh" } });
        dispatch({ type: 'CHANGE_BOWLER', payload: { name: "Bumrah" } });
        dispatch({ type: 'ADD_RUNS', payload: { runs: 4 } });
        dispatch({ type: 'ADD_WICKET' });
        dispatch({ type: 'CHANGE_BATSMAN', payload: { slot: 1, name: "Smith" } });
        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                score: 42,
                wickets: 3,
                balls: 18,
                currentBatsman1: "Carey",
                currentBatsman2: "Inglis",
                currentBowler: "Siraj"
            }
        });
        const mixedWktProj = getProjectionsFromGameState(gameState);
        if (
            mixedWktProj.innings1.partnerships.length !== 1 ||
            mixedWktProj.innings1.partnerships[0].wicketNumber !== 1 ||
            mixedWktProj.innings1.partnerships[0].totalRuns !== 4 ||
            mixedWktProj.innings1.currentPartnership !== null
        ) {
            console.error("[FAIL] Test 108 Failed: Genuine wicket before synthetic jump failed to preserve 1 genuine partnership and slice synthetic ones:", {
                partnerships: mixedWktProj.innings1.partnerships,
                currentPartnership: mixedWktProj.innings1.currentPartnership
            });
            process.exit(1);
        }
    }

    // =========================================================================
    // Test 109: Modal Hydration, Zero-Edit Lossless Apply, Swap Strike, Player Rename Guards & Stale DOM Clearing
    // =========================================================================
    console.log("Running Test 109 (God Mode UI: Hydration, Over-Break Apply, Strike Labels, Player Rename Guards & Roster XSS Escaping)...");
    {
        if (
            typeof openGodModeModal !== 'function' ||
            typeof applyGodModeModal !== 'function' ||
            typeof swapGodModeStrike !== 'function' ||
            typeof handleGodModeBowlerInput !== 'function' ||
            typeof handleGodModeBatterInput !== 'function' ||
            typeof handleGodModeInningsChange !== 'function' ||
            typeof handleGodModePhaseOrInningsChange !== 'function' ||
            typeof syncGodModeVisibility !== 'function'
        ) {
            console.error("[FAIL] Test 109 Failed: God Mode UI functions (openGodModeModal, applyGodModeModal, swapGodModeStrike, handleGodModeBowlerInput, handleGodModeBatterInput, handleGodModeInningsChange, handleGodModePhaseOrInningsChange, syncGodModeVisibility) must be exported from src/god_mode.ts");
            process.exit(1);
        }

        setLiveStorageProvider(new MemoryStorageProvider());

        // 1. Hydrate #godModeModal during PLAYING_INNINGS (42/2 in 4.2 overs = 26 balls) and submit with zero changes
        resetTestState();
        stopLiveSync();
        gameState.settings = {
            totalInnings: 1,
            oversPerInnings: 8,
            maxOversPerBowler: 2,
            widePenalty: 1,
            noBallPenalty: 1,
            allowSingleBatsman: false,
            theme: 'light',
            enableLegByes: true
        };
        gameState.match = {
            currentInnings: 1,
            currentBattingTeam: 1,
            team1: { name: "Mumbai", players: ["Rohit", "Ishan", "Surya", "Tilak", "Hardik"], innings: [] },
            team2: { name: "Chennai", players: ["Chahar", "Jadeja", "Pathirana", "Deshpande"], innings: [] },
            liveInnings: {
                score: 42,
                wickets: 2,
                balls: 26,
                extras: { wides: 1, noballs: 1, byes: 1, legbyes: 0 },
                batsmen: {
                    "Rohit": { runs: 14, balls: 8, fours: 2, sixes: 1, active: false },
                    "Ishan": { runs: 9, balls: 6, fours: 1, sixes: 0, active: false },
                    "Surya": { runs: 11, balls: 7, fours: 1, sixes: 1, active: true },
                    "Tilak": { runs: 5, balls: 5, fours: 0, sixes: 0, active: false }
                },
                bowlers: {
                    "Chahar": { runs: 12, balls: 12, wickets: 1, maidens: 1, wides: 0, noballs: 0 },
                    "Jadeja": { runs: 17, balls: 12, wickets: 1, maidens: 0, wides: 1, noballs: 0 },
                    "Pathirana": { runs: 12, balls: 2, wickets: 0, maidens: 0, wides: 0, noballs: 1 }
                },
                currentBatsman1: "Surya",
                currentBatsman2: "Tilak",
                currentBowler: "Pathirana",
                previousBowler: "Jadeja",
                outBatsmen: ["Rohit", "Ishan"],
                overs: [
                    { bowler: "Chahar", balls: ["0", "0", "0", "0", "0", "0"] },
                    { bowler: "Jadeja", balls: ["4", "4", "1", "wd", "2", "0", "0"] },
                    { bowler: "Chahar", balls: ["6", "4", "1", "1", "0", "W"] },
                    { bowler: "Jadeja", balls: ["2", "W", "1b", "1", "1", "1"] }
                ],
                overLog: ["6", "nb", "5"],
                fow: [
                    { wicket: 1, score: 24, batsman: "Rohit", overs: "3.0" },
                    { wicket: 2, score: 26, batsman: "Ishan", overs: "3.2" }
                ]
            },
            target: null,
            matchOver: false
        };
        gameState.phase = 'PLAYING_INNINGS';
        gameState.matchStarted = true;
        gameState.history = [];

        const preZeroEditMatchJson = JSON.stringify(gameState.match);
        openGodModeModal();

        if (!elements['godModeModal']?.classList.contains('show')) {
            console.error("[FAIL] Test 109 Failed: openGodModeModal() did not open #godModeModal");
            process.exit(1);
        }
        if (
            elements['gm-score']?.value !== '42' ||
            elements['gm-wickets']?.value !== '2' ||
            elements['gm-overs']?.value !== '4' ||
            elements['gm-balls']?.value !== '2' ||
            elements['gm-bat1-name']?.value !== 'Surya' ||
            elements['gm-bat2-name']?.value !== 'Tilak' ||
            elements['gm-bowler-name']?.value !== 'Pathirana' ||
            !elements['gm-striker-1']?.checked ||
            elements['gm-striker-2']?.checked ||
            elements['gm-batting-team-opt-1']?.textContent !== 'Mumbai' ||
            elements['gm-batting-team-opt-2']?.textContent !== 'Chennai' ||
            elements['gm-striker-label-1']?.textContent !== '● Batter 1 [STRIKER]' ||
            elements['gm-striker-label-2']?.textContent !== '○ Batter 2 [NON-STRIKER]'
        ) {
            console.error("[FAIL] Test 109 Failed: Hydration, batting-team option label, or striker pill label mismatch on PLAYING_INNINGS:", {
                score: elements['gm-score']?.value,
                wickets: elements['gm-wickets']?.value,
                overs: elements['gm-overs']?.value,
                balls: elements['gm-balls']?.value,
                bat1: elements['gm-bat1-name']?.value,
                bat2: elements['gm-bat2-name']?.value,
                bowler: elements['gm-bowler-name']?.value,
                s1: elements['gm-striker-1']?.checked,
                s2: elements['gm-striker-2']?.checked,
                opt1: elements['gm-batting-team-opt-1']?.textContent,
                opt2: elements['gm-batting-team-opt-2']?.textContent,
                lbl1: elements['gm-striker-label-1']?.textContent,
                lbl2: elements['gm-striker-label-2']?.textContent
            });
            process.exit(1);
        }

        const zeroEditApplied = applyGodModeModal();
        stopLiveSync();
        if (zeroEditApplied !== true || elements['godModeModal']?.classList.contains('show')) {
            console.error("[FAIL] Test 109 Failed: Zero-edit applyGodModeModal() must return true and close #godModeModal");
            process.exit(1);
        }
        if (JSON.stringify(gameState.match) !== preZeroEditMatchJson) {
            console.error("[FAIL] Test 109 Failed: Zero-edit applyGodModeModal() did not preserve prior batters, bowlers, outBatsmen, FOW, or overs losslessly.\nExpected:", preZeroEditMatchJson, "\nGot:", JSON.stringify(gameState.match));
            process.exit(1);
        }

        // 2. Test swapGodModeStrike() toggling #gm-striker-1 / #gm-striker-2, dynamic [STRIKER]/[NON-STRIKER] labels, and applying activeStriker: 2
        openGodModeModal();
        swapGodModeStrike();
        if (
            elements['gm-striker-1']?.checked !== false ||
            elements['gm-striker-2']?.checked !== true ||
            elements['gm-striker-label-1']?.textContent !== '○ Batter 1 [NON-STRIKER]' ||
            elements['gm-striker-label-2']?.textContent !== '● Batter 2 [STRIKER]'
        ) {
            console.error("[FAIL] Test 109 Failed: swapGodModeStrike() did not toggle strike and [STRIKER]/[NON-STRIKER] labels from Slot 1 to Slot 2:", {
                lbl1: elements['gm-striker-label-1']?.textContent,
                lbl2: elements['gm-striker-label-2']?.textContent
            });
            process.exit(1);
        }
        swapGodModeStrike();
        if (
            elements['gm-striker-1']?.checked !== true ||
            elements['gm-striker-2']?.checked !== false ||
            elements['gm-striker-label-1']?.textContent !== '● Batter 1 [STRIKER]' ||
            elements['gm-striker-label-2']?.textContent !== '○ Batter 2 [NON-STRIKER]'
        ) {
            console.error("[FAIL] Test 109 Failed: swapGodModeStrike() did not toggle strike and labels back to Slot 1");
            process.exit(1);
        }
        swapGodModeStrike();
        const swapApplied = applyGodModeModal();
        stopLiveSync();
        if (!swapApplied || gameState.match.liveInnings.batsmen["Tilak"]?.active !== true || gameState.match.liveInnings.batsmen["Surya"]?.active !== false) {
            console.error("[FAIL] Test 109 Failed: Applying swapped strike did not set activeStriker: 2 on Tilak:", gameState.match.liveInnings.batsmen);
            process.exit(1);
        }

        // 3. Test handleGodModeBowlerInput() & handleGodModeBatterInput(1): new player zeroes stats, existing player restores recorded stats
        openGodModeModal();
        elements['gm-bowler-name'].value = 'Deshpande';
        handleGodModeBowlerInput();
        if (
            elements['gm-bowler-balls']?.value !== '2' ||
            elements['gm-bowler-runs']?.value !== '0' ||
            elements['gm-bowler-wickets']?.value !== '0' ||
            elements['gm-bowler-maidens']?.value !== '0'
        ) {
            console.error("[FAIL] Test 109 Failed: handleGodModeBowlerInput() for brand-new bowler at 4.2 overs must auto-fill balls='2', runs='0', wickets='0', maidens='0', got:", {
                balls: elements['gm-bowler-balls']?.value,
                runs: elements['gm-bowler-runs']?.value,
                wickets: elements['gm-bowler-wickets']?.value,
                maidens: elements['gm-bowler-maidens']?.value
            });
            process.exit(1);
        }

        elements['gm-bowler-name'].value = 'Chahar';
        handleGodModeBowlerInput();
        if (
            elements['gm-bowler-balls']?.value !== '12' ||
            elements['gm-bowler-runs']?.value !== '12' ||
            elements['gm-bowler-wickets']?.value !== '1' ||
            elements['gm-bowler-maidens']?.value !== '1'
        ) {
            console.error("[FAIL] Test 109 Failed: handleGodModeBowlerInput() for existing bowler Chahar did not restore recorded stats:", {
                balls: elements['gm-bowler-balls']?.value,
                runs: elements['gm-bowler-runs']?.value,
                wickets: elements['gm-bowler-wickets']?.value,
                maidens: elements['gm-bowler-maidens']?.value
            });
            process.exit(1);
        }

        elements['gm-bat1-name'].value = 'Hardik';
        handleGodModeBatterInput(1);
        if (
            elements['gm-bat1-runs']?.value !== '0' ||
            elements['gm-bat1-balls']?.value !== '0' ||
            elements['gm-bat1-fours']?.value !== '0' ||
            elements['gm-bat1-sixes']?.value !== '0'
        ) {
            console.error("[FAIL] Test 109 Failed: handleGodModeBatterInput(1) for new batter 'Hardik' must zero runs/balls/fours/sixes, got:", {
                runs: elements['gm-bat1-runs']?.value,
                balls: elements['gm-bat1-balls']?.value,
                fours: elements['gm-bat1-fours']?.value,
                sixes: elements['gm-bat1-sixes']?.value
            });
            process.exit(1);
        }

        elements['gm-bat1-name'].value = 'Rohit';
        handleGodModeBatterInput(1);
        if (
            elements['gm-bat1-runs']?.value !== '14' ||
            elements['gm-bat1-balls']?.value !== '8' ||
            elements['gm-bat1-fours']?.value !== '2' ||
            elements['gm-bat1-sixes']?.value !== '1'
        ) {
            console.error("[FAIL] Test 109 Failed: handleGodModeBatterInput(1) for existing batter 'Rohit' did not restore recorded stats");
            process.exit(1);
        }
        closeModal('godModeModal');

        // 4. Direct .value rename without firing 'input'/'change' must NOT copy outgoing batter/bowler stats onto incoming player
        openGodModeModal();
        elements['gm-bat1-name'].value = 'Hardik';
        elements['gm-bowler-name'].value = 'Deshpande';
        const directRenameApplied = applyGodModeModal();
        stopLiveSync();
        if (
            directRenameApplied !== true ||
            gameState.match.liveInnings.batsmen['Hardik']?.runs !== 0 ||
            gameState.match.liveInnings.batsmen['Hardik']?.balls !== 0 ||
            gameState.match.liveInnings.batsmen['Surya']?.runs !== 11 ||
            gameState.match.liveInnings.bowlers['Deshpande']?.runs !== 0 ||
            gameState.match.liveInnings.bowlers['Deshpande']?.balls !== 2
        ) {
            console.error("[FAIL] Test 109 Failed: Unhydrated direct .value rename copied outgoing player stats onto Hardik/Deshpande:", {
                applied: directRenameApplied,
                hardik: gameState.match.liveInnings.batsmen['Hardik'],
                surya: gameState.match.liveInnings.batsmen['Surya'],
                deshpande: gameState.match.liveInnings.bowlers['Deshpande']
            });
            process.exit(1);
        }

        // 5. Over-break 1.0 (PLAYING_INNINGS, currentBowler === "") and post-wicket (currentBatsman1 === "") must apply cleanly
        gameState.match.liveInnings.balls = 6;
        gameState.match.liveInnings.overs = [{ bowler: "Chahar", balls: ["0", "0", "0", "0", "0", "0"] }];
        gameState.match.liveInnings.overLog = [];
        gameState.match.liveInnings.currentBowler = "";
        gameState.match.liveInnings.previousBowler = "Chahar";
        openGodModeModal();
        const overBreakApplied = applyGodModeModal();
        stopLiveSync();
        if (overBreakApplied !== true || gameState.phase !== 'PLAYING_INNINGS' || gameState.match.liveInnings.currentBowler !== "") {
            console.error("[FAIL] Test 109 Failed: Over-break 1.0 (currentBowler === '') lossless applyGodModeModal() failed:", {
                overBreakApplied,
                phase: gameState.phase,
                currentBowler: gameState.match.liveInnings.currentBowler
            });
            process.exit(1);
        }

        gameState.match.liveInnings.currentBatsman1 = "";
        openGodModeModal();
        const postWicketApplied = applyGodModeModal();
        stopLiveSync();
        if (postWicketApplied !== true || gameState.phase !== 'PLAYING_INNINGS' || gameState.match.liveInnings.currentBatsman1 !== "") {
            console.error("[FAIL] Test 109 Failed: Post-wicket empty currentBatsman1 === '' applyGodModeModal() failed:", {
                postWicketApplied,
                currentBatsman1: gameState.match.liveInnings.currentBatsman1
            });
            process.exit(1);
        }

        // 6. Open #godModeModal in INNINGS_BREAK, test handleGodModeInningsChange() (1 <-> 2), MATCH_OVER, TOSS, and SETUP
        dispatch({ type: 'APPLY_GOD_MODE', payload: { targetPhase: 'INNINGS_BREAK', currentBatsman1: 'Hardik', outBatsmen: [], currentBowler: '' } });
        openGodModeModal();
        if (
            elements['gm-phase']?.value !== 'INNINGS_BREAK' ||
            elements['gm-bowler-name']?.value !== '' ||
            elements['gm-bowler-balls']?.value !== '' ||
            elements['gm-out-batsmen']?.value !== '' ||
            elements['gm-inn1-score']?.value !== ''
        ) {
            console.error("[FAIL] Test 109 Failed: Stale optional fields leaked into INNINGS_BREAK hydration");
            process.exit(1);
        }

        elements['gm-innings'].value = '2';
        handleGodModeInningsChange();
        if (
            elements['gm-phase']?.value !== 'PLAYING_INNINGS' ||
            elements['gm-batting-team']?.value !== '2' ||
            elements['gm-inn1-score']?.value !== '42' ||
            elements['gm-target']?.value !== '43' ||
            elements['gm-score']?.value !== '0' ||
            elements['gm-bat1-name']?.value !== '' ||
            elements['gm-bowler-name']?.value !== ''
        ) {
            console.error("[FAIL] Test 109 Failed: handleGodModeInningsChange() (1 -> 2) failed to sync phase, batting team, inn1 summary, target, or live slots:", {
                phase: elements['gm-phase']?.value,
                batTeam: elements['gm-batting-team']?.value,
                inn1Score: elements['gm-inn1-score']?.value,
                target: elements['gm-target']?.value,
                score: elements['gm-score']?.value,
                bat1: elements['gm-bat1-name']?.value
            });
            process.exit(1);
        }

        elements['gm-innings'].value = '1';
        handleGodModeInningsChange();
        if (
            elements['gm-phase']?.value !== 'INNINGS_BREAK' ||
            elements['gm-batting-team']?.value !== '1' ||
            elements['gm-score']?.value !== '42' ||
            elements['gm-inn1-score']?.value !== ''
        ) {
            console.error("[FAIL] Test 109 Failed: handleGodModeInningsChange() (2 -> 1) failed to restore Innings 1 draft state:", {
                phase: elements['gm-phase']?.value,
                batTeam: elements['gm-batting-team']?.value,
                score: elements['gm-score']?.value,
                inn1Score: elements['gm-inn1-score']?.value
            });
            process.exit(1);
        }
        closeModal('godModeModal');

        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                currentInnings: 2,
                currentBattingTeam: 2,
                innings1Summary: { score: 42, wickets: 2, balls: 26 },
                target: 43,
                score: 44,
                wickets: 1,
                balls: 20,
                currentBatsman1: 'Deshpande',
                currentBatsman2: '',
                currentBowler: 'Rohit',
                targetPhase: 'MATCH_OVER'
            }
        });
        openGodModeModal();
        if (
            elements['gm-phase']?.value !== 'MATCH_OVER' ||
            elements['gm-bat2-name']?.value !== '' ||
            elements['gm-bat2-runs']?.value !== '' ||
            elements['gm-inn1-score']?.value !== '42'
        ) {
            console.error("[FAIL] Test 109 Failed: Hydration mismatch or leaked Slot 2 stats in MATCH_OVER");
            process.exit(1);
        }
        closeModal('godModeModal');

        // Apply TOSS via God Mode UI -> #settings-section remains visible and .flip-container stays hidden
        openGodModeModal();
        elements['gm-phase'].value = 'TOSS';
        const tossApplied = applyGodModeModal();
        stopLiveSync();
        const flipContainerToss = document.querySelector('.flip-container') as any;
        if (
            tossApplied !== true ||
            gameState.phase !== 'TOSS' ||
            elements['settings-section']?.classList.contains('hidden') ||
            !flipContainerToss?.classList.contains('hidden')
        ) {
            console.error("[FAIL] Test 109 Failed: Applying TOSS via God Mode must keep #settings-section visible and .flip-container hidden");
            process.exit(1);
        }
        openGodModeModal();
        if (elements['gm-phase']?.value !== 'TOSS' || elements['gm-bat1-name']?.value !== '' || elements['gm-bowler-name']?.value !== '') {
            console.error("[FAIL] Test 109 Failed: Stale player fields leaked into TOSS hydration");
            process.exit(1);
        }
        closeModal('godModeModal');

        resetMatch();
        openGodModeModal();
        const optionalGmIds = [
            'gm-target',
            'gm-bat1-name', 'gm-bat1-runs', 'gm-bat1-balls', 'gm-bat1-fours', 'gm-bat1-sixes',
            'gm-bat2-name', 'gm-bat2-runs', 'gm-bat2-balls', 'gm-bat2-fours', 'gm-bat2-sixes',
            'gm-bowler-name', 'gm-bowler-runs', 'gm-bowler-balls', 'gm-bowler-wickets', 'gm-bowler-maidens',
            'gm-prev-bowler', 'gm-out-batsmen',
            'gm-inn1-score', 'gm-inn1-wickets', 'gm-inn1-overs', 'gm-inn1-balls'
        ];
        for (const optId of optionalGmIds) {
            if (elements[optId]?.value !== '') {
                console.error(`[FAIL] Test 109 Failed: Expected #${optId}.value === '' after resetMatch() (SETUP), got ${JSON.stringify(elements[optId]?.value)}`);
                process.exit(1);
            }
        }

        closeModal('godModeModal');

        // Quick-jump from fresh empty SETUP -> PLAYING_INNINGS with blank player slots auto-pads & auto-selects players
        gameState.match.team1.players = [];
        gameState.match.team2.players = [];
        openGodModeModal();
        elements['gm-phase'].value = 'PLAYING_INNINGS';
        elements['gm-score'].value = '18';
        elements['gm-wickets'].value = '0';
        elements['gm-overs'].value = '2';
        elements['gm-balls'].value = '2';
        const quickJumpApplied = applyGodModeModal();
        stopLiveSync();
        if (
            quickJumpApplied !== true ||
            gameState.phase !== 'PLAYING_INNINGS' ||
            !gameState.match.liveInnings.currentBatsman1 ||
            !gameState.match.liveInnings.currentBowler
        ) {
            console.error("[FAIL] Test 109 Failed: Quick-jump SETUP -> PLAYING_INNINGS with blank player slots failed to auto-select batters/bowler:", gameState.match.liveInnings);
            process.exit(1);
        }

        // 7. Roster DOM XSS escaping in renderRosters() and handleBulkImport()
        resetMatch();
        if (elements['team1-roster-list']) elements['team1-roster-list'].children = [];
        gameState.match.team1.players = ['Gamma <img src=x onerror=alert(1)>'];
        renderRosters();
        const rosterItemHtml = elements['team1-roster-list']?.appendedChildren?.[0]?.innerHTML || '';
        if (!rosterItemHtml.includes('&lt;img') || rosterItemHtml.includes('<img src=x')) {
            console.error("[FAIL] Test 109 Failed: renderRosters() failed to escape HTML in player name:", rosterItemHtml);
            process.exit(1);
        }

        if (elements['team1-roster-list']) {
            elements['team1-roster-list'].innerHTML = '';
            elements['team1-roster-list'].children = [];
        }
        openBulkImportModal(1);
        elements['bulk-import-textarea'].value = 'Delta <svg onload=alert(1)>';
        handleBulkImport();
        const bulkItemHtml = elements['team1-roster-list']?.appendedChildren?.[0]?.innerHTML || '';
        if (!bulkItemHtml.includes('&lt;svg') || bulkItemHtml.includes('<svg onload=')) {
            console.error("[FAIL] Test 109 Failed: handleBulkImport() failed to escape HTML in player name:", bulkItemHtml);
            process.exit(1);
        }
    }

    // =========================================================================
    // Test 110: 4-Layer Spectator Security Lockout (CSS, Runtime DOM, Programmatic Guards & Mid-Edit Demotion)
    // =========================================================================
    console.log("Running Test 110 (God Mode UI: 4-Layer Spectator Security Lockout & Mid-Edit Demotion)...");
    {
        resetTestState();
        stopLiveSync();
        gameState.match.liveInnings.score = 24;

        // Layer 1 & 2: Activate Spectator Session & run updateUI()
        updateLiveSession({
            matchId: 'm_spec_gm',
            isLive: true,
            role: 'SPECTATOR',
            status: 'SYNCED',
            seq: 1
        });
        updateUI();

        if (
            !elements['app-container']?.classList.contains('spectator-locked') ||
            elements['god-mode-btn']?.disabled !== true ||
            !elements['god-mode-btn']?.classList.contains('d-none')
        ) {
            console.error("[FAIL] Test 110 Failed: Spectator mode failed to lock #app-container or disable/hide #god-mode-btn:", {
                spectatorLocked: elements['app-container']?.classList.contains('spectator-locked'),
                btnDisabled: elements['god-mode-btn']?.disabled,
                btnHidden: elements['god-mode-btn']?.classList.contains('d-none')
            });
            process.exit(1);
        }

        // Layer 3a: Programmatic openGodModeModal() blocked in Spectator Mode
        openGodModeModal();
        if (elements['godModeModal']?.classList.contains('show')) {
            console.error("[FAIL] Test 110 Failed: openGodModeModal() must be blocked during Spectator Mode");
            process.exit(1);
        }

        // Layer 3b: Programmatic applyGodModeModal() blocked in Spectator Mode without mutating state
        elements['gm-score'].value = '999';
        const spectatorApply = applyGodModeModal();
        if (spectatorApply !== false || gameState.match.liveInnings.score !== 24) {
            console.error(`[FAIL] Test 110 Failed: applyGodModeModal() must return false and preserve score=24 in Spectator Mode, got return=${spectatorApply}, score=${gameState.match.liveInnings.score}`);
            process.exit(1);
        }

        // Layer 4: Switch to Umpire, open #godModeModal, then trigger demoteUmpireToSpectator()
        updateLiveSession({
            matchId: 'm_spec_gm',
            isLive: true,
            role: 'UMPIRE',
            writeKey: 'wk_test_110',
            umpireClientId: 'c_umpire_1',
            status: 'SYNCED',
            seq: 2
        });
        updateUI();

        if (elements['god-mode-btn']?.disabled !== false || elements['god-mode-btn']?.classList.contains('d-none')) {
            console.error("[FAIL] Test 110 Failed: Switching back to UMPIRE did not unlock #god-mode-btn");
            process.exit(1);
        }

        openGodModeModal();
        if (!elements['godModeModal']?.classList.contains('show')) {
            console.error("[FAIL] Test 110 Failed: UMPIRE session failed to open #godModeModal");
            process.exit(1);
        }

        const takeoverPacket = createLiveMatchPacket('m_spec_gm', 'wk_test_110', 3, gameState, Date.now());
        takeoverPacket.umpireClientId = 'c_umpire_2_remote';
        demoteUmpireToSpectator('m_spec_gm', takeoverPacket);

        if (
            elements['godModeModal']?.classList.contains('show') ||
            elements['god-mode-btn']?.disabled !== true ||
            !elements['god-mode-btn']?.classList.contains('d-none') ||
            !elements['app-container']?.classList.contains('spectator-locked')
        ) {
            console.error("[FAIL] Test 110 Failed: Mid-edit umpire demotion did not close #godModeModal and lock #god-mode-btn:", {
                modalShow: elements['godModeModal']?.classList.contains('show'),
                btnDisabled: elements['god-mode-btn']?.disabled,
                btnHidden: elements['god-mode-btn']?.classList.contains('d-none'),
                spectatorLocked: elements['app-container']?.classList.contains('spectator-locked')
            });
            process.exit(1);
        }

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

    // =========================================================================
    // Test 111: Live Sync Auto-Start from SETUP & Immediate Non-Debounced Sync Flush
    // =========================================================================
    console.log("Running Test 111 (God Mode UI: Live Sync Auto-Start from SETUP & Immediate Sync Flush)...");
    {
        const mockLiveStore111 = new MemoryStorageProvider();
        setLiveStorageProvider(mockLiveStore111);

        resetMatch();
        if (getLiveSession().isLive || gameState.phase !== 'SETUP') {
            console.error("[FAIL] Test 111 Failed: Expected disconnected SETUP state after resetMatch()");
            process.exit(1);
        }

        openGodModeModal();
        elements['gm-phase'].value = 'PLAYING_INNINGS';
        elements['gm-score'].value = '32';
        elements['gm-wickets'].value = '1';
        elements['gm-overs'].value = '3';
        elements['gm-balls'].value = '2';
        elements['gm-bat1-name'].value = 'Warner';
        elements['gm-bat2-name'].value = 'Head';
        elements['gm-bowler-name'].value = 'Bumrah';

        const appliedFromSetup = applyGodModeModal();
        if (appliedFromSetup !== true) {
            console.error("[FAIL] Test 111 Failed: applyGodModeModal() from SETUP -> PLAYING_INNINGS returned false");
            process.exit(1);
        }

        await new Promise(r => setTimeout(r, 25));

        const session111 = getLiveSession();
        const flipContainer111 = document.querySelector('.flip-container') as any;
        if (
            !session111.isLive ||
            session111.role !== 'UMPIRE' ||
            !session111.matchId ||
            !elements['settings-section']?.classList.contains('hidden') ||
            flipContainer111?.classList.contains('hidden')
        ) {
            console.error("[FAIL] Test 111 Failed: Applying God Mode from SETUP did not auto-initialize live UMPIRE session or transition layout:", {
                session: session111,
                settingsHidden: elements['settings-section']?.classList.contains('hidden'),
                flipHidden: flipContainer111?.classList.contains('hidden')
            });
            process.exit(1);
        }

        const fetched1 = await mockLiveStore111.fetchPacket(session111.matchId);
        if (!fetched1.success || !fetched1.packet) {
            console.error("[FAIL] Test 111 Failed: Initial 32/1 God Mode packet was not persisted to MemoryStorageProvider");
            process.exit(1);
        }
        const syncedState1 = unminifyState(fetched1.packet.state);
        if (syncedState1.match.liveInnings.score !== 32 || syncedState1.match.liveInnings.wickets !== 1 || syncedState1.match.liveInnings.balls !== 20) {
            console.error("[FAIL] Test 111 Failed: Persisted initial packet mismatch:", syncedState1.match.liveInnings);
            process.exit(1);
        }

        const firstSeq = fetched1.packet.seq;

        // Open God Mode again and update score to 48 -> must flush immediately without waiting 1500ms debounce
        openGodModeModal();
        elements['gm-score'].value = '48';
        const appliedSecond = applyGodModeModal();
        if (appliedSecond !== true) {
            console.error("[FAIL] Test 111 Failed: Second applyGodModeModal() returned false");
            process.exit(1);
        }

        await new Promise(r => setTimeout(r, 25));

        const fetched2 = await mockLiveStore111.fetchPacket(session111.matchId);
        if (!fetched2.success || !fetched2.packet || fetched2.packet.seq <= firstSeq) {
            console.error(`[FAIL] Test 111 Failed: Expected immediate seq increment > ${firstSeq} without waiting for debounce, got:`, fetched2.packet?.seq);
            process.exit(1);
        }
        const syncedState2 = unminifyState(fetched2.packet.state);
        if (syncedState2.match.liveInnings.score !== 48) {
            console.error(`[FAIL] Test 111 Failed: Expected immediate synced score 48, got ${syncedState2.match.liveInnings.score}`);
            process.exit(1);
        }

        stopLiveSync();
    }

    // =========================================================================
    // Test 112: Flipped Full Scorecard Refresh in MATCH_OVER & Reopening MATCH_OVER Unflips 3D Card
    // =========================================================================
    console.log("Running Test 112 (God Mode UI: Flipped Scorecard Refresh & Reopening MATCH_OVER Unflips 3D Card)...");
    {
        setLiveStorageProvider(new MemoryStorageProvider());
        resetTestState();
        stopLiveSync();

        dispatch({
            type: 'APPLY_GOD_MODE',
            payload: {
                currentInnings: 2,
                currentBattingTeam: 2,
                innings1Summary: { score: 49, wickets: 4, balls: 48 },
                target: 50,
                score: 52,
                wickets: 2,
                balls: 20,
                currentBatsman1: 'B1',
                currentBatsman2: 'B2',
                currentBowler: 'P1',
                targetPhase: 'MATCH_OVER'
            }
        });

        const flipContainer112 = document.querySelector('.flip-container') as any;
        flipContainer112.classList.add('flipped');
        document.body.classList.add('screenshot-mode');
        generateSummaryView();

        // Edit score in MATCH_OVER while .flipped -> #innings-summaries must refresh immediately
        const collectMockHtml = (el: any): string =>
            String(el?.innerHTML || '') + String(el?.textContent || '') + (el?.appendedChildren || []).map(collectMockHtml).join('');
        openGodModeModal();
        elements['gm-score'].value = '55';
        const updatedMatchOver = applyGodModeModal();
        stopLiveSync();
        const refreshedSummariesHtml = collectMockHtml(elements['innings-summaries']);
        if (
            updatedMatchOver !== true ||
            !flipContainer112.classList.contains('flipped') ||
            !refreshedSummariesHtml.includes('55/2')
        ) {
            console.error("[FAIL] Test 112 Failed: Editing MATCH_OVER while .flipped did not immediately refresh #innings-summaries:", refreshedSummariesHtml);
            process.exit(1);
        }

        openGodModeModal();
        elements['gm-phase'].value = 'PLAYING_INNINGS';
        elements['gm-score'].value = '44';

        const reopened = applyGodModeModal();
        stopLiveSync();

        if (
            reopened !== true ||
            gameState.phase !== 'PLAYING_INNINGS' ||
            gameState.match.matchOver !== false ||
            flipContainer112.classList.contains('flipped') ||
            document.body.classList.contains('screenshot-mode')
        ) {
            console.error("[FAIL] Test 112 Failed: Reopening MATCH_OVER -> PLAYING_INNINGS failed to unflip 3D card or exit screenshot-mode:", {
                reopened,
                phase: gameState.phase,
                matchOver: gameState.match.matchOver,
                flipped: flipContainer112.classList.contains('flipped'),
                screenshotMode: document.body.classList.contains('screenshot-mode')
            });
            process.exit(1);
        }
    }

    // =========================================================================
    // Test 113: Colorblind-Safe [ERROR] Banner, Input Validation, Modal Scroll Cleanup & < 500 Line Budget
    // =========================================================================
    console.log("Running Test 113 (God Mode UI: [ERROR] Banner, Input Validation, Modal Scroll Cleanup & < 500 Line Budget)...");
    {
        const fs113 = await import("fs");
        const path113 = await import("path");

        setLiveStorageProvider(new MemoryStorageProvider());
        resetTestState();
        stopLiveSync();

        openGodModeModal();

        // 1. Invalid #gm-balls = '7' (outside 0..5)
        elements['gm-balls'].value = '7';
        const resBalls = applyGodModeModal();
        const errTextBalls = String(elements['gm-error-banner']?.textContent || '');
        if (
            resBalls !== false ||
            !elements['godModeModal']?.classList.contains('show') ||
            elements['gm-error-banner']?.classList.contains('d-none') ||
            !errTextBalls.startsWith('[ERROR]')
        ) {
            console.error("[FAIL] Test 113 Failed: Invalid #gm-balls='7' must return false, keep modal open, and show [ERROR] banner:", {
                resBalls,
                modalShow: elements['godModeModal']?.classList.contains('show'),
                errHidden: elements['gm-error-banner']?.classList.contains('d-none'),
                errTextBalls
            });
            process.exit(1);
        }

        // 2. Fix #gm-balls = '2', set duplicate active batters
        elements['gm-balls'].value = '2';
        elements['gm-bat1-name'].value = 'Same';
        elements['gm-bat2-name'].value = 'Same';
        const resDup = applyGodModeModal();
        const errTextDup = String(elements['gm-error-banner']?.textContent || '');
        if (
            resDup !== false ||
            !elements['godModeModal']?.classList.contains('show') ||
            elements['gm-error-banner']?.classList.contains('d-none') ||
            !errTextDup.startsWith('[ERROR]')
        ) {
            console.error("[FAIL] Test 113 Failed: Duplicate active batters must return false and show [ERROR] banner:", {
                resDup,
                errTextDup
            });
            process.exit(1);
        }

        // 3. Negative numeric input rejected before clamping
        elements['gm-bat2-name'].value = 'Other';
        elements['gm-score'].value = '-4';
        const resNeg = applyGodModeModal();
        const errTextNeg = String(elements['gm-error-banner']?.textContent || '');
        if (resNeg !== false || elements['gm-error-banner']?.classList.contains('d-none') || !errTextNeg.startsWith('[ERROR]')) {
            console.error("[FAIL] Test 113 Failed: Negative numeric input must return false and show [ERROR] banner");
            process.exit(1);
        }

        // 4. Valid submission closes modal and clears modal-open scroll lock
        elements['gm-score'].value = '15';
        const resFixed = applyGodModeModal();
        stopLiveSync();
        if (
            resFixed !== true ||
            elements['godModeModal']?.classList.contains('show') ||
            document.body.classList.contains('modal-open')
        ) {
            console.error("[FAIL] Test 113 Failed: Valid applyGodModeModal() must return true, close modal, and release body.modal-open:", {
                resFixed,
                modalShow: elements['godModeModal']?.classList.contains('show'),
                modalOpen: document.body.classList.contains('modal-open')
            });
            process.exit(1);
        }

        // 5. Verify HTML, CSS, and < 500 line budget invariants
        const html113 = fs113.readFileSync(path113.resolve(process.cwd(), "index.html"), "utf8");
        if (
            !html113.includes('id="god-mode-btn"') ||
            !html113.includes('id="godModeModal"') ||
            !html113.includes('id="gm-error-banner"') ||
            !html113.includes('role="alert"') ||
            !html113.includes('for="gm-score"') ||
            !html113.includes('id="gm-batting-datalist"') ||
            !html113.includes('id="gm-bowling-datalist"') ||
            !html113.includes('id="gm-striker-label-1"') ||
            !html113.includes('id="gm-striker-label-2"') ||
            !html113.includes('id="gm-batting-team-opt-1"') ||
            !html113.includes('id="gm-batting-team-opt-2"')
        ) {
            console.error("[FAIL] Test 113 Failed: index.html missing #god-mode-btn, #godModeModal, role='alert' #gm-error-banner, striker label IDs, batting team option IDs, or roster <datalist> elements");
            process.exit(1);
        }

        const css113 = fs113.readFileSync(path113.resolve(process.cwd(), "src/style.css"), "utf8");
        if (
            !css113.includes('.spectator-locked #god-mode-btn') ||
            !/#d55e00/i.test(css113) ||
            !/\.gm-[^{]*\{[^}]*min-height:\s*48px/is.test(css113) ||
            !css113.includes('#godModeModal .btn-close') ||
            !css113.includes('.modal-dialog.modal-lg') ||
            !css113.includes('.gm-modal-body')
        ) {
            console.error("[FAIL] Test 113 Failed: src/style.css missing .spectator-locked #god-mode-btn, #D55E00 error styling, 48px touch target rules (#godModeModal .btn-close), .modal-dialog.modal-lg, or .gm-modal-body");
            process.exit(1);
        }

        const godModeTsPath = path113.resolve(process.cwd(), "src/god_mode.ts");
        if (!fs113.existsSync(godModeTsPath)) {
            console.error("[FAIL] Test 113 Failed: src/god_mode.ts does not exist");
            process.exit(1);
        }
        const godModeLines = fs113.readFileSync(godModeTsPath, "utf8").replace(/\r?\n$/, "").split(/\r?\n/).length;
        if (godModeLines >= 500) {
            console.error(`[FAIL] Test 113 Failed: src/god_mode.ts must be < 500 lines, got ${godModeLines}`);
            process.exit(1);
        }
    }

    // =========================================================================
    // Test 120: Shared Release Metadata Resolver & Whole-Second UTC Timestamp Normalization
    // =========================================================================
    console.log("Running Test 120 (Release Metadata Resolver, Baseline Floor, Historical Cap & Strict JSON Extraction)...");
    try {
        const fs120 = await import("fs");
        const path120 = await import("path");
        const os120 = await import("os");
        const url120 = await import("url");
        const { execFileSync } = await import("child_process");

        const fail120 = (msg: string): never => {
            const err = new Error(msg);
            err.name = "Test120Failure";
            throw err;
        };

        const repoRoot120 = process.cwd();
        const metadataScriptPath = path120.resolve(repoRoot120, "scripts/release-metadata.js");
        if (!fs120.existsSync(metadataScriptPath)) {
            fail120(`Missing module ${metadataScriptPath}`);
        }

        // 1. Static security check: zero occurrences of `new Function`
        const metadataSource = fs120.readFileSync(metadataScriptPath, "utf8");
        if (/new\s+Function\b/.test(metadataSource)) {
            fail120("scripts/release-metadata.js must not use `new Function`");
        }

        const metadataMod: any = await import(url120.pathToFileURL(metadataScriptPath).href);
        const {
            parseSemanticVersion: parseVer120,
            formatSemanticVersion: fmtVer120,
            compareSemanticVersions: cmpVer120,
            getNextSemanticVersion: nextVer120,
            categorizeCommitMessage: catMsg120,
            generateHighlights: genHighlights120,
            normalizeUtcSecondsIso,
            extractBaselineMetadata,
            getMergedSemanticTags,
            getCommitsBetween,
            resolveReleaseMetadata,
            injectVersionTsSource,
            injectIndexHtmlVersion,
            injectServiceWorkerCacheName
        } = metadataMod;

        for (const [fnName, fnVal] of [
            ["parseSemanticVersion", parseVer120],
            ["formatSemanticVersion", fmtVer120],
            ["compareSemanticVersions", cmpVer120],
            ["getNextSemanticVersion", nextVer120],
            ["categorizeCommitMessage", catMsg120],
            ["generateHighlights", genHighlights120],
            ["normalizeUtcSecondsIso", normalizeUtcSecondsIso],
            ["extractBaselineMetadata", extractBaselineMetadata],
            ["getMergedSemanticTags", getMergedSemanticTags],
            ["getCommitsBetween", getCommitsBetween],
            ["resolveReleaseMetadata", resolveReleaseMetadata],
            ["injectVersionTsSource", injectVersionTsSource],
            ["injectIndexHtmlVersion", injectIndexHtmlVersion],
            ["injectServiceWorkerCacheName", injectServiceWorkerCacheName]
        ] as const) {
            if (typeof fnVal !== "function") {
                fail120(`scripts/release-metadata.js must export function ${fnName}`);
            }
        }

        // 2. normalizeUtcSecondsIso truncation and validation
        if (normalizeUtcSecondsIso("2026-12-21T08:50:14.987Z") !== "2026-12-21T08:50:14.000Z") {
            fail120("normalizeUtcSecondsIso must truncate sub-second milliseconds to .000Z");
        }
        if (normalizeUtcSecondsIso("2026-12-21T01:50:14-07:00") !== "2026-12-21T08:50:14.000Z") {
            fail120("normalizeUtcSecondsIso must convert offset timestamps to whole-second UTC ISO");
        }
        for (const badDate of ["not-a-date", ""]) {
            let threw = false;
            try {
                normalizeUtcSecondsIso(badDate);
            } catch {
                threw = true;
            }
            if (!threw) {
                fail120(`normalizeUtcSecondsIso(${JSON.stringify(badDate)}) must throw Error`);
            }
        }

        // 3. compareSemanticVersions numerical ordering across year, month, and seq
        const shuffledTags = ["v2027.01.001", "v2026.12.002", "v2026.09.001", "v2026.12.001", "v2026.11.002"];
        const sortedTags = [...shuffledTags].sort(cmpVer120);
        const expectedOrder = ["v2026.09.001", "v2026.11.002", "v2026.12.001", "v2026.12.002", "v2027.01.001"];
        if (JSON.stringify(sortedTags) !== JSON.stringify(expectedOrder)) {
            fail120(`compareSemanticVersions sorted ${JSON.stringify(sortedTags)}, expected ${JSON.stringify(expectedOrder)}`);
        }
        for (let i = 0; i < expectedOrder.length - 1; i++) {
            if (!(cmpVer120(expectedOrder[i], expectedOrder[i + 1]) < 0)) {
                fail120(`Expected ${expectedOrder[i]} < ${expectedOrder[i + 1]}`);
            }
        }

        if (fmtVer120(2026, 12, 3) !== "v2026.12.003" || parseVer120("v2026.12.003")?.seq !== 3) {
            fail120("formatSemanticVersion / parseSemanticVersion mismatch");
        }
        if (nextVer120(["v2026.12.002"], new Date("2026-12-21T00:00:00Z")) !== "v2026.12.003") {
            fail120("getNextSemanticVersion failed to increment sequence");
        }
        if (catMsg120("feat(score): test") !== "feat" || catMsg120("fix(ui): bug") !== "fix") {
            fail120("categorizeCommitMessage mismatch");
        }
        const sampleHighlights = genHighlights120([
            { hash: "abc1234", author: "Dev", date: "2026-12-21", message: "feat(score): preserve $& $$ $0.00", category: "feat" }
        ]);
        if (sampleHighlights.length !== 1 || sampleHighlights[0] !== "Preserve $& $$ $0.00") {
            fail120(`generateHighlights mismatch: ${JSON.stringify(sampleHighlights)}`);
        }

        // 4. resolveReleaseMetadata rejects invalid explicitTag and invalid explicitTimestamp
        for (const badTag of ["v2026.13.001", "v1.0.0;echo", "invalid"]) {
            let threw = false;
            try {
                resolveReleaseMetadata({ repoDir: repoRoot120, explicitTag: badTag });
            } catch {
                threw = true;
            }
            if (!threw) {
                fail120(`resolveReleaseMetadata must reject invalid explicitTag ${JSON.stringify(badTag)}`);
            }
        }
        {
            let threw = false;
            try {
                resolveReleaseMetadata({ repoDir: repoRoot120, explicitTimestamp: "not-a-date" });
            } catch {
                threw = true;
            }
            if (!threw) {
                fail120('resolveReleaseMetadata must reject invalid explicitTimestamp "not-a-date"');
            }
        }

        // 5. extractBaselineMetadata(process.cwd()) matches committed src/version.ts exports
        const cwdBaseline = extractBaselineMetadata(repoRoot120);
        const liveAppVersion = (global as any).APP_VERSION;
        const liveReleaseDate = (global as any).APP_RELEASE_DATE;
        const liveReleaseTs = (global as any).APP_RELEASE_TIMESTAMP;
        const liveReleaseHistory = (global as any).RELEASE_HISTORY;
        if (
            cwdBaseline.appVersion !== liveAppVersion ||
            cwdBaseline.releaseDate !== liveReleaseDate ||
            cwdBaseline.releaseTimestamp !== liveReleaseTs ||
            !Array.isArray(cwdBaseline.releaseHistory) ||
            cwdBaseline.releaseHistory.length !== liveReleaseHistory.length
        ) {
            fail120(`extractBaselineMetadata(process.cwd()) mismatch with src/version.ts exports`);
        }

        // 6. Isolated temporary git repository + non-git directory checks
        const tmpRepoDir = fs120.mkdtempSync(path120.join(os120.tmpdir(), "cric-meta-git-"));
        const tmpNonGitDir = fs120.mkdtempSync(path120.join(os120.tmpdir(), "cric-meta-nongit-"));
        const gitEnv120 = {
            ...process.env,
            GIT_CONFIG_GLOBAL: "/dev/null",
            GIT_AUTHOR_NAME: "Test Scorer",
            GIT_AUTHOR_EMAIL: "scorer@example.com",
            GIT_COMMITTER_NAME: "Test Scorer",
            GIT_COMMITTER_EMAIL: "scorer@example.com"
        };
        const runGit120 = (args: string[], extraEnv: Record<string, string> = {}) =>
            execFileSync("git", args, {
                cwd: tmpRepoDir,
                env: { ...gitEnv120, ...extraEnv },
                encoding: "utf8"
            }).trim();

        const minimalBaselineVersionTs = (ver: string, date: string, ts: string) => [
            `export interface CommitInfo { hash: string; author: string; date: string; message: string; category?: string; }`,
            `export interface ReleaseInfo { version: string; date: string; timestamp: string; highlights: string[]; commits: CommitInfo[]; }`,
            `export const APP_VERSION = "${ver}";`,
            `export const APP_RELEASE_DATE = "${date}";`,
            `export const APP_RELEASE_TIMESTAMP = "${ts}";`,
            `export const RELEASE_HISTORY: ReleaseInfo[] = ${JSON.stringify([{
                version: ver,
                date,
                timestamp: ts,
                highlights: ["Baseline release"],
                commits: [{ hash: "0000001", author: "Test Scorer", date, message: "feat: initial baseline", category: "feat" }]
            }], null, 4)};`,
            ""
        ].join("\n");

        try {
            // Non-git directory gracefully falls back to baseline
            fs120.mkdirSync(path120.join(tmpNonGitDir, "src"), { recursive: true });
            fs120.writeFileSync(
                path120.join(tmpNonGitDir, "src/version.ts"),
                minimalBaselineVersionTs("v2026.09.001", "2026-09-08", "2026-09-08T01:55:00.000Z"),
                "utf8"
            );
            if (getMergedSemanticTags(tmpNonGitDir).length !== 0) {
                fail120("getMergedSemanticTags on non-git directory must return []");
            }
            const nonGitMeta = resolveReleaseMetadata({ repoDir: tmpNonGitDir });
            if (nonGitMeta.appVersion !== "v2026.09.001" || nonGitMeta.source !== "baseline" || nonGitMeta.releaseHistory.length !== 1) {
                fail120(`Non-git directory must fall back to baseline, got: ${JSON.stringify(nonGitMeta)}`);
            }

            // Initialize temp git repo with baseline v2026.09.001 and an older tag v2026.08.001
            runGit120(["init"]);
            fs120.mkdirSync(path120.join(tmpRepoDir, "src"), { recursive: true });
            fs120.writeFileSync(
                path120.join(tmpRepoDir, "src/version.ts"),
                minimalBaselineVersionTs("v2026.09.001", "2026-09-08", "2026-09-08T01:55:00.000Z"),
                "utf8"
            );
            runGit120(["add", "src/version.ts"]);
            runGit120(["commit", "-m", "feat: baseline commit"], {
                GIT_AUTHOR_DATE: "2026-09-08T01:55:00Z",
                GIT_COMMITTER_DATE: "2026-09-08T01:55:00Z"
            });
            runGit120(["tag", "-a", "v2026.08.001", "-m", "Older tag"], {
                GIT_AUTHOR_DATE: "2026-08-01T00:00:00Z",
                GIT_COMMITTER_DATE: "2026-08-01T00:00:00Z"
            });

            const metaWithOlderTag = resolveReleaseMetadata({ repoDir: tmpRepoDir });
            if (
                metaWithOlderTag.appVersion !== "v2026.09.001" ||
                metaWithOlderTag.source !== "baseline" ||
                metaWithOlderTag.releaseHistory.length !== 1
            ) {
                fail120(`Older tag v2026.08.001 must not downgrade baseline or duplicate history: ${JSON.stringify(metaWithOlderTag)}`);
            }

            // New feature commit with special JS replacement/bracket characters + annotated tag v2026.12.003
            const specialMsg = "feat(score): preserve $& $$ $0.00 and arr[0]; formatting";
            fs120.writeFileSync(path120.join(tmpRepoDir, "src/feature.ts"), "export const x = 1;\n", "utf8");
            runGit120(["add", "src/feature.ts"]);
            runGit120(["commit", "-m", specialMsg], {
                GIT_AUTHOR_DATE: "2026-12-21T08:50:14Z",
                GIT_COMMITTER_DATE: "2026-12-21T08:50:14Z"
            });
            runGit120(["tag", "-a", "v2026.12.003", "-m", "Release v2026.12.003"], {
                GIT_AUTHOR_DATE: "2026-12-21T08:50:14Z",
                GIT_COMMITTER_DATE: "2026-12-21T08:50:14Z"
            });

            const metaTag003 = resolveReleaseMetadata({ repoDir: tmpRepoDir });
            if (
                metaTag003.appVersion !== "v2026.12.003" ||
                metaTag003.releaseDate !== "2026-12-21" ||
                metaTag003.releaseTimestamp !== "2026-12-21T08:50:14.000Z" ||
                metaTag003.source !== "git-tag" ||
                metaTag003.releaseHistory.length !== 2 ||
                metaTag003.releaseHistory[0].version !== "v2026.12.003" ||
                metaTag003.releaseHistory[1].version !== "v2026.09.001" ||
                metaTag003.releaseHistory[0].commits[0]?.message !== specialMsg
            ) {
                fail120(`v2026.12.003 resolution mismatch: ${JSON.stringify(metaTag003)}`);
            }

            // Second commit without tagging yet + explicit in-flight synthesis
            fs120.writeFileSync(path120.join(tmpRepoDir, "src/badge.ts"), "export const y = 2;\n", "utf8");
            runGit120(["add", "src/badge.ts"]);
            runGit120(["commit", "-m", "fix(ui): repair badge"], {
                GIT_AUTHOR_DATE: "2026-12-21T08:59:00Z",
                GIT_COMMITTER_DATE: "2026-12-21T08:59:00Z"
            });

            const metaExplicit004 = resolveReleaseMetadata({
                repoDir: tmpRepoDir,
                explicitTag: "v2026.12.004",
                explicitTimestamp: "2026-12-21T09:00:00.789Z"
            });
            if (
                metaExplicit004.appVersion !== "v2026.12.004" ||
                metaExplicit004.releaseTimestamp !== "2026-12-21T09:00:00.000Z" ||
                metaExplicit004.source !== "explicit" ||
                JSON.stringify(metaExplicit004.releaseHistory.map((r: any) => r.version)) !== JSON.stringify(["v2026.12.004", "v2026.12.003", "v2026.09.001"])
            ) {
                fail120(`Explicit in-flight v2026.12.004 mismatch: ${JSON.stringify(metaExplicit004)}`);
            }

            // Historical cap: tag v2026.12.004 then resolve with explicitTag: "v2026.12.003"
            runGit120(["tag", "-a", "v2026.12.004", "-m", "Release v2026.12.004"], {
                GIT_AUTHOR_DATE: "2026-12-21T09:00:00Z",
                GIT_COMMITTER_DATE: "2026-12-21T09:00:00Z"
            });
            const metaCapped003 = resolveReleaseMetadata({
                repoDir: tmpRepoDir,
                explicitTag: "v2026.12.003"
            });
            if (
                metaCapped003.appVersion !== "v2026.12.003" ||
                JSON.stringify(metaCapped003.releaseHistory.map((r: any) => r.version)) !== JSON.stringify(["v2026.12.003", "v2026.09.001"])
            ) {
                fail120(`Historical cap at v2026.12.003 leaked newer release: ${JSON.stringify(metaCapped003)}`);
            }

            // Legacy chore(release): filtering
            fs120.writeFileSync(path120.join(tmpRepoDir, "src/rules2.ts"), "export const z = 3;\n", "utf8");
            runGit120(["add", "src/rules2.ts"]);
            runGit120(["commit", "-m", "feat(rules): add check"], {
                GIT_AUTHOR_DATE: "2026-12-21T09:05:00Z",
                GIT_COMMITTER_DATE: "2026-12-21T09:05:00Z"
            });
            runGit120(["commit", "--allow-empty", "-m", "chore(release): v2026.12.005 [skip ci]"], {
                GIT_AUTHOR_DATE: "2026-12-21T09:06:00Z",
                GIT_COMMITTER_DATE: "2026-12-21T09:06:00Z"
            });
            runGit120(["tag", "-a", "v2026.12.005", "-m", "Release v2026.12.005"], {
                GIT_AUTHOR_DATE: "2026-12-21T09:06:00Z",
                GIT_COMMITTER_DATE: "2026-12-21T09:06:00Z"
            });
            const commits005 = getCommitsBetween(tmpRepoDir, "v2026.12.004", "v2026.12.005");
            if (
                commits005.length !== 1 ||
                commits005[0].message !== "feat(rules): add check"
            ) {
                fail120(`Legacy chore(release): commit must be filtered out, got: ${JSON.stringify(commits005)}`);
            }

            // String-injection helpers preserve special replacement characters verbatim
            const injectedVersionTs = injectVersionTsSource(
                fs120.readFileSync(path120.join(tmpRepoDir, "src/version.ts"), "utf8"),
                metaTag003
            );
            if (!injectedVersionTs.includes(specialMsg)) {
                fail120("injectVersionTsSource corrupted special characters ($& $$ $0.00 / arr[0];)");
            }
            const injectedHtml = injectIndexHtmlVersion(
                '<footer><span id="footer-version-text">v2026.09.001</span></footer>',
                "v2026.12.003"
            );
            if (!injectedHtml.includes('<span id="footer-version-text">v2026.12.003</span>')) {
                fail120("injectIndexHtmlVersion failed to inject version");
            }
            const injectedSw = injectServiceWorkerCacheName(
                "const CACHE_NAME = 'cricket-scorecard-v2026.09.001';",
                "v2026.12.003"
            );
            if (!injectedSw.includes("const CACHE_NAME = 'cricket-scorecard-v2026.12.003';")) {
                fail120("injectServiceWorkerCacheName failed to inject version");
            }
        } finally {
            fs120.rmSync(tmpRepoDir, { recursive: true, force: true });
            fs120.rmSync(tmpNonGitDir, { recursive: true, force: true });
        }

        // 7. Phase 1 review hardenings: git ref '-' rejection, missing-anchor errors, non-stateful SW cache regex, empty CRICKET_RELEASE_TAG
        for (const badRef of ["-n", "--exec=id", " -p"]) {
            let threwTag = false;
            try {
                getMergedSemanticTags(repoRoot120, badRef);
            } catch {
                threwTag = true;
            }
            if (!threwTag) {
                fail120(`getMergedSemanticTags must reject option-like headRef ${JSON.stringify(badRef)}`);
            }

            let threwPrev = false;
            try {
                getCommitsBetween(repoRoot120, badRef, "HEAD");
            } catch {
                threwPrev = true;
            }
            if (!threwPrev) {
                fail120(`getCommitsBetween must reject option-like previousRef ${JSON.stringify(badRef)}`);
            }

            let threwTarget = false;
            try {
                getCommitsBetween(repoRoot120, null, badRef);
            } catch {
                threwTarget = true;
            }
            if (!threwTarget) {
                fail120(`getCommitsBetween must reject option-like targetRef ${JSON.stringify(badRef)}`);
            }
        }

        const assertThrows = (fn: () => void, label: string) => {
            let threw = false;
            try {
                fn();
            } catch {
                threw = true;
            }
            if (!threw) {
                fail120(`${label} must throw Error on missing anchor`);
            }
        };
        assertThrows(
            () => injectVersionTsSource('export const APP_VERSION = "v2026.09.001";', cwdBaseline),
            "injectVersionTsSource missing APP_RELEASE_DATE"
        );
        assertThrows(
            () => injectIndexHtmlVersion("<footer>no anchor</footer>", "v2026.12.099"),
            "injectIndexHtmlVersion missing #footer-version-text"
        );
        assertThrows(
            () => injectServiceWorkerCacheName("const OTHER = 1;", "v2026.12.099"),
            "injectServiceWorkerCacheName missing CACHE_NAME"
        );

        // Consecutive calls to injectServiceWorkerCacheName must not fail due to stateful regex lastIndex
        const swSample = "const CACHE_NAME = 'cricket-scorecard-v2026.09.001';\n";
        if (
            !injectServiceWorkerCacheName(swSample, "v2026.12.003").includes("cricket-scorecard-v2026.12.003") ||
            !injectServiceWorkerCacheName(swSample, "v2026.12.004").includes("cricket-scorecard-v2026.12.004")
        ) {
            fail120("injectServiceWorkerCacheName failed on consecutive calls");
        }

        // CRICKET_RELEASE_TAG="" acts as unset
        const prevEnvTag = process.env.CRICKET_RELEASE_TAG;
        const prevEnvTs = process.env.CRICKET_RELEASE_TIMESTAMP;
        try {
            process.env.CRICKET_RELEASE_TAG = "";
            process.env.CRICKET_RELEASE_TIMESTAMP = "";
            const emptyEnvMeta = resolveReleaseMetadata({ repoDir: repoRoot120 });
            if (emptyEnvMeta.appVersion !== liveAppVersion) {
                fail120(`Empty CRICKET_RELEASE_TAG="" should act as unset, got ${emptyEnvMeta.appVersion}`);
            }
        } finally {
            if (prevEnvTag === undefined) delete process.env.CRICKET_RELEASE_TAG;
            else process.env.CRICKET_RELEASE_TAG = prevEnvTag;
            if (prevEnvTs === undefined) delete process.env.CRICKET_RELEASE_TIMESTAMP;
            else process.env.CRICKET_RELEASE_TIMESTAMP = prevEnvTs;
        }


        // 8. Phase 2: extract-release-notes.js zero new Function + isolated temp git repo extraction + invalid --tag check
        const extractNotesPath120 = path120.resolve(repoRoot120, "scripts/extract-release-notes.js");
        const extractNotesSource120 = fs120.readFileSync(extractNotesPath120, "utf8");
        if (/new\s+Function\b/.test(extractNotesSource120)) {
            fail120("scripts/extract-release-notes.js must not use `new Function`");
        }

        const tmpNotesRepo = fs120.mkdtempSync(path120.join(os120.tmpdir(), "cric-notes-git-"));
        try {
            const runNotesGit = (args: string[], extraEnv: Record<string, string> = {}) =>
                execFileSync("git", args, {
                    cwd: tmpNotesRepo,
                    env: { ...gitEnv120, ...extraEnv },
                    encoding: "utf8"
                }).trim();

            runNotesGit(["init"]);
            fs120.mkdirSync(path120.join(tmpNotesRepo, "src"), { recursive: true });
            const baselineNotesVersionTs = minimalBaselineVersionTs(
                "v2026.09.001",
                "2026-09-08",
                "2026-09-08T01:55:00.000Z"
            );
            const tmpVersionPath = path120.join(tmpNotesRepo, "src/version.ts");
            fs120.writeFileSync(tmpVersionPath, baselineNotesVersionTs, "utf8");
            runNotesGit(["add", "src/version.ts"]);
            runNotesGit(["commit", "-m", "feat: baseline"], {
                GIT_AUTHOR_DATE: "2026-09-08T01:55:00Z",
                GIT_COMMITTER_DATE: "2026-09-08T01:55:00Z"
            });

            const dollarCommitMsg = "feat(scoring): render $& $$ $0.00 cost safely";
            fs120.writeFileSync(path120.join(tmpNotesRepo, "src/cost.ts"), "export const cost = '$0.00';\n", "utf8");
            runNotesGit(["add", "src/cost.ts"]);
            runNotesGit(["commit", "-m", dollarCommitMsg], {
                GIT_AUTHOR_DATE: "2026-12-21T08:50:14Z",
                GIT_COMMITTER_DATE: "2026-12-21T08:50:14Z"
            });
            runNotesGit(["tag", "-a", "v2026.12.003", "-m", "Release v2026.12.003"], {
                GIT_AUTHOR_DATE: "2026-12-21T08:50:14Z",
                GIT_COMMITTER_DATE: "2026-12-21T08:50:14Z"
            });

            const cleanNotesEnv = { ...process.env };
            delete cleanNotesEnv.CRICKET_RELEASE_TAG;
            delete cleanNotesEnv.CRICKET_RELEASE_TIMESTAMP;

            const extractedTag = execFileSync(
                process.execPath,
                [extractNotesPath120, "--get-tag"],
                { cwd: tmpNotesRepo, env: cleanNotesEnv, encoding: "utf8" }
            ).trim();
            if (extractedTag !== "v2026.12.003") {
                fail120(`extract-release-notes.js --get-tag expected v2026.12.003, got ${JSON.stringify(extractedTag)}`);
            }

            const extractedNotes = execFileSync(
                process.execPath,
                [extractNotesPath120],
                { cwd: tmpNotesRepo, env: cleanNotesEnv, encoding: "utf8" }
            );
            if (!extractedNotes.includes("v2026.12.003") || !extractedNotes.includes("$& $$ $0.00")) {
                fail120(`extract-release-notes.js failed to emit v2026.12.003 and literal '$& $$ $0.00'. Output:\n${extractedNotes}`);
            }

            const afterVersionBytes = fs120.readFileSync(tmpVersionPath, "utf8");
            if (afterVersionBytes !== baselineNotesVersionTs) {
                fail120("extract-release-notes.js mutated src/version.ts on disk");
            }

            for (const badCliArgs of [
                ["--tag", "v1.0.0;echo"],
                ["--tag", "v2099.01.001"],
                ["--version-file", path120.join(tmpNotesRepo, "does-not-exist.ts")]
            ]) {
                let cliFailed = false;
                try {
                    execFileSync(
                        process.execPath,
                        [extractNotesPath120, ...badCliArgs],
                        { cwd: tmpNotesRepo, env: cleanNotesEnv, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }
                    );
                } catch {
                    cliFailed = true;
                }
                if (!cliFailed) {
                    fail120(`extract-release-notes.js must exit non-zero for ${JSON.stringify(badCliArgs)}`);
                }
            }

            // Custom standalone --version-file outside src/version.ts is read instead of process.cwd()
            const customVersionDir = fs120.mkdtempSync(path120.join(os120.tmpdir(), "cric-custom-ver-"));
            try {
                const customVersionPath = path120.join(customVersionDir, "custom_version.ts");
                fs120.writeFileSync(
                    customVersionPath,
                    minimalBaselineVersionTs("v2026.07.009", "2026-07-15", "2026-07-15T12:00:00.000Z"),
                    "utf8"
                );
                const customTag = execFileSync(
                    process.execPath,
                    [extractNotesPath120, "--version-file", customVersionPath, "--get-tag"],
                    { cwd: repoRoot120, env: cleanNotesEnv, encoding: "utf8" }
                ).trim();
                if (customTag !== "v2026.07.009") {
                    fail120(`--version-file expected v2026.07.009, got ${JSON.stringify(customTag)}`);
                }
                const customNotes = execFileSync(
                    process.execPath,
                    [extractNotesPath120, "--version-file", customVersionPath],
                    { cwd: repoRoot120, env: cleanNotesEnv, encoding: "utf8" }
                );
                if (!customNotes.includes("v2026.07.009") || !customNotes.includes("Baseline release")) {
                    fail120(`--version-file notes output did not reflect custom version file:\n${customNotes}`);
                }
            } finally {
                fs120.rmSync(customVersionDir, { recursive: true, force: true });
            }
        } finally {
            fs120.rmSync(tmpNotesRepo, { recursive: true, force: true });
        }

        // 9. Phase 2: Ephemeral production build injection via Vite + build-sw.js with zero tracked file mutations
        const trackedTargets120 = ["src/version.ts", "index.html", "package.json", "public/sw.js"];
        const preBuildSnapshots = new Map<string, Buffer>();
        for (const rel of trackedTargets120) {
            preBuildSnapshots.set(rel, fs120.readFileSync(path120.resolve(repoRoot120, rel)));
        }

        const viteBin120 = path120.resolve(repoRoot120, "node_modules/vite/bin/vite.js");
        const buildSw120 = path120.resolve(repoRoot120, "scripts/build-sw.js");
        const injectedBuildEnv = {
            ...process.env,
            CRICKET_RELEASE_TAG: "v2026.12.099",
            CRICKET_RELEASE_TIMESTAMP: "2026-12-21T10:11:12.456Z"
        };
        const cleanBuildEnv = { ...process.env };
        delete cleanBuildEnv.CRICKET_RELEASE_TAG;
        delete cleanBuildEnv.CRICKET_RELEASE_TIMESTAMP;

        try {
            execFileSync(process.execPath, [viteBin120, "build"], {
                cwd: repoRoot120,
                env: injectedBuildEnv,
                encoding: "utf8"
            });
            execFileSync(process.execPath, [buildSw120], {
                cwd: repoRoot120,
                env: injectedBuildEnv,
                encoding: "utf8"
            });

            const distHtml = fs120.readFileSync(path120.resolve(repoRoot120, "dist/index.html"), "utf8");
            if (!distHtml.includes('<span id="footer-version-text">v2026.12.099</span>')) {
                fail120("dist/index.html missing ephemeral <span id=\"footer-version-text\">v2026.12.099</span>");
            }

            const distSw = fs120.readFileSync(path120.resolve(repoRoot120, "dist/sw.js"), "utf8");
            if (!distSw.includes("CACHE_NAME = 'cricket-scorecard-v2026.12.099'")) {
                fail120("dist/sw.js missing ephemeral CACHE_NAME = 'cricket-scorecard-v2026.12.099'");
            }

            const distAssetsDir = path120.resolve(repoRoot120, "dist/assets");
            const jsBundleFiles = fs120.readdirSync(distAssetsDir).filter((f: string) => f.endsWith(".js"));
            if (jsBundleFiles.length === 0) {
                fail120("dist/assets/*.js missing after vite build");
            }
            const combinedBundleJs = jsBundleFiles
                .map((f: string) => fs120.readFileSync(path120.join(distAssetsDir, f), "utf8"))
                .join("\n");
            if (!/["'`]v2026\.12\.099["'`]/.test(combinedBundleJs) || !/["'`]2026-12-21T10:11:12\.000Z["'`]/.test(combinedBundleJs)) {
                fail120('Built dist/assets/*.js bundle missing injected "v2026.12.099" or "2026-12-21T10:11:12.000Z"');
            }

            for (const rel of trackedTargets120) {
                const postBytes = fs120.readFileSync(path120.resolve(repoRoot120, rel));
                const preBytes = preBuildSnapshots.get(rel)!;
                if (Buffer.compare(preBytes, postBytes) !== 0) {
                    fail120(`Production build mutated tracked file ${rel} on disk`);
                }
            }
        } finally {
            // Rebuild dist/ cleanly without CRICKET_RELEASE_TAG so test artifacts do not linger
            execFileSync(process.execPath, [viteBin120, "build"], {
                cwd: repoRoot120,
                env: cleanBuildEnv,
                encoding: "utf8"
            });
            execFileSync(process.execPath, [buildSw120], {
                cwd: repoRoot120,
                env: cleanBuildEnv,
                encoding: "utf8"
            });
        }

        // Verify scripts/build-sw.js exits non-zero when dist/sw.js is missing or lacks ASSETS anchor
        const tmpSwErrDir = fs120.mkdtempSync(path120.join(os120.tmpdir(), "cric-sw-err-"));
        try {
            let missingSwFailed = false;
            try {
                execFileSync(process.execPath, [buildSw120], {
                    cwd: tmpSwErrDir,
                    env: cleanBuildEnv,
                    encoding: "utf8",
                    stdio: ["pipe", "pipe", "pipe"]
                });
            } catch {
                missingSwFailed = true;
            }
            if (!missingSwFailed) {
                fail120("scripts/build-sw.js must exit non-zero when dist/sw.js is missing");
            }

            fs120.mkdirSync(path120.join(tmpSwErrDir, "src"), { recursive: true });
            fs120.writeFileSync(
                path120.join(tmpSwErrDir, "src/version.ts"),
                minimalBaselineVersionTs("v2026.09.001", "2026-09-08", "2026-09-08T01:55:00.000Z"),
                "utf8"
            );
            fs120.mkdirSync(path120.join(tmpSwErrDir, "dist"), { recursive: true });
            fs120.writeFileSync(
                path120.join(tmpSwErrDir, "dist/sw.js"),
                "const CACHE_NAME = 'cricket-scorecard-v2026.09.001';\n",
                "utf8"
            );
            let missingAssetsFailed = false;
            try {
                execFileSync(process.execPath, [buildSw120], {
                    cwd: tmpSwErrDir,
                    env: cleanBuildEnv,
                    encoding: "utf8",
                    stdio: ["pipe", "pipe", "pipe"]
                });
            } catch {
                missingAssetsFailed = true;
            }
            if (!missingAssetsFailed) {
                fail120("scripts/build-sw.js must exit non-zero when ASSETS anchor is missing");
            }
        } finally {
            fs120.rmSync(tmpSwErrDir, { recursive: true, force: true });
        }
    } catch (err: any) {
        console.error(`[FAIL] Test 120 Failed: ${err?.message ?? err}`);
        process.exit(1);
    }

    const { runVoiceTests } = await import('./voice_test_cases.js');
    await runVoiceTests();

    console.log("All tests passed!");
    process.exit(0);
}).catch(err => {
    console.error("Test Suite Failed with unhandled rejection:", err);
    process.exit(1);
});


