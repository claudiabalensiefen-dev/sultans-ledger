# Session State — The Sultan's Ledger

## Active Status
- **Current Phase:** **8-Step Night 1 Visual & Rule Overhaul Complete** — Verified (`npm test` 29/29, `npm run build` 0 errors, Playwright `540×960` TR/EN checks) and pushed to GitHub `origin/night1` (triggers CI APK build; Cloud Run not yet redeployed).
- **Project Root:** `/home/antigravity/sultans-ledger`
- **Last Updated:** 2026-12-30

## 8-Step Night 1 Visual & Rule Overhaul (Completed & Pushed)
1. **Clues (`İPUÇLARI`):** Edited/aligned physical clues & hotspots on all 4 portraits (`leyla.png`, `dilruba.png`, `mihrimah.png`, `safiye.png`).
2. **Lighting (`IŞIK`):** Lowered darkness veil from `80%` to `45%` (`VEIL_ALPHA = 0.45` in `src/game/LanternSystem.ts`).
3. **Chamber (`MEKÂN`):** Replaced procedural wall/window/desk/parchment with baked CC0 PBR textures (`public/assets/textures/{chamber_bg,walnut_desk,parchment_bg}.png`); credited in `CREDITS.md`.
4. **Palette (`RENK`):** Applied `#0E0B10`, `#1F5F6B`, `#6E1E2A`, `#C9A45C` (clickable controls only), `#EFE3C8` across all scenes and `chamber_bg.png`.
5. **UI & Fonts (`ARAYÜZ`):** Ornate borders (`ui_border_ornate`) restricted to Dialogue Box (`ChamberScene`), Ledger (`LedgerOverlayScene`), and Dawn Report (`EndingScene`) outer frames; all `64/64` font sizes `>= 18px`; embedded local SIL OFL `Cormorant Garamond` & `EB Garamond` `.woff2` files in `public/assets/fonts/` (zero Google Fonts CDN).
6. **Reaction (`TEPKİ`):** Added 4 non-gold physical wax imprint textures (`wax_imprint_{admit,dismiss,guards,breach}`) in `ProceduralArt.ts`; moved opaque verdict card (`508×156`) into `ACTION_BAND` so face and dialogue remain uncovered; added seal thump (+ delayed dagger on assassination), camera shake, desk recoil ripple, and `displayedVisitorIndex` header sync.
7. **Rule (`KURAL`):** Added `MIN_ZONES_FOR_VERDICT = 2` and `canApplyVerdict()` in pure `src/engine/LedgerEngine.ts`; seals stay dimmed/non-gold and reject taps until 2 distinct zones are inspected per visitor; unit tests updated (`29/29`).
8. **Turkish & Layout Fixes (`HATA`):** Added `toLocaleUpper` (`tr-TR`) in `src/data/locales.ts`, removed all `.toUpperCase()` calls (`DİLRUBA`, `MİHRİMAH`, `SAFİYE`), and cleared `ŞAFAK RAPORU` and `HAS ODA ARŞİVİ` away from the top-left corner ornament.

## In-App GitHub Auto-Update System (Live in APK `v1.0.4`)
- **Service & Tests:** `src/game/UpdateService.ts` + `src/game/__tests__/updateService.test.ts` (4 tests passing; 27/27 total tests passing). Checks `https://api.github.com/repos/claudiabalensiefen-dev/sultans-ledger/releases/tags/latest-apk` on launch, on foreground resume (60s throttle), and on manual tap; parses `build_sha` and `build_number`.
- **Icons (`twbs/icons`, MIT):** `public/assets/icons/cloud-arrow-down.svg` & `arrow-clockwise.svg` (logged in [`CREDITS.md`](../CREDITS.md)).
- **UI Placement:** Diegetic top-left pill on `TitleScene` (`v1.4 · GÜNCEL` / pulsing ruby `GÜNCELLE`) and compact pulsing header badge in `ChamberScene` (shown ONLY when `status === 'available'`). Tapping launches direct `.apk` download via Capacitor `Bridge.launchIntent` (`ACTION_VIEW`) on Android.
- **Persistent Signing & Version:** GitHub secret `ANDROID_DEBUG_KEYSTORE_B64` restored on every CI run; `android/app/build.gradle` sets `versionCode = ANDROID_VERSION_CODE` (`github.run_number`) and `versionName = "1.0.${ciVersionCode}"`.

