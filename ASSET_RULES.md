# THE SULTAN'S LEDGER — Permanent Open-Source Asset Rules

These rules apply whenever this project needs images, icons, UI frames, textures, or sound effects, or whenever a new asset request arrives.

## 1. Source & Download Rules (No Bot Blocks, No Guessing)
- **NEVER** use bot-protected sites such as `itch.io`.
- Always check the approved open-source repositories and direct API endpoints below before doing any open-ended search.
- **GitHub repositories:** Clone with `git clone --depth 1 <repo_url> /tmp/github_assets`, copy only the required files into `public/assets/<type>/`, and delete `/tmp/github_assets` immediately afterward.
- **Kenney.nl pages:** `kenney.nl` URLs are HTML pages — never save the HTML directly. Extract the `.zip` download link from the page, fetch it with `curl -L`, extract to a temporary directory under `/tmp/`, copy only the required files into `public/assets/<type>/`, and delete the temporary directory. *(Fallback when `kenney.nl` is unreachable from a restricted network: use only a verified, unmodified CC0 GitHub mirror containing Kenney's official `License.txt`, and report the fallback transparently.)*
- **Poly Haven API:** Always pass a custom `User-Agent` header (e.g., `-H "User-Agent: DarkMedievalGameAgent/1.0"`).

## 2. Approved Open-Source Addresses
| Type | Source URL | License | Fetch Method |
| :--- | :--- | :--- | :--- |
| Icons (wax seal, dagger, ledger, eye, medieval symbols) | `https://github.com/game-icons/icons` | CC BY 3.0 (some CC0) | `git clone --depth 1` -> copy needed SVGs -> strip opaque black backdrop `<path d="M0 0h512v512H0z"/>` for WebGL tinting |
| Medieval / Fantasy UI Borders (9-slice frames & dividers) | `https://kenney.nl/assets/fantasy-ui-borders` | CC0 1.0 | Extract `.zip` link & `curl -L` (or verified unmodified CC0 GitHub mirror w/ `License.txt`) |
| RPG UI Pack (buttons, bars, panels) | `https://kenney.nl/assets/ui-pack-rpg-expansion` | CC0 1.0 | Extract `.zip` link & `curl -L` (or verified unmodified CC0 GitHub mirror w/ `License.txt`) |
| RPG Audio (doors, metal, paper, clicks) | `https://kenney.nl/assets/rpg-audio` | CC0 1.0 | Extract `.zip` link & `curl -L` (or verified unmodified CC0 GitHub mirror w/ `License.txt`) |
| Stone walls, aged wood, leather textures | `https://api.polyhaven.com/assets?t=textures` | CC0 1.0 | Keyless REST API with `-H "User-Agent: DarkMedievalGameAgent/1.0"` |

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

## 3. Directory Layout (Vite + Capacitor Root Mapping)
Vite serves `public/` at the application web root (`assets/...` resolves to `public/assets/...` in both dev, `dist/`, and Capacitor Android builds):
- `public/assets/ui/` — UI frames, 9-slice borders, dividers
- `public/assets/icons/` — Transparent white tintable SVG icons
- `public/assets/fonts/` — Local self-hosted `.ttf` / `.otf` fonts (zero external CDN)
- `public/assets/textures/` — Seamless stone, wood, leather, and parchment textures
- `public/assets/audio/` — Audio effects and ambience clips
- `public/assets/portraits/` — Character portraits (`safiye.png`, etc.)

## 4. License Control & Automatic Attribution
- Accept **CC0**, **CC-BY**, **MIT**, **Apache 2.0**, or **SIL OFL** assets only. **NEVER** accept **GPL**, **LGPL**, **AGPL**, **CC-BY-SA**, **NC (Non-Commercial)**, or unclear-license files.
- Automatically record every CC-BY asset and every file taken from the extra GitHub repositories above (with repo name and license: `MIT` / `Apache 2.0` / `SIL OFL`) in `/CREDITS.md`.
- For every icon copied from `game-icons/icons`, record its subfolder author in `CREDITS.md` using the exact format:
  - `Icons made by {author} (game-icons.net)`

## 5. Palette & Gameplay Integrity
- Tint white SVGs and borders strictly to the dark 17th-century Ottoman palette:
  - Shadow `#0D0A0B`, Mahogany `#241614`, Aged Gold / Amber `#E3A43B`, Brass `#A97E3B`, Ruby / Burgundy `#7A181F`, Poison Green `#2E5E4E`, Parchment `#D6C29C`, Stone Grey `#2A201D`, Faded Ink `#4A3828`.
- Never alter `src/engine/` rules, Safiye portrait framing, lantern mechanics, or spoiler-free observation texts when integrating visual or audio assets.
