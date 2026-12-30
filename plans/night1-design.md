# Night 1 Technical Design — The Sultan's Ledger

Target platform: **Phaser 3.90.0 (WebGL) + TypeScript + Vite + Capacitor (Android)**, logical portrait canvas `540x960` (`Phaser.Scale.FIT`, `autoCenter: Phaser.Scale.CENTER_BOTH`).  
Zero HTML modals, forms, Tailwind boxes, vertical scrollbars, or clipped `...` copy. Every screen renders inside the WebGL `<canvas>`.

## 1. Architecture & Strict Phaser-Core Separation

| Directory | Responsibility | Allowed Dependencies |
| --- | --- | --- |
| `src/engine/` | Pure game rules, state machine, counters, cross-check exploit guards, 5-ending matrix, read-only state snapshots. | **TypeScript stdlib only. ZERO `phaser`, DOM, or audio imports.** |
| `src/data/` | Modular night definitions (`night1.ts`, extensible to `night2.ts`–`night7.ts`) and localized EN/TR string tables. | `src/engine/types.ts` |
| `src/audio/` | Procedural Web Audio synthesis (lantern flicker hum, parchment rustle, wax stamp thud, tension drones). | Web Audio API only |
| `src/game/` | Shared `Theme.ts` palette/typography (`createGameText` with DPR resolution clamp `Math.min(window.devicePixelRatio || 1, 2)`), layout constants, procedural portrait engraving fallback & texture generators. | `phaser`, `src/data/`, `src/engine/types.ts` |
| `src/scenes/` | `BootScene` (awaits `document.fonts.ready` + `Cinzel`/`EB Garamond` load with timeout fallback), `TitleScene`, `ChamberScene`, `LedgerOverlayScene` (diegetic parchment overlay), `EndingScene`. | `phaser`, `src/engine/`, `src/data/`, `src/audio/`, `src/game/` |

Data flow is strictly one-way: **Input (`src/scenes/`) -> Intent call (`LedgerEngine`) -> Snapshot (`getState()`) -> Render & Audio dispatch (`src/scenes/`, `src/audio/`)**.

## 2. Portrait Layout Bands (`540x960`)

All bands preserve zero overflow and full legibility across Android `9:16`, `9:19.5`, and `9:20` aspect ratios via letterboxed `#0D0A0B` matte background.

| Band | Y Range | Height | Contents |
| --- | --- | --- | --- |
| Header lintel | `0..66` | `66 px` | Night title, visitor progress pips (`1..4`), unrest/threat brass counters, compact EN/TR diegetic toggle, subtle audio toggle. |
| Ottoman arch portrait stage | `72..498` | `426 px` | Pointed-arch `GeometryMask` clipped to `ARCH_RECT = { x: 82, y: 72, width: 376, height: 426 }`, visitor portrait (or procedural chiaroscuro engraving fallback), `RenderTexture` lantern night veil, flame additive glow, gold dust particles, subtle hold progress ring. |
| Dialogue & body-language strip | `504..616` | `112 px` | Active spoken claim/reply (`EB Garamond`) plus a **single 2-line** inner-voice / neutral observation / body-language cue strip (`italic`). No stacked log cards or scrolling panes. |
| Interrogation, ledger & confront bar | `622..782` | `160 px` | Up to 2 selectable question wax tabs, diegetic Chamber Ledger book button (launches `LedgerOverlayScene` modal inside Phaser), and stateful Confront / Press Contradiction action button. |
| Carved walnut desk & 3 wax seals | `788..960` | `172 px` | Carved walnut desk apron with three diegetic wax seals: `ADMIT`, `DISMISS`, `GUARDS` (`70 px+` hit comfort, press depth tween, wax thud feedback). |

## 3. `src/engine/` State Machine, Cross-Check Rules & Exploit Guards

`LedgerEngine` owns an immutable `NightData` reference and mutable internal state exposed only through deep-cloned snapshots from `getState()`.

