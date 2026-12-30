# Session State — The Sultan's Ledger

## Active Status
- **Current Phase:** Open-source `game-icons/icons` + Kenney `Fantasy UI Borders` integrated locally & verified (`npm test` 23/23, `npm run build` 0 errors, `npm run cap:sync` 0 errors); live Cloud Run & GitHub APK not yet redeployed/pushed with the new assets
- **Project Root:** `/home/antigravity/sultans-ledger`
- **Last Updated:** 2026-12-30

## Open-Source Asset Rules & Integration (Local, Pending Push/Deploy)
- **Rules & Attribution:** [`ASSET_RULES.md`](../ASSET_RULES.md), appended to [`AGENTS.md`](../AGENTS.md), and [`CREDITS.md`](../CREDITS.md) (`Icons made by Lorc (game-icons.net)`, `Icons made by Delapouite (game-icons.net)` — CC BY 3.0; Kenney `Fantasy UI Borders (1.0)` — CC0 1.0).
- **Downloaded Assets (`public/assets/`):**
  - `public/assets/icons/` (12 transparent white SVGs, black backdrop stripped): `wax-seal.svg`, `skeleton-key.svg`, `palm.svg`, `crossed-sabres.svg`, `quill-ink.svg`, `plain-dagger.svg` (`Lorc`); `secret-book.svg`, `scroll-quill.svg`, `old-lantern.svg`, `all-seeing-eye.svg`, `sound-on.svg`, `sound-off.svg` (`Delapouite`).
  - `public/assets/ui/` (6 Kenney CC0 PNGs from verified mirror `StanleySweet/kenney-fantasy-ui-ds` with official `License.txt`, since `kenney.nl` is blocked on build VM): `panel-border-000.png`, `panel-border-003.png`, `panel-border-029.png`, `panel-border-030.png`, `divider-000.png`, `divider-004.png`.
  - `public/assets/textures/.gitkeep` and `public/assets/audio/.gitkeep` ready for future Poly Haven / Kenney RPG Audio pulls.
- **Integrated Scenes & Helpers:** `BootScene.ts`, `Theme.ts` (`addUiFrame`, `addSymmetricDivider`), `ProceduralArt.ts` (`skipSealEmblems`), `TitleScene.ts`, `ChamberScene.ts`, `LedgerOverlayScene.ts`, `EndingScene.ts`.
- **Verification:** `npm test` (23/23 passing), `npm run build` (0 errors), `npm run cap:sync` (0 errors). Visual QA subagent paused waiting for `127.0.0.1:4173` browser permission and was stopped; manual/live visual check pending after deploy or local preview.

## GitHub & Android APK Release
- **Repository:** `https://github.com/claudiabalensiefen-dev/sultans-ledger` (default branch: `night1`)
- **APK Workflow:** `.github/workflows/build-apk.yml` (Node 22, Java 21, preinstalled Android SDK 36, run `52681864348` passed in `1m45s`)
- **Release Page:** `https://github.com/claudiabalensiefen-dev/sultans-ledger/releases/tag/latest-apk`
- **Direct APK Download:** `https://github.com/claudiabalensiefen-dev/sultans-ledger/releases/download/latest-apk/the-sultans-ledger-night1.apk` (`5.3 MB` / `5563276` bytes)
- **Android Cold-Launch Polish:** `styles.xml` matched to `#0D0A0B` (`windowBackground`, `statusBarColor`, `navigationBarColor`); `AndroidManifest.xml` has `android:hardwareAccelerated="true"` and `android:screenOrientation="portrait"`.

## Live Web Deployment
- **Google Cloud Project:** `micro-retina-63zd3` (Account: `claudiabalensiefen@gmail.com`, Starter Tier, `asia-east1`)
- **Custom URL:** `https://sultans-ledger.cloud.run` (`HTTP/2 200`, `revision: sultans-ledger-00002-bj7`, `Ready: True`)
- **Portrait Check:** `https://sultans-ledger.cloud.run/assets/portraits/safiye.png` (`HTTP/2 200`, `1011458` bytes)
- **Default Service URL:** `https://sultans-ledger-519562164831.asia-east1.run.app`

## Completed Architecture & Verification
- Antigravity native studio (`AGENTS.md`, `.agents/rules/01-phaser-mobile-webgl.md`, 4 `.agents/agents/*.md`, 2 `.agents/skills/*/SKILL.md`).
- Pure Phaser-free `src/engine/` (`types.ts`, `LedgerEngine.ts`, 23 passing Vitest tests).
- Phaser `3.90.0` (exact pin) WebGL scenes (`BootScene`, `TitleScene`, `ChamberScene`, `LedgerOverlayScene`, `EndingScene`), `RenderTexture` lantern (`Light2D` banned), procedural chiaroscuro art, EN/TR 183-key parity, zero-asset Web Audio API.
- Real `public/assets/portraits/safiye.png` (`768x1024`, 988K) framed at `origin(0.40, 0.22)` × `1.22` with 4 hotspots (`eyes (0.52, 0.28)`, `neck (0.55, 0.55)`, `hands (0.45, 0.85)`, `sleeve_trim (0.21, 0.66)`); bottom-right star mark 100% masked out.
- Capacitor Android synced (`@capacitor/* ^8.7.2`).
