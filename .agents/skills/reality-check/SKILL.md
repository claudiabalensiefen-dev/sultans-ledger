---
name: reality-check
description: Run the read-only reality-checker veto gate covering engine tests, TypeScript/Vite build, Capacitor sync, EN/TR parity, and Anti-Web visual inspection. Use before delivering any Night 1 build; don't use for writing source code.
---

# Reality Check — Read-Only Veto Gate

Run these checks with zero source edits:

1. Invoke the read-only `reality-checker` subagent (`enable_write_tools: false`).
2. Supply exact paths and command outputs for:
   - `npx tsc --noEmit` (must exit `0`, zero errors)
   - `npm test` (must exit `0`, all unit tests green: zero-Phaser engine guard, 5 endings, contradiction map, exploit guards, `reset()`, EN/TR parity, Safiye coords)
   - `npm run build` (must exit `0`, clean `dist/`)
   - Capacitor Android sync verification (`android/app/src/main/AndroidManifest.xml` portrait lock, `npx cap sync android` clean)
   - Headless browser Anti-Web check at `540x960` and `390x844` (single `<canvas>`, zero HTML popups/forms, zero scrollbars, live EN/TR switch, crisp fonts, zero clipping).
3. Require `reality-checker` to verify directly from disk:
   - `"phaser": "3.90.0"` exact pin
   - Zero `phaser` imports in `src/engine/`
   - Zero `Light2D`, `// TODO`, empty `catch`, or live AI image calls
   - `BootScene` awaits `document.fonts.ready`; `createGameText` sets `resolution: Math.min(window.devicePixelRatio || 1, 2)`
   - `RenderTexture` lantern with `pointer.y - 70` touch offset and `LedgerOverlayScene` lock
   - Safiye `setOrigin(0.40, 0.22)` & `baseScale * 1.08` + exact normalized zone coordinates
4. Accept delivery **only** on `VERDICT: APPROVE`. On `VERDICT: REJECT`, send concrete `file:line` fixes to the responsible builder and re-run this gate.
