import Phaser from 'phaser';
import { LedgerEngine } from '../engine/LedgerEngine';
import { NIGHT_1 } from '../data/nights/night1';
import {
  BODY_FONT,
  DISPLAY_FONT,
  GAME_HEIGHT,
  GAME_WIDTH,
  PALETTE,
  PARCHMENT_HEX,
  SHADOW_HEX,
  TEAL_HEX,
  createGameText,
} from '../game/Theme';
import { generateProceduralTextures } from '../game/ProceduralArt';
import { updateService } from '../game/UpdateService';

const FONT_TIMEOUT_MS = 2500;

function isLoadedPortraitValid(scene: Phaser.Scene, key: string): boolean {
  if (!scene.textures.exists(key)) {
    return false;
  }
  const tex = scene.textures.get(key);
  if (!tex || tex.key === '__MISSING') {
    return false;
  }
  const source = tex.getSourceImage() as { width?: number; height?: number } | null;
  if (!source) {
    return false;
  }
  const w = source.width ?? 0;
  const h = source.height ?? 0;
  return w > 16 && h > 16;
}

async function waitForFontsWithTimeout(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) {
    return;
  }

  let timeoutId: number | undefined;
  const timeoutPromise = new Promise<void>((resolve) => {
    timeoutId = window.setTimeout(resolve, FONT_TIMEOUT_MS);
  });

  const fontLoads = Promise.allSettled([
    document.fonts.load('400 24px "Cormorant Garamond"'),
    document.fonts.load('700 24px "Cormorant Garamond"'),
    document.fonts.load('400 18px "EB Garamond"'),
    document.fonts.load('italic 400 18px "EB Garamond"'),
    document.fonts.load('700 18px "EB Garamond"'),
    document.fonts.ready,
  ]).then(() => undefined);

  try {
    await Promise.race([fontLoads, timeoutPromise]);
  } catch (error) {
    console.warn('[BootScene] Font readiness check fell back to system serif.', error);
  } finally {
    if (timeoutId !== undefined) {
      window.clearTimeout(timeoutId);
    }
  }
}

export class BootScene extends Phaser.Scene {
  private loadedPortraits = new Set<string>();

  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    this.cameras.main.setBackgroundColor(SHADOW_HEX);

    const cx = GAME_WIDTH * 0.5;
    const cy = GAME_HEIGHT * 0.5;

    // Engraved cini-and-ivory sigil loader drawn entirely inside Phaser (zero passive gold)
    const sigil = this.add.graphics();
    sigil.lineStyle(1.4, TEAL_HEX, 0.78);
    sigil.strokeCircle(cx, cy - 36, 26);
    sigil.lineStyle(1, PARCHMENT_HEX, 0.45);
    sigil.strokeRect(cx - 17, cy - 53, 34, 34);
    sigil.beginPath();
    sigil.moveTo(cx, cy - 58);
    sigil.lineTo(cx + 22, cy - 36);
    sigil.lineTo(cx, cy - 14);
    sigil.lineTo(cx - 22, cy - 36);
    sigil.closePath();
    sigil.strokePath();

    const barWidth = 180;
    const barHeight = 4;
    const barX = cx - barWidth * 0.5;
    const barY = cy + 28;

