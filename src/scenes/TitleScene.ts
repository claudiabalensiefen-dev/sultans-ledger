import Phaser from 'phaser';
import { LedgerEngine } from '../engine/LedgerEngine';
import type { Language } from '../engine/types';
import { t } from '../data/locales';
import { NIGHT_1 } from '../data/nights/night1';
import { soundEngine } from '../audio/SoundEngine';
import {
  AMBER_HEX,
  ARCH_RECT,
  BODY_FONT,
  BRASS_HEX,
  DISPLAY_FONT,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAHOGANY_HEX,
  PALETTE,
  RUBY_HEX,
  SHADOW_HEX,
  addSymmetricDivider,
  addUiFrame,
  createArchMask,
  createGameText,
} from '../game/Theme';
import { updateService, type UpdateSnapshot } from '../game/UpdateService';

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
  alpha: number;
}

export class TitleScene extends Phaser.Scene {
  private engine!: LedgerEngine;
  private titleText!: Phaser.GameObjects.Text;
  private subtitleText!: Phaser.GameObjects.Text;
  private epigraphText!: Phaser.GameObjects.Text;
  private beginLabel!: Phaser.GameObjects.Text;
  private enText!: Phaser.GameObjects.Text;
  private trText!: Phaser.GameObjects.Text;
  private langPillBg!: Phaser.GameObjects.Graphics;
  private updateBg!: Phaser.GameObjects.Graphics;
  private updateFrame!: Phaser.GameObjects.NineSlice | Phaser.GameObjects.Graphics;
  private updateIcon: Phaser.GameObjects.Image | null = null;
  private updateText!: Phaser.GameObjects.Text;
  private updateDot!: Phaser.GameObjects.Graphics;
  private updatePulseTween: Phaser.Tweens.Tween | null = null;
  private updateDownloadingFlash = false;
  private unsubscribeUpdate: (() => void) | null = null;
  private lanternGlow!: Phaser.GameObjects.Image;
  private sealContainer!: Phaser.GameObjects.Container;
  private sealHalo!: Phaser.GameObjects.Image;
  private rainGraphics!: Phaser.GameObjects.Graphics;
  private dustEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private archMask!: Phaser.Display.Masks.GeometryMask;
  private rainDrops: RainDrop[] = [];
  private transitioning = false;

  constructor() {
    super({ key: 'TitleScene' });
  }

  create(): void {
    const existing = this.registry.get('engine') as LedgerEngine | undefined;
    this.engine = existing ?? new LedgerEngine(NIGHT_1, 'en');
    this.registry.set('engine', this.engine);
    this.transitioning = false;

    this.cameras.main.setBackgroundColor(SHADOW_HEX);
    this.cameras.main.fadeIn(360, 13, 10, 11);

    // Atmospheric stone chamber background
    this.add
      .image(0, 0, 'chamber_bg')
      .setOrigin(0, 0)
      .setTint(0x9a8d82);

    // Arch-masked ambient lantern glow & drifting gold dust
    this.archMask = createArchMask(this, ARCH_RECT);

    const archGlowX = ARCH_RECT.x + ARCH_RECT.width * 0.5;
    const archGlowY = ARCH_RECT.y + ARCH_RECT.height * 0.44;
    this.lanternGlow = this.add
      .image(archGlowX, archGlowY, 'lantern_glow')
      .setScale(1.75)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.36)
      .setMask(this.archMask);

    // Ornamental crescent tughra silhouette glowing softly behind darkness
    const emblem = this.add.graphics().setMask(this.archMask);
    emblem.lineStyle(1.4, AMBER_HEX, 0.24);
    emblem.strokeCircle(archGlowX, archGlowY - 12, 76);
    emblem.lineStyle(1, BRASS_HEX, 0.16);
    emblem.strokeCircle(archGlowX, archGlowY - 12, 92);
    emblem.fillStyle(AMBER_HEX, 0.16);
    emblem.fillCircle(archGlowX, archGlowY - 12, 22);
    emblem.fillStyle(SHADOW_HEX, 0.94);
    emblem.fillCircle(archGlowX + 8, archGlowY - 14, 18);

    this.dustEmitter = this.add
      .particles(archGlowX, archGlowY + 24, 'gold_dust', {
        x: { min: -140, max: 140 },
        y: { min: -120, max: 140 },
        speedX: { min: -8, max: 8 },
        speedY: { min: -24, max: -8 },
        scale: { start: 0.72, end: 0.08 },
        alpha: { start: 0.65, end: 0 },
        lifespan: { min: 1900, max: 3400 },
        frequency: 180,
        quantity: 1,
        blendMode: Phaser.BlendModes.ADD,
      })
      .setMask(this.archMask);

