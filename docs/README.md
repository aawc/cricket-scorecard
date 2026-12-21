# Cricket Scorecard PWA - Documentation Index

Welcome to the technical documentation library for the **Cricket Scorecard PWA**.

---

## Documentation Library Map

| Section | Document | Description |
| :--- | :--- | :--- |
| **Governance** | [`DIRECTORY_STRUCTURE.md`](DIRECTORY_STRUCTURE.md#L1) | Authoritative repository directory layout rules & conventions |
| **Rules & Standards** | [`rules/README.md`](rules/README.md#L1) | ICC Men's ODI Playing Conditions reference & coverage matrix |
| **Architecture** | [`architecture/DESIGN.md`](architecture/DESIGN.md#L1) | System architecture, cricket laws state machine & UI design |
| **Architecture** | [`architecture/LIVE_SYNC_DESIGN.md`](architecture/LIVE_SYNC_DESIGN.md#L1) | Real-time edge streaming architecture & sync protocol |
| **Architecture** | [`architecture/V2_ARCHITECTURE_REPORT.md`](architecture/V2_ARCHITECTURE_REPORT.md#L1) | Comprehensive v2 domain & event-sourced architecture blueprint |
| **Deployment** | [`deployment/DEPLOYMENT_AND_BACKEND_SETUP.md`](deployment/DEPLOYMENT_AND_BACKEND_SETUP.md#L1) | Turnkey guide for GitHub Pages, Cloudflare Workers & Google Sheets |
| **Reports** | [`reports/BUG_REPORT.md`](reports/BUG_REPORT.md#L1) | Comprehensive audit log of identified bugs & resolutions |
| **Reports** | [`reports/IMPROVEMENTS_AND_ISSUES_REPORT.md`](reports/IMPROVEMENTS_AND_ISSUES_REPORT.md#L1) | Feature backlog, enhancement ledger & usability suggestions |
| **Reports** | [`reports/SECURITY_AUDIT_REPORT.md`](reports/SECURITY_AUDIT_REPORT.md#L1) | Red-team & cybersecurity architecture audit, critique & roadmap |
| **Guides** | [`guides/BUG_REPORTING.md`](guides/BUG_REPORTING.md#L1) | Diagnostic bug reporting & issue reproduction workflow |
| **Guides** | [`guides/VOICE_SCORING.md`](guides/VOICE_SCORING.md#L1) | Push-to-talk umpire voice scoring workflow, spoken utterance grammar, follow-up prompts, and troubleshooting |
| **Assets** | [`assets/FAVICON.md`](assets/FAVICON.md#L1) | Favicon design specifications & SVG asset notes |
| **Assets** | [`assets/screenshots/README.md`](assets/screenshots/README.md#L1) | Before/after UI commit verification screenshot naming, size budget & N/A rules |

---

## Core Repository Guides (Root)

- [`README.md`](../README.md#L1): Project overview, feature matrix (including Push-to-Talk Voice Scoring, Umpire God Mode, and Live Sync), and live demo.
- [`CONTRIBUTING.md`](../CONTRIBUTING.md#L1): Contributor onboarding, TDD workflow, and pull request guide.
- [`AGENTS.md`](../AGENTS.md#L1): Canonical AI and developer agent instructions, architecture rules, and standing workflow mandates (pointed to by [`GEMINI.md`](../GEMINI.md#L1), [`CLAUDE.md`](../CLAUDE.md#L1), and [`.github/copilot-instructions.md`](../.github/copilot-instructions.md#L1)).
- [`SECURITY.md`](../SECURITY.md#L1): Security vulnerability disclosure instructions.