### Visitor Lifecycle
1. Enter visitor (`visitorIndex: 0..N-1`) with fresh `VisitorInteractionState`: `askedQuestionIds: []`, `revealedZones: []`, `contradictionMatched: false`, `markedTargetId: null`, `confronted: false`, `pressedContradiction: false`, `tensionLevel: 0`, initial `claimKey` and `greetingCueKey`.
2. **Interrogate (`askQuestion`)**: Max `2` unique questions per visitor. Rejects unknown IDs, duplicate IDs, >2 attempts, and post-game calls. Updates active speech/cue keys and clamps `tensionLevel` to `0..3`.
3. **Lantern Inspection (`inspectZone`)**: All 4 zones stay active per visitor and emit strictly neutral, spoiler-free `observationKey` notes. Re-inspecting an already revealed zone is idempotent (`alreadyRevealed: true`) and never double-fires state transitions.
4. **Ledger Cross-Check (`markCrossCheck`)**:
   - **Exploit Guard 1 (No Guessing Before Evidence)**: If `visitor.correctCrossCheckId !== null` and no revealed zone on the current visitor has `isClue === true`, returns `{ matched: false, needsEvidence: true, shake: true }` with zero penalty.
   - **Exploit Guard 2 (No False Clue Trap on Honest Visitors)**: If `visitor.correctCrossCheckId === null` (e.g., Dilruba), returns `{ matched: false, needsEvidence: false, shake: true }` with zero penalty.
   - **Exploit Guard 3 (No Double-Counting)**: Once `contradictionMatched === true`, subsequent clicks return `alreadyMatched: true` without incrementing `contradictionsMatchedCount`.
   - **Zero-Penalty Mismatch**: Wrong row returns `{ matched: false, shake: true }` without altering `unrest` or `threat`.
5. **Confront / Press (`canConfront` / `confront`)**:
   - Requires `revealedZones.length > 0` and `!isGameOver`.
   - Before contradiction match: `CONFRONT` is allowed once (`+1` tension).
   - After contradiction match: `PRESS_CONTRADICTION` is allowed once (`+2` tension), even if standard `CONFRONT` was already used.
6. **Verdict (`applyVerdict`)**: Appends a `VisitorRecord` to `history`, applies role/verdict deltas, checks immediate termination rules, and either sets an ending or advances to the next visitor.

### Verdict Outcome Matrix

| Visitor Role | `ADMIT` | `DISMISS` | `GUARDS` |
| --- | --- | --- | --- |
| `ASSASSIN` | Immediate `ASSASSINATED` | `threat + 1` | `assassinsCaught + 1` |
| `DISGUISED_ASSASSIN` | Immediate `ASSASSINATED` | `threat + 1` | `assassinsCaught + 1` |
| `INNOCENT` | Safe | `unrest + 1` | `unrest + 1` |
| `INNOCENT_LIAR` | Safe | Safe | `unrest + 1` |

### 5-Ending Precedence Matrix

| Priority | Trigger | Ending | `masterInquisitor` |
| --- | --- | --- | --- |
| 1 | `ADMIT` on `ASSASSIN` or `DISGUISED_ASSASSIN` | `ASSASSINATED` (immediate) | `false` |
| 2 | `unrest >= 2` | `OVERTHROWN` (immediate) | `false` |
| 3 | Final visitor resolved & `threat >= 2` | `DAWN_AMBUSH` | `false` |
| 4 | Final visitor resolved & `threat === 0 && unrest === 0` | `IRON_DAWN` | `contradictionsMatchedCount === totalContradictions` |
| 5 | Final visitor resolved & remaining states (`unrest < 2`, `threat === 1` or `unrest === 1`) | `FRAGILE_DAWN` | `contradictionsMatchedCount === totalContradictions` |

`totalContradictions = night.visitors.filter(v => v.correctCrossCheckId !== null).length` (`3` on Night 1).

## 4. Inspection Zone Math, Arch-Mask Framing & Lantern Pipeline

