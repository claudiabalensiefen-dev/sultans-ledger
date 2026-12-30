# Session State — The Sultan's Ledger

## Active Status
- **Current Phase:** LIVE & VERIFIED HTTP 200 on Cloud Run
- **Project Root:** `/home/antigravity/sultans-ledger`
- **Last Updated:** 2026-12-29

## Live Deployment
- **Google Cloud Project:** `micro-retina-63zd3` (Account: `claudiabalensiefen@gmail.com`)
- **Tier:** Free Starter Tier (`google/system:managedBy/GCP-SaaS`)
- **Region:** `asia-east1`
- **Cloud Run Service:** `sultans-ledger` (`revision: sultans-ledger-00002-bj7`, `Ready: True`, `100%` traffic)
- **Custom URL:** `https://sultans-ledger.cloud.run` (verified `HTTP/2 200`, `text/html; charset=utf-8`, `<div id="game-root"></div>`)
- **Portrait Check:** `https://sultans-ledger.cloud.run/assets/portraits/safiye.png` (verified `HTTP/2 200`, `image/png`, `1011458` bytes)
- **Default Service URL:** `https://sultans-ledger-519562164831.asia-east1.run.app`

## Root-Cause Fix (Revision `00002-bj7`)
- First revision (`00001-csm`) returned `404 Not Found` because unanchored `index.html` in `.gcloudignore` excluded `dist/index.html` from upload.
- Anchored all root-only excludes with leading `/` in `.gcloudignore` (`/index.html`, `/public/`, `/android/`, `/src/`, etc.), verified `dist/index.html` in `gcloud meta list-files-for-upload`, redeployed, verified HTTP 200 on both HTML and `safiye.png`, and restored local `devDependencies` (`npm install`, 0 vulnerabilities).

## Completed Work
- Antigravity native studio (`AGENTS.md`, `.agents/rules/01-phaser-mobile-webgl.md`, 4 `.agents/agents/*.md`, 2 `.agents/skills/*/SKILL.md`).
- Pure Phaser-free `src/engine/` (`types.ts`, `LedgerEngine.ts`, 23 passing Vitest tests).
- Phaser `3.90.0` (exact pin) WebGL scenes (`BootScene`, `TitleScene`, `ChamberScene`, `LedgerOverlayScene`, `EndingScene`), `RenderTexture` lantern (`Light2D` banned), procedural chiaroscuro art, EN/TR 183-key parity, zero-asset Web Audio API.
- Real `public/assets/portraits/safiye.png` (`768x1024`, 988K) framed at `origin(0.40, 0.22)` × `1.22` with 4 hotspots (`eyes (0.52, 0.28)`, `neck (0.55, 0.55)`, `hands (0.45, 0.85)`, `sleeve_trim (0.21, 0.66)`); bottom-right star mark 100% masked out; `npm test`, `npm run build`, and `npm run cap:sync` all exited `0`.
- Capacitor Android synced (`@capacitor/* ^8.7.2`, portrait lock in `AndroidManifest.xml`).
