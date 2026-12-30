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
  AMBER_HEX,
  ARCH_RECT,
  BODY_FONT,
  BRASS_HEX,
  DIALOGUE_BAND,
  DISPLAY_FONT,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAHOGANY_HEX,
  PALETTE,
  PARCHMENT_HEX,
  POISON_HEX,
  RUBY_HEX,
  SHADOW_HEX,
  addSymmetricDivider,
  addUiFrame,
  computePortraitPlacement,
  createArchMask,
  createGameText,
} from '../game/Theme';

const SEAL_HOLD_MS = 350;
const SEAL_HIT_RADIUS = 58;
const BREATH_PERIOD_MS = 3800;

interface QuestionRowUI {
  bg: Phaser.GameObjects.Graphics;
  frame: Phaser.GameObjects.NineSlice | Phaser.GameObjects.Graphics;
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
  private muteFrame!: Phaser.GameObjects.NineSlice | Phaser.GameObjects.Graphics;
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
  private qCounterFrame!: Phaser.GameObjects.NineSlice | Phaser.GameObjects.Graphics;
  private ledgerBookContainer!: Phaser.GameObjects.Container;
  private ledgerLabel!: Phaser.GameObjects.Text;
  private ledgerBadgeDot!: Phaser.GameObjects.Graphics;
  private confrontBg!: Phaser.GameObjects.Graphics;
  private confrontFrame!: Phaser.GameObjects.NineSlice | Phaser.GameObjects.Graphics;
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
  private stampFrame!: Phaser.GameObjects.NineSlice | Phaser.GameObjects.Graphics;
  private stampCrest: Phaser.GameObjects.Image | null = null;
  private stampTitle!: Phaser.GameObjects.Text;
  private stampNote!: Phaser.GameObjects.Text;
  private crimsonFlash!: Phaser.GameObjects.Rectangle;

  // Modal & transition flags
  private ledgerOpen = false;
  private resolvingVerdict = false;
  private transitioningVisitor = false;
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
    this.activeHoldSeal = null;
    this.activeHoldPointerId = null;
    this.sealHoldElapsedMs = 0;
    this.latestObservationKey = null;

    this.cameras.main.setBackgroundColor(SHADOW_HEX);
    this.cameras.main.fadeIn(300, 13, 10, 11);

    // 1. Static chamber backdrop
    this.add.image(0, 0, 'chamber_bg').setOrigin(0, 0).setDepth(0);

    // 2. Shared Ottoman pointed-arch mask for portrait
    this.archMask = createArchMask(this, ARCH_RECT);

    // 3. Build header band (0..66)
    this.buildHeaderBand();

    // 4. Build side inspection badge & fleeting lantern hint
    this.buildStageChrome();

    // 5. Build dialogue & cue strip (506..618)
    this.buildDialogueBand();

    // 6. Build interrogation, ledger book & confront bar (626..780)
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