    // Slow rain streaks inside twin flanking Ottoman lancet slits
    this.rainGraphics = this.add.graphics();
    this.initRainDrops();

    // Subtle engraved carved title veil below arch
    const veil = this.add.graphics();
    veil.fillStyle(SHADOW_HEX, 0.48);
    veil.fillRect(0, 504, GAME_WIDTH, 286);

    // Kenney CC0 ornate brass dividers framing epigraph + gilt wax seal emblem
    addSymmetricDivider(this, GAME_WIDTH * 0.5, 524, 348, 'ui_divider_ornate', BRASS_HEX, 0.68, 2, 14);
    addSymmetricDivider(this, GAME_WIDTH * 0.5, 622, 288, 'ui_divider_filigree', BRASS_HEX, 0.6, 2, 10);
    if (this.textures.exists('icon_wax_seal')) {
      this.add
        .image(GAME_WIDTH * 0.5 + 1, 525, 'icon_wax_seal')
        .setDisplaySize(20, 20)
        .setTint(SHADOW_HEX)
        .setAlpha(0.7)
        .setDepth(2);
      this.add
        .image(GAME_WIDTH * 0.5, 524, 'icon_wax_seal')
        .setDisplaySize(18, 18)
        .setTint(AMBER_HEX)
        .setAlpha(0.92)
        .setDepth(3);
    }

    // Compact diegetic EN | TR brass-trimmed pill at top-right
    this.langPillBg = this.add.graphics().setDepth(1);
    addUiFrame(this, GAME_WIDTH - 58, 30, 76, 28, 'ui_border_compact', 10, BRASS_HEX, 0.85, 2);
    this.enText = createGameText(this, GAME_WIDTH - 76, 30, 'EN', {
      fontFamily: DISPLAY_FONT,
      fontSize: '12px',
      color: PALETTE.AMBER,
    })
      .setOrigin(0.5)
      .setDepth(3);
    this.trText = createGameText(this, GAME_WIDTH - 40, 30, 'TR', {
      fontFamily: DISPLAY_FONT,
      fontSize: '12px',
      color: PALETTE.PARCHMENT_EDGE,
    })
      .setOrigin(0.5)
      .setDepth(3);
    const sep = createGameText(this, GAME_WIDTH - 58, 29, '|', {
      fontFamily: DISPLAY_FONT,
      fontSize: '11px',
      color: PALETTE.BRASS,
    })
      .setOrigin(0.5)
      .setAlpha(0.7)
      .setDepth(3);
    void sep;

    const enHit = this.add
      .zone(GAME_WIDTH - 76, 30, 36, 34)
      .setInteractive({ useHandCursor: true })
      .setDepth(4);
    enHit.on('pointerdown', () => this.switchLanguage('en'));

