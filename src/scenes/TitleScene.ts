import Phaser from 'phaser';
import { LedgerEngine } from '../engine/LedgerEngine';
import type { Language } from '../engine/types';
import { t } from '../data/locales';
import { NIGHT_1 } from '../data/nights/night1';
import { soundEngine } from '../audio/SoundEngine';
import {
  ARCH_RECT,
  BODY_FONT,
  DISPLAY_FONT,
  GAME_HEIGHT,
  GAME_WIDTH,
  GOLD_HEX,
  PALETTE,
  PARCHMENT_HEX,
  RUBY_HEX,
  SHADOW_HEX,
  SURFACE_HEX,
  TEAL_HEX,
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
  private updateFrame!: Phaser.GameObjects.Graphics;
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
    this.cameras.main.fadeIn(360, 14, 11, 16);

    // Atmospheric stone chamber background
    this.add
      .image(0, 0, 'chamber_bg')
      .setOrigin(0, 0)
      .setTint(0x96929e);

    // Arch-masked ambient cini glow & drifting ivory dust (zero passive gold)
    this.archMask = createArchMask(this, ARCH_RECT);

    const archGlowX = ARCH_RECT.x + ARCH_RECT.width * 0.5;
    const archGlowY = ARCH_RECT.y + ARCH_RECT.height * 0.44;
    this.lanternGlow = this.add
      .image(archGlowX, archGlowY, 'lantern_glow')
      .setScale(1.75)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(TEAL_HEX)
      .setAlpha(0.28)
      .setMask(this.archMask);

    // Ornamental crescent tughra silhouette glowing softly behind darkness (cini + ivory)
    const emblem = this.add.graphics().setMask(this.archMask);
    emblem.lineStyle(1.4, TEAL_HEX, 0.38);
    emblem.strokeCircle(archGlowX, archGlowY - 12, 76);
    emblem.lineStyle(1, TEAL_HEX, 0.24);
    emblem.strokeCircle(archGlowX, archGlowY - 12, 92);
    emblem.fillStyle(PARCHMENT_HEX, 0.16);
    emblem.fillCircle(archGlowX, archGlowY - 12, 22);
    emblem.fillStyle(SHADOW_HEX, 0.96);
    emblem.fillCircle(archGlowX + 8, archGlowY - 14, 18);

    this.dustEmitter = this.add
      .particles(archGlowX, archGlowY + 24, 'gold_dust', {
        x: { min: -140, max: 140 },
        y: { min: -120, max: 140 },
        speedX: { min: -8, max: 8 },
        speedY: { min: -24, max: -8 },
        scale: { start: 0.72, end: 0.08 },
        alpha: { start: 0.36, end: 0 },
        tint: PARCHMENT_HEX,
        lifespan: { min: 1900, max: 3400 },
        frequency: 180,
        quantity: 1,
        blendMode: Phaser.BlendModes.ADD,
      })
      .setMask(this.archMask);

    // Slow rain streaks inside twin flanking Ottoman kafes windows
    this.rainGraphics = this.add.graphics();
    this.initRainDrops();

    // Subtle engraved carved title veil below arch
    const veil = this.add.graphics();
    veil.fillStyle(SHADOW_HEX, 0.48);
    veil.fillRect(0, 504, GAME_WIDTH, 286);

    // Clean cini hairlines framing epigraph + bordo wax seal ornament (no ornate frames)
    const hairlines = this.add.graphics().setDepth(2);
    hairlines.lineStyle(1.2, TEAL_HEX, 0.78);
    hairlines.lineBetween(96, 524, 254, 524);
    hairlines.lineBetween(286, 524, 444, 524);
    hairlines.lineStyle(1.2, TEAL_HEX, 0.65);
    hairlines.lineBetween(126, 622, 414, 622);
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
        .setTint(RUBY_HEX)
        .setAlpha(0.95)
        .setDepth(3);
    }

    // Clean EN | TR clickable pill at top-right (x: 432..524, y: 14..48, 92x34)
    this.langPillBg = this.add.graphics().setDepth(1);
    this.enText = createGameText(this, 456, 31, 'EN', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.GOLD,
    })
      .setOrigin(0.5)
      .setDepth(3);
    this.trText = createGameText(this, 500, 31, 'TR', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.TEXT_MUTED,
    })
      .setOrigin(0.5)
      .setDepth(3);
    createGameText(this, 478, 30, '|', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.GOLD,
    })
      .setOrigin(0.5)
      .setAlpha(0.55)
      .setDepth(3);

    this.add
      .zone(456, 31, 44, 36)
      .setInteractive({ useHandCursor: true })
      .setDepth(4)
      .on('pointerdown', () => this.switchLanguage('en'));

    this.add
      .zone(500, 31, 44, 36)
      .setInteractive({ useHandCursor: true })
      .setDepth(4)
      .on('pointerdown', () => this.switchLanguage('tr'));

    // Clean top-left GitHub APK update pill (x: 16..204, y: 14..48, 188x34)
    this.updateBg = this.add.graphics().setDepth(1);
    this.updateFrame = this.add.graphics().setDepth(2);
    this.updateIcon = this.textures.exists('icon_update_check')
      ? this.add.image(32, 31, 'icon_update_check').setDisplaySize(14, 14).setTint(GOLD_HEX).setDepth(3)
      : null;
    this.updateText = createGameText(this, this.updateIcon ? 118 : 110, 31, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
      letterSpacing: 0.3,
    })
      .setOrigin(0.5)
      .setDepth(3);
    this.updateDot = this.add.graphics().setDepth(4);
    this.add
      .zone(110, 31, 188, 36)
      .setInteractive({ useHandCursor: true })
      .setDepth(4)
      .on('pointerdown', () => this.handleUpdateTap());

    // Main title & subtitle centered inside the shadowed Ottoman arch
    this.titleText = createGameText(this, GAME_WIDTH * 0.5, 282, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '38px',
      color: PALETTE.PARCHMENT,
      align: 'center',
      wordWrap: { width: 336 },
      lineSpacing: 8,
      shadow: {
        offsetX: 0,
        offsetY: 3,
        color: '#000000',
        blur: 10,
        fill: true,
      },
    }).setOrigin(0.5);

    this.subtitleText = createGameText(this, GAME_WIDTH * 0.5, 394, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
      align: 'center',
      letterSpacing: 1.2,
    })
      .setOrigin(0.5)
      .setAlpha(0.78);

    this.epigraphText = createGameText(this, GAME_WIDTH * 0.5, 574, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '20px',
      color: PALETTE.PARCHMENT,
      align: 'center',
      wordWrap: { width: 432 },
      lineSpacing: 4,
    })
      .setOrigin(0.5)
      .setAlpha(0.88);

    // Carved walnut desk strip across bottom band
    this.add.image(0, GAME_HEIGHT - 172, 'walnut_desk').setOrigin(0, 0);

    // Grand embossed bordo-and-gold wax seal CTA (clickable)
    this.sealHalo = this.add
      .image(GAME_WIDTH * 0.5, 760, 'lantern_glow')
      .setScale(0.95)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(GOLD_HEX)
      .setAlpha(0.28);

    this.sealContainer = this.add.container(GAME_WIDTH * 0.5, 760);
    const sealImg = this.add.image(0, 0, 'seal_begin');
    this.beginLabel = createGameText(this, 0, 96, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '22px',
      color: PALETTE.GOLD,
      letterSpacing: 3,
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

      this.cameras.main.fadeOut(280, 14, 11, 16);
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
    this.lanternGlow.setAlpha(0.26 + flicker);
    this.lanternGlow.setScale(1.72 + flicker * 1.4);

    // Rain streaks drifting slowly inside the twin flanking Ottoman kafes windows
    const dtSec = Math.min(delta, 50) / 1000;
    this.rainGraphics.clear();
    for (const drop of this.rainDrops) {
      drop.y += drop.speed * dtSec;
      if (drop.y > 310) {
        drop.y = 156;
      }
      this.rainGraphics.lineStyle(1, 0x9ab0c0, drop.alpha);
      this.rainGraphics.lineBetween(drop.x, drop.y, drop.x - 2, Math.min(314, drop.y + drop.len));
    }
  }

  private initRainDrops(): void {
    const slits = [
      { minX: 18, maxX: 48 },
      { minX: 492, maxX: 522 },
    ];
    this.rainDrops = [];
    for (const slit of slits) {
      for (let i = 0; i < 11; i++) {
        const frac = (i * 0.37) % 1;
        this.rainDrops.push({
          x: slit.minX + frac * (slit.maxX - slit.minX),
          y: 156 + ((i * 53) % 146),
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
      this.updateBg.fillRoundedRect(16, 14, 188, 34, 3);
      this.updateFrame.clear();
      this.updateFrame.lineStyle(1.4, GOLD_HEX, 0.95);
      this.updateFrame.strokeRoundedRect(16, 14, 188, 34, 3);
      if (this.updateIcon) {
        const dlKey = this.textures.exists('icon_update_download')
          ? 'icon_update_download'
          : 'icon_update_check';
        this.updateIcon.setTexture(dlKey).setTint(GOLD_HEX).setAlpha(1);
      }
      this.updateText
        .setText(t(lang, this.updateDownloadingFlash ? 'ui.update_downloading' : 'ui.update_available'))
        .setColor(PALETTE.PARCHMENT);

      this.updateDot.fillStyle(GOLD_HEX, 1);
      this.updateDot.fillCircle(197, 20, 4.5);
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

    this.updateBg.fillStyle(SURFACE_HEX, 0.88);
    this.updateBg.fillRoundedRect(16, 14, 188, 34, 3);
    this.updateFrame.clear();
    this.updateFrame.lineStyle(1.2, GOLD_HEX, 0.78);
    this.updateFrame.strokeRoundedRect(16, 14, 188, 34, 3);
    if (this.updateIcon) {
      const checkKey = this.textures.exists('icon_update_check')
        ? 'icon_update_check'
        : 'icon_update_download';
      this.updateIcon.setTexture(checkKey).setTint(GOLD_HEX).setAlpha(0.88);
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

    this.updateText.setText(label).setColor(PALETTE.PARCHMENT);
  }

  private refreshLocale(): void {
    const lang = this.engine.getState().language;
    this.titleText.setText(t(lang, 'app.title'));
    this.subtitleText.setText(t(lang, 'app.subtitle'));
    this.epigraphText.setText(t(lang, 'app.epigraph'));
    this.beginLabel.setText(t(lang, 'ui.begin'));

    this.langPillBg.clear();
    this.langPillBg.fillStyle(SURFACE_HEX, 0.94);
    this.langPillBg.fillRoundedRect(432, 14, 92, 34, 3);
    this.langPillBg.lineStyle(1.2, GOLD_HEX, 0.88);
    this.langPillBg.strokeRoundedRect(432, 14, 92, 34, 3);

    if (lang === 'en') {
      this.enText.setColor(PALETTE.GOLD);
      this.trText.setColor(PALETTE.TEXT_MUTED);
    } else {
      this.enText.setColor(PALETTE.TEXT_MUTED);
      this.trText.setColor(PALETTE.GOLD);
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
