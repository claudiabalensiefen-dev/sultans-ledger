import Phaser from 'phaser';
import { LedgerEngine } from '../engine/LedgerEngine';
import { NIGHT_1 } from '../data/nights/night1';
import {
  AMBER_HEX,
  BODY_FONT,
  BRASS_HEX,
  DISPLAY_FONT,
  GAME_HEIGHT,
  GAME_WIDTH,
  PALETTE,
  SHADOW_HEX,
  createGameText,
} from '../game/Theme';
import { generateProceduralTextures } from '../game/ProceduralArt';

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
    document.fonts.load('600 24px "Cinzel"'),
    document.fonts.load('400 18px "EB Garamond"'),
    document.fonts.load('italic 400 18px "EB Garamond"'),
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
  private safiyeLoaded = false;

  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    this.cameras.main.setBackgroundColor(SHADOW_HEX);

    const cx = GAME_WIDTH * 0.5;
    const cy = GAME_HEIGHT * 0.5;

    // Engraved dark-gold sigil loader drawn entirely inside Phaser
    const sigil = this.add.graphics();
    sigil.lineStyle(1.4, BRASS_HEX, 0.55);
    sigil.strokeCircle(cx, cy - 36, 26);
    sigil.lineStyle(1, AMBER_HEX, 0.35);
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
    frame.lineStyle(1, BRASS_HEX, 0.45);
    frame.strokeRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4);

    const fill = this.add.graphics();
    const updateProgress = (value: number) => {
      fill.clear();
      fill.fillStyle(AMBER_HEX, 0.88);
      fill.fillRect(barX, barY, Math.max(4, barWidth * value), barHeight);
    };
    updateProgress(0.18);

    createGameText(this, cx, cy + 52, "THE SULTAN'S LEDGER", {
      fontFamily: DISPLAY_FONT,
      fontSize: '13px',
      color: PALETTE.PARCHMENT,
      letterSpacing: 3,
    })
      .setOrigin(0.5)
      .setAlpha(0.75);

    createGameText(this, cx, cy + 74, 'Preparing the inner chamber...', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '13px',
      color: PALETTE.PARCHMENT_EDGE,
    })
      .setOrigin(0.5)
      .setAlpha(0.65);

    this.safiyeLoaded = false;
    this.load.on('progress', updateProgress);
    this.load.on('loaderror', (fileObj: Phaser.Loader.File) => {
      if (fileObj.key === 'portrait_safiye') {
        this.safiyeLoaded = false;
      }
    });
    this.load.on('filecomplete-image-portrait_safiye', () => {
      this.safiyeLoaded = true;
    });

    // Optional external portrait; missing file silently falls back to procedural engraving.
    this.load.image('portrait_safiye', 'assets/portraits/safiye.png');
  }

  create(): void {
    void this.finishBoot();
  }

  private async finishBoot(): Promise<void> {
    if (!this.registry.has('engine')) {
      this.registry.set('engine', new LedgerEngine(NIGHT_1, 'en'));
    }

    const hasValidSafiye = this.safiyeLoaded && isLoadedPortraitValid(this, 'portrait_safiye');
    if (!hasValidSafiye && this.textures.exists('portrait_safiye')) {
      this.textures.remove('portrait_safiye');
    }

    generateProceduralTextures(this, { skipSafiyeFallback: hasValidSafiye });

    await waitForFontsWithTimeout();

    if (!this.sys.isActive()) {
      return;
    }

    this.scene.start('TitleScene');
  }
}
