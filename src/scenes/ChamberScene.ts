import Phaser from 'phaser';
import { LedgerEngine, MAX_QUESTIONS_PER_VISITOR } from '../engine/LedgerEngine';
import type {
  InspectionZoneId,
  Language,
  Verdict,
  VisitorData,
} from '../engine/types';
import { t } from '../data/locales';
import { NIGHT_1 } from '../data/nights/night1';
import { soundEngine } from '../audio/SoundEngine';
import { LanternSystem } from '../game/LanternSystem';
import { updateService, type UpdateSnapshot } from '../game/UpdateService';
import {
  ACTION_BAND,
  ARCH_RECT,
  BODY_FONT,
  DIALOGUE_BAND,
  DISPLAY_FONT,
  GAME_HEIGHT,
  GAME_WIDTH,
  GOLD_HEX,
  PALETTE,
  PARCHMENT_EDGE_HEX,
  PARCHMENT_HEX,
  RUBY_HEX,
  SHADOW_HEX,
  SLATE_BORDER_HEX,
  SURFACE_HEX,
  TEAL_HEX,
  TEXT_MUTED_HEX,
  addSymmetricDivider,
  addUiFrame,
  computePortraitPlacement,
  createArchMask,
  createGameText,
} from '../game/Theme';

const SEAL_HOLD_MS = 350;
const SEAL_HIT_RADIUS = 56;
const SEAL_BASE_SCALE = 0.92;
const BREATH_PERIOD_MS = 3800;

interface QuestionRowUI {
  bg: Phaser.GameObjects.Graphics;
  frame: Phaser.GameObjects.Graphics;
  text: Phaser.GameObjects.Text;
  tag: Phaser.GameObjects.Text;
  hit: Phaser.GameObjects.Zone;
  y: number;
  h: number;
  questionId: string;
}

interface SealUI {
  verdict: Verdict;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Container;
  emblemImg: Phaser.GameObjects.Image | null;
  label: Phaser.GameObjects.Text;
  hit: Phaser.GameObjects.Arc;
}

export class ChamberScene extends Phaser.Scene {
  private engine!: LedgerEngine;
  private lantern!: LanternSystem;
  private archMask!: Phaser.Display.Masks.GeometryMask;

  // Header UI
  private nightBadgeText!: Phaser.GameObjects.Text;
  private visitorNameText!: Phaser.GameObjects.Text;
  private visitorTitleText!: Phaser.GameObjects.Text;
  private langPillBg!: Phaser.GameObjects.Graphics;
  private enText!: Phaser.GameObjects.Text;
  private trText!: Phaser.GameObjects.Text;
  private muteBg!: Phaser.GameObjects.Graphics;
  private muteFrame!: Phaser.GameObjects.Graphics;
  private muteIcon: Phaser.GameObjects.Image | null = null;
  private muteText!: Phaser.GameObjects.Text;
  private unrestLabel!: Phaser.GameObjects.Text;
  private threatLabel!: Phaser.GameObjects.Text;
  private caughtLabel!: Phaser.GameObjects.Text;
  private caughtValue!: Phaser.GameObjects.Text;
  private statusPipsGraphics!: Phaser.GameObjects.Graphics;
  private updateContainer!: Phaser.GameObjects.Container;
  private updateText!: Phaser.GameObjects.Text;
  private updateHit!: Phaser.GameObjects.Zone;
  private updatePulseTween: Phaser.Tweens.Tween | null = null;
  private updateDownloadingFlash = false;
  private unsubscribeUpdate: (() => void) | null = null;

  // Stage & portrait
  private portraitSprite: Phaser.GameObjects.Image | null = null;
  private portraitBaseY = 0;
  private portraitBaseScale = 1;
  private currentTensionZoom = 1;
  private lanternHintText!: Phaser.GameObjects.Text;
  private zoneBadgeGraphics!: Phaser.GameObjects.Graphics;
  private zoneCounterText!: Phaser.GameObjects.Text;
  private zoneFlashText!: Phaser.GameObjects.Text;

  // Dialogue band
  private speechText!: Phaser.GameObjects.Text;
  private cueText!: Phaser.GameObjects.Text;
  private latestObservationKey: string | null = null;

  // Action band
  private questionRows: QuestionRowUI[] = [];
  private qCounterText!: Phaser.GameObjects.Text;
  private qCounterBg!: Phaser.GameObjects.Graphics;
  private qCounterFrame!: Phaser.GameObjects.Graphics;
  private ledgerBookContainer!: Phaser.GameObjects.Container;
  private ledgerLabel!: Phaser.GameObjects.Text;
  private ledgerBadgeDot!: Phaser.GameObjects.Graphics;
  private confrontBg!: Phaser.GameObjects.Graphics;
  private confrontFrame!: Phaser.GameObjects.Graphics;
  private confrontIcon: Phaser.GameObjects.Image | null = null;
  private confrontText!: Phaser.GameObjects.Text;
  private confrontHit!: Phaser.GameObjects.Zone;

  // Desk & wax seals
  private holdHintText!: Phaser.GameObjects.Text;
  private seals: SealUI[] = [];
  private sealRingGraphics!: Phaser.GameObjects.Graphics;
  private activeHoldSeal: SealUI | null = null;
  private activeHoldPointerId: number | null = null;
  private sealHoldElapsedMs = 0;

  // Verdict stamp overlay
  private stampContainer!: Phaser.GameObjects.Container;
  private stampBg!: Phaser.GameObjects.Graphics;
  private stampFrame!: Phaser.GameObjects.Graphics;
  private stampWaxContainer!: Phaser.GameObjects.Container;
  private stampWaxImg!: Phaser.GameObjects.Image;
  private stampEmblemShadow!: Phaser.GameObjects.Image;
  private stampEmblem!: Phaser.GameObjects.Image;
  private stampImpactRing!: Phaser.GameObjects.Graphics;
  private deskStampFx!: Phaser.GameObjects.Graphics;
  private stampTitle!: Phaser.GameObjects.Text;
  private stampNote!: Phaser.GameObjects.Text;
  private crimsonFlash!: Phaser.GameObjects.Rectangle;

  // Modal & transition flags
  private ledgerOpen = false;
  private resolvingVerdict = false;
  private transitioningVisitor = false;
  private displayedVisitorIndex = 0;
  private sealsUnlocked = false;
  private ledgerPulseTween: Phaser.Tweens.Tween | null = null;

  constructor() {
    super({ key: 'ChamberScene' });
  }

  create(): void {
    const existing = this.registry.get('engine') as LedgerEngine | undefined;
    this.engine = existing ?? new LedgerEngine(NIGHT_1, 'en');
    this.registry.set('engine', this.engine);

    this.ledgerOpen = false;
    this.resolvingVerdict = false;
    this.transitioningVisitor = false;
    this.displayedVisitorIndex = 0;
    this.sealsUnlocked = false;
    this.activeHoldSeal = null;
    this.activeHoldPointerId = null;
    this.sealHoldElapsedMs = 0;
    this.latestObservationKey = null;

    this.cameras.main.setBackgroundColor(SHADOW_HEX);
    this.cameras.main.fadeIn(300, 14, 11, 16);

    // 1. Static chamber backdrop
    this.add.image(0, 0, 'chamber_bg').setOrigin(0, 0).setDepth(0);

    // 2. Shared Ottoman pointed-arch mask for portrait
    this.archMask = createArchMask(this, ARCH_RECT);

    // 3. Build header band (0..66)
    this.buildHeaderBand();

    // 4. Build side inspection badge & fleeting lantern hint
    this.buildStageChrome();

    // 5. Build dialogue & cue strip (503..623) — ONLY ornate frame in ChamberScene
    this.buildDialogueBand();

    // 6. Build interrogation, ledger book & confront bar (628..784)
    this.buildActionBand();

    // 7. Build carved walnut desk & 3 hold-to-stamp wax seals (788..960)
    this.buildDeskBand();

    // 8. Build verdict stamp overlay & crimson blade flash
    this.buildStampOverlay();

    // 9. Mount RenderTexture LanternSystem inside ARCH_RECT
    this.lantern = new LanternSystem(this, ARCH_RECT, {
      baseDepth: 10,
      onZoneRevealed: (zoneId) => this.handleZoneRevealed(zoneId),
    });

    // Global pointer up / move handlers for reliable hold-to-stamp release
    this.input.on('pointerup', this.handleGlobalPointerUp, this);
    this.input.on('pointerupoutside', this.handleGlobalPointerUp, this);
    this.input.on('pointermove', this.handleGlobalPointerMove, this);

    // Modal & language sync events from LedgerOverlayScene
    this.events.on('ledger-closed', this.handleLedgerClosed, this);
    this.events.on('language-changed', this.handleLanguageChanged, this);
    this.events.once('shutdown', this.handleShutdown, this);

    this.loadCurrentVisitor();
  }

