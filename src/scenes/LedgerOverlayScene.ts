import Phaser from 'phaser';
import { LedgerEngine } from '../engine/LedgerEngine';
import type { CrossCheckTargetId, Language } from '../engine/types';
import { t } from '../data/locales';
import { NIGHT_1 } from '../data/nights/night1';
import { soundEngine } from '../audio/SoundEngine';
import {
  AMBER_HEX,
  BODY_FONT,
  DISPLAY_FONT,
  GAME_HEIGHT,
  GAME_WIDTH,
  INK_DARK_HEX,
  INK_FADED_HEX,
  PALETTE,
  RUBY_HEX,
  VEIL_HEX,
  addSymmetricDivider,
  addUiFrame,
  createGameText,
} from '../game/Theme';

type OverlayTab = 'LEDGER' | 'SPY';

interface EntryRowUI {
  targetId: CrossCheckTargetId;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  frame: Phaser.GameObjects.NineSlice | Phaser.GameObjects.Graphics;
  markGraphics: Phaser.GameObjects.Graphics;
  markSeal: Phaser.GameObjects.Image | null;
  markCheck: Phaser.GameObjects.Graphics;
  headerText: Phaser.GameObjects.Text;
  bodyText: Phaser.GameObjects.Text;
  hit: Phaser.GameObjects.Zone;
  baseX: number;
  width: number;
  height: number;
}

export class LedgerOverlayScene extends Phaser.Scene {
  private engine!: LedgerEngine;
  private activeTab: OverlayTab = 'LEDGER';

  private titleText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private closeText!: Phaser.GameObjects.Text;
  private enText!: Phaser.GameObjects.Text;
  private trText!: Phaser.GameObjects.Text;
  private langBg!: Phaser.GameObjects.Graphics;

  private tabLedgerBg!: Phaser.GameObjects.Graphics;
  private tabLedgerFrame!: Phaser.GameObjects.NineSlice | Phaser.GameObjects.Graphics;
  private tabLedgerText!: Phaser.GameObjects.Text;
  private tabLedgerIcon: Phaser.GameObjects.Image | null = null;
  private tabSpyBg!: Phaser.GameObjects.Graphics;
  private tabSpyFrame!: Phaser.GameObjects.NineSlice | Phaser.GameObjects.Graphics;
  private tabSpyText!: Phaser.GameObjects.Text;
  private tabSpyIcon: Phaser.GameObjects.Image | null = null;
  private tabDots!: Phaser.GameObjects.Graphics;

  private ledgerRowsContainer!: Phaser.GameObjects.Container;
  private spyRowsContainer!: Phaser.GameObjects.Container;
  private ledgerRows: EntryRowUI[] = [];
  private spyRows: EntryRowUI[] = [];

  private obsHeaderText!: Phaser.GameObjects.Text;
  private obsLines: Phaser.GameObjects.Text[] = [];

  private customHintKey: string | null = null;
  private customHintColor: string = PALETTE.INK_FADED;
  private closing = false;

  constructor() {
    super({ key: 'LedgerOverlayScene' });
  }

  create(): void {
    const existing = this.registry.get('engine') as LedgerEngine | undefined;
    this.engine = existing ?? new LedgerEngine(NIGHT_1, 'en');
    this.registry.set('engine', this.engine);

    this.activeTab = 'LEDGER';
    this.customHintKey = null;
    this.customHintColor = PALETTE.INK_FADED;
    this.closing = false;

    // Dark input-absorbing backdrop so zero clicks leak to ChamberScene
    this.add
      .rectangle(GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5, GAME_WIDTH, GAME_HEIGHT, VEIL_HEX, 0.78)
      .setInteractive();

    // Physical aged parchment folio (492x888 centered at 270, 480)
    const parchment = this.add
      .image(GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5, 'parchment_bg')
      .setInteractive();
    void parchment;

    // Ornate Kenney CC0 inner folio frame
    addUiFrame(this, GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5, 468, 864, 'ui_border_ornate', 16, INK_FADED_HEX, 0.58, 1);

    // Top folio header bar (y: 64..108)
    this.titleText = createGameText(this, 52, 74, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '17px',
      color: PALETTE.INK_DARK,
      letterSpacing: 1.5,
    }).setDepth(3);

