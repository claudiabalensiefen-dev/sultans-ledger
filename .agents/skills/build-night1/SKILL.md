---
name: build-night1
description: Build the complete Night 1 vertical slice of The Sultan's Ledger across 5 ordered studio phases. Use when constructing Night 1 from scratch or running a full milestone rebuild; don't use for read-only QA audits (use reality-check instead).
---

# Build Night 1 — 5-Phase Studio Pipeline

Follow this exact sequence without skipping gates or colliding writes:

1. **Phase 1 — Plan & Scaffold (`engine-architect`)**:
   - Write `plans/night1-design.md`.
   - Scaffold `package.json` (`phaser` pinned to `3.90.0`), `tsconfig.json`, `vite.config.ts`, `capacitor.config.ts`, `index.html`.
   - Run `npm install` and build pure Phaser-free `src/engine/types.ts` and `src/engine/LedgerEngine.ts`.
   - Update `production/session-state.md`.

2. **Phase 2 — Pure Data, Audio & Diegetic Core (parallel, disjoint files)**:
   - `narrative-audio-craft`: `src/data/locales.ts`, `src/data/nights/night1.ts`, `src/audio/SoundEngine.ts`.
   - `diegetic-art-director`: `src/game/Theme.ts`, `src/game/ProceduralArt.ts`, `src/game/LanternSystem.ts`.
   - Update `production/session-state.md`.

3. **Phase 3 — Phaser Scenes & Unit Tests (parallel, disjoint files)**:
   - `diegetic-art-director`: `src/scenes/BootScene.ts`, `TitleScene.ts`, `ChamberScene.ts`, `LedgerOverlayScene.ts`, `EndingScene.ts`, `src/main.ts`.
   - `engine-architect`: `src/engine/__tests__/engine.test.ts` (static zero-Phaser guard, 5 endings, contradiction map, exploit guards, reset, locale parity, Safiye coordinates).

4. **Phase 4 — Compile, Test, Capacitor Sync & Browser Smoke Check**:
   - Run `npx tsc --noEmit`, `npm test`, and `npm run build` (must all exit `0`).
   - Run `npx cap add android`, lock `portrait` orientation in `AndroidManifest.xml`, run `npx cap sync android`.
   - Smoke-check built `dist/` in a headless browser at `540x960` and `390x844` verifying zero HTML modals, zero scrolling, EN/TR live switch, lantern reveal, contradiction mark, and wax seal decree.

5. **Phase 5 — Veto Gate (`reality-checker`) & Memory Commit**:
   - Invoke read-only `reality-checker` via the `reality-check` skill.
   - Loop any `BLOCKER`/`MAJOR` defects back to the owning builder subagent and re-verify until `VERDICT: APPROVE`.
   - Record final verified state in `production/session-state.md`.