    const frame = this.add.graphics();
    frame.lineStyle(1, TEAL_HEX, 0.65);
    frame.strokeRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4);

    const fill = this.add.graphics();
    const updateProgress = (value: number) => {
      fill.clear();
      fill.fillStyle(TEAL_HEX, 0.95);
      fill.fillRect(barX, barY, Math.max(4, barWidth * value), barHeight);
    };
    updateProgress(0.18);

    createGameText(this, cx, cy + 56, "THE SULTAN'S LEDGER", {
      fontFamily: DISPLAY_FONT,
      fontSize: '20px',
      color: PALETTE.PARCHMENT,
      letterSpacing: 2,
    })
      .setOrigin(0.5)
      .setAlpha(0.84);

    createGameText(this, cx, cy + 84, 'Preparing the inner chamber...', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '18px',
      color: PALETTE.TEXT_MUTED,
    })
      .setOrigin(0.5)
      .setAlpha(0.76);

    this.loadedPortraits.clear();
    const portraitKeys = new Set(NIGHT_1.visitors.map((v) => v.portraitKey));

    this.load.on('progress', updateProgress);
    this.load.on('loaderror', (fileObj: Phaser.Loader.File) => {
      if (portraitKeys.has(fileObj.key)) {
        this.loadedPortraits.delete(fileObj.key);
      }
    });

    // Optional external portraits; any missing file silently falls back to procedural engraving.
    for (const visitor of NIGHT_1.visitors) {
      this.load.on(`filecomplete-image-${visitor.portraitKey}`, () => {
        this.loadedPortraits.add(visitor.portraitKey);
      });
      this.load.image(visitor.portraitKey, visitor.portraitUrl);
    }

    // CC0 chamber (Iznik tile + muqarnas arch + kafes windows), walnut desk, and aged parchment
    this.load.image('chamber_bg', 'assets/textures/chamber_bg.png');
    this.load.image('walnut_desk', 'assets/textures/walnut_desk.png');
    this.load.image('parchment_bg', 'assets/textures/parchment_bg.png');

    // CC0 Kenney ornate border reserved strictly for Dialogue Box & Ledger folios
    this.load.image('ui_border_ornate', 'assets/ui/panel-border-003.png');
    this.load.image('ui_divider_filigree', 'assets/ui/divider-004.png');

    // CC BY 3.0 game-icons.net transparent white SVGs (tinted to Ottoman palette at runtime)
    const iconSize = { width: 128, height: 128 };
    this.load.svg('icon_wax_seal', 'assets/icons/wax-seal.svg', iconSize);
    this.load.svg('icon_seal_admit', 'assets/icons/skeleton-key.svg', iconSize);
    this.load.svg('icon_seal_dismiss', 'assets/icons/palm.svg', iconSize);
    this.load.svg('icon_seal_guards', 'assets/icons/crossed-sabres.svg', iconSize);
    this.load.svg('icon_quill_ink', 'assets/icons/quill-ink.svg', iconSize);
    this.load.svg('icon_dagger', 'assets/icons/plain-dagger.svg', iconSize);
    this.load.svg('icon_ledger', 'assets/icons/secret-book.svg', iconSize);
    this.load.svg('icon_spy_report', 'assets/icons/scroll-quill.svg', iconSize);
    this.load.svg('icon_lantern', 'assets/icons/old-lantern.svg', iconSize);
    this.load.svg('icon_eye', 'assets/icons/all-seeing-eye.svg', iconSize);
    this.load.svg('icon_sound_on', 'assets/icons/sound-on.svg', iconSize);
    this.load.svg('icon_sound_off', 'assets/icons/sound-off.svg', iconSize);
    this.load.svg('icon_update_download', 'assets/icons/cloud-arrow-down.svg', iconSize);
    this.load.svg('icon_update_check', 'assets/icons/arrow-clockwise.svg', iconSize);
  }

  create(): void {
    void this.finishBoot();
  }

  private async finishBoot(): Promise<void> {
    if (!this.registry.has('engine')) {
      this.registry.set('engine', new LedgerEngine(NIGHT_1, 'en'));
    }

    const skipPortraitFallbacks: Partial<
      Record<'portrait_leyla' | 'portrait_dilruba' | 'portrait_mihrimah' | 'portrait_safiye', boolean>
    > = {};

    for (const key of [
      'portrait_leyla',
      'portrait_dilruba',
      'portrait_mihrimah',
      'portrait_safiye',
    ] as const) {
      const hasValid = this.loadedPortraits.has(key) && isLoadedPortraitValid(this, key);
      if (!hasValid && this.textures.exists(key)) {
        this.textures.remove(key);
      }
      skipPortraitFallbacks[key] = hasValid;
    }

    const hasSealIcons =
      this.textures.exists('icon_seal_admit') &&
      this.textures.exists('icon_seal_dismiss') &&
      this.textures.exists('icon_seal_guards');

    generateProceduralTextures(this, {
      skipSafiyeFallback: skipPortraitFallbacks.portrait_safiye,
      skipPortraitFallbacks,
      skipSealEmblems: hasSealIcons,
    });

    await waitForFontsWithTimeout();

    void updateService.checkForUpdate();

    if (!this.sys.isActive()) {
      return;
    }

    this.scene.start('TitleScene');
  }
}
