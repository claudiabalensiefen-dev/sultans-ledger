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

## Permanent Open-Source Asset Rules
See [`ASSET_RULES.md`](ASSET_RULES.md) for full details. Whenever visual, icon, UI border, texture, or audio assets are needed:
- **No bot-protected sites:** Never use `itch.io` or guess random URLs.
- **Approved sources (Commercial-safe only: `CC0`, `CC-BY`, `MIT`, `Apache 2.0`, `SIL OFL` — ZERO `GPL`, `LGPL`, `AGPL`, `CC-BY-SA`, or `NC` / Non-Commercial):**
  - Icons (`CC BY 3.0` / some `CC0`): `https://github.com/game-icons/icons` — fetch via `git clone --depth 1` into `/tmp/github_assets`, copy only needed SVGs (strip black canvas `<path d="M0 0h512v512H0z"/>` backdrop), then delete `/tmp/github_assets`.
  - Medieval / Fantasy UI Borders (`CC0`): `https://kenney.nl/assets/fantasy-ui-borders`
  - RPG UI Expansion (`CC0`): `https://kenney.nl/assets/ui-pack-rpg-expansion`
  - RPG Audio (`CC0`): `https://kenney.nl/assets/rpg-audio`
    *(Kenney URLs are HTML pages: extract the `.zip` link and fetch via `curl -L` -> unzip -> copy needed files -> delete temp dir. If `kenney.nl` is unreachable from a restricted network, use only a verified unmodified CC0 GitHub mirror carrying Kenney's official `License.txt`, and note it explicitly.)*
  - Stone, aged wood & leather textures (`CC0`, keyless API): `https://api.polyhaven.com/assets?t=textures` — always pass `-H "User-Agent: DarkMedievalGameAgent/1.0"`.

### EK GITHUB DEPOLARI (Ticari Kullanıma Tam Açık — MIT / Apache 2.0 / SIL OFL)
- **Duotone ve Arayüz İkonları (`MIT`):** `https://github.com/phosphor-icons/core` (SVG dosyaları `assets/` altındadır)
- **Geniş İkon Arşivi (`Apache 2.0`):** `https://github.com/Templarian/MaterialDesign` (SVG dosyaları `svg/` altındadır)
- **Çizgili/Dolgulu Arayüz İkonları (`Apache 2.0`):** `https://github.com/remix-design/RemixIcon` (SVG dosyaları `icons/` altındadır)
- **Sistem ve Buton İkonları (`MIT`):** `https://github.com/twbs/icons` (SVG dosyaları `icons/` altındadır)
- **Başlık Fontu — Cormorant Garamond (`SIL OFL`):** `https://github.com/CatharsisFonts/Cormorant`
- **Diyalog & Defter Fontu — EB Garamond Güncel (`SIL OFL`):** `https://github.com/octaviopardo/EBGaramond12`

### EKLEME VE İNDİRME KURALLARI
- Bu depoları **asla** komple `git clone` ile indirme.
- Tekil dosya çekmeden önce linki ezbere tahmin edip 404 alma; gerekirse repo dosya ağacını kontrol edip kesin yolu doğrula, ardından sadece gereken tekil `.svg`, `.ttf` veya `.otf` dosyasını `https://raw.githubusercontent.com/...` üzerinden `curl -L` ile yerel `public/assets/` klasörüne (`public/assets/icons/` veya `public/assets/fonts/`) indir.
- İndirilen fontların Türkçe karakterleri (`Ğ, ğ, Ş, ş, İ, ı, Ç, ç, Ö, ö, Ü, ü`) sorunsuz desteklediğini doğrula ve **dış CDN linki kullanma**.
- Bu depolardan herhangi bir dosya projeye eklendiğinde repo adını ve lisansını (`MIT` / `Apache 2.0` / `SIL OFL`) otomatik olarak `CREDITS.md` dosyasına ekle.

- **Folders:** Store under `public/assets/ui/`, `public/assets/icons/`, `public/assets/fonts/`, `public/assets/textures/`, `public/assets/audio/` (served at runtime as `assets/...` by Vite & Capacitor).
- **Credits:** Automatically log every CC-BY asset and every file added from the extra GitHub repositories (with repo name and license: `MIT` / `Apache 2.0` / `SIL OFL`) in `CREDITS.md`. For `game-icons/icons`, write the exact subfolder author format: `"Icons made by {author} (game-icons.net)"`.
- **Integration:** Tint assets to the dark Ottoman palette (`#0D0A0B`, `#241614`, `#E3A43B`, `#A97E3B`, `#7A181F`, `#2E5E4E`, `#D6C29C`, `#4A3828`) without altering game logic.