    // Hold-to-stamp wax seal radial amber fire ring
    this.updateSealHold(dt);
  }

  private buildHeaderBand(): void {
    const gfx = this.add.graphics().setDepth(30);
    gfx.lineStyle(1, BRASS_HEX, 0.45);
    gfx.lineBetween(12, 65, GAME_WIDTH - 12, 65);

    this.nightBadgeText = createGameText(this, 16, 6, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '10px',
      color: PALETTE.AMBER,
      letterSpacing: 1.5,
    }).setDepth(31);

    this.visitorNameText = createGameText(this, 16, 20, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
    }).setDepth(31);

    this.visitorTitleText = createGameText(this, 16, 43, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '13px',
      color: PALETTE.PARCHMENT_EDGE,
    }).setDepth(31);

    // Compact EN | TR pill (x: 382..448, y: 7..31)
    this.langPillBg = this.add.graphics().setDepth(30);
    addUiFrame(this, 415, 19, 66, 24, 'ui_border_compact', 10, BRASS_HEX, 0.78, 30);
    this.enText = createGameText(this, 399, 19, 'EN', {
      fontFamily: DISPLAY_FONT,
      fontSize: '10px',
      color: PALETTE.AMBER,
    })
      .setOrigin(0.5)
      .setDepth(31);
    this.trText = createGameText(this, 431, 19, 'TR', {
      fontFamily: DISPLAY_FONT,
      fontSize: '10px',
      color: PALETTE.PARCHMENT_EDGE,
    })
      .setOrigin(0.5)
      .setDepth(31);
    createGameText(this, 415, 18, '|', {
      fontFamily: DISPLAY_FONT,
      fontSize: '10px',
      color: PALETTE.BRASS,
    })
      .setOrigin(0.5)
      .setAlpha(0.65)
      .setDepth(31);

    const enHit = this.add
      .zone(399, 19, 32, 26)
      .setInteractive({ useHandCursor: true })
      .setDepth(32);
    enHit.on('pointerdown', () => this.switchLanguage('en'));

    const trHit = this.add
      .zone(431, 19, 32, 26)
      .setInteractive({ useHandCursor: true })
      .setDepth(32);
    trHit.on('pointerdown', () => this.switchLanguage('tr'));

    // Compact mute toggle pill (x: 454..524, y: 7..31)
    this.muteBg = this.add.graphics().setDepth(30);
    this.muteFrame = addUiFrame(this, 489, 19, 70, 24, 'ui_border_compact', 10, BRASS_HEX, 0.78, 30);
    this.muteIcon = this.textures.exists('icon_sound_on')
      ? this.add
          .image(466, 19, 'icon_sound_on')
          .setDisplaySize(13, 13)
          .setTint(AMBER_HEX)
          .setDepth(31)
      : null;
    this.muteText = createGameText(this, this.muteIcon ? 497 : 489, 19, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: this.muteIcon ? '9.5px' : '10px',
      color: PALETTE.PARCHMENT,
    })
      .setOrigin(0.5)
      .setDepth(31);

    const muteHit = this.add
      .zone(489, 19, 70, 26)
      .setInteractive({ useHandCursor: true })
      .setDepth(32);
    muteHit.on('pointerdown', () => {
      if (this.ledgerOpen) return;
      soundEngine.unlock();
      soundEngine.toggleMute();
      this.refreshHeaderControls();
    });

    // Status row: Unrest | Threat | Caught (x: 274..524, y: 34..62)
    this.unrestLabel = createGameText(this, 316, 35, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '9px',
      color: PALETTE.PARCHMENT_EDGE,
    })
      .setOrigin(0.5, 0)
      .setDepth(31);

    this.threatLabel = createGameText(this, 405, 35, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '9px',
      color: PALETTE.PARCHMENT_EDGE,
    })
      .setOrigin(0.5, 0)
      .setDepth(31);

    this.caughtLabel = createGameText(this, 486, 35, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '9px',
      color: PALETTE.PARCHMENT_EDGE,
    })
      .setOrigin(0.5, 0)
      .setDepth(31);

    this.caughtValue = createGameText(this, 486, 47, '0', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '13px',
      color: PALETTE.AMBER,
    })
      .setOrigin(0.5, 0)
      .setDepth(31);

    this.statusPipsGraphics = this.add.graphics().setDepth(31);

    // Compact pulsing update badge in open header gap (x: 274..374, y: 7..31), shown only when available
    const badgeBg = this.add.graphics();
    badgeBg.fillStyle(RUBY_HEX, 0.96);
    badgeBg.fillRoundedRect(-50, -12, 100, 24, 3);
    const badgeFrame = this.textures.exists('ui_border_compact')
      ? this.add
          .nineslice(0, 0, 'ui_border_compact', undefined, 100, 24, 10, 10, 10, 10)
          .setTint(0xf5d78e)
          .setAlpha(0.95)
      : (() => {
          const g = this.add.graphics();
          g.lineStyle(1.2, 0xf5d78e, 0.95);
          g.strokeRoundedRect(-50, -12, 100, 24, 3);
          return g;
        })();
    const parts: Phaser.GameObjects.GameObject[] = [badgeBg, badgeFrame];
    if (this.textures.exists('icon_update_download')) {
      parts.push(
        this.add
          .image(-36, 0, 'icon_update_download')
          .setDisplaySize(13, 13)
          .setTint(0xf5d78e),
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
        fontSize: '9.5px',
        color: '#F5D78E',
        letterSpacing: 0.6,
      },
    ).setOrigin(0.5);
    parts.push(this.updateText);

    this.updateContainer = this.add.container(324, 19, parts).setDepth(31).setVisible(false);
    this.updateHit = this.add
      .zone(324, 19, 100, 28)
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
      ARCH_RECT.y + ARCH_RECT.height - 16,
      '',
      {
        fontFamily: DISPLAY_FONT,
        fontSize: '10px',
        color: PALETTE.AMBER,
        letterSpacing: 1.4,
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
      .setAlpha(0.76);

    // Subtle vertical brass inspection counter beside lower-right stone arch pillar
    this.zoneBadgeGraphics = this.add.graphics().setDepth(24);
    if (this.textures.exists('icon_lantern')) {
      this.add
        .image(504, 356, 'icon_lantern')
        .setDisplaySize(18, 18)
        .setTint(AMBER_HEX)
        .setAlpha(0.88)
        .setDepth(25);
    }
    addUiFrame(this, 504, 421, 36, 98, 'ui_border_compact', 10, BRASS_HEX, 0.72, 24);
    this.zoneCounterText = createGameText(this, 504, 386, '0/4', {
      fontFamily: DISPLAY_FONT,
      fontSize: '10px',
      color: PALETTE.AMBER,
    })
      .setOrigin(0.5)
      .setDepth(25);

    // Transient revealed zone label floating quietly near top of arch sill
    this.zoneFlashText = createGameText(
      this,
      ARCH_RECT.x + ARCH_RECT.width * 0.5,
      ARCH_RECT.y + 18,
      '',
      {
        fontFamily: DISPLAY_FONT,
        fontSize: '11px',
        color: PALETTE.AMBER,
        letterSpacing: 2,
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
    panel.fillStyle(MAHOGANY_HEX, 0.94);
    panel.fillRoundedRect(x, y, width, height, 3);
    addUiFrame(this, x + width * 0.5, y + height * 0.5, width, height, 'ui_border_ornate', 16, BRASS_HEX, 0.88, 20);

    // Ornate Kenney filigree divider between spoken dialogue and 2-line cue/observation strip
    addSymmetricDivider(this, x + width * 0.5, y + 70, 440, 'ui_divider_filigree', BRASS_HEX, 0.48, 21, 9);

    this.speechText = createGameText(this, x + 18, y + 12, '', {
      fontFamily: BODY_FONT,
      fontSize: '14.5px',
      color: PALETTE.PARCHMENT,
      wordWrap: { width: width - 36 },
      lineSpacing: 2,
    }).setDepth(22);

    this.cueText = createGameText(this, x + 18, y + 75, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '12.5px',
      color: PALETTE.PARCHMENT_EDGE,
      wordWrap: { width: width - 36 },
      lineSpacing: 1,
    }).setDepth(22);
  }

  private buildActionBand(): void {
    const leftX = ACTION_BAND.x;
    const leftW = 348;
    const rowH = 33;
    const rowGap = 5;

    this.questionRows = [];
    for (let i = 0; i < 3; i++) {
      const ry = ACTION_BAND.y + i * (rowH + rowGap);
      const bg = this.add.graphics().setDepth(20);
      const frame = addUiFrame(
        this,
        leftX + leftW * 0.5,
        ry + rowH * 0.5,
        leftW,
        rowH,
        'ui_border_plaque',
        14,
        AMBER_HEX,
        0.65,
        20,
      );
      const text = createGameText(this, leftX + 14, ry + rowH * 0.5, '', {
        fontFamily: BODY_FONT,
        fontSize: '13.5px',
        color: PALETTE.PARCHMENT,
      })
        .setOrigin(0, 0.5)
        .setDepth(21);

      const tag = createGameText(this, leftX + leftW - 12, ry + rowH * 0.5, '', {
        fontFamily: DISPLAY_FONT,
        fontSize: '8.5px',
        color: PALETTE.PARCHMENT_EDGE,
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

    // Bottom-left Confront / Press Contradiction bar (y: 742..778, w: 264)
    this.confrontBg = this.add.graphics().setDepth(20);
    this.confrontFrame = addUiFrame(this, leftX + 132, 760, 264, 36, 'ui_border_plaque', 14, BRASS_HEX, 0.72, 20);
    this.confrontIcon = this.textures.exists('icon_quill_ink')
      ? this.add
          .image(leftX + 19, 760, 'icon_quill_ink')
          .setDisplaySize(16, 16)
          .setTint(BRASS_HEX)
          .setDepth(21)
      : null;
    this.confrontText = createGameText(this, leftX + (this.confrontIcon ? 142 : 132), 760, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '11px',
      color: PALETTE.PARCHMENT,
      letterSpacing: 0.9,
    })
      .setOrigin(0.5)
      .setDepth(21);

    this.confrontHit = this.add
      .zone(leftX + 132, 760, 264, 36)
      .setInteractive({ useHandCursor: true })
      .setDepth(22);
    this.confrontHit.on('pointerdown', () => this.handleConfront());

    // Compact remaining questions counter pill (x: 294..372, y: 742..778)
    this.qCounterBg = this.add.graphics().setDepth(20);
    this.qCounterFrame = addUiFrame(this, 333, 760, 78, 36, 'ui_border_compact', 12, AMBER_HEX, 0.72, 20);
    this.qCounterText = createGameText(this, 333, 760, 'Q: 2/2', {
      fontFamily: DISPLAY_FONT,
      fontSize: '11px',
      color: PALETTE.AMBER,
    })
      .setOrigin(0.5)
      .setDepth(21);

    // Right column: physical leather-bound Ledger Book button (x: 382..516, y: 626..780)
    const bookCx = 449;
    const bookBg = this.add.graphics().setDepth(20);
    bookBg.fillStyle(MAHOGANY_HEX, 0.76);
    bookBg.fillRoundedRect(382, ACTION_BAND.y, 134, ACTION_BAND.height, 3);
    addUiFrame(
      this,
      bookCx,
      ACTION_BAND.y + ACTION_BAND.height * 0.5,
      134,
      ACTION_BAND.height,
      'ui_border_plaque',
      16,
      BRASS_HEX,
      0.85,
      20,
    );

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
          .setTint(0xe8c272)
          .setAlpha(0.96),
      );
    }
    this.ledgerBookContainer = this.add.container(bookCx, 686, bookParts).setDepth(21);

    this.ledgerBadgeDot = this.add.graphics().setDepth(23);

    const banner = this.add.graphics().setDepth(21);
    banner.fillStyle(0x2e1714, 0.94);
    banner.fillRoundedRect(392, 744, 114, 28, 3);
    addUiFrame(this, bookCx, 758, 114, 28, 'ui_border_compact', 10, AMBER_HEX, 0.78, 21);

    this.ledgerLabel = createGameText(this, bookCx, 758, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '11.5px',
      color: PALETTE.AMBER,
      letterSpacing: 1.5,
    })
      .setOrigin(0.5)
      .setDepth(22);

    const ledgerHit = this.add
      .zone(bookCx, ACTION_BAND.y + ACTION_BAND.height * 0.5, 134, ACTION_BAND.height)
      .setInteractive({ useHandCursor: true })
      .setDepth(24);

    ledgerHit.on('pointerover', () => {
      if (this.ledgerOpen || this.resolvingVerdict) return;
      this.tweens.add({ targets: this.ledgerBookContainer, scale: 1.05, duration: 120 });
    });
    ledgerHit.on('pointerout', () => {
      this.tweens.add({ targets: this.ledgerBookContainer, scale: 1.0, duration: 120 });
    });
    ledgerHit.on('pointerdown', () => this.openLedger());
  }

  private buildDeskBand(): void {
    this.add.image(0, 788, 'walnut_desk').setOrigin(0, 0).setDepth(20);

    this.holdHintText = createGameText(this, GAME_WIDTH * 0.5, 810, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '10.5px',
      color: '#C8A972',
      stroke: '#0D0A0B',
      strokeThickness: 2,
      letterSpacing: 2,
    })
      .setOrigin(0.5)
      .setAlpha(0.96)
      .setDepth(21);

    this.sealRingGraphics = this.add.graphics().setDepth(26);

    const sealY = 874;
    const sealSpecs: Array<{
      verdict: Verdict;
      key: string;
      iconKey: string;
      tint: number;
      shadowTint: number;
      x: number;
    }> = [
      { verdict: 'ADMIT', key: 'seal_admit', iconKey: 'icon_seal_admit', tint: 0xe6c67a, shadowTint: 0x0a1914, x: 112 },
      { verdict: 'DISMISS', key: 'seal_dismiss', iconKey: 'icon_seal_dismiss', tint: 0xf0ca7b, shadowTint: 0x1d1105, x: 270 },
      { verdict: 'GUARDS', key: 'seal_guards', iconKey: 'icon_seal_guards', tint: 0xe6bf7a, shadowTint: 0x1b0406, x: 428 },
    ];

    this.seals = sealSpecs.map((spec) => {
      const waxImg = this.add.image(0, 0, spec.key);
      const parts: Phaser.GameObjects.GameObject[] = [waxImg];
      if (this.textures.exists(spec.iconKey)) {
        parts.push(
          this.add.image(1.5, 1.8, spec.iconKey).setDisplaySize(40, 40).setTint(spec.shadowTint).setAlpha(0.9),
          this.add.image(0, 0, spec.iconKey).setDisplaySize(40, 40).setTint(spec.tint),
        );
      }
      const sprite = this.add.container(spec.x, sealY, parts).setDepth(22);
      const label = createGameText(this, spec.x, 940, '', {
        fontFamily: DISPLAY_FONT,
        fontStyle: 'bold',
        fontSize: '11.5px',
        color: PALETTE.PARCHMENT,
        letterSpacing: 1,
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
        label,
        hit,
      };

      hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (this.ledgerOpen || this.resolvingVerdict || this.transitioningVisitor) {
          return;
        }
        soundEngine.unlock();
        this.activeHoldSeal = sealUI;
        this.activeHoldPointerId = pointer.id;
        this.sealHoldElapsedMs = 0;
        this.tweens.killTweensOf(sealUI.sprite);
        this.tweens.add({
          targets: sealUI.sprite,
          scale: 0.94,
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

    this.stampContainer = this.add
      .container(GAME_WIDTH * 0.5, 466)
      .setDepth(46)
      .setVisible(false);

    this.stampBg = this.add.graphics();
    this.stampFrame = this.textures.exists('ui_border_ornate')
      ? this.add.nineslice(0, 0, 'ui_border_ornate', undefined, 372, 108, 16, 16, 16, 16)
      : this.add.graphics();
    this.stampCrest = this.textures.exists('icon_wax_seal')
      ? this.add.image(0, -48, 'icon_wax_seal').setDisplaySize(24, 24).setTint(AMBER_HEX)
      : null;

    this.stampTitle = createGameText(this, 0, -16, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '25px',
      color: PALETTE.AMBER,
      letterSpacing: 3,
      align: 'center',
    }).setOrigin(0.5);

    this.stampNote = createGameText(this, 0, 24, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '15px',
      color: PALETTE.PARCHMENT,
      align: 'center',
      wordWrap: { width: 332 },
    }).setOrigin(0.5);

    const stampChildren: Phaser.GameObjects.GameObject[] = [this.stampBg, this.stampFrame];
    if (this.stampCrest) {
      stampChildren.push(this.stampCrest);
    }
    stampChildren.push(this.stampTitle, this.stampNote);
    this.stampContainer.add(stampChildren);
  }

  private loadCurrentVisitor(): void {
    const visitor = this.engine.getCurrentVisitor();
    const state = this.engine.getState();

    this.latestObservationKey = null;
    this.stampContainer.setVisible(false);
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
        scale: 1.0,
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

    // Glowing amber fire progress ring around held wax seal
    this.sealRingGraphics.lineStyle(7, AMBER_HEX, 0.22);
    this.sealRingGraphics.beginPath();
    this.sealRingGraphics.arc(x, y, 56, startAngle, endAngle, false);
    this.sealRingGraphics.strokePath();

    this.sealRingGraphics.lineStyle(3.4, AMBER_HEX, 0.96);
    this.sealRingGraphics.beginPath();
    this.sealRingGraphics.arc(x, y, 56, startAngle, endAngle, false);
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

    if (isAssassinated) {
      soundEngine.playDagger();
      this.cameras.main.shake(220, 0.011);
      this.crimsonFlash.setAlpha(0.45);
      this.tweens.add({
        targets: this.crimsonFlash,
        alpha: 0.72,
        duration: 460,
        ease: 'Quad.easeIn',
      });
    } else {
      soundEngine.playSealThump();
      this.cameras.main.shake(140, 0.006);
    }

    // Embossed verdict plaque color matched to verdict / outcome severity
    const borderHex =
      isAssassinated || verdict === 'GUARDS'
        ? RUBY_HEX
        : verdict === 'ADMIT'
          ? POISON_HEX
          : AMBER_HEX;
    const titleColor =
      isAssassinated || verdict === 'GUARDS'
        ? '#E36B6E'
        : verdict === 'ADMIT'
          ? '#7ABFA5'
          : PALETTE.AMBER;

    this.stampBg.clear();
    this.stampBg.fillStyle(SHADOW_HEX, 0.94);
    this.stampBg.fillRoundedRect(-186, -54, 372, 108, 4);
    if (this.stampFrame instanceof Phaser.GameObjects.NineSlice) {
      this.stampFrame.setTint(borderHex).setAlpha(0.95);
    } else {
      this.stampFrame.clear();
      this.stampFrame.lineStyle(2.4, borderHex, 0.95);
      this.stampFrame.strokeRoundedRect(-186, -54, 372, 108, 6);
    }
    if (this.stampCrest) {
      const crestKey = isAssassinated && this.textures.exists('icon_dagger') ? 'icon_dagger' : 'icon_wax_seal';
      if (this.textures.exists(crestKey)) {
        this.stampCrest.setTexture(crestKey).setTint(isAssassinated ? 0xe36b6e : borderHex);
      }
    }

    this.stampTitle
      .setText(res.stampKey ? t(lang, res.stampKey) : verdict)
      .setColor(titleColor);
    this.stampNote.setText(res.noteKey ? t(lang, res.noteKey) : '');

    this.stampContainer.setVisible(true).setScale(1.16).setAlpha(0);
    this.tweens.add({
      targets: this.stampContainer,
      scale: 1.0,
      alpha: 1,
      duration: 150,
      ease: 'Back.easeOut',
    });

    this.refreshHeaderControls();

    const waitMs = isAssassinated ? 560 : res.isGameOver ? 880 : 1020;
    this.time.delayedCall(waitMs, () => {
      if (!this.sys.isActive()) {
        return;
      }
      if (res.isGameOver) {
        this.cameras.main.fadeOut(320, 13, 10, 11);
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
    const visitor = this.engine.getCurrentVisitor();
    const lang = state.language;
    const totalVisitors = this.engine.getNight().visitors.length;

    this.nightBadgeText.setText(
      `${t(lang, 'ui.night_badge')}  ·  ${state.visitorIndex + 1}/${totalVisitors}`,
    );
    this.visitorNameText.setText(t(lang, visitor.nameKey));
    this.visitorTitleText.setText(t(lang, visitor.titleKey));

    // Language toggle pill
    this.langPillBg.clear();
    this.langPillBg.fillStyle(MAHOGANY_HEX, 0.9);
    this.langPillBg.fillRoundedRect(382, 7, 66, 24, 3);
    this.enText.setColor(lang === 'en' ? PALETTE.AMBER : PALETTE.PARCHMENT_EDGE);
    this.trText.setColor(lang === 'tr' ? PALETTE.AMBER : PALETTE.PARCHMENT_EDGE);

    // Mute pill
    const muted = soundEngine.isMuted();
    this.muteBg.clear();
    this.muteBg.fillStyle(muted ? 0x351416 : MAHOGANY_HEX, 0.92);
    this.muteBg.fillRoundedRect(454, 7, 70, 24, 3);
    if (this.muteFrame instanceof Phaser.GameObjects.NineSlice) {
      this.muteFrame.setTint(muted ? RUBY_HEX : BRASS_HEX).setAlpha(muted ? 0.92 : 0.78);
    } else {
      this.muteFrame.clear();
      this.muteFrame.lineStyle(1, muted ? RUBY_HEX : BRASS_HEX, 0.65);
      this.muteFrame.strokeRoundedRect(454, 7, 70, 24, 4);
    }
    if (this.muteIcon) {
      const iconKey = muted ? 'icon_sound_off' : 'icon_sound_on';
      if (this.textures.exists(iconKey)) {
        this.muteIcon.setTexture(iconKey).setTint(muted ? 0xe38484 : AMBER_HEX);
      }
    }
    this.muteText
      .setText(t(lang, muted ? 'ui.sound_off' : 'ui.sound_on'))
      .setColor(muted ? '#E38484' : PALETTE.PARCHMENT);

    // Unrest, Threat, Caught counters
    this.unrestLabel.setText(t(lang, 'ui.unrest'));
    this.threatLabel.setText(t(lang, 'ui.threat'));
    this.caughtLabel.setText(t(lang, 'ui.caught'));
    this.caughtValue.setText(String(state.assassinsCaught));

    this.statusPipsGraphics.clear();
    this.drawDiamondPipPair(316, 54, state.unrest, RUBY_HEX);
    this.drawDiamondPipPair(405, 54, state.threat, POISON_HEX);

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

  private drawDiamondPipPair(centerX: number, centerY: number, count: number, fillHex: number): void {
    const offsets = [-10, 10];
    for (let i = 0; i < 2; i++) {
      const dx = centerX + offsets[i];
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
        this.statusPipsGraphics.lineStyle(1, AMBER_HEX, 0.78);
      } else {
        this.statusPipsGraphics.fillStyle(SHADOW_HEX, 0.85);
        this.statusPipsGraphics.fillPath();
        this.statusPipsGraphics.lineStyle(1, BRASS_HEX, 0.5);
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
    this.zoneBadgeGraphics.fillStyle(MAHOGANY_HEX, 0.86);
    this.zoneBadgeGraphics.fillRoundedRect(486, 372, 36, 98, 3);

    this.zoneCounterText.setText(`${revealedCount}/${total}`);

    for (let i = 0; i < total; i++) {
      const py = 408 + i * 16;
      const isFound = i < revealedCount;
      this.zoneBadgeGraphics.fillStyle(isFound ? AMBER_HEX : SHADOW_HEX, isFound ? 0.92 : 0.9);
      this.zoneBadgeGraphics.fillCircle(504, py, 4);
      this.zoneBadgeGraphics.lineStyle(1, isFound ? PARCHMENT_HEX : BRASS_HEX, isFound ? 0.9 : 0.45);
      this.zoneBadgeGraphics.strokeCircle(504, py, 4);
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
        .setColor(PALETTE.AMBER);
    } else {
      this.cueText
        .setText(t(lang, interaction.activeCueKey))
        .setColor(PALETTE.PARCHMENT_EDGE);
    }
  }

  private refreshQuestions(): void {
    const state = this.engine.getState();
    const visitor: VisitorData = this.engine.getCurrentVisitor();
    const lang = state.language;
    const asked = state.currentInteraction.askedQuestionIds;
    const remaining = Math.max(0, MAX_QUESTIONS_PER_VISITOR - asked.length);

    this.qCounterBg.clear();
    this.qCounterBg.fillStyle(MAHOGANY_HEX, 0.92);
    this.qCounterBg.fillRoundedRect(294, 742, 78, 36, 3);
    if (this.qCounterFrame instanceof Phaser.GameObjects.NineSlice) {
      this.qCounterFrame
        .setTint(remaining > 0 ? AMBER_HEX : BRASS_HEX)
        .setAlpha(remaining > 0 ? 0.78 : 0.42);
    } else {
      this.qCounterFrame.clear();
      this.qCounterFrame.lineStyle(1, remaining > 0 ? AMBER_HEX : BRASS_HEX, remaining > 0 ? 0.6 : 0.35);
      this.qCounterFrame.strokeRoundedRect(294, 742, 78, 36, 4);
    }

    this.qCounterText
      .setText(`${t(lang, 'ui.questions_left')} ${remaining}/${MAX_QUESTIONS_PER_VISITOR}`)
      .setColor(remaining > 0 ? PALETTE.AMBER : PALETTE.PARCHMENT_EDGE);

    for (let i = 0; i < this.questionRows.length; i++) {
      const row = this.questionRows[i];
      const q = visitor.questions[i];
      if (!q) {
        row.questionId = '';
        row.bg.clear();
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
      row.bg.fillStyle(isAsked ? 0x171111 : MAHOGANY_HEX, isDisabled ? 0.56 : 0.94);
      row.bg.fillRoundedRect(ACTION_BAND.x, row.y, 348, row.h, 3);
      row.frame.setVisible(true);
      if (row.frame instanceof Phaser.GameObjects.NineSlice) {
        row.frame
          .setTint(isDisabled ? BRASS_HEX : AMBER_HEX)
          .setAlpha(isDisabled ? 0.34 : 0.76);
      } else {
        row.frame.clear();
        row.frame.lineStyle(1, isDisabled ? BRASS_HEX : AMBER_HEX, isDisabled ? 0.28 : 0.54);
        row.frame.strokeRoundedRect(ACTION_BAND.x, row.y, 348, row.h, 3);
      }

      row.text
        .setVisible(true)
        .setText(t(lang, q.textKey))
        .setColor(isDisabled ? PALETTE.PARCHMENT_EDGE : PALETTE.PARCHMENT)
        .setAlpha(isDisabled ? 0.58 : 1);

      if (isAsked) {
        row.tag.setVisible(true).setText(t(lang, 'ui.asked_tag')).setAlpha(0.75);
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
    const x = ACTION_BAND.x;
    const y = 742;
    const w = 264;
    const h = 36;

    if (!check.allowed) {
      const done = interaction.confronted || interaction.pressedContradiction;
      this.confrontBg.fillStyle(0x211715, 0.9);
      this.confrontBg.fillRoundedRect(x, y, w, h, 3);
      if (this.confrontFrame instanceof Phaser.GameObjects.NineSlice) {
        this.confrontFrame.setTint(BRASS_HEX).setAlpha(0.56);
      } else {
        this.confrontFrame.clear();
        this.confrontFrame.lineStyle(1.1, BRASS_HEX, 0.56);
        this.confrontFrame.strokeRoundedRect(x, y, w, h, 4);
      }
      if (this.confrontIcon) {
        this.confrontIcon.setTint(BRASS_HEX).setAlpha(0.52);
      }

      this.confrontText
        .setText(t(lang, done ? 'ui.confronted_done' : 'ui.confront_locked'))
        .setColor('#C2AE88')
        .setAlpha(0.92);
      this.confrontHit.disableInteractive();
      return;
    }

    if (check.mode === 'PRESS_CONTRADICTION') {
      // Glowing crimson-gold upgrade after matching contradiction in Ledger
      this.confrontBg.fillStyle(RUBY_HEX, 0.96);
      this.confrontBg.fillRoundedRect(x, y, w, h, 3);
      if (this.confrontFrame instanceof Phaser.GameObjects.NineSlice) {
        this.confrontFrame.setTint(0xf5d78e).setAlpha(0.96);
      } else {
        this.confrontFrame.clear();
        this.confrontFrame.lineStyle(2, AMBER_HEX, 0.95);
        this.confrontFrame.strokeRoundedRect(x, y, w, h, 4);
      }
      if (this.confrontIcon) {
        this.confrontIcon.setTint(0xf5d78e).setAlpha(1);
      }

      this.confrontText
        .setText(t(lang, 'ui.press_contradiction_btn'))
        .setColor('#F5D78E')
        .setAlpha(1);
    } else {
      this.confrontBg.fillStyle(0x422a16, 0.96);
      this.confrontBg.fillRoundedRect(x, y, w, h, 3);
      if (this.confrontFrame instanceof Phaser.GameObjects.NineSlice) {
        this.confrontFrame.setTint(AMBER_HEX).setAlpha(0.88);
      } else {
        this.confrontFrame.clear();
        this.confrontFrame.lineStyle(1.4, AMBER_HEX, 0.78);
        this.confrontFrame.strokeRoundedRect(x, y, w, h, 4);
      }
      if (this.confrontIcon) {
        this.confrontIcon.setTint(AMBER_HEX).setAlpha(0.95);
      }

      this.confrontText
        .setText(t(lang, 'ui.confront_btn'))
        .setColor(PALETTE.AMBER)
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
      this.ledgerBadgeDot.fillCircle(494, 646, 8);
      this.ledgerBadgeDot.lineStyle(1.4, AMBER_HEX, 0.95);
      this.ledgerBadgeDot.strokeCircle(494, 646, 8);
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
    const lang = this.engine.getState().language;
    this.holdHintText.setText(t(lang, 'ui.hold_seal_hint'));

    for (const seal of this.seals) {
      const key =
        seal.verdict === 'ADMIT'
          ? 'ui.seal_admit'
          : seal.verdict === 'DISMISS'
            ? 'ui.seal_dismiss'
            : 'ui.seal_guards';
      seal.label.setText(t(lang, key));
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