    // Compact EN | TR toggle inside folio header (x: 336..402, y: 68..96)
    this.langBg = this.add.graphics().setDepth(2);
    addUiFrame(this, 369, 82, 66, 28, 'ui_border_compact', 10, INK_FADED_HEX, 0.72, 3);
    this.enText = createGameText(this, 353, 82, 'EN', {
      fontFamily: DISPLAY_FONT,
      fontSize: '10px',
      color: PALETTE.INK_DARK,
    })
      .setOrigin(0.5)
      .setDepth(4);
    this.trText = createGameText(this, 385, 82, 'TR', {
      fontFamily: DISPLAY_FONT,
      fontSize: '10px',
      color: PALETTE.INK_FADED,
    })
      .setOrigin(0.5)
      .setDepth(4);
    createGameText(this, 369, 81, '|', {
      fontFamily: DISPLAY_FONT,
      fontSize: '10px',
      color: PALETTE.INK_FADED,
    })
      .setOrigin(0.5)
      .setDepth(4);

    this.add
      .zone(353, 82, 32, 28)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.switchLanguage('en'));
    this.add
      .zone(385, 82, 32, 28)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.switchLanguage('tr'));

    // Close wax/brass RETURN button (x: 410..492, y: 68..96)
    const closeBg = this.add.graphics().setDepth(2);
    closeBg.fillStyle(RUBY_HEX, 0.96);
    closeBg.fillRoundedRect(410, 68, 82, 28, 3);
    addUiFrame(this, 451, 82, 82, 28, 'ui_border_compact', 10, AMBER_HEX, 0.9, 3);

    this.closeText = createGameText(this, 451, 82, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '10.5px',
      color: '#F3D695',
      letterSpacing: 1,
    })
      .setOrigin(0.5)
      .setDepth(4);

    this.add
      .zone(451, 82, 82, 32)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.closeOverlay());

    // Kenney sepia filigree header divider
    addSymmetricDivider(this, GAME_WIDTH * 0.5, 106, 444, 'ui_divider_filigree', INK_FADED_HEX, 0.62, 2, 10);

    // Contextual feedback hint line (y: 112..140)
    this.hintText = createGameText(this, GAME_WIDTH * 0.5, 125, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '13.5px',
      color: PALETTE.INK_FADED,
      align: 'center',
      wordWrap: { width: 432 },
    })
      .setOrigin(0.5)
      .setDepth(3);

    // Stitched parchment tabs (y: 148..190)
    this.tabLedgerBg = this.add.graphics().setDepth(2);
    this.tabLedgerFrame = addUiFrame(this, 156, 169, 216, 42, 'ui_border_compact', 12, INK_DARK_HEX, 0.85, 3);
    this.tabLedgerIcon = this.textures.exists('icon_ledger')
      ? this.add.image(68, 169, 'icon_ledger').setDisplaySize(16, 16).setTint(INK_FADED_HEX).setDepth(4)
      : null;
    this.tabLedgerText = createGameText(this, 164, 169, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '11px',
      color: PALETTE.INK_DARK,
      letterSpacing: 0.7,
    })
      .setOrigin(0.5)
      .setDepth(4);
    this.add
      .zone(156, 169, 216, 42)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.switchTab('LEDGER'));

    this.tabSpyBg = this.add.graphics().setDepth(2);
    this.tabSpyFrame = addUiFrame(this, 384, 169, 216, 42, 'ui_border_compact', 12, INK_FADED_HEX, 0.68, 3);
    this.tabSpyIcon = this.textures.exists('icon_spy_report')
      ? this.add.image(296, 169, 'icon_spy_report').setDisplaySize(16, 16).setTint(INK_FADED_HEX).setDepth(4)
      : null;
    this.tabSpyText = createGameText(this, 392, 169, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '11px',
      color: PALETTE.INK_FADED,
      letterSpacing: 0.7,
    })
      .setOrigin(0.5)
      .setDepth(4);
    this.add
      .zone(384, 169, 216, 42)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.switchTab('SPY'));

    this.tabDots = this.add.graphics().setDepth(5);

    // Build rows for Chamber Ledger (4 records) and Spy Report (3 items)
    this.ledgerRowsContainer = this.add.container(0, 0).setDepth(3);
    this.spyRowsContainer = this.add.container(0, 0).setDepth(3);
    this.buildRows();

    // Compact Lantern Notes footer (y: 676..898)
    addSymmetricDivider(this, GAME_WIDTH * 0.5, 678, 444, 'ui_divider_filigree', INK_FADED_HEX, 0.62, 2, 10);
    if (this.textures.exists('icon_lantern')) {
      this.add
        .image(58, 697, 'icon_lantern')
        .setDisplaySize(15, 15)
        .setTint(INK_FADED_HEX)
        .setAlpha(0.92)
        .setDepth(3);
    }

    this.obsHeaderText = createGameText(this, 72, 690, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '11.5px',
      color: PALETTE.INK_FADED,
      letterSpacing: 1.5,
    }).setDepth(3);

    this.obsLines = [];
    for (let i = 0; i < 4; i++) {
      const line = createGameText(this, 52, 714 + i * 44, '', {
        fontFamily: BODY_FONT,
        fontSize: '13.5px',
        color: PALETTE.INK_DARK,
        wordWrap: { width: 436 },
        lineSpacing: 1,
      }).setDepth(3);
      this.obsLines.push(line);
    }

    this.refreshAll();
  }

  private buildRows(): void {
    const night = this.engine.getNight();
    const rowX = 48;
    const rowW = 444;

    // 4 Chamber Ledger rows (y: 204..642)
    this.ledgerRows = night.visitors.map((visitor, idx) => {
      const rowH = 102;
      const ry = 204 + idx * (rowH + 10);
      const ui = this.createRow(visitor.ledgerEntryId, rowX, ry, rowW, rowH);
      this.ledgerRowsContainer.add(ui.container);
      return ui;
    });

    // 3 Spy Report rows (y: 204..592)
    this.spyRows = night.spyReport.map((item, idx) => {
      const rowH = 120;
      const ry = 204 + idx * (rowH + 14);
      const ui = this.createRow(item.id, rowX, ry, rowW, rowH);
      this.spyRowsContainer.add(ui.container);
      return ui;
    });
  }

  private createRow(
    targetId: CrossCheckTargetId,
    x: number,
    y: number,
    width: number,
    height: number,
  ): EntryRowUI {
    const container = this.add.container(x, y);
    const bg = this.add.graphics();
    const frame = this.textures.exists('ui_border_filigree')
      ? this.add
          .nineslice(width * 0.5, height * 0.5, 'ui_border_filigree', undefined, width, height, 16, 16, 16, 16)
          .setTint(INK_FADED_HEX)
          .setAlpha(0.48)
      : this.add.graphics();
    const markGraphics = this.add.graphics();
    const markSeal = this.textures.exists('icon_wax_seal')
      ? this.add
          .image(width - 26, 26, 'icon_wax_seal')
          .setDisplaySize(28, 28)
          .setTint(RUBY_HEX)
          .setAlpha(0.95)
          .setVisible(false)
      : null;
    const markCheck = this.add.graphics();

    const headerText = createGameText(this, 16, 12, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '12px',
      color: PALETTE.RUBY,
      letterSpacing: 1,
    });

    const bodyText = createGameText(this, 16, 34, '', {
      fontFamily: BODY_FONT,
      fontSize: '15px',
      color: PALETTE.INK_DARK,
      wordWrap: { width: width - 54 },
      lineSpacing: 3,
    });

    const hit = this.add
      .zone(width * 0.5, height * 0.5, width, height)
      .setInteractive({ useHandCursor: true });

    const children: Phaser.GameObjects.GameObject[] = [bg, frame, headerText, bodyText, markGraphics];
    if (markSeal) {
      children.push(markSeal);
    }
    children.push(markCheck, hit);

    const ui: EntryRowUI = {
      targetId,
      container,
      bg,
      frame,
      markGraphics,
      markSeal,
      markCheck,
      headerText,
      bodyText,
      hit,
      baseX: x,
      width,
      height,
    };

    hit.on('pointerdown', () => this.handleRowTap(ui));
    container.add(children);
    return ui;
  }

  private switchTab(tab: OverlayTab): void {
    if (this.activeTab === tab) {
      return;
    }
    soundEngine.playParchment();
    this.activeTab = tab;
    this.refreshTabs();
  }

  private switchLanguage(lang: Language): void {
    soundEngine.playParchment();
    this.engine.setLanguage(lang);
    this.scene.get('ChamberScene').events.emit('language-changed');
    this.refreshAll();
  }

  private handleRowTap(row: EntryRowUI): void {
    const res = this.engine.markCrossCheck(row.targetId);

    if (res.matched && !res.alreadyMatched) {
      soundEngine.playContradictionInk();
      this.customHintKey = 'ui.contradiction_marked';
      this.customHintColor = PALETTE.RUBY;
      this.refreshAll();
      return;
    }

    if (res.alreadyMatched) {
      this.customHintKey = 'ui.contradiction_marked';
      this.customHintColor = PALETTE.RUBY;
      this.refreshHint();
      return;
    }

    soundEngine.playContradictionReject();
    if (res.needsEvidence) {
      this.customHintKey = 'ui.needs_evidence_hint';
      this.customHintColor = PALETTE.RUBY;
    } else if (res.reason === 'NO_CONTRADICTION') {
      this.customHintKey = 'ui.no_contradiction_hint';
      this.customHintColor = PALETTE.INK_FADED;
    } else {
      this.customHintKey = 'ui.wrong_row_hint';
      this.customHintColor = PALETTE.RUBY;
    }

    if (res.shake) {
      this.tweens.killTweensOf(row.container);
      row.container.x = row.baseX;
      this.tweens.add({
        targets: row.container,
        x: row.baseX + 6,
        duration: 42,
        yoyo: true,
        repeat: 2,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          row.container.x = row.baseX;
        },
      });
    }

    this.refreshHint();
  }

  private refreshAll(): void {
    const state = this.engine.getState();
    const lang = state.language;

    this.titleText.setText(t(lang, 'ui.ledger_title'));
    this.closeText.setText(t(lang, 'ui.close_ledger'));
    this.obsHeaderText.setText(t(lang, 'ui.observations_header'));

    this.langBg.clear();
    this.langBg.fillStyle(0xc8b28c, 0.92);
    this.langBg.fillRoundedRect(336, 68, 66, 28, 3);
    this.enText.setColor(lang === 'en' ? PALETTE.RUBY : PALETTE.INK_FADED);
    this.trText.setColor(lang === 'tr' ? PALETTE.RUBY : PALETTE.INK_FADED);

    this.refreshHint();
    this.refreshTabs();
    this.refreshRows();
    this.refreshObservations();
  }

  private refreshHint(): void {
    const state = this.engine.getState();
    const lang = state.language;

    if (state.currentInteraction.contradictionMatched) {
      this.hintText
        .setText(t(lang, 'ui.contradiction_marked'))
        .setColor(PALETTE.RUBY);
      return;
    }

    if (this.customHintKey) {
      this.hintText.setText(t(lang, this.customHintKey)).setColor(this.customHintColor);
    } else {
      this.hintText.setText(t(lang, 'ui.tap_contradiction_hint')).setColor(PALETTE.INK_FADED);
    }
  }

  private refreshTabs(): void {
    const state = this.engine.getState();
    const lang = state.language;
    const markedId = state.currentInteraction.markedTargetId;

    this.tabLedgerText.setText(t(lang, 'ui.tab_ledger'));
    this.tabSpyText.setText(t(lang, 'ui.tab_spy'));

    const isLedger = this.activeTab === 'LEDGER';
    this.tabLedgerBg.clear();
    this.tabLedgerBg.fillStyle(isLedger ? 0xdfd0b2 : 0xbca37a, isLedger ? 0.95 : 0.72);
    this.tabLedgerBg.fillRoundedRect(48, 148, 216, 42, 3);
    if (this.tabLedgerFrame instanceof Phaser.GameObjects.NineSlice) {
      this.tabLedgerFrame
        .setTint(isLedger ? INK_DARK_HEX : INK_FADED_HEX)
        .setAlpha(isLedger ? 0.88 : 0.56);
    } else {
      this.tabLedgerFrame.clear();
      this.tabLedgerFrame.lineStyle(isLedger ? 1.5 : 1, isLedger ? INK_DARK_HEX : INK_FADED_HEX, 0.65);
      this.tabLedgerFrame.strokeRoundedRect(48, 148, 216, 42, 3);
    }
    if (this.tabLedgerIcon) {
      this.tabLedgerIcon
        .setTint(isLedger ? RUBY_HEX : INK_FADED_HEX)
        .setAlpha(isLedger ? 0.95 : 0.68);
    }
    this.tabLedgerText.setColor(isLedger ? PALETTE.INK_DARK : PALETTE.INK_FADED);

    this.tabSpyBg.clear();
    this.tabSpyBg.fillStyle(!isLedger ? 0xdfd0b2 : 0xbca37a, !isLedger ? 0.95 : 0.72);
    this.tabSpyBg.fillRoundedRect(276, 148, 216, 42, 3);
    if (this.tabSpyFrame instanceof Phaser.GameObjects.NineSlice) {
      this.tabSpyFrame
        .setTint(!isLedger ? INK_DARK_HEX : INK_FADED_HEX)
        .setAlpha(!isLedger ? 0.88 : 0.56);
    } else {
      this.tabSpyFrame.clear();
      this.tabSpyFrame.lineStyle(!isLedger ? 1.5 : 1, !isLedger ? INK_DARK_HEX : INK_FADED_HEX, 0.65);
      this.tabSpyFrame.strokeRoundedRect(276, 148, 216, 42, 3);
    }
    if (this.tabSpyIcon) {
      this.tabSpyIcon
        .setTint(!isLedger ? RUBY_HEX : INK_FADED_HEX)
        .setAlpha(!isLedger ? 0.95 : 0.68);
    }
    this.tabSpyText.setColor(!isLedger ? PALETTE.INK_DARK : PALETTE.INK_FADED);

    this.tabDots.clear();
    if (markedId) {
      const markedOnLedger = markedId.startsWith('ledger_');
      const dotX = markedOnLedger ? 250 : 478;
      this.tabDots.fillStyle(RUBY_HEX, 1);
      this.tabDots.fillCircle(dotX, 160, 5);
    }

    this.ledgerRowsContainer.setVisible(isLedger);
    this.spyRowsContainer.setVisible(!isLedger);
  }

  private refreshRows(): void {
    const state = this.engine.getState();
    const lang = state.language;
    const night = this.engine.getNight();
    const markedId = state.currentInteraction.markedTargetId;

    this.ledgerRows.forEach((row, idx) => {
      const visitor = night.visitors[idx];
      const isMarked = markedId === row.targetId;
      row.headerText.setText(t(lang, visitor.nameKey).toUpperCase());
      row.bodyText.setText(t(lang, visitor.ledgerRecordKey));
      this.paintRowFrame(row, isMarked);
    });

    this.spyRows.forEach((row, idx) => {
      const item = night.spyReport[idx];
      const isMarked = markedId === row.targetId;
      row.headerText.setText(t(lang, item.labelKey));
      row.bodyText.setText(t(lang, item.textKey));
      this.paintRowFrame(row, isMarked);
    });
  }

  private paintRowFrame(row: EntryRowUI, isMarked: boolean): void {
    row.bg.clear();
    row.bg.fillStyle(isMarked ? 0xd9bfab : 0xcfb990, isMarked ? 0.92 : 0.72);
    row.bg.fillRoundedRect(0, 0, row.width, row.height, 4);

    if (row.frame instanceof Phaser.GameObjects.NineSlice) {
      row.frame
        .setTint(isMarked ? RUBY_HEX : INK_FADED_HEX)
        .setAlpha(isMarked ? 0.92 : 0.48);
    } else {
      row.frame.clear();
      row.frame.lineStyle(isMarked ? 2.2 : 1, isMarked ? RUBY_HEX : INK_FADED_HEX, isMarked ? 0.92 : 0.42);
      row.frame.strokeRoundedRect(0, 0, row.width, row.height, 4);
    }

    row.markGraphics.clear();
    row.markCheck.clear();
    if (row.markSeal) {
      row.markSeal.setVisible(isMarked);
    }
    if (isMarked) {
      // Bold red-ink underline & wax seal stamp mark
      row.markGraphics.lineStyle(2.6, RUBY_HEX, 0.88);
      row.markGraphics.lineBetween(14, row.height - 14, row.width - 38, row.height - 14);
      row.markGraphics.lineStyle(1.4, RUBY_HEX, 0.52);
      row.markGraphics.lineBetween(16, 29, 138, 29);

      const cx = row.width - 26;
      const cy = 26;
      if (!row.markSeal) {
        row.markGraphics.fillStyle(RUBY_HEX, 0.96);
        row.markGraphics.fillCircle(cx, cy, 12);
        row.markGraphics.lineStyle(1.2, AMBER_HEX, 0.9);
        row.markGraphics.strokeCircle(cx, cy, 12);
      }
      row.markCheck.lineStyle(2.2, 0xf6de9f, 1);
      row.markCheck.beginPath();
      row.markCheck.moveTo(cx - 5, cy);
      row.markCheck.lineTo(cx - 1, cy + 4);
      row.markCheck.lineTo(cx + 6, cy - 4);
      row.markCheck.strokePath();
    }
  }

  private refreshObservations(): void {
    const state = this.engine.getState();
    const visitor = this.engine.getCurrentVisitor();
    const lang = state.language;
    const revealed = state.currentInteraction.revealedZones;

    if (revealed.length === 0) {
      this.obsLines[0]
        .setVisible(true)
        .setText(t(lang, 'ui.no_observations'))
        .setColor(PALETTE.INK_FADED)
        .setFontStyle('italic');
      for (let i = 1; i < this.obsLines.length; i++) {
        this.obsLines[i].setVisible(false);
      }
      return;
    }

    for (let i = 0; i < this.obsLines.length; i++) {
      const zoneId = revealed[i];
      if (!zoneId) {
        this.obsLines[i].setVisible(false);
        continue;
      }
      const zoneDef = visitor.zones.find((z) => z.id === zoneId);
      const label = t(lang, `ui.zone_${zoneId}`);
      const obs = zoneDef ? t(lang, zoneDef.observationKey) : '';
      this.obsLines[i]
        .setVisible(true)
        .setText(`• ${label}: ${obs}`)
        .setColor(PALETTE.INK_DARK)
        .setFontStyle('normal');
    }
  }

  private closeOverlay(): void {
    if (this.closing) {
      return;
    }
    this.closing = true;
    soundEngine.playParchment();
    const chamber = this.scene.get('ChamberScene');
    if (chamber) {
      chamber.events.emit('ledger-closed');
    }
    this.scene.stop();
  }
}
