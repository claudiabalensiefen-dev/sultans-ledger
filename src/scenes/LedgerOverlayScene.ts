import Phaser from 'phaser';
import { LedgerEngine } from '../engine/LedgerEngine';
import type { CrossCheckTargetId, Language } from '../engine/types';
import { t, toLocaleUpper } from '../data/locales';
import { NIGHT_1 } from '../data/nights/night1';
import { soundEngine } from '../audio/SoundEngine';
import {
  BODY_FONT,
  DISPLAY_FONT,
  GAME_HEIGHT,
  GAME_WIDTH,
  GOLD_HEX,
  INK_FADED_HEX,
  PALETTE,
  PARCHMENT_HEX,
  RUBY_HEX,
  SHADOW_HEX,
  SURFACE_HEX,
  TEAL_HEX,
  addSymmetricDivider,
  addUiFrame,
  createGameText,
} from '../game/Theme';

type OverlayTab = 'LEDGER' | 'SPY';

interface EntryRowUI {
  targetId: CrossCheckTargetId;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  frame: Phaser.GameObjects.Graphics;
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
  private tabLedgerFrame!: Phaser.GameObjects.Graphics;
  private tabLedgerText!: Phaser.GameObjects.Text;
  private tabLedgerIcon: Phaser.GameObjects.Image | null = null;
  private tabSpyBg!: Phaser.GameObjects.Graphics;
  private tabSpyFrame!: Phaser.GameObjects.Graphics;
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
      .rectangle(GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5, GAME_WIDTH, GAME_HEIGHT, SHADOW_HEX, 0.82)
      .setInteractive();

    // Physical aged parchment folio (492x888 centered at 270, 480)
    const parchment = this.add
      .image(GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5, 'parchment_bg')
      .setInteractive();
    void parchment;

    // Ornate outer folio frame (preserved per Step 5 rule: ornate ONLY on dialogue box & ledger)
    addUiFrame(this, GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5, 468, 864, 'ui_border_ornate', 16, INK_FADED_HEX, 0.58, 1);

