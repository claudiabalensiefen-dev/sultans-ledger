# THE SULTAN'S LEDGER — Root Constitution

This repository houses **The Sultan's Ledger (Sultanın Defteri)**, a commercial-grade 17th-century dark Ottoman psychological interrogation game built on **Phaser 3.90.0 (WebGL) + TypeScript + Vite + Capacitor (Android)**.

## Red Line (Non-Negotiable)
- **NOT a website, HTML form, or dashboard.** Zero HTML/CSS modals, zero Tailwind form boxes, zero vertical scrolling, zero clipped `...` text, zero browser-app chrome. Every screen—including `LedgerOverlayScene`—renders inside the `540x960` Phaser 3.90.0 WebGL `<canvas>`.

## Master Orchestrator Protocol
- The primary thread is the **Master Orchestrator**; do not create nested orchestrators.
- First task `engine-architect` to write `plans/night1-design.md`, then delegate disjoint work across the 4 specialists: `engine-architect`, `diegetic-art-director`, `narrative-audio-craft`, and read-only `reality-checker`.
- Never allow two write-enabled agents to edit the same file concurrently.

## Playable-First & Token Discipline
- Ship a compiling, tested, playable Night 1 vertical slice instead of bloated docs.
- Keep rules, skills, and briefs sharp and minimal. Load detailed specs from disk only when needed.

## Subagent Return Contract
Every subagent writes long artifacts directly to disk and returns to the Master Orchestrator **only**:
1. Exact file paths written or modified.
2. At most 5 concise bullets summarizing key decisions.
3. `BLOCKED / CONCERNS` (if any, else `None`).

## Persistent Session Memory
- At the end of each phase, update `production/session-state.md` with completed deliverables, active phase, verification evidence, and next steps so a fresh session resumes with zero context loss.

## Phaser-Core Architectural Separation
- All game rules, counters (`unrest`, `threat`, `assassinsCaught`), interrogation limits, contradiction map, exploit guards, and 5-ending math live under `src/engine/` as **pure TypeScript with ZERO `phaser` imports**.
- `src/data/` holds localized strings and modular night definitions (`night1.ts`, ready for `night2.ts`–`night7.ts`).
- `src/scenes/` and `src/game/` handle rendering, input, tweening, lantern masks, and sound dispatch only.

## Version & Cleanliness Lock
- Pin `"phaser": "3.90.0"` exactly (no `^` or `~`).
- Forbidden: `// TODO`, stub/fake buttons, empty `catch {}` blocks, broken images, `Light2D` pipeline, and live AI image API calls at runtime.
- Missing portrait files (such as `public/assets/portraits/safiye.png`) must degrade cleanly to a procedural chiaroscuro engraving portrait—never a broken texture icon.
