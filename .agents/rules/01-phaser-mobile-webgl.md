---
trigger: model_decision
description: Phaser 3 sahne, kandil ışığı, font, portre kırpma veya Android mobil dokunmatik düzenlerken uygula
---

# Phaser 3.90.0 Mobile WebGL Rules

## Canvas & Aspect Ratio
- Logical resolution: `540x960` portrait with `Phaser.Scale.FIT` and `autoCenter: Phaser.Scale.CENTER_BOTH`.
- Must fit cleanly with zero scroll, zero overflow, and zero `...` text clipping across Android aspect ratios `9:16`, `9:19.5`, and `9:20`.
- Canvas/body CSS must enforce `overflow: hidden; touch-action: none; user-select: none;`. Background matches `#0D0A0B`.

## Font Race Protection & Sharp Text
- Inside `BootScene`, **await `document.fonts.ready`** (plus explicit `Cinzel` and `EB Garamond` loads with a safe timeout fallback) before starting `TitleScene` or any text-bearing scene.
- Every `Phaser.GameObjects.Text` must specify `resolution: Math.min(window.devicePixelRatio || 1, 2)` via a shared factory (`createGameText` in `src/game/Theme.ts`).

## Lantern Lighting (`Light2D` Strictly Forbidden)
- **NEVER** use Phaser's `Light2D` pipeline or normal maps.
- Layer an `80%` dark `RenderTexture` night veil over the portrait arch, erase a soft radial brush `Image` stamp (`setOrigin(0.5)`) via `rt.erase()`, overlay a `Phaser.BlendModes.ADD` warm amber flame glow (`#E3A43B`), and drift gold dust motes using Phaser 3.90 `this.add.particles(x, y, key, config)` (never deprecated `createEmitter`).
- On **touch input**, offset the lantern center **70 px above** the finger (`pointer.y - 70`), clamped to the arch bounds, so the player's thumb never hides clues.
- Freeze/lock lantern movement and inspection hold timers while `LedgerOverlayScene` is open.

## Zero HTML Popups (Diegetic Only)
- `LedgerOverlayScene` (Chamber Ledger & Spy Report), Ending dawn report, language switches, and wax seals must all be rendered **inside Phaser 3** on aged parchment/walnut textures—never HTML modals, overlays, or CSS buttons.

## Safiye Arch Mask Framing & Normalized Zones
- Clip all visitor portraits inside an Ottoman pointed-arch `GeometryMask`.
- `safiye.png` uses `setOrigin(0.40, 0.22)` and `baseScale * 1.22` so any lower-right mark stays outside the mask while face and right wrist stay fully visible.
- Inspection zones use normalized coordinates `0.0–1.0`, touch radius `0.13`, and `0.45s` hold duration:
  - Default (Leyla, Dilruba, Mihrimah): `eyes (0.50, 0.25)`, `neck (0.50, 0.48)`, `hands (0.50, 0.76)`, `sleeve_trim (0.24, 0.60)`.
  - Safiye: `eyes (0.52, 0.28)`, `neck (0.55, 0.55)`, `hands (0.45, 0.85)`, `sleeve_trim (0.21, 0.66)`.
- All 4 zones on all 4 visitors remain active and report strictly neutral, spoiler-free observations.
