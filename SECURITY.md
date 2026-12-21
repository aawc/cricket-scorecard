# Security Policy

## Supported Versions

Currently, only the latest deployment on the `main` branch is actively maintained with security updates.

| Version | Supported |
| :--- | :--- |
| Latest (`main` branch) | `[PASS]` Supported |
| Older releases | `[NO]` Unsupported |

## Security Audits & Technical Assessments

A comprehensive multi-agent security audit was performed evaluating offensive attack vectors, cryptographic primitives, edge backend limits, and defensive controls:
- **Comprehensive Audit Report**: [`docs/reports/SECURITY_AUDIT_REPORT.md`](docs/reports/SECURITY_AUDIT_REPORT.md#L1) (Detailed Red-Team, Defensive Architecture, and Independent Critique synthesis).

## Data Privacy & Architecture Security

The **Cricket Scorecard PWA** is a standalone static web application designed with security and privacy as core principles:

1. **Local-First Storage & Optional Zero-Cost Live Sync**: By default, all match data, player names, and configuration settings are persisted locally on your device in `localStorage` ([`saveState()`](src/storage.ts#L409), [`loadState()`](src/storage.ts#L431)), with zero analytics trackers or user accounts. When an umpire explicitly initiates Live Broadcast, match state is synchronized via [`src/sync.ts`](src/sync.ts#L1) to zero-cost serverless endpoints (Cloudflare Workers KV or Google Apps Script) protected by write-key verification ([`hashWriteKey()`](src/sync.ts#L37), currently 32-bit FNV-1a pending P0 remediation; see Finding RT-1 in [`docs/reports/SECURITY_AUDIT_REPORT.md`](docs/reports/SECURITY_AUDIT_REPORT.md#L28-L40)).
2. **Secure Permalink Sharing**: Match states shared via permalinks are encoded directly within the URL query parameters (`?s=`). No server-side session or link database is maintained.
3. **HTTPS & Offline PWA**: Hosted via GitHub Pages, the site enforces HTTPS encryption for all traffic and utilizes a local Service Worker (`sw.js`) to securely cache core assets for offline use.
4. **External & Embedded Dependencies**: The app relies on reputable CDNs in [`index.html`](index.html#L1) solely for UI layout, drag-and-drop rosters, and typography, while state compression is embedded locally:
   - [Bootstrap 5](https://getbootstrap.com/) (CSS & JS Bundle via jsDelivr: [`index.html`](index.html#L8), [`index.html`](index.html#L991))
   - [SortableJS](https://github.com/SortableJS/Sortable) (Drag and Drop via jsDelivr: [`index.html`](index.html#L993))
   - [Google Fonts](https://fonts.google.com/) (Inter typeface: [`index.html`](index.html#L10-L12))
   - **Embedded LZString Compression**: Implemented locally in [`src/storage.ts`](src/storage.ts#L5-L18) ([`lzCompressToEncodedURIComponent()`](src/storage.ts#L5), [`lzDecompressFromEncodedURIComponent()`](src/storage.ts#L10)) with zero external compression CDN dependencies.

## Push-to-Talk Voice Scoring Privacy & Security

The optional Umpire Push-to-Talk Voice Scoring console ([`src/voice_controller.ts`](src/voice_controller.ts#L1112), [`src/voice_parser.ts`](src/voice_parser.ts#L1902)) is engineered to preserve offline privacy and strict spectator isolation:

1. **User-Initiated Capture Only**: Microphone capture starts solely on explicit umpire tap (`#voice-ptt-btn`) with single-utterance mode (`recognition.continuous = false` in [`toggleVoicePushToTalk()`](src/voice_controller.ts#L1192)). Capture aborts automatically when the browser tab is hidden (`visibilitychange === 'hidden'` in [`ensureVisibilityListener()`](src/voice_controller.ts#L848-L857)), when [`resetMatch()`](src/ui.ts#L1928) clears a match ([`src/ui.ts`](src/ui.ts#L1931)), or upon mid-session umpire demotion (`onUmpireDemoted` at [`src/ui.ts`](src/ui.ts#L202) calling [`abortVoiceCapture()`](src/voice_controller.ts#L995)).
2. **Zero Paid AI Services / Local Parsing**: All cricket delivery interpretation executes deterministically on-device in [`parseVoiceUtterance()`](src/voice_parser.ts#L1902) with zero external AI APIs, zero API keys, and zero app-owned audio or transcript servers (verified statically by `Test 119` in [`test/voice_test_cases.ts`](test/voice_test_cases.ts#L2895)). When the user grants microphone permission, browser-native `SpeechRecognition` / `webkitSpeechRecognition` speech-to-text transcription is handled directly by the user's browser engine/vendor under its own privacy terms.
3. **4-Layer Spectator Security Lockout**:
   - **Layer 1 (CSS)**: `.spectator-locked` rules hide `#voice-scoring-panel`, `#voice-ptt-btn`, and `#voice-followup-card` ([`src/style.css`](src/style.css#L2558-L2563)).
   - **Layer 2 (Runtime DOM)**: [`syncVoiceScoringVisibility()`](src/voice_controller.ts#L1016) and [`renderVoiceUI()`](src/voice_controller.ts#L731) enforce `d-none`, `disabled`, and `aria-hidden="true"` in spectator sessions.
   - **Layer 3 (Programmatic Guards)**: [`toggleVoicePushToTalk()`](src/voice_controller.ts#L1131), [`handleVoiceRecognitionAlternatives()`](src/voice_controller.ts#L1346), and [`handleVoiceFollowUpAction()`](src/voice_controller.ts#L1376) reject execution and abort capture if a spectator session is active.
   - **Layer 4 (Immediate Demotion Abort)**: Mid-session umpire takeover triggers [`abortVoiceCapture()`](src/voice_controller.ts#L995) via [`src/ui.ts`](src/ui.ts#L202) and [`ensureSyncListeners()`](src/voice_controller.ts#L836-L846).
4. **Input & Rendering Hardening**: Transcript previews, status badges, feedback banners, and follow-up prompts/buttons are rendered exclusively via `.textContent` assignments in [`createFollowUpButton()`](src/voice_controller.ts#L330), [`renderFollowUpCard()`](src/voice_controller.ts#L509), and [`renderVoiceUI()`](src/voice_controller.ts#L777-L826) to prevent Cross-Site Scripting (XSS) from untrusted speech transcripts. Roster and player-name matching filters unsafe prototype keys ([`isUnsafeObjectKey()`](src/rules.ts#L218)) in [`matchPlayerName()`](src/voice_parser.ts#L685) and [`extractVoiceMatchContext()`](src/voice_parser.ts#L574).

## Reporting a Vulnerability

Because this application operates completely client-side without user accounts or backend infrastructure, vulnerabilities are generally restricted to potential Cross-Site Scripting (XSS) bugs or CDN dependency updates.

We strongly encourage our community to report all security vulnerabilities, bugs, or feature requests publicly directly in the repository:

1. **Open a Public Issue**: Please navigate to our [GitHub Issues Tracker](https://github.com/aawc/cricket-scorecard/issues) (or the current hosting repository's issue tab).
2. **Provide Details**: Include a clear title, reproduction steps, browser version, and any relevant console logs or screenshots.
3. **Resolution**: Issues are publicly tracked and resolved directly via pull requests to the `main` branch.