## All 4 Realistic Visitor Portraits + TitleScene Fix (Live in APK `v1.0.4`)
- **New Distinct Portraits (`768×1024`, zero watermarks, zero cloned faces/rooms/wardrobes):**
  - `public/assets/portraits/leyla.png` (`1.1 MB`): sharp-boned Circassian attendant, bare grey stone vaulted corridor, charcoal wool cloak (`ferace`) & ribbon, concealed steel dagger pommel glint inside viewer's-left cuff.
  - `public/assets/portraits/dilruba.png` (`1.1 MB`): rounder-featured Anatolian sherbet bearer, timber-beamed pantry w/ copper ewers & clay jars, ochre woven cotton tunic & white collar, left-cheek mole, hammered brass tray w/ pomegranate sherbet & tally seal.
  - `public/assets/portraits/mihrimah.png` (`1.1 MB`): pale anxious Bursa scribe/poet, carved cedarwood archive study w/ leather folios & scrolls, midnight-indigo wool coat & cream linen scarf, wet glistening garden mud on viewer's-left cuff, ink-stained fingers.
  - `public/assets/portraits/safiye.png` (`988 KB`, untouched): burgundy jacket, blue Iznik tile wall, oud, bottom-right mark 100% masked out (`origin(0.40, 0.22)` × `1.22`).
- **Code Updates:** `BootScene.ts` (loads/validates all 4 portraits dynamically), `ProceduralArt.ts` (`skipPortraitFallbacks`), `TitleScene.ts` (`trText` & `sep` depth `3`, hit zones depth `4`).
- **Verification:** `npm test` (27/27 passing), `npm run build` (0 errors), `npm run cap:sync` (0 errors), Playwright visual verification confirmed all 4 portraits, normal + mocked `GÜNCELLE` badges (`TitleScene` & `ChamberScene`), `GUARDS` hold ring, and `EndingScene`.

## Open-Source Asset Rules & Integration (Pushed & Built in APK)
- **Rules & Attribution:** [`ASSET_RULES.md`](../ASSET_RULES.md), appended to [`AGENTS.md`](../AGENTS.md) (including extra MIT / Apache 2.0 / SIL OFL repos), and [`CREDITS.md`](../CREDITS.md) (`Icons made by Lorc (game-icons.net)`, `Icons made by Delapouite (game-icons.net)` — CC BY 3.0; Kenney `Fantasy UI Borders (1.0)` — CC0 1.0; `twbs/icons` — MIT).
- **Downloaded Assets (`public/assets/`):**
  - `public/assets/icons/` (12 `game-icons` SVGs + 2 `twbs/icons` MIT SVGs).
  - `public/assets/ui/` (6 Kenney CC0 PNGs from verified mirror `StanleySweet/kenney-fantasy-ui-ds` with official `License.txt`, since `kenney.nl` is blocked on build VM): `panel-border-000.png`, `panel-border-003.png`, `panel-border-029.png`, `panel-border-030.png`, `divider-000.png`, `divider-004.png`.
  - `public/assets/textures/.gitkeep` and `public/assets/audio/.gitkeep` ready for future pulls.
- **Integrated Scenes & Helpers:** `BootScene.ts`, `Theme.ts` (`addUiFrame`, `addSymmetricDivider`), `ProceduralArt.ts` (`skipSealEmblems`), `TitleScene.ts`, `ChamberScene.ts`, `LedgerOverlayScene.ts`, `EndingScene.ts`.

## GitHub & Android APK Release
- **Repository:** `https://github.com/claudiabalensiefen-dev/sultans-ledger` (default branch: `night1`, latest commit: `a04ee94`)
- **APK Workflow:** `.github/workflows/build-apk.yml` (Node 22, Java 21, preinstalled Android SDK 36, run `52721162362` passed in `1m38s`, `build_number=4`)
- **Release Page:** `https://github.com/claudiabalensiefen-dev/sultans-ledger/releases/tag/latest-apk`
- **Direct APK Download:** `https://github.com/claudiabalensiefen-dev/sultans-ledger/releases/download/latest-apk/the-sultans-ledger-night1.apk` (`8.4 MB` / `8842370` bytes, updated `2026-12-30T09:29:19Z`)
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