    // Top folio header bar (y: 64..102; cleared past top-left corner knot x: 36..56, y: 48..68)
    this.titleText = createGameText(this, 62, 82, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '20px',
      color: PALETTE.INK_DARK,
      letterSpacing: 0.6,
    })
      .setOrigin(0, 0.5)
      .setDepth(3);

    // Clean EN | TR clickable pill inside folio header (x: 312..392, y: 67..97, 80x30)
    this.langBg = this.add.graphics().setDepth(2);
    this.enText = createGameText(this, 333, 82, 'EN', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.GOLD,
    })
      .setOrigin(0.5)
      .setDepth(4);
    this.trText = createGameText(this, 371, 82, 'TR', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
    })
      .setOrigin(0.5)
      .setAlpha(0.72)
      .setDepth(4);
    createGameText(this, 352, 81, '|', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.GOLD,
    })
      .setOrigin(0.5)
      .setAlpha(0.55)
      .setDepth(4);

    this.add
      .zone(333, 82, 40, 30)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.switchLanguage('en'));
    this.add
      .zone(371, 82, 40, 30)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.switchLanguage('tr'));

    // Clickable bordo/gold RETURN button (x: 400..488, y: 67..97, 88x30, clean hairline)
    const closeBg = this.add.graphics().setDepth(2);
    closeBg.fillStyle(RUBY_HEX, 0.96);
    closeBg.fillRoundedRect(400, 67, 88, 30, 3);
    closeBg.lineStyle(1.3, GOLD_HEX, 0.95);
    closeBg.strokeRoundedRect(400, 67, 88, 30, 3);

    this.closeText = createGameText(this, 444, 82, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
      letterSpacing: 0.6,
    })
      .setOrigin(0.5)
      .setDepth(4);

    this.add
      .zone(444, 82, 88, 32)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.closeOverlay());

    // Folio filigree header divider
    addSymmetricDivider(this, GAME_WIDTH * 0.5, 107, 440, 'ui_divider_filigree', INK_FADED_HEX, 0.62, 2, 10);

    // Contextual feedback hint line (y: 112..142)
    this.hintText = createGameText(this, GAME_WIDTH * 0.5, 126, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '18px',
      color: PALETTE.INK_FADED,
      align: 'center',
      wordWrap: { width: 432 },
    })
      .setOrigin(0.5)
      .setDepth(3);

    // Clickable cini/surface tabs with clean hairline gold borders (y: 146..184, h: 38)
    this.tabLedgerBg = this.add.graphics().setDepth(2);
    this.tabLedgerFrame = this.add.graphics().setDepth(3);
    this.tabLedgerIcon = this.textures.exists('icon_ledger')
      ? this.add.image(68, 165, 'icon_ledger').setDisplaySize(16, 16).setTint(GOLD_HEX).setDepth(4)
      : null;
    this.tabLedgerText = createGameText(this, 166, 165, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
      letterSpacing: 0.2,
    })
      .setOrigin(0.5)
      .setDepth(4);
    this.add
      .zone(159, 165, 214, 38)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.switchTab('LEDGER'));

    this.tabSpyBg = this.add.graphics().setDepth(2);
    this.tabSpyFrame = this.add.graphics().setDepth(3);
    this.tabSpyIcon = this.textures.exists('icon_spy_report')
      ? this.add.image(290, 165, 'icon_spy_report').setDisplaySize(16, 16).setTint(GOLD_HEX).setDepth(4)
      : null;
    this.tabSpyText = createGameText(this, 388, 165, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
      letterSpacing: 0.2,
    })
      .setOrigin(0.5)
      .setDepth(4);
    this.add
      .zone(381, 165, 214, 38)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.switchTab('SPY'));

    this.tabDots = this.add.graphics().setDepth(5);

    // Build rows for Chamber Ledger (4 records) and Spy Report (3 items)
    this.ledgerRowsContainer = this.add.container(0, 0).setDepth(3);
    this.spyRowsContainer = this.add.container(0, 0).setDepth(3);
    this.buildRows();

    // Compact Lantern Notes footer (y: 668..896)
    addSymmetricDivider(this, GAME_WIDTH * 0.5, 668, 440, 'ui_divider_filigree', INK_FADED_HEX, 0.62, 2, 10);
    if (this.textures.exists('icon_lantern')) {
      this.add
        .image(62, 689, 'icon_lantern')
        .setDisplaySize(16, 16)
        .setTint(TEAL_HEX)
        .setAlpha(0.95)
        .setDepth(3);
    }

    this.obsHeaderText = createGameText(this, 78, 678, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.TEAL,
      letterSpacing: 0.8,
    }).setDepth(3);

    this.obsLines = [];
    for (let i = 0; i < 4; i++) {
      const line = createGameText(this, 52, 706 + i * 46, '', {
        fontFamily: BODY_FONT,
        fontSize: '18px',
        color: PALETTE.INK_DARK,
        wordWrap: { width: 434 },
        lineSpacing: 0,
      }).setDepth(3);
      this.obsLines.push(line);
    }

    this.refreshAll();
  }

  private buildRows(): void {
    const night = this.engine.getNight();
    const rowX = 52;
    const rowW = 436;

    // 4 Chamber Ledger rows (y: 194..658)
    this.ledgerRows = night.visitors.map((visitor, idx) => {
      const rowH = 110;
      const ry = 194 + idx * (rowH + 8);
      const ui = this.createRow(visitor.ledgerEntryId, rowX, ry, rowW, rowH);
      this.ledgerRowsContainer.add(ui.container);
      return ui;
    });

    // 3 Spy Report rows (y: 194..608)
    this.spyRows = night.spyReport.map((item, idx) => {
      const rowH = 130;
      const ry = 194 + idx * (rowH + 12);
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
    const frame = this.add.graphics();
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

    const headerText = createGameText(this, 14, 8, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.RUBY,
      letterSpacing: 0.6,
    });

    const bodyText = createGameText(this, 14, 33, '', {
      fontFamily: BODY_FONT,
      fontSize: '18px',
      color: PALETTE.INK_DARK,
      wordWrap: { width: width - 44 },
      lineSpacing: 1,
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
    this.langBg.fillStyle(SURFACE_HEX, 0.95);
    this.langBg.fillRoundedRect(312, 67, 80, 30, 3);
    this.langBg.lineStyle(1.2, GOLD_HEX, 0.88);
    this.langBg.strokeRoundedRect(312, 67, 80, 30, 3);
    this.enText
      .setColor(lang === 'en' ? PALETTE.GOLD : PALETTE.PARCHMENT)
      .setAlpha(lang === 'en' ? 1 : 0.72);
    this.trText
      .setColor(lang === 'tr' ? PALETTE.GOLD : PALETTE.PARCHMENT)
      .setAlpha(lang === 'tr' ? 1 : 0.72);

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
    this.tabLedgerBg.fillStyle(isLedger ? TEAL_HEX : SURFACE_HEX, isLedger ? 0.96 : 0.84);
    this.tabLedgerBg.fillRoundedRect(52, 146, 214, 38, 3);
    this.tabLedgerFrame.clear();
    this.tabLedgerFrame.lineStyle(isLedger ? 1.5 : 1.1, GOLD_HEX, isLedger ? 0.95 : 0.62);
    this.tabLedgerFrame.strokeRoundedRect(52, 146, 214, 38, 3);
    if (this.tabLedgerIcon) {
      this.tabLedgerIcon
        .setTint(GOLD_HEX)
        .setAlpha(isLedger ? 0.96 : 0.72);
    }
    this.tabLedgerText.setColor(PALETTE.PARCHMENT).setAlpha(isLedger ? 1 : 0.78);

    this.tabSpyBg.clear();
    this.tabSpyBg.fillStyle(!isLedger ? TEAL_HEX : SURFACE_HEX, !isLedger ? 0.96 : 0.84);
    this.tabSpyBg.fillRoundedRect(274, 146, 214, 38, 3);
    this.tabSpyFrame.clear();
    this.tabSpyFrame.lineStyle(!isLedger ? 1.5 : 1.1, GOLD_HEX, !isLedger ? 0.95 : 0.62);
    this.tabSpyFrame.strokeRoundedRect(274, 146, 214, 38, 3);
    if (this.tabSpyIcon) {
      this.tabSpyIcon
        .setTint(GOLD_HEX)
        .setAlpha(!isLedger ? 0.96 : 0.72);
    }
    this.tabSpyText.setColor(PALETTE.PARCHMENT).setAlpha(!isLedger ? 1 : 0.78);

    this.tabDots.clear();
    if (markedId) {
      const markedOnLedger = markedId.startsWith('ledger_');
      const dotX = markedOnLedger ? 256 : 478;
      this.tabDots.fillStyle(RUBY_HEX, 1);
      this.tabDots.fillCircle(dotX, 156, 5);
      this.tabDots.lineStyle(1, PARCHMENT_HEX, 0.95);
      this.tabDots.strokeCircle(dotX, 156, 5);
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
      row.headerText.setText(toLocaleUpper(t(lang, visitor.nameKey), lang));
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
    row.bg.fillStyle(isMarked ? 0xd8bcb4 : 0xefe3c8, isMarked ? 0.85 : 0.38);
    row.bg.fillRoundedRect(0, 0, row.width, row.height, 4);

    row.frame.clear();
    row.frame.lineStyle(isMarked ? 2.0 : 1.0, isMarked ? RUBY_HEX : INK_FADED_HEX, isMarked ? 0.92 : 0.52);
    row.frame.strokeRoundedRect(0, 0, row.width, row.height, 4);

    row.markGraphics.clear();
    row.markCheck.clear();
    if (row.markSeal) {
      row.markSeal.setVisible(isMarked);
    }
    if (isMarked) {
      // Bold red-ink underline & wax seal stamp mark (zero passive gold)
      row.markGraphics.lineStyle(2.6, RUBY_HEX, 0.88);
      row.markGraphics.lineBetween(14, row.height - 14, row.width - 38, row.height - 14);
      row.markGraphics.lineStyle(1.4, RUBY_HEX, 0.52);
      row.markGraphics.lineBetween(16, 29, 138, 29);

      const cx = row.width - 26;
      const cy = 26;
      if (!row.markSeal) {
        row.markGraphics.fillStyle(RUBY_HEX, 0.96);
        row.markGraphics.fillCircle(cx, cy, 12);
        row.markGraphics.lineStyle(1.2, PARCHMENT_HEX, 0.9);
        row.markGraphics.strokeCircle(cx, cy, 12);
      }
      row.markCheck.lineStyle(2.2, PARCHMENT_HEX, 1);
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