    // Diegetic top-left GitHub APK update pill (x: 20..162, y: 16..44)
    this.updateBg = this.add.graphics().setDepth(1);
    this.updateFrame = addUiFrame(this, 91, 30, 142, 28, 'ui_border_compact', 10, BRASS_HEX, 0.72, 2);
    this.updateIcon = this.textures.exists('icon_update_check')
      ? this.add.image(36, 30, 'icon_update_check').setDisplaySize(14, 14).setTint(BRASS_HEX).setDepth(3)
      : null;
    this.updateText = createGameText(this, this.updateIcon ? 98 : 91, 30, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '10px',
      color: PALETTE.PARCHMENT_EDGE,
      letterSpacing: 0.7,
    })
      .setOrigin(0.5)
      .setDepth(3);
    this.updateDot = this.add.graphics().setDepth(4);
    const updateHit = this.add
      .zone(91, 30, 142, 34)
      .setInteractive({ useHandCursor: true })
      .setDepth(4);
    updateHit.on('pointerdown', () => this.handleUpdateTap());

    const trHit = this.add
      .zone(GAME_WIDTH - 40, 30, 36, 34)
      .setInteractive({ useHandCursor: true })
      .setDepth(4);
    trHit.on('pointerdown', () => this.switchLanguage('tr'));

    // Main title & subtitle centered inside the shadowed Ottoman arch
    this.titleText = createGameText(this, GAME_WIDTH * 0.5, 290, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '33px',
      color: PALETTE.PARCHMENT,
      align: 'center',
      wordWrap: { width: 320 },
      lineSpacing: 8,
      shadow: {
        offsetX: 0,
        offsetY: 3,
        color: '#000000',
        blur: 10,
        fill: true,
      },
    }).setOrigin(0.5);

    this.subtitleText = createGameText(this, GAME_WIDTH * 0.5, 392, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '13px',
      color: PALETTE.AMBER,
      align: 'center',
      letterSpacing: 2,
    }).setOrigin(0.5);

    this.epigraphText = createGameText(this, GAME_WIDTH * 0.5, 574, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '17px',
      color: PALETTE.PARCHMENT,
      align: 'center',
      wordWrap: { width: 410 },
      lineSpacing: 5,
    })
      .setOrigin(0.5)
      .setAlpha(0.88);

    // Carved walnut desk strip across bottom band
    this.add.image(0, GAME_HEIGHT - 172, 'walnut_desk').setOrigin(0, 0);

    // Grand embossed ruby-and-gold wax seal CTA
    this.sealHalo = this.add
      .image(GAME_WIDTH * 0.5, 760, 'lantern_glow')
      .setScale(0.95)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.28);

    this.sealContainer = this.add.container(GAME_WIDTH * 0.5, 760);
    const sealImg = this.add.image(0, 0, 'seal_begin');
    this.beginLabel = createGameText(this, 0, 96, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.AMBER,
      letterSpacing: 4,
      shadow: {
        offsetX: 0,
        offsetY: 2,
        color: '#000000',
        blur: 6,
        fill: true,
      },
    }).setOrigin(0.5);
    this.sealContainer.add([sealImg, this.beginLabel]);

    const sealHit = this.add
      .circle(GAME_WIDTH * 0.5, 760, 74, 0x000000, 0)
      .setInteractive({ useHandCursor: true });

    sealHit.on('pointerover', () => {
      if (this.transitioning) return;
      this.tweens.add({
        targets: this.sealContainer,
        scale: 1.05,
        duration: 140,
        ease: 'Sine.easeOut',
      });
    });

    sealHit.on('pointerout', () => {
      if (this.transitioning) return;
      this.tweens.add({
        targets: this.sealContainer,
        scale: 1.0,
        duration: 140,
        ease: 'Sine.easeOut',
      });
    });

    sealHit.on('pointerdown', () => {
      if (this.transitioning) return;
      this.transitioning = true;
      soundEngine.unlock();
      soundEngine.startAmbience();
      soundEngine.playSealThump();

      this.tweens.add({
        targets: this.sealContainer,
        scale: 0.92,
        duration: 90,
        yoyo: true,
        ease: 'Quad.easeOut',
      });

      this.cameras.main.fadeOut(280, 13, 10, 11);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start('ChamberScene');
      });
    });

    this.tweens.add({
      targets: this.sealHalo,
      alpha: { from: 0.2, to: 0.38 },
      scale: { from: 0.9, to: 1.06 },
      duration: 2100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.events.once('shutdown', this.handleShutdown, this);
    this.refreshLocale();
    this.unsubscribeUpdate = updateService.subscribe((snap) => {
      if (!this.sys.isActive()) return;
      this.renderUpdatePill(snap);
    });
  }

  update(time: number, delta: number): void {
    const flicker =
      Math.sin(time * 0.0038) * 0.04 + Math.sin(time * 0.0091 + 0.8) * 0.025;
    this.lanternGlow.setAlpha(0.34 + flicker);
    this.lanternGlow.setScale(1.72 + flicker * 1.4);

    // Rain streaks drifting slowly inside the twin flanking lancet slits
    const dtSec = Math.min(delta, 50) / 1000;
    this.rainGraphics.clear();
    for (const drop of this.rainDrops) {
      drop.y += drop.speed * dtSec;
      if (drop.y > 350) {
        drop.y = 148;
      }
      this.rainGraphics.lineStyle(1, 0x9ab0c0, drop.alpha);
      this.rainGraphics.lineBetween(drop.x, drop.y, drop.x - 2, Math.min(354, drop.y + drop.len));
    }
  }

  private initRainDrops(): void {
    const slits = [
      { minX: 23, maxX: 50 },
      { minX: 489, maxX: 516 },
    ];
    this.rainDrops = [];
    for (const slit of slits) {
      for (let i = 0; i < 11; i++) {
        const frac = (i * 0.37) % 1;
        this.rainDrops.push({
          x: slit.minX + frac * (slit.maxX - slit.minX),
          y: 148 + ((i * 53) % 190),
          speed: 95 + (i % 4) * 28,
          len: 14 + (i % 3) * 8,
          alpha: 0.14 + (i % 3) * 0.08,
        });
      }
    }
  }

  private switchLanguage(lang: Language): void {
    soundEngine.unlock();
    soundEngine.playParchment();
    this.engine.setLanguage(lang);
    this.refreshLocale();
  }

  private handleUpdateTap(): void {
    soundEngine.unlock();
    const snap = updateService.getSnapshot();
    if (snap.status === 'available') {
      soundEngine.playSealThump();
      this.updateDownloadingFlash = true;
      this.renderUpdatePill(snap);
      updateService.openApkDownload();
      this.time.delayedCall(1500, () => {
        if (!this.sys.isActive()) return;
        this.updateDownloadingFlash = false;
        this.renderUpdatePill(updateService.getSnapshot());
      });
      return;
    }

    soundEngine.playParchment();
    void updateService.checkForUpdate(true);
  }

  private renderUpdatePill(snap: UpdateSnapshot): void {
    const lang = this.engine.getState().language;
    const isAvailable = snap.status === 'available';

    if (this.updatePulseTween) {
      this.updatePulseTween.stop();
      this.updatePulseTween = null;
      this.updateDot.setAlpha(1);
    }

    this.updateBg.clear();
    this.updateDot.clear();

    if (isAvailable) {
      this.updateBg.fillStyle(RUBY_HEX, 0.95);
      this.updateBg.fillRoundedRect(20, 16, 142, 28, 3);
      if (this.updateFrame instanceof Phaser.GameObjects.NineSlice) {
        this.updateFrame.setTint(0xf5d78e).setAlpha(0.95);
      } else {
        this.updateFrame.clear();
        this.updateFrame.lineStyle(1.4, 0xf5d78e, 0.95);
        this.updateFrame.strokeRoundedRect(20, 16, 142, 28, 3);
      }
      if (this.updateIcon) {
        const dlKey = this.textures.exists('icon_update_download')
          ? 'icon_update_download'
          : 'icon_update_check';
        this.updateIcon.setTexture(dlKey).setTint(0xf5d78e).setAlpha(1);
      }
      this.updateText
        .setText(t(lang, this.updateDownloadingFlash ? 'ui.update_downloading' : 'ui.update_available'))
        .setColor('#F5D78E');

      this.updateDot.fillStyle(AMBER_HEX, 1);
      this.updateDot.fillCircle(156, 20, 4.5);
      this.updatePulseTween = this.tweens.add({
        targets: this.updateDot,
        alpha: { from: 0.35, to: 1 },
        duration: 620,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      return;
    }

    this.updateBg.fillStyle(MAHOGANY_HEX, 0.86);
    this.updateBg.fillRoundedRect(20, 16, 142, 28, 3);
    if (this.updateFrame instanceof Phaser.GameObjects.NineSlice) {
      this.updateFrame.setTint(BRASS_HEX).setAlpha(0.72);
    } else {
      this.updateFrame.clear();
      this.updateFrame.lineStyle(1, BRASS_HEX, 0.72);
      this.updateFrame.strokeRoundedRect(20, 16, 142, 28, 3);
    }
    if (this.updateIcon) {
      const checkKey = this.textures.exists('icon_update_check')
        ? 'icon_update_check'
        : 'icon_update_download';
      this.updateIcon.setTexture(checkKey).setTint(BRASS_HEX).setAlpha(0.88);
    }

    const verPrefix = snap.localBuildNumber > 0 ? `v1.${snap.localBuildNumber} · ` : '';
    const statusKey =
      snap.status === 'checking'
        ? 'ui.update_checking'
        : snap.status === 'offline'
          ? 'ui.update_offline'
          : 'ui.update_current';
    const label =
      snap.status === 'checking' || snap.status === 'offline'
        ? t(lang, statusKey)
        : `${verPrefix}${t(lang, statusKey)}`;

    this.updateText.setText(label).setColor(PALETTE.PARCHMENT_EDGE);
  }

  private refreshLocale(): void {
    const lang = this.engine.getState().language;
    this.titleText.setText(t(lang, 'app.title'));
    this.subtitleText.setText(t(lang, 'app.subtitle'));
    this.epigraphText.setText(t(lang, 'app.epigraph'));
    this.beginLabel.setText(t(lang, 'ui.begin'));

    this.langPillBg.clear();
    this.langPillBg.fillStyle(MAHOGANY_HEX, 0.92);
    this.langPillBg.fillRoundedRect(GAME_WIDTH - 96, 16, 76, 28, 3);

    if (lang === 'en') {
      this.enText.setColor(PALETTE.AMBER);
      this.trText.setColor(PALETTE.PARCHMENT_EDGE);
    } else {
      this.enText.setColor(PALETTE.PARCHMENT_EDGE);
      this.trText.setColor(PALETTE.AMBER);
    }

    this.renderUpdatePill(updateService.getSnapshot());
  }

  private handleShutdown(): void {
    if (this.unsubscribeUpdate) {
      this.unsubscribeUpdate();
      this.unsubscribeUpdate = null;
    }
    if (this.updatePulseTween) {
      this.updatePulseTween.stop();
      this.updatePulseTween = null;
    }
    this.tweens.killAll();
    this.dustEmitter.destroy();
    const maskGfx = this.archMask.geometryMask;
    this.archMask.destroy();
    if (maskGfx) {
      maskGfx.destroy();
    }
  }
}