### Normalized Zones (`radius: 0.13`, `holdMs: 450`)
Coordinates `(x, y)` map into `ARCH_RECT` (`x: 82, y: 72, width: 376, height: 426`):
- Screen zone center: `screenX = ARCH_RECT.x + zone.x * ARCH_RECT.width`, `screenY = ARCH_RECT.y + zone.y * ARCH_RECT.height`.
- Hit radius check uses normalized distance within `ARCH_RECT` against `zone.radius` (`0.13`) so hit comfort stays uniform across pointer resolutions.
- Hold timer advances only while the active lantern center remains inside the zone radius and `LedgerOverlayScene` is closed; releasing or exiting resets progress cleanly.

| Profile | `eyes` | `neck` | `hands` | `sleeve_trim` |
| --- | --- | --- | --- | --- |
| Default (Leyla, Dilruba, Mihrimah) | `(0.50, 0.25)` | `(0.50, 0.48)` | `(0.50, 0.76)` | `(0.24, 0.60)` |
| Safiye | `(0.50, 0.24)` | `(0.55, 0.51)` | `(0.48, 0.76)` | `(0.22, 0.58)` |

### Safiye Arch-Mask Transform
All portraits clip inside an Ottoman pointed-arch `GeometryMask` matching `ARCH_RECT`.
- Default framing: `origin(0.50, 0.25)` and `scaleMultiplier: 1.0` (tuned per portrait if needed to fill `ARCH_RECT` seamlessly).
- Safiye framing: `origin(0.40, 0.22)` and `baseScale * 1.08` so any lower-right artifact remains outside the pointed-arch mask while face and right wrist remain cleanly centered.
- Missing texture files (including `safiye.png` if absent) fall back cleanly to procedural chiaroscuro engraving portraits—zero broken texture icons.

### `RenderTexture` Lantern Pipeline (`Light2D` Strictly Banned)
1. Draw an `80%` opacity dark night veil onto a `RenderTexture` sized to `ARCH_RECT` (`376x426`) each frame (or when lantern position changes).
2. Stamp-erase a soft radial brush `Image` (`setOrigin(0.5)`) at the clamped lantern center via `rt.erase()`.
3. Overlay a warm amber flame glow (`#E3A43B`) using `Phaser.BlendModes.ADD` synchronized with subtle organic flicker.
4. Spawn drifting gold dust motes with Phaser 3.90 `this.add.particles(x, y, key, config)` (no deprecated `createEmitter`).
5. **Touch offset**: on touch pointers (`pointer.pointerType === 'touch'` or active touch input), place the lantern at `(pointer.x, pointer.y - 70)`, clamped inside `ARCH_RECT`, so the player's thumb never hides physical clues.
6. **Modal lock**: when `LedgerOverlayScene` is open, freeze lantern coordinates and pause/reset active inspection hold timers.

## 5. Capacitor Android & Portrait Lock Plan

- `capacitor.config.ts`: `appId: 'com.sultansledger.game'`, `appName: "The Sultan's Ledger"`, `webDir: 'dist'`, `android.backgroundColor: '#0D0A0B'`, `server.androidScheme: 'https'`.
- `npm run cap:sync` runs `tsc --noEmit && vite build && npx cap sync android`.
- After `npx cap add android`, enforce in `android/app/src/main/AndroidManifest.xml`:
  - `android:screenOrientation="portrait"` on `MainActivity`.
  - Match window/navigation bar background to `#0D0A0B` for seamless OLED letterboxing on `9:19.5` and `9:20` screens.
  - Enable hardware-accelerated WebView (`android:hardwareAccelerated="true"`) and immersive edge-to-edge layout honoring `viewport-fit=cover`.
- Pin `"phaser": "3.90.0"` exact in `package.json`; keep all runtime assets bundled locally under `dist/` (`base: './'`, `assetsInlineLimit: 0`) so Android WebView loads offline with zero external runtime dependencies beyond optional Google Fonts CSS fallback to local serif stacks.