  update(time: number, delta: number): void {
    const dt = Math.min(Math.max(delta, 0), 80);

    // 2.5D subtle breathing + tension zoom on portrait
    if (this.portraitSprite) {
      const tension = this.engine.getState().currentInteraction.tensionLevel;
      const targetZoom = 1 + tension * 0.01;
      const zoomLerp = 1 - Math.exp(-dt * 0.008);
      this.currentTensionZoom += (targetZoom - this.currentTensionZoom) * zoomLerp;

      const breath = Math.sin((time * Math.PI * 2) / BREATH_PERIOD_MS);
      const scale = this.portraitBaseScale * this.currentTensionZoom * (1 + breath * 0.0045);
      this.portraitSprite.setScale(scale);
      this.portraitSprite.setY(this.portraitBaseY + breath * 1.4);
    }

    // Lantern render pipeline
    this.lantern.update(time, dt);

    // Hold-to-stamp wax seal radial gold fire ring
    this.updateSealHold(dt);
  }

  private buildHeaderBand(): void {
    const gfx = this.add.graphics().setDepth(30);
    gfx.lineStyle(1, TEAL_HEX, 0.62);
    gfx.lineBetween(12, 65, 244, 65);
    gfx.lineBetween(296, 65, GAME_WIDTH - 12, 65);

    // Row 1 (y = 16): Name — Title + EN|TR + SES (all >= 18px)
    this.visitorNameText = createGameText(this, 14, 16, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '21px',
      color: PALETTE.PARCHMENT,
    })
      .setOrigin(0, 0.5)
      .setDepth(31);

