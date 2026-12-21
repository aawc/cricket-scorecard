# Commit Verification Screenshots

Lightweight, lossless-compressed PNG screenshots stored here provide before/after visual verification for UI commits. Placing PNG assets under `docs/assets/screenshots/` keeps them scoped within `docs/` so [`isDocOrCommunityOnlyPath()`](../../../scripts/release.js#L241) treats screenshot-only additions as documentation assets rather than triggering a semantic version bump.

---

## Naming & Size Convention

- **UI / Visual Changes**: Commit paired compressed PNGs named `docs/assets/screenshots/<yyyymmdd>-<slug>-before.png` and `docs/assets/screenshots/<yyyymmdd>-<slug>-after.png` (or `docs/assets/screenshots/<yyyymmdd>-<slug>-<view>-{before,after}.png` when multiple views or themes are affected).
- **Pack Size Discipline**: Crop or downscale captures to the relevant viewport and apply lossless PNG compression before staging so `.git` pack growth remains minimal.
- **Commit Description Reference**: Cite repository-relative paths directly in the commit description:
  - `Before: docs/assets/screenshots/<yyyymmdd>-<slug>-before.png`
  - `After: docs/assets/screenshots/<yyyymmdd>-<slug>-after.png`
- **Prohibited Links**: Never reference absolute workstation paths or local file-scheme URIs in commit descriptions or documentation.
- **Non-UI Changes**: Documentation-only, pure logic, unit test, or build/tooling commits with zero visual impact MUST omit screenshot files and include `Before/After Screenshots: N/A — <reason>` in the commit description.
