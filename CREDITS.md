# Asset Credits — The Sultan's Ledger

Only **CC0**, **CC BY**, **MIT**, and **SIL OFL** open-source assets are used in this project (zero Non-Commercial assets).

## Icons — CC BY 3.0 (`https://github.com/game-icons/icons`)
License: Creative Commons Attribution 3.0 Unported (`https://creativecommons.org/licenses/by/3.0/`)  
Modification note: Opaque black `512×512` background path (`<path d="M0 0h512v512H0z"/>`) removed for transparent WebGL tinting in Phaser.

- **Icons made by Lorc (game-icons.net)**
  - `public/assets/icons/wax-seal.svg` (from `lorc/wax-seal.svg`)
  - `public/assets/icons/skeleton-key.svg` (from `lorc/skeleton-key.svg`)
  - `public/assets/icons/palm.svg` (from `lorc/palm.svg`)
  - `public/assets/icons/crossed-sabres.svg` (from `lorc/crossed-sabres.svg`)
  - `public/assets/icons/quill-ink.svg` (from `lorc/quill-ink.svg`)
  - `public/assets/icons/plain-dagger.svg` (from `lorc/plain-dagger.svg`)
- **Icons made by Delapouite (game-icons.net)**
  - `public/assets/icons/secret-book.svg` (from `delapouite/secret-book.svg`)
  - `public/assets/icons/scroll-quill.svg` (from `delapouite/scroll-quill.svg`)
  - `public/assets/icons/old-lantern.svg` (from `delapouite/old-lantern.svg`)
  - `public/assets/icons/all-seeing-eye.svg` (from `delapouite/all-seeing-eye.svg`)
  - `public/assets/icons/sound-on.svg` (from `delapouite/sound-on.svg`)
  - `public/assets/icons/sound-off.svg` (from `delapouite/sound-off.svg`)

## UI Borders & Dividers — CC0 1.0
- **Fantasy UI Borders (1.0)** by **Kenney** (`https://kenney.nl/assets/fantasy-ui-borders`)
  - License: Creative Commons Zero v1.0 Universal (`http://creativecommons.org/publicdomain/zero/1.0/`)
  - Source note: Retrieved unmodified with official `License.txt` via GitHub mirror `StanleySweet/kenney-fantasy-ui-ds` because `kenney.nl` was unreachable from the build VM network allowlist.
  - Files:
    - `public/assets/ui/panel-border-003.png`
    - `public/assets/ui/panel-border-029.png`
    - `public/assets/ui/panel-border-000.png`
    - `public/assets/ui/panel-border-030.png`
    - `public/assets/ui/divider-000.png`
    - `public/assets/ui/divider-004.png`

## Extra Open-Source Icons — MIT
- **Bootstrap Icons (`twbs/icons`)** (`https://github.com/twbs/icons`)
  - License: MIT License (`https://opensource.org/licenses/MIT`)
  - Modification note: Replaced `fill="currentColor"` with `fill="#fff"` for WebGL tinting in Phaser.
  - Files:
    - `public/assets/icons/cloud-arrow-down.svg` (from `icons/cloud-arrow-down.svg`)
    - `public/assets/icons/arrow-clockwise.svg` (from `icons/arrow-clockwise.svg`)

## Chamber, Desk & Parchment Textures — CC0 1.0
Baked game-ready files: `public/assets/textures/chamber_bg.png`, `public/assets/textures/walnut_desk.png`, `public/assets/textures/parchment_bg.png`.  
License: Creative Commons Zero v1.0 Universal (`http://creativecommons.org/publicdomain/zero/1.0/`).  
Source note: `ambientcg.com`, `api.polyhaven.com`, and `collectionapi.metmuseum.org` (Met Open Access) were unreachable from the build VM network allowlist (DNS blocked). All ambientCG and Poly Haven CC0 1.0 maps below were retrieved verbatim via the CC0-1.0 GitHub mirror organization `https://github.com/zuujis-cc0`; Met Open Access textures could not be fetched directly from this environment.

### ambientCG (`CC0 1.0`)
- **`Tiles103`** (`https://ambientcg.com/view?id=Tiles103`) — İznik çinisi floral/octagonal glazed ceramic tile (`Color`, `NormalGL`, `Roughness`), color-graded to dark candlelit Topkapı teal (`#1F5F6B`).
- **`GlazedTerracotta002`** (`https://ambientcg.com/view?id=GlazedTerracotta002`) — Hand-glazed ceramic surface sheen/depth (`Color`, `NormalGL`).
- **`Fence003`** (`https://ambientcg.com/view?id=Fence003`) — Diamond **kafes** lattice aperture mask (`Opacity`, `NormalGL`), dilated and masked with Poly Haven dark walnut inside both rectangular chamber windows.
- **`Paper005`** (`https://ambientcg.com/view?id=Paper005`) — Crinkled antique parchment base (`Color`, `NormalGL`, `Displacement`).
- **`Paper006`** (`https://ambientcg.com/view?id=Paper006`) — Warm aged laid paper tone blended with `Paper005`.

### Poly Haven (`CC0 1.0`)
- **`black_walnut_veneer_02`** (`https://polyhaven.com/a/black_walnut_veneer_02`) — Walnut desk lip/edge, horizontal rails, dado sill, window frames, and kafes lattice slats (`diff`, `nor_gl`, `ao`).
- **`dark_paneled_wood`** (`https://polyhaven.com/a/dark_paneled_wood`) — Carved walnut front desk apron panels behind the three wax seals (`diff`, `nor_gl`, `ao`).
- **`marble_01`** (`https://polyhaven.com/a/marble_01`) — Sculpted **mukarnas** arch surround & pilasters (`diff`, `nor_gl`, `ao`).
- **`stone_block_wall`** (`https://polyhaven.com/a/stone_block_wall`) — Upper lintel, lower chamber masonry, and carved stone tooth blended into the arch (`diff`, `nor_gl`, `ao`).

## Embedded Fonts — SIL Open Font License 1.1 (SIL OFL)
All fonts are self-hosted locally in `public/assets/fonts/` (zero external CDN links). Individual `.woff2` files were fetched via the GitHub API without full repository cloning.

- **Cormorant Garamond (`CatharsisFonts/Cormorant`)** (`https://github.com/CatharsisFonts/Cormorant`) — License: SIL OFL 1.1
  - `public/assets/fonts/CormorantGaramond-SemiBold.woff2` (from `fonts/webfonts/CormorantGaramond-SemiBold.woff2`)
  - `public/assets/fonts/CormorantGaramond-Bold.woff2` (from `fonts/webfonts/CormorantGaramond-Bold.woff2`)
- **EB Garamond (`octaviopardo/EBGaramond12`)** (`https://github.com/octaviopardo/EBGaramond12`) — License: SIL OFL 1.1
  - `public/assets/fonts/EBGaramond-Regular.woff2` (from `fonts/webfonts/EBGaramond-Regular.woff2`)
  - `public/assets/fonts/EBGaramond-Italic.woff2` (from `fonts/webfonts/EBGaramond-Italic.woff2`)
  - `public/assets/fonts/EBGaramond-SemiBold.woff2` (from `fonts/webfonts/EBGaramond-SemiBold.woff2`)