    this.visitorTitleText = createGameText(this, 90, 17, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '18px',
      color: PALETTE.TEXT_MUTED,
    })
      .setOrigin(0, 0.5)
      .setDepth(31);

    // Clickable EN | TR pill (x: 348..428, y: 2..30, 80x28, clean hairline)
    this.langPillBg = this.add.graphics().setDepth(30);
    this.enText = createGameText(this, 369, 16, 'EN', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.GOLD,
    })
      .setOrigin(0.5)
      .setDepth(31);
    this.trText = createGameText(this, 407, 16, 'TR', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.TEXT_MUTED,
    })
      .setOrigin(0.5)
      .setDepth(31);
    createGameText(this, 388, 15, '|', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.GOLD,
    })
      .setOrigin(0.5)
      .setAlpha(0.55)
      .setDepth(31);

    this.add
      .zone(369, 16, 40, 30)
      .setInteractive({ useHandCursor: true })
      .setDepth(32)
      .on('pointerdown', () => this.switchLanguage('en'));

    this.add
      .zone(407, 16, 40, 30)
      .setInteractive({ useHandCursor: true })
      .setDepth(32)
      .on('pointerdown', () => this.switchLanguage('tr'));

    // Clickable mute toggle pill (x: 434..528, y: 2..30, 94x28, clean hairline)
    this.muteBg = this.add.graphics().setDepth(30);
    this.muteFrame = this.add.graphics().setDepth(30);
    this.muteIcon = this.textures.exists('icon_sound_on')
      ? this.add
          .image(447, 16, 'icon_sound_on')
          .setDisplaySize(13, 13)
          .setTint(GOLD_HEX)
          .setDepth(31)
      : null;
    this.muteText = createGameText(this, this.muteIcon ? 489 : 481, 16, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
    })
      .setOrigin(0.5)
      .setDepth(31);

    this.add
      .zone(481, 16, 94, 30)
      .setInteractive({ useHandCursor: true })
      .setDepth(32)
      .on('pointerdown', () => {
        if (this.ledgerOpen) return;
        soundEngine.unlock();
        soundEngine.toggleMute();
        this.refreshHeaderControls();
      });

    // Row 2 (y = 41): Night badge + Unrest + Threat + Caught (all >= 18px, dynamically positioned)
    this.nightBadgeText = createGameText(this, 14, 41, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
      letterSpacing: 0.4,
    })
      .setOrigin(0, 0.5)
      .setAlpha(0.74)
      .setDepth(31);

    this.unrestLabel = createGameText(this, 120, 41, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.TEXT_MUTED,
    })
      .setOrigin(0, 0.5)
      .setDepth(31);

    this.threatLabel = createGameText(this, 270, 41, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.TEXT_MUTED,
    })
      .setOrigin(0, 0.5)
      .setDepth(31);

    this.caughtLabel = createGameText(this, 490, 41, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.TEXT_MUTED,
    })
      .setOrigin(1, 0.5)
      .setDepth(31);

    this.caughtValue = createGameText(this, 526, 41, '0', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
    })
      .setOrigin(1, 0.5)
      .setDepth(31);

    this.statusPipsGraphics = this.add.graphics().setDepth(31);

    // Compact pulsing update badge (clickable, shown only when available; clean hairline)
    const badgeBg = this.add.graphics();
    badgeBg.fillStyle(RUBY_HEX, 0.96);
    badgeBg.fillRoundedRect(-49, -14, 98, 28, 3);
    badgeBg.lineStyle(1.2, GOLD_HEX, 0.95);
    badgeBg.strokeRoundedRect(-49, -14, 98, 28, 3);
    const parts: Phaser.GameObjects.GameObject[] = [badgeBg];
    if (this.textures.exists('icon_update_download')) {
      parts.push(
        this.add
          .image(-36, 0, 'icon_update_download')
          .setDisplaySize(13, 13)
          .setTint(GOLD_HEX),
      );
    }
    this.updateText = createGameText(
      this,
      this.textures.exists('icon_update_download') ? 8 : 0,
      0,
      '',
      {
        fontFamily: DISPLAY_FONT,
        fontStyle: 'bold',
        fontSize: '18px',
        color: PALETTE.PARCHMENT,
        letterSpacing: 0.2,
      },
    ).setOrigin(0.5);
    parts.push(this.updateText);

    this.updateContainer = this.add.container(294, 16, parts).setDepth(31).setVisible(false);
    this.updateHit = this.add
      .zone(294, 16, 98, 30)
      .setInteractive({ useHandCursor: true })
      .setDepth(32)
      .setVisible(false);
    this.updateHit.on('pointerdown', () => this.handleUpdateTap());

    this.unsubscribeUpdate = updateService.subscribe((snap) => {
      if (!this.sys.isActive()) return;
      this.refreshUpdateBadge(snap);
    });
  }

  private buildStageChrome(): void {
    // Fleeting lantern hint inside bottom edge of arch
    this.lanternHintText = createGameText(
      this,
      ARCH_RECT.x + ARCH_RECT.width * 0.5,
      480,
      '',
      {
        fontFamily: DISPLAY_FONT,
        fontSize: '18px',
        color: PALETTE.PARCHMENT,
        letterSpacing: 0.6,
        shadow: {
          offsetX: 0,
          offsetY: 1,
          color: '#000000',
          blur: 4,
          fill: true,
        },
      },
    )
      .setOrigin(0.5)
      .setDepth(22)
      .setAlpha(0.84);

    // Subtle vertical cini inspection counter beside lower-right arch pillar (clean hairline)
    this.zoneBadgeGraphics = this.add.graphics().setDepth(24);
    if (this.textures.exists('icon_lantern')) {
      this.add
        .image(509, 355, 'icon_lantern')
        .setDisplaySize(18, 18)
        .setTint(PARCHMENT_HEX)
        .setAlpha(0.85)
        .setDepth(25);
    }
    this.zoneCounterText = createGameText(this, 509, 389, '0/4', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
    })
      .setOrigin(0.5)
      .setDepth(25);

    // Transient revealed zone label floating quietly near top of arch sill
    this.zoneFlashText = createGameText(
      this,
      ARCH_RECT.x + ARCH_RECT.width * 0.5,
      94,
      '',
      {
        fontFamily: DISPLAY_FONT,
        fontSize: '18px',
        color: PALETTE.PARCHMENT,
        letterSpacing: 1.2,
        shadow: {
          offsetX: 0,
          offsetY: 1,
          color: '#000000',
          blur: 6,
          fill: true,
        },
      },
    )
      .setOrigin(0.5)
      .setDepth(25)
      .setAlpha(0);
  }

  private buildDialogueBand(): void {
    const { x, y, width, height } = DIALOGUE_BAND;
    const panel = this.add.graphics().setDepth(20);
    panel.fillStyle(SURFACE_HEX, 0.95);
    panel.fillRoundedRect(x, y, width, height, 3);
    // Ornate frame kept strictly on Dialogue Box
    addUiFrame(this, x + width * 0.5, y + height * 0.5, width, height, 'ui_border_ornate', 16, TEAL_HEX, 0.95, 20);

    addSymmetricDivider(this, x + width * 0.5, y + 60, 452, 'ui_divider_filigree', TEAL_HEX, 0.72, 21, 8);

    this.speechText = createGameText(this, x + 19, y + 11, '', {
      fontFamily: BODY_FONT,
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
      wordWrap: { width: width - 38 },
      lineSpacing: -1,
    }).setDepth(22);

    this.cueText = createGameText(this, x + 19, y + 66, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '18px',
      color: PALETTE.TEXT_MUTED,
      wordWrap: { width: width - 38 },
      lineSpacing: -1,
    }).setDepth(22);
  }

  private buildActionBand(): void {
    const leftX = ACTION_BAND.x;
    const leftW = 372;
    const rowH = 36;
    const rowGap = 4;

    this.questionRows = [];
    for (let i = 0; i < 3; i++) {
      const ry = ACTION_BAND.y + i * (rowH + rowGap);
      const bg = this.add.graphics().setDepth(20);
      const frame = this.add.graphics().setDepth(20);
      const text = createGameText(this, leftX + 12, ry + rowH * 0.5, '', {
        fontFamily: BODY_FONT,
        fontSize: '18px',
        color: PALETTE.PARCHMENT,
      })
        .setOrigin(0, 0.5)
        .setDepth(21);

      const tag = createGameText(this, leftX + leftW - 10, ry + rowH * 0.5, '', {
        fontFamily: DISPLAY_FONT,
        fontSize: '18px',
        color: PALETTE.TEXT_MUTED,
        letterSpacing: 0.3,
      })
        .setOrigin(1, 0.5)
        .setDepth(21);

      const hit = this.add
        .zone(leftX + leftW * 0.5, ry + rowH * 0.5, leftW, rowH)
        .setInteractive({ useHandCursor: true })
        .setDepth(22);

      const rowIndex = i;
      hit.on('pointerdown', () => this.handleAskQuestion(rowIndex));

      this.questionRows.push({
        bg,
        frame,
        text,
        tag,
        hit,
        y: ry,
        h: rowH,
        questionId: '',
      });
    }

    // Bottom-left Confront / Press Contradiction bar (x: 16..304, y: 748..784, 288x36)
    this.confrontBg = this.add.graphics().setDepth(20);
    this.confrontFrame = this.add.graphics().setDepth(20);
    this.confrontIcon = this.textures.exists('icon_quill_ink')
      ? this.add
          .image(32, 766, 'icon_quill_ink')
          .setDisplaySize(16, 16)
          .setTint(TEXT_MUTED_HEX)
          .setDepth(21)
      : null;
    this.confrontText = createGameText(this, this.confrontIcon ? 168 : 160, 766, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.TEXT_MUTED,
      letterSpacing: 0.4,
    })
      .setOrigin(0.5)
      .setDepth(21);

    this.confrontHit = this.add
      .zone(160, 766, 288, 36)
      .setInteractive({ useHandCursor: true })
      .setDepth(22);
    this.confrontHit.on('pointerdown', () => this.handleConfront());

    // Compact remaining questions counter pill (x: 310..388, y: 748..784, 78x36)
    this.qCounterBg = this.add.graphics().setDepth(20);
    this.qCounterFrame = this.add.graphics().setDepth(20);
    this.qCounterText = createGameText(this, 349, 766, 'Q: 2/2', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
    })
      .setOrigin(0.5)
      .setDepth(21);

    // Right column: clickable leather-bound Ledger Book button (x: 396..524, y: 628..784, 128x156, clean hairline)
    const bookCx = 460;
    const bookBg = this.add.graphics().setDepth(20);
    bookBg.fillStyle(SURFACE_HEX, 0.9);
    bookBg.fillRoundedRect(396, ACTION_BAND.y, 128, ACTION_BAND.height, 3);
    bookBg.lineStyle(1.4, GOLD_HEX, 0.86);
    bookBg.strokeRoundedRect(396, ACTION_BAND.y, 128, ACTION_BAND.height, 3);

    const ledgerBookImg = this.add.image(0, 0, 'ledger_book_icon');
    const bookParts: Phaser.GameObjects.GameObject[] = [ledgerBookImg];
    if (this.textures.exists('icon_ledger')) {
      bookParts.push(
        this.add
          .image(1.5, -2.5, 'icon_ledger')
          .setDisplaySize(29, 29)
          .setTint(SHADOW_HEX)
          .setAlpha(0.75),
        this.add
          .image(0, -4, 'icon_ledger')
          .setDisplaySize(28, 28)
          .setTint(GOLD_HEX)
          .setAlpha(0.96),
      );
    }
    this.ledgerBookContainer = this.add.container(bookCx, 686, bookParts).setScale(0.94).setDepth(21);

    this.ledgerBadgeDot = this.add.graphics().setDepth(23);

    const banner = this.add.graphics().setDepth(21);
    banner.fillStyle(RUBY_HEX, 0.92);
    banner.fillRoundedRect(404, 746, 112, 32, 3);
    banner.lineStyle(1.2, GOLD_HEX, 0.92);
    banner.strokeRoundedRect(404, 746, 112, 32, 3);

    this.ledgerLabel = createGameText(this, bookCx, 762, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.GOLD,
      letterSpacing: 0.8,
    })
      .setOrigin(0.5)
      .setDepth(22);

    const ledgerHit = this.add
      .zone(bookCx, ACTION_BAND.y + ACTION_BAND.height * 0.5, 128, ACTION_BAND.height)
      .setInteractive({ useHandCursor: true })
      .setDepth(24);

    ledgerHit.on('pointerover', () => {
      if (this.ledgerOpen || this.resolvingVerdict) return;
      this.tweens.add({ targets: this.ledgerBookContainer, scale: 0.99, duration: 120 });
    });
    ledgerHit.on('pointerout', () => {
      this.tweens.add({ targets: this.ledgerBookContainer, scale: 0.94, duration: 120 });
    });
    ledgerHit.on('pointerdown', () => this.openLedger());
  }

  private buildDeskBand(): void {
    this.add.image(0, 788, 'walnut_desk').setOrigin(0, 0).setDepth(20);

    // Passive instruction hint above seals
    this.holdHintText = createGameText(this, GAME_WIDTH * 0.5, 804, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
      stroke: PALETTE.SHADOW,
      strokeThickness: 2,
      letterSpacing: 1.2,
    })
      .setOrigin(0.5)
      .setAlpha(0.84)
      .setDepth(21);

    this.sealRingGraphics = this.add.graphics().setDepth(26);
    this.deskStampFx = this.add.graphics().setDepth(23);

    const sealY = 876;
    const sealSpecs: Array<{
      verdict: Verdict;
      key: string;
      iconKey: string;
      tint: number;
      shadowTint: number;
      x: number;
    }> = [
      { verdict: 'ADMIT', key: 'seal_admit', iconKey: 'icon_seal_admit', tint: GOLD_HEX, shadowTint: 0x081a1f, x: 104 },
      { verdict: 'DISMISS', key: 'seal_dismiss', iconKey: 'icon_seal_dismiss', tint: GOLD_HEX, shadowTint: 0x0e0b10, x: 270 },
      { verdict: 'GUARDS', key: 'seal_guards', iconKey: 'icon_seal_guards', tint: GOLD_HEX, shadowTint: 0x1a0509, x: 436 },
    ];

    this.seals = sealSpecs.map((spec) => {
      const waxImg = this.add.image(0, 0, spec.key);
      const parts: Phaser.GameObjects.GameObject[] = [waxImg];
      let emblemImg: Phaser.GameObjects.Image | null = null;
      if (this.textures.exists(spec.iconKey)) {
        emblemImg = this.add.image(0, 0, spec.iconKey).setDisplaySize(40, 40).setTint(spec.tint);
        parts.push(
          this.add.image(1.5, 1.8, spec.iconKey).setDisplaySize(40, 40).setTint(spec.shadowTint).setAlpha(0.9),
          emblemImg,
        );
      }
      const sprite = this.add.container(spec.x, sealY, parts).setScale(SEAL_BASE_SCALE).setDepth(22);
      const label = createGameText(this, spec.x, 940, '', {
        fontFamily: DISPLAY_FONT,
        fontStyle: 'bold',
        fontSize: '18px',
        color: PALETTE.GOLD,
        letterSpacing: 0.5,
        shadow: {
          offsetX: 0,
          offsetY: 1,
          color: '#000000',
          blur: 4,
          fill: true,
        },
      })
        .setOrigin(0.5)
        .setDepth(22);

      const hit = this.add
        .circle(spec.x, sealY, SEAL_HIT_RADIUS, 0x000000, 0)
        .setInteractive({ useHandCursor: true })
        .setDepth(25);

      const sealUI: SealUI = {
        verdict: spec.verdict,
        x: spec.x,
        y: sealY,
        sprite,
        emblemImg,
        label,
        hit,
      };

      hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (this.ledgerOpen || this.resolvingVerdict || this.transitioningVisitor) {
          return;
        }
        if (!this.engine.canApplyVerdict().allowed) {
          soundEngine.unlock();
          soundEngine.playContradictionReject();
          this.tweens.killTweensOf(this.holdHintText);
          this.holdHintText.setX(GAME_WIDTH * 0.5);
          this.tweens.add({
            targets: this.holdHintText,
            x: GAME_WIDTH * 0.5 + 6,
            duration: 42,
            yoyo: true,
            repeat: 2,
            ease: 'Sine.easeInOut',
            onComplete: () => {
              this.holdHintText.setX(GAME_WIDTH * 0.5);
            },
          });
          return;
        }
        soundEngine.unlock();
        this.activeHoldSeal = sealUI;
        this.activeHoldPointerId = pointer.id;
        this.sealHoldElapsedMs = 0;
        this.tweens.killTweensOf(sealUI.sprite);
        this.tweens.add({
          targets: sealUI.sprite,
          scale: 0.86,
          duration: 90,
          ease: 'Quad.easeOut',
        });
      });

      return sealUI;
    });
  }

  private buildStampOverlay(): void {
    this.crimsonFlash = this.add
      .rectangle(GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5, GAME_WIDTH, GAME_HEIGHT, RUBY_HEX, 0)
      .setDepth(45);

    const cardCx = ACTION_BAND.x + ACTION_BAND.width * 0.5;
    const cardCy = ACTION_BAND.y + ACTION_BAND.height * 0.5;

    this.stampContainer = this.add
      .container(cardCx, cardCy)
      .setDepth(46)
      .setVisible(false);

    this.stampBg = this.add.graphics();
    this.stampFrame = this.add.graphics();
    this.stampImpactRing = this.add.graphics();

    const defaultEmblemKey = this.textures.exists('icon_seal_guards')
      ? 'icon_seal_guards'
      : 'wax_imprint_guards';
    this.stampWaxImg = this.add.image(0, 0, 'wax_imprint_guards').setScale(0.94);
    this.stampEmblemShadow = this.add
      .image(1.5, 1.8, defaultEmblemKey)
      .setDisplaySize(38, 38)
      .setTint(SHADOW_HEX)
      .setAlpha(0.86);
    this.stampEmblem = this.add
      .image(0, 0, defaultEmblemKey)
      .setDisplaySize(38, 38)
      .setTint(PARCHMENT_HEX)
      .setAlpha(0.9);
    this.stampWaxContainer = this.add.container(-182, 0, [
      this.stampWaxImg,
      this.stampEmblemShadow,
      this.stampEmblem,
    ]);

    this.stampTitle = createGameText(this, -108, -36, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '26px',
      color: PALETTE.PARCHMENT,
      letterSpacing: 1.8,
    }).setOrigin(0, 0.5);

    this.stampNote = createGameText(this, -108, -8, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
      wordWrap: { width: 342 },
      lineSpacing: 1,
    })
      .setOrigin(0, 0)
      .setAlpha(0.92);

    this.stampContainer.add([
      this.stampBg,
      this.stampFrame,
      this.stampImpactRing,
      this.stampWaxContainer,
      this.stampTitle,
      this.stampNote,
    ]);
  }

  private loadCurrentVisitor(): void {
    const visitor = this.engine.getCurrentVisitor();
    const state = this.engine.getState();

    this.displayedVisitorIndex = state.visitorIndex;
    this.sealsUnlocked = false;
    this.latestObservationKey = null;
    this.tweens.killTweensOf(this.stampContainer);
    this.tweens.killTweensOf(this.stampWaxContainer);
    this.stampContainer.setVisible(false);
    this.stampImpactRing.clear();
    this.deskStampFx.clear();
    this.crimsonFlash.setAlpha(0);

    if (this.portraitSprite) {
      this.portraitSprite.destroy();
      this.portraitSprite = null;
    }

    // Safely resolve portrait texture key with fallback protection
    const key = this.textures.exists(visitor.portraitKey)
      ? visitor.portraitKey
      : 'portrait_leyla';
    const tex = this.textures.get(key);
    const frame = tex.get();
    const placement = computePortraitPlacement(
      ARCH_RECT,
      frame.width,
      frame.height,
      visitor.portraitFraming,
    );

    this.portraitBaseY = placement.y;
    this.portraitBaseScale = placement.scale;
    this.currentTensionZoom = 1 + state.currentInteraction.tensionLevel * 0.01;

    this.portraitSprite = this.add
      .image(placement.x, placement.y, key)
      .setOrigin(placement.originX, placement.originY)
      .setScale(placement.scale * this.currentTensionZoom)
      .setMask(this.archMask)
      .setDepth(5)
      .setAlpha(0);

    this.tweens.add({
      targets: this.portraitSprite,
      alpha: 1,
      duration: 380,
      ease: 'Sine.easeOut',
    });

    this.lantern.setZones(visitor.zones, state.currentInteraction.revealedZones);
    this.lantern.setTension(state.currentInteraction.tensionLevel);
    this.lantern.setLocked(this.ledgerOpen);
    soundEngine.setTension(state.currentInteraction.tensionLevel);

    this.refreshAll();
  }

  private handleZoneRevealed(zoneId: InspectionZoneId): void {
    if (this.ledgerOpen || this.resolvingVerdict || this.transitioningVisitor) {
      return;
    }

    const res = this.engine.inspectZone(zoneId);
    if (!res.revealed && !res.alreadyRevealed) {
      return;
    }

    soundEngine.playInspectReveal(res.isClue);

    if (res.observationKey) {
      this.latestObservationKey = res.observationKey;
    }

    // Transient brass flash label inside arch top
    const lang = this.engine.getState().language;
    this.tweens.killTweensOf(this.zoneFlashText);
    this.zoneFlashText
      .setText(t(lang, `ui.zone_${zoneId}`))
      .setAlpha(0.95)
      .setY(ARCH_RECT.y + 22);
    this.tweens.add({
      targets: this.zoneFlashText,
      alpha: 0,
      y: ARCH_RECT.y + 10,
      duration: 1450,
      ease: 'Sine.easeOut',
    });

    this.refreshDialogue();
    this.refreshZoneBadge();
    this.refreshConfrontBar();
    this.refreshLedgerBadge();
    this.refreshSeals();
  }

  private handleAskQuestion(rowIndex: number): void {
    if (this.ledgerOpen || this.resolvingVerdict || this.transitioningVisitor) {
      return;
    }
    const row = this.questionRows[rowIndex];
    if (!row || !row.questionId) {
      return;
    }

    soundEngine.unlock();
    const res = this.engine.askQuestion(row.questionId);
    if (!res.accepted) {
      return;
    }

    const visitor = this.engine.getCurrentVisitor();
    soundEngine.playVoiceMurmur(visitor.id);
    soundEngine.setTension(res.tensionLevel);
    this.lantern.setTension(res.tensionLevel);
    this.latestObservationKey = null;

    this.refreshDialogue();
    this.refreshQuestions();
  }

  private handleConfront(): void {
    if (this.ledgerOpen || this.resolvingVerdict || this.transitioningVisitor) {
      return;
    }

    soundEngine.unlock();
    const res = this.engine.confront();
    if (!res.performed) {
      return;
    }

    const visitor = this.engine.getCurrentVisitor();
    soundEngine.playVoiceMurmur(visitor.id);
    soundEngine.setTension(res.tensionLevel);
    this.lantern.setTension(res.tensionLevel);
    this.latestObservationKey = null;

    this.cameras.main.shake(res.mode === 'PRESS_CONTRADICTION' ? 120 : 85, res.mode === 'PRESS_CONTRADICTION' ? 0.0045 : 0.0028);

    this.refreshDialogue();
    this.refreshConfrontBar();
  }

  private openLedger(): void {
    if (this.ledgerOpen || this.resolvingVerdict || this.transitioningVisitor) {
      return;
    }
    soundEngine.unlock();
    soundEngine.playParchment();
    this.cancelSealHold();
    this.ledgerOpen = true;
    this.lantern.setLocked(true);
    this.scene.launch('LedgerOverlayScene');
  }

  private handleLedgerClosed(): void {
    this.ledgerOpen = false;
    const state = this.engine.getState();
    this.lantern.setLocked(false);
    this.lantern.setTension(state.currentInteraction.tensionLevel);
    soundEngine.setTension(state.currentInteraction.tensionLevel);

    this.refreshConfrontBar();
    this.refreshLedgerBadge();
    this.refreshHeaderControls();
  }

  private handleLanguageChanged(): void {
    this.refreshAll();
  }

  private switchLanguage(lang: Language): void {
    if (this.ledgerOpen) {
      return;
    }
    soundEngine.unlock();
    soundEngine.playParchment();
    this.engine.setLanguage(lang);
    this.refreshAll();
  }

  private handleGlobalPointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.activeHoldSeal || pointer.id !== this.activeHoldPointerId) {
      return;
    }
    const dist = Math.hypot(pointer.x - this.activeHoldSeal.x, pointer.y - this.activeHoldSeal.y);
    if (dist > SEAL_HIT_RADIUS + 14) {
      this.cancelSealHold();
    }
  }

  private handleGlobalPointerUp(pointer: Phaser.Input.Pointer): void {
    if (this.activeHoldPointerId !== null && pointer.id !== this.activeHoldPointerId) {
      return;
    }
    this.cancelSealHold();
  }

  private cancelSealHold(): void {
    if (this.activeHoldSeal) {
      const targetSprite = this.activeHoldSeal.sprite;
      this.tweens.killTweensOf(targetSprite);
      this.tweens.add({
        targets: targetSprite,
        scale: SEAL_BASE_SCALE,
        duration: 120,
        ease: 'Back.easeOut',
      });
    }
    this.activeHoldSeal = null;
    this.activeHoldPointerId = null;
    this.sealHoldElapsedMs = 0;
    this.sealRingGraphics.clear();
  }

  private updateSealHold(deltaMs: number): void {
    this.sealRingGraphics.clear();
    if (!this.activeHoldSeal || this.ledgerOpen || this.resolvingVerdict) {
      return;
    }

    this.sealHoldElapsedMs += deltaMs;
    const progress = Math.min(1, this.sealHoldElapsedMs / SEAL_HOLD_MS);
    soundEngine.playSealHoldTick(progress);

    const { x, y } = this.activeHoldSeal;
    const startAngle = -Math.PI * 0.5;
    const endAngle = startAngle + Math.PI * 2 * progress;

    // Glowing gold fire progress ring around held wax seal (interactive)
    this.sealRingGraphics.lineStyle(7, GOLD_HEX, 0.22);
    this.sealRingGraphics.beginPath();
    this.sealRingGraphics.arc(x, y, 52, startAngle, endAngle, false);
    this.sealRingGraphics.strokePath();

    this.sealRingGraphics.lineStyle(3.4, GOLD_HEX, 0.96);
    this.sealRingGraphics.beginPath();
    this.sealRingGraphics.arc(x, y, 52, startAngle, endAngle, false);
    this.sealRingGraphics.strokePath();

    if (this.sealHoldElapsedMs >= SEAL_HOLD_MS) {
      const verdict = this.activeHoldSeal.verdict;
      this.cancelSealHold();
      this.commitVerdict(verdict);
    }
  }

  private commitVerdict(verdict: Verdict): void {
    this.resolvingVerdict = true;
    this.lantern.setLocked(true);

    const res = this.engine.applyVerdict(verdict);
    if (!res.accepted) {
      this.resolvingVerdict = false;
      this.lantern.setLocked(false);
      return;
    }

    const lang = this.engine.getState().language;
    const isAssassinated = res.ending === 'ASSASSINATED';

    // Always play tactile wax seal thump; layer delayed dagger draw on assassination
    soundEngine.playSealThump();
    if (isAssassinated) {
      this.time.delayedCall(110, () => {
        if (this.sys.isActive()) {
          soundEngine.playDagger();
        }
      });
    }

    this.cameras.main.shake(isAssassinated ? 240 : 180, isAssassinated ? 0.012 : 0.0085);

    if (isAssassinated) {
      this.crimsonFlash.setAlpha(0.28);
      this.tweens.add({
        targets: this.crimsonFlash,
        alpha: 0.54,
        duration: 540,
        ease: 'Quad.easeIn',
      });
    }

    // Semantic non-gold border & physical wax imprint selection
    const borderHex =
      isAssassinated || verdict === 'GUARDS'
        ? RUBY_HEX
        : verdict === 'ADMIT'
          ? TEAL_HEX
          : PARCHMENT_EDGE_HEX;

    const waxKey = isAssassinated
      ? 'wax_imprint_breach'
      : verdict === 'ADMIT'
        ? 'wax_imprint_admit'
        : verdict === 'DISMISS'
          ? 'wax_imprint_dismiss'
          : 'wax_imprint_guards';

    const emblemKey = isAssassinated
      ? 'icon_dagger'
      : verdict === 'ADMIT'
        ? 'icon_seal_admit'
        : verdict === 'DISMISS'
          ? 'icon_seal_dismiss'
          : 'icon_seal_guards';

    // Pressed desk seal recoil + brief expanding wax ripple ring & 6 droplets
    const stampedSeal = this.seals.find((s) => s.verdict === verdict);
    if (stampedSeal) {
      this.tweens.killTweensOf(stampedSeal.sprite);
      this.tweens.add({
        targets: stampedSeal.sprite,
        scale: 0.78,
        duration: 55,
        ease: 'Quad.easeIn',
        onComplete: () => {
          if (!this.sys.isActive()) return;
          this.tweens.add({
            targets: stampedSeal.sprite,
            scale: SEAL_BASE_SCALE,
            duration: 170,
            ease: 'Back.easeOut',
          });
        },
      });

      this.deskStampFx.clear();
      const sx = stampedSeal.x;
      const sy = stampedSeal.y;
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: 280,
        ease: 'Quad.easeOut',
        onUpdate: (tween) => {
          if (!this.sys.isActive()) return;
          const p = tween.getValue() ?? 0;
          const alpha = (1 - p) * 0.78;
          this.deskStampFx.clear();
          this.deskStampFx.lineStyle(2.2 - p * 1.4, borderHex, alpha);
          this.deskStampFx.strokeCircle(sx, sy, 36 + p * 34);
          this.deskStampFx.fillStyle(borderHex, alpha * 0.9);
          for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2 + 0.3;
            const dist = 42 + p * 32;
            const r = Math.max(0.8, 3.0 * (1 - p * 0.6));
            this.deskStampFx.fillCircle(sx + Math.cos(ang) * dist, sy + Math.sin(ang) * dist, r);
          }
        },
        onComplete: () => {
          if (this.sys.isActive()) {
            this.deskStampFx.clear();
          }
        },
      });
    }

    // Non-clickable verdict slip inside ACTION_BAND (double hairline, ZERO gold, ZERO ornate border)
    this.stampBg.clear();
    this.stampBg.fillStyle(SHADOW_HEX, 1.0);
    this.stampBg.fillRoundedRect(-254, -78, 508, 156, 4);

    this.stampFrame.clear();
    this.stampFrame.lineStyle(1.8, borderHex, 0.96);
    this.stampFrame.strokeRoundedRect(-254, -76, 508, 152, 4);
    this.stampFrame.lineStyle(0.8, borderHex, 0.45);
    this.stampFrame.strokeRoundedRect(-248, -70, 496, 140, 3);
    this.stampFrame.lineStyle(1.0, borderHex, 0.65);
    this.stampFrame.lineBetween(-108, -17, 232, -17);

    if (this.textures.exists(waxKey)) {
      this.stampWaxImg.setTexture(waxKey);
    }
    const hasEmblem = this.textures.exists(emblemKey);
    this.stampEmblemShadow.setVisible(hasEmblem);
    this.stampEmblem.setVisible(hasEmblem);
    if (hasEmblem) {
      this.stampEmblemShadow.setTexture(emblemKey).setDisplaySize(38, 38).setTint(SHADOW_HEX).setAlpha(0.86);
      this.stampEmblem.setTexture(emblemKey).setDisplaySize(38, 38).setTint(PARCHMENT_HEX).setAlpha(0.9);
    }

    this.stampTitle
      .setText(res.stampKey ? t(lang, res.stampKey) : verdict)
      .setColor(PALETTE.PARCHMENT);
    this.stampNote.setText(res.noteKey ? t(lang, res.noteKey) : '');

    const cardCy = ACTION_BAND.y + ACTION_BAND.height * 0.5;
    this.tweens.killTweensOf(this.stampContainer);
    this.tweens.killTweensOf(this.stampWaxContainer);

    this.stampContainer.setVisible(true).setScale(1).setAlpha(0).setY(cardCy + 8);
    this.tweens.add({
      targets: this.stampContainer,
      alpha: 1,
      y: cardCy,
      duration: 130,
      ease: 'Quad.easeOut',
    });

    this.stampWaxContainer.setScale(1.82).setAlpha(0).setRotation(-0.24);
    this.tweens.add({
      targets: this.stampWaxContainer,
      scale: 0.94,
      alpha: 1,
      rotation: -0.11,
      duration: 125,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        if (!this.sys.isActive()) return;
        this.tweens.add({
          targets: this.stampWaxContainer,
          scale: 1.0,
          duration: 115,
          ease: 'Back.easeOut',
        });
      },
    });

    // Brief expanding wax-impact ripple & specks around (-182, 0)
    this.stampImpactRing.clear();
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 260,
      ease: 'Quad.easeOut',
      onUpdate: (tween) => {
        if (!this.sys.isActive()) return;
        const p = tween.getValue() ?? 0;
        const alpha = (1 - p) * 0.72;
        this.stampImpactRing.clear();
        this.stampImpactRing.lineStyle(2.0 - p * 1.2, borderHex, alpha);
        this.stampImpactRing.strokeCircle(-182, 0, 38 + p * 32);
        this.stampImpactRing.fillStyle(borderHex, alpha * 0.85);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + 0.52;
          const dist = 46 + p * 26;
          this.stampImpactRing.fillCircle(-182 + Math.cos(ang) * dist, Math.sin(ang) * dist, 2.2 * (1 - p * 0.5));
        }
      },
      onComplete: () => {
        if (this.sys.isActive()) {
          this.stampImpactRing.clear();
        }
      },
    });

    this.refreshHeaderControls();

    const waitMs = isAssassinated ? 780 : res.isGameOver ? 1150 : 1350;
    this.time.delayedCall(waitMs, () => {
      if (!this.sys.isActive()) {
        return;
      }
      if (res.isGameOver) {
        this.cameras.main.fadeOut(320, 14, 11, 16);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
          this.scene.start('EndingScene');
        });
      } else {
        this.transitioningVisitor = true;
        this.tweens.add({
          targets: this.stampContainer,
          alpha: 0,
          duration: 200,
          onComplete: () => {
            this.resolvingVerdict = false;
            this.transitioningVisitor = false;
            this.loadCurrentVisitor();
          },
        });
      }
    });
  }

  private refreshAll(): void {
    this.refreshHeaderControls();
    this.refreshZoneBadge();
    this.refreshDialogue();
    this.refreshQuestions();
    this.refreshConfrontBar();
    this.refreshLedgerBadge();
    this.refreshSeals();
  }

  private refreshHeaderControls(): void {
    const state = this.engine.getState();
    const nightVisitors = this.engine.getNight().visitors;
    const shownIdx = Math.min(Math.max(0, this.displayedVisitorIndex), nightVisitors.length - 1);
    const visitor = nightVisitors[shownIdx];
    const lang = state.language;
    const totalVisitors = nightVisitors.length;
    const showUpdate = updateService.getSnapshot().status === 'available';

    // Row 1: Name — Title (hidden if update pill is visible so zero overlap)
    this.visitorNameText.setText(t(lang, visitor.nameKey));
    this.visitorTitleText
      .setText(`— ${t(lang, visitor.titleKey)}`)
      .setX(this.visitorNameText.x + this.visitorNameText.width + 8)
      .setVisible(!showUpdate && this.visitorNameText.x + this.visitorNameText.width + 8 < 245);

    // Language toggle pill (x: 348..428, y: 2..30, 80x28, clean hairline)
    this.langPillBg.clear();
    this.langPillBg.fillStyle(SURFACE_HEX, 0.94);
    this.langPillBg.fillRoundedRect(348, 2, 80, 28, 3);
    this.langPillBg.lineStyle(1.2, GOLD_HEX, 0.85);
    this.langPillBg.strokeRoundedRect(348, 2, 80, 28, 3);
    this.enText.setColor(lang === 'en' ? PALETTE.GOLD : PALETTE.TEXT_MUTED);
    this.trText.setColor(lang === 'tr' ? PALETTE.GOLD : PALETTE.TEXT_MUTED);

    // Mute pill (x: 434..528, y: 2..30, 94x28, clean hairline)
    const muted = soundEngine.isMuted();
    this.muteBg.clear();
    this.muteBg.fillStyle(muted ? RUBY_HEX : SURFACE_HEX, 0.94);
    this.muteBg.fillRoundedRect(434, 2, 94, 28, 3);
    this.muteFrame.clear();
    this.muteFrame.lineStyle(1.2, GOLD_HEX, muted ? 0.92 : 0.85);
    this.muteFrame.strokeRoundedRect(434, 2, 94, 28, 3);
    if (this.muteIcon) {
      const iconKey = muted ? 'icon_sound_off' : 'icon_sound_on';
      if (this.textures.exists(iconKey)) {
        this.muteIcon.setTexture(iconKey).setTint(GOLD_HEX);
      }
    }
    this.muteText
      .setText(t(lang, muted ? 'ui.sound_off' : 'ui.sound_on'))
      .setColor(PALETTE.PARCHMENT);

    // Row 2: Night badge + Unrest + Threat + Caught (measured dynamic positions for zero overlap)
    this.nightBadgeText.setText(
      `${t(lang, 'ui.night_badge')} ${shownIdx + 1}/${totalVisitors}`,
    );
    this.unrestLabel.setText(t(lang, 'ui.unrest'));
    this.threatLabel.setText(t(lang, 'ui.threat'));
    this.caughtLabel.setText(t(lang, 'ui.caught'));
    this.caughtValue.setText(String(state.assassinsCaught));

    const caughtLeftX = 526 - this.caughtValue.width - 8 - this.caughtLabel.width;
    this.caughtLabel.setX(526 - this.caughtValue.width - 8);

    const unrestX = Math.max(108, this.nightBadgeText.x + this.nightBadgeText.width + 10);
    this.unrestLabel.setX(unrestX);
    const unrestDiamondX = unrestX + this.unrestLabel.width + 12;
    const unrestEnd = unrestDiamondX + 22;

    const threatTotalW = this.threatLabel.width + 34;
    const midCenter = (unrestEnd + caughtLeftX) * 0.5;
    const threatX = Math.max(unrestEnd + 8, midCenter - threatTotalW * 0.5);
    this.threatLabel.setX(threatX);
    const threatDiamondX = threatX + this.threatLabel.width + 12;

    this.statusPipsGraphics.clear();
    this.drawDiamondPipPair(unrestDiamondX, 41, state.unrest, RUBY_HEX, SLATE_BORDER_HEX);
    this.drawDiamondPipPair(threatDiamondX, 41, state.threat, TEAL_HEX, TEAL_HEX);

    this.refreshUpdateBadge(updateService.getSnapshot());
  }

  private handleUpdateTap(): void {
    if (this.ledgerOpen || this.resolvingVerdict) {
      return;
    }
    const snap = updateService.getSnapshot();
    if (snap.status !== 'available') {
      return;
    }
    soundEngine.unlock();
    soundEngine.playSealThump();
    this.updateDownloadingFlash = true;
    this.refreshUpdateBadge(snap);
    updateService.openApkDownload();
    this.time.delayedCall(1500, () => {
      if (!this.sys.isActive()) return;
      this.updateDownloadingFlash = false;
      this.refreshUpdateBadge(updateService.getSnapshot());
    });
  }

  private refreshUpdateBadge(snap: UpdateSnapshot): void {
    if (!this.updateContainer || !this.updateHit || !this.updateText) {
      return;
    }
    const show = snap.status === 'available';
    this.updateContainer.setVisible(show);
    this.updateHit.setVisible(show);

    if (this.updatePulseTween) {
      this.updatePulseTween.stop();
      this.updatePulseTween = null;
      this.updateContainer.setAlpha(1).setScale(1);
    }

    if (!show) {
      this.updateHit.disableInteractive();
      return;
    }

    const lang = this.engine.getState().language;
    this.updateText.setText(
      t(lang, this.updateDownloadingFlash ? 'ui.update_downloading' : 'ui.update_available'),
    );
    this.updateHit.setInteractive({ useHandCursor: true });
    this.updatePulseTween = this.tweens.add({
      targets: this.updateContainer,
      alpha: { from: 0.78, to: 1 },
      scale: { from: 0.97, to: 1.03 },
      duration: 740,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private drawDiamondPipPair(
    firstX: number,
    centerY: number,
    count: number,
    fillHex: number,
    emptyStrokeHex: number,
  ): void {
    const offsets = [0, 16];
    for (let i = 0; i < 2; i++) {
      const dx = firstX + offsets[i];
      const filled = i < count;
      this.statusPipsGraphics.beginPath();
      this.statusPipsGraphics.moveTo(dx, centerY - 5);
      this.statusPipsGraphics.lineTo(dx + 5.5, centerY);
      this.statusPipsGraphics.lineTo(dx, centerY + 5);
      this.statusPipsGraphics.lineTo(dx - 5.5, centerY);
      this.statusPipsGraphics.closePath();

      if (filled) {
        this.statusPipsGraphics.fillStyle(fillHex, 1);
        this.statusPipsGraphics.fillPath();
        this.statusPipsGraphics.lineStyle(1, PARCHMENT_HEX, 0.85);
      } else {
        this.statusPipsGraphics.fillStyle(SHADOW_HEX, 0.9);
        this.statusPipsGraphics.fillPath();
        this.statusPipsGraphics.lineStyle(1, emptyStrokeHex, 0.85);
      }
      this.statusPipsGraphics.strokePath();
    }
  }

  private refreshZoneBadge(): void {
    const state = this.engine.getState();
    const visitor = this.engine.getCurrentVisitor();
    const revealedCount = state.currentInteraction.revealedZones.length;
    const total = visitor.zones.length;

    this.lanternHintText
      .setText(t(state.language, 'ui.lantern_hint'))
      .setVisible(revealedCount === 0);

    this.zoneBadgeGraphics.clear();
    this.zoneBadgeGraphics.fillStyle(SURFACE_HEX, 0.9);
    this.zoneBadgeGraphics.fillRoundedRect(486, 372, 46, 106, 3);
    this.zoneBadgeGraphics.lineStyle(1.2, TEAL_HEX, 0.92);
    this.zoneBadgeGraphics.strokeRoundedRect(486, 372, 46, 106, 3);

    this.zoneCounterText.setText(`${revealedCount}/${total}`);

    for (let i = 0; i < total; i++) {
      const py = 414 + i * 16;
      const isFound = i < revealedCount;
      this.zoneBadgeGraphics.fillStyle(isFound ? TEAL_HEX : SHADOW_HEX, isFound ? 0.96 : 0.9);
      this.zoneBadgeGraphics.fillCircle(509, py, 4.5);
      this.zoneBadgeGraphics.lineStyle(1, isFound ? PARCHMENT_HEX : TEAL_HEX, isFound ? 0.95 : 0.65);
      this.zoneBadgeGraphics.strokeCircle(509, py, 4.5);
    }
  }

  private refreshDialogue(): void {
    const state = this.engine.getState();
    const lang = state.language;
    const interaction = state.currentInteraction;

    this.speechText.setText(`“${t(lang, interaction.activeSpeechKey)}”`);

    if (this.latestObservationKey) {
      this.cueText
        .setText(t(lang, this.latestObservationKey))
        .setColor(PALETTE.PARCHMENT);
    } else {
      this.cueText
        .setText(t(lang, interaction.activeCueKey))
        .setColor(PALETTE.TEXT_MUTED);
    }
  }

  private refreshQuestions(): void {
    const state = this.engine.getState();
    const visitor: VisitorData = this.engine.getCurrentVisitor();
    const lang = state.language;
    const asked = state.currentInteraction.askedQuestionIds;
    const remaining = Math.max(0, MAX_QUESTIONS_PER_VISITOR - asked.length);

    this.qCounterBg.clear();
    this.qCounterBg.fillStyle(SURFACE_HEX, 0.92);
    this.qCounterBg.fillRoundedRect(310, 748, 78, 36, 3);
    this.qCounterFrame.clear();
    this.qCounterFrame.lineStyle(1.2, remaining > 0 ? TEAL_HEX : SLATE_BORDER_HEX, remaining > 0 ? 0.85 : 0.55);
    this.qCounterFrame.strokeRoundedRect(310, 748, 78, 36, 3);

    this.qCounterText
      .setText(`${t(lang, 'ui.questions_left')} ${remaining}/${MAX_QUESTIONS_PER_VISITOR}`)
      .setColor(remaining > 0 ? PALETTE.PARCHMENT : PALETTE.TEXT_MUTED);

    for (let i = 0; i < this.questionRows.length; i++) {
      const row = this.questionRows[i];
      const q = visitor.questions[i];
      if (!q) {
        row.questionId = '';
        row.bg.clear();
        row.frame.clear();
        row.frame.setVisible(false);
        row.text.setVisible(false);
        row.tag.setVisible(false);
        row.hit.disableInteractive();
        continue;
      }

      row.questionId = q.id;
      const isAsked = asked.includes(q.id);
      const isDisabled = isAsked || remaining === 0;

      row.bg.clear();
      row.bg.fillStyle(isDisabled ? SHADOW_HEX : SURFACE_HEX, isDisabled ? 0.74 : 0.94);
      row.bg.fillRoundedRect(ACTION_BAND.x, row.y, 372, row.h, 3);
      row.frame.setVisible(true);
      row.frame.clear();
      row.frame.lineStyle(1.2, isDisabled ? SLATE_BORDER_HEX : GOLD_HEX, isDisabled ? 0.55 : 0.86);
      row.frame.strokeRoundedRect(ACTION_BAND.x, row.y, 372, row.h, 3);

      row.text
        .setVisible(true)
        .setText(t(lang, q.textKey))
        .setColor(isDisabled ? PALETTE.TEXT_MUTED : PALETTE.PARCHMENT)
        .setAlpha(isDisabled ? 0.55 : 1);

      if (isAsked) {
        row.tag.setVisible(true).setText(t(lang, 'ui.asked_tag')).setColor(PALETTE.TEXT_MUTED).setAlpha(0.75);
      } else {
        row.tag.setVisible(false);
      }

      if (isDisabled) {
        row.hit.disableInteractive();
      } else {
        row.hit.setInteractive({ useHandCursor: true });
      }
    }
  }

  private refreshConfrontBar(): void {
    const state = this.engine.getState();
    const lang = state.language;
    const interaction = state.currentInteraction;
    const check = this.engine.canConfront();

    this.confrontBg.clear();
    this.confrontFrame.clear();
    const x = ACTION_BAND.x;
    const y = 748;
    const w = 288;
    const h = 36;

    if (!check.allowed) {
      const done = interaction.confronted || interaction.pressedContradiction;
      this.confrontBg.fillStyle(SHADOW_HEX, 0.86);
      this.confrontBg.fillRoundedRect(x, y, w, h, 3);
      this.confrontFrame.lineStyle(1.2, SLATE_BORDER_HEX, 0.62);
      this.confrontFrame.strokeRoundedRect(x, y, w, h, 3);
      if (this.confrontIcon) {
        this.confrontIcon.setTint(TEXT_MUTED_HEX).setAlpha(0.45);
      }

      this.confrontText
        .setText(t(lang, done ? 'ui.confronted_done' : 'ui.confront_locked'))
        .setColor(PALETTE.TEXT_MUTED)
        .setAlpha(0.7);
      this.confrontHit.disableInteractive();
      return;
    }

    if (check.mode === 'PRESS_CONTRADICTION') {
      // Glowing bordo-and-gold upgrade after matching contradiction in Ledger
      this.confrontBg.fillStyle(RUBY_HEX, 0.96);
      this.confrontBg.fillRoundedRect(x, y, w, h, 3);
      this.confrontFrame.lineStyle(1.8, GOLD_HEX, 0.98);
      this.confrontFrame.strokeRoundedRect(x, y, w, h, 3);
      if (this.confrontIcon) {
        this.confrontIcon.setTint(GOLD_HEX).setAlpha(1);
      }

      this.confrontText
        .setText(t(lang, 'ui.press_contradiction_btn'))
        .setColor(PALETTE.PARCHMENT)
        .setAlpha(1);
    } else {
      this.confrontBg.fillStyle(0x16333a, 0.96);
      this.confrontBg.fillRoundedRect(x, y, w, h, 3);
      this.confrontFrame.lineStyle(1.4, GOLD_HEX, 0.94);
      this.confrontFrame.strokeRoundedRect(x, y, w, h, 3);
      if (this.confrontIcon) {
        this.confrontIcon.setTint(GOLD_HEX).setAlpha(0.98);
      }

      this.confrontText
        .setText(t(lang, 'ui.confront_btn'))
        .setColor(PALETTE.GOLD)
        .setAlpha(1);
    }

    this.confrontHit.setInteractive({ useHandCursor: true });
  }

  private refreshLedgerBadge(): void {
    const state = this.engine.getState();
    const visitor = this.engine.getCurrentVisitor();
    const lang = state.language;

    this.ledgerLabel.setText(t(lang, 'ui.ledger_btn'));

    const hasRevealedClue = visitor.zones.some(
      (z) => z.isClue && state.currentInteraction.revealedZones.includes(z.id),
    );
    const shouldPulse = hasRevealedClue && !state.currentInteraction.contradictionMatched;

    this.ledgerBadgeDot.clear();
    if (this.ledgerPulseTween) {
      this.ledgerPulseTween.stop();
      this.ledgerPulseTween = null;
      this.ledgerBadgeDot.setAlpha(1);
    }

    if (shouldPulse) {
      this.ledgerBadgeDot.fillStyle(RUBY_HEX, 1);
      this.ledgerBadgeDot.fillCircle(512, 642, 8);
      this.ledgerBadgeDot.lineStyle(1.4, GOLD_HEX, 0.95);
      this.ledgerBadgeDot.strokeCircle(512, 642, 8);
      this.ledgerPulseTween = this.tweens.add({
        targets: this.ledgerBadgeDot,
        alpha: { from: 0.48, to: 1 },
        duration: 720,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private refreshSeals(): void {
    const state = this.engine.getState();
    const lang = state.language;
    const check = this.engine.canApplyVerdict();
    const unlocked = check.allowed;
    const justUnlocked = !this.sealsUnlocked && unlocked;
    this.sealsUnlocked = unlocked;

    if (!unlocked) {
      this.cancelSealHold();
      this.holdHintText
        .setText(`${t(lang, 'ui.seals_locked_hint')} (${check.inspectedCount}/${check.requiredCount})`)
        .setColor(PALETTE.TEXT_MUTED)
        .setAlpha(0.88);
    } else {
      this.holdHintText
        .setText(t(lang, 'ui.hold_seal_hint'))
        .setColor(PALETTE.PARCHMENT)
        .setAlpha(0.88);
    }

    for (const seal of this.seals) {
      const key =
        seal.verdict === 'ADMIT'
          ? 'ui.seal_admit'
          : seal.verdict === 'DISMISS'
            ? 'ui.seal_dismiss'
            : 'ui.seal_guards';
      seal.label.setText(t(lang, key));

      if (!unlocked) {
        seal.sprite.setAlpha(0.42);
        seal.emblemImg?.setTint(TEXT_MUTED_HEX);
        seal.label.setColor(PALETTE.TEXT_MUTED).setAlpha(0.55);
        if (seal.hit.input) {
          seal.hit.input.cursor = 'default';
        }
      } else {
        seal.sprite.setAlpha(1);
        seal.emblemImg?.setTint(GOLD_HEX);
        seal.label.setColor(PALETTE.GOLD).setAlpha(1);
        if (seal.hit.input) {
          seal.hit.input.cursor = 'pointer';
        }
        if (justUnlocked) {
          this.tweens.killTweensOf(seal.sprite);
          seal.sprite.setScale(SEAL_BASE_SCALE);
          this.tweens.add({
            targets: seal.sprite,
            scale: SEAL_BASE_SCALE * 1.07,
            duration: 110,
            yoyo: true,
            ease: 'Back.easeOut',
          });
        }
      }
    }
  }

  private handleShutdown(): void {
    this.input.off('pointerup', this.handleGlobalPointerUp, this);
    this.input.off('pointerupoutside', this.handleGlobalPointerUp, this);
    this.input.off('pointermove', this.handleGlobalPointerMove, this);
    this.events.off('ledger-closed', this.handleLedgerClosed, this);
    this.events.off('language-changed', this.handleLanguageChanged, this);

    if (this.unsubscribeUpdate) {
      this.unsubscribeUpdate();
      this.unsubscribeUpdate = null;
    }
    if (this.updatePulseTween) {
      this.updatePulseTween.stop();
      this.updatePulseTween = null;
    }

    this.tweens.killAll();
    this.lantern.destroy();
    soundEngine.setTension(0);

    const maskGfx = this.archMask.geometryMask;
    this.archMask.destroy();
    if (maskGfx) {
      maskGfx.destroy();
    }
  }
}
