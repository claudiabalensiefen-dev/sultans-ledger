import Phaser from 'phaser';
import { LedgerEngine } from '../engine/LedgerEngine';
import type { EndingType, Language } from '../engine/types';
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
  STONE_MID_HEX,
  SURFACE_HEX,
  TEAL_HEX,
  addUiFrame,
  createGameText,
} from '../game/Theme';

interface IdentityRowUI {
  bg: Phaser.GameObjects.Graphics;
  nameText: Phaser.GameObjects.Text;
  verdictBadge: Phaser.GameObjects.Text;
  verdictBg: Phaser.GameObjects.Graphics;
  identityText: Phaser.GameObjects.Text;
  y: number;
}

export class EndingScene extends Phaser.Scene {
  private engine!: LedgerEngine;

  private headerLabel!: Phaser.GameObjects.Text;
  private langBg!: Phaser.GameObjects.Graphics;
  private enText!: Phaser.GameObjects.Text;
  private trText!: Phaser.GameObjects.Text;
  private endingTitle!: Phaser.GameObjects.Text;
  private endingBody!: Phaser.GameObjects.Text;
  private masterBadgeContainer!: Phaser.GameObjects.Container;
  private masterBadgeText!: Phaser.GameObjects.Text;

  private statLabels: Phaser.GameObjects.Text[] = [];
  private statValues: Phaser.GameObjects.Text[] = [];

  private identitiesHeader!: Phaser.GameObjects.Text;
  private identityRows: IdentityRowUI[] = [];

  private hookHeader!: Phaser.GameObjects.Text;
  private hookBody!: Phaser.GameObjects.Text;

  private playAgainLabel!: Phaser.GameObjects.Text;
  private sealContainer!: Phaser.GameObjects.Container;
  private transitioning = false;

  constructor() {
    super({ key: 'EndingScene' });
  }

  create(): void {
    const existing = this.registry.get('engine') as LedgerEngine | undefined;
    this.engine = existing ?? new LedgerEngine(NIGHT_1, 'en');
    this.registry.set('engine', this.engine);
    this.transitioning = false;

    const state = this.engine.getState();
    const ending: EndingType = state.ending ?? 'FRAGILE_DAWN';

    soundEngine.setTension(0);
    soundEngine.playDawnChord(ending);

    this.cameras.main.setBackgroundColor(SHADOW_HEX);
    this.cameras.main.fadeIn(420, 14, 11, 16);

    // Darkened stone chamber + full parchment Dawn Report folio (outer ornate border kept)
    this.add.image(0, 0, 'chamber_bg').setOrigin(0, 0).setTint(0x4c4856);
    this.add.image(GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5, 'parchment_bg');
    addUiFrame(this, GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5, 468, 864, 'ui_border_ornate', 16, INK_FADED_HEX, 0.58, 2);

    // Header bar (cleared past top-left corner knot x: 36..56, y: 48..68; aligned with EN|TR y=81)
    this.headerLabel = createGameText(this, 68, 81, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.INK_FADED,
      letterSpacing: 1,
    })
      .setOrigin(0, 0.5)
      .setDepth(3);

    // Clean EN | TR clickable pill (x: 404..484, y: 66..96, 80x30)
    this.langBg = this.add.graphics().setDepth(2);
    this.enText = createGameText(this, 425, 81, 'EN', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.GOLD,
    })
      .setOrigin(0.5)
      .setDepth(4);
    this.trText = createGameText(this, 463, 81, 'TR', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
    })
      .setOrigin(0.5)
      .setAlpha(0.72)
      .setDepth(4);
    createGameText(this, 444, 80, '|', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: PALETTE.GOLD,
    })
      .setOrigin(0.5)
      .setAlpha(0.55)
      .setDepth(4);

    this.add
      .zone(425, 81, 40, 30)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.switchLanguage('en'));
    this.add
      .zone(463, 81, 40, 30)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.switchLanguage('tr'));

    // Ending title & narrative body
    this.endingTitle = createGameText(this, GAME_WIDTH * 0.5, 114, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '26px',
      color: PALETTE.RUBY,
      align: 'center',
      wordWrap: { width: 424 },
      letterSpacing: 1.2,
    })
      .setOrigin(0.5)
      .setDepth(3);

    this.endingBody = createGameText(this, GAME_WIDTH * 0.5, 158, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '18px',
      color: PALETTE.INK_DARK,
      align: 'center',
      wordWrap: { width: 424 },
      lineSpacing: 1,
    })
      .setOrigin(0.5)
      .setDepth(3);

    // Master Inquisitor non-clickable cini-and-ivory badge (clean hairline border)
    this.masterBadgeContainer = this.add.container(GAME_WIDTH * 0.5, 198).setDepth(4);
    const badgeBg = this.add.graphics();
    badgeBg.fillStyle(TEAL_HEX, 0.96);
    badgeBg.fillRoundedRect(-128, -15, 256, 30, 3);
    badgeBg.lineStyle(1.2, PARCHMENT_HEX, 0.85);
    badgeBg.strokeRoundedRect(-128, -15, 256, 30, 3);
    this.masterBadgeText = createGameText(this, 0, 0, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.PARCHMENT,
      letterSpacing: 1,
    }).setOrigin(0.5);
    const badgeChildren: Phaser.GameObjects.GameObject[] = [badgeBg, this.masterBadgeText];
    if (this.textures.exists('icon_eye')) {
      badgeChildren.push(
        this.add.image(-110, 0, 'icon_eye').setDisplaySize(14, 14).setTint(PARCHMENT_HEX),
        this.add.image(110, 0, 'icon_eye').setDisplaySize(14, 14).setTint(PARCHMENT_HEX),
      );
    }
    this.masterBadgeContainer.add(badgeChildren);

    // Clean 2x2 stat box (x: 54..486, w: 432, y: 220..294, h: 74)
    const statBox = this.add.graphics().setDepth(2);
    statBox.fillStyle(0xc9b288, 0.65);
    statBox.fillRoundedRect(54, 220, 432, 74, 3);
    statBox.lineStyle(1.2, INK_FADED_HEX, 0.65);
    statBox.strokeRoundedRect(54, 220, 432, 74, 3);
    statBox.lineStyle(0.9, INK_FADED_HEX, 0.42);
    statBox.lineBetween(270, 226, 270, 288);
    statBox.lineBetween(62, 257, 478, 257);

    this.statLabels = [];
    this.statValues = [];
    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cellX = 54 + col * 216;
      const cellCy = 220 + row * 37 + 18.5;
      const lbl = createGameText(this, cellX + 12, cellCy, '', {
        fontFamily: DISPLAY_FONT,
        fontSize: '18px',
        color: PALETTE.INK_FADED,
      })
        .setOrigin(0, 0.5)
        .setDepth(4);
      const val = createGameText(this, cellX + 204, cellCy, '0', {
        fontFamily: DISPLAY_FONT,
        fontStyle: 'bold',
        fontSize: '20px',
        color: PALETTE.INK_DARK,
      })
        .setOrigin(1, 0.5)
        .setDepth(4);
      this.statLabels.push(lbl);
      this.statValues.push(val);
    }

    // True Identities dossier (y: 302..635)
    this.identitiesHeader = createGameText(this, 54, 302, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.INK_FADED,
      letterSpacing: 0.8,
    }).setDepth(3);

    const idDivider = this.add.graphics().setDepth(3);
    idDivider.lineStyle(1, INK_FADED_HEX, 0.58);
    idDivider.lineBetween(54, 325, 486, 325);

    const night = this.engine.getNight();
    this.identityRows = night.visitors.map((_v, idx) => {
      const ry = 332 + idx * 77;
      const bg = this.add.graphics().setDepth(2);
      const verdictBg = this.add.graphics().setDepth(3);
      const nameText = createGameText(this, 64, ry + 5, '', {
        fontFamily: DISPLAY_FONT,
        fontStyle: 'bold',
        fontSize: '18px',
        color: PALETTE.INK_DARK,
      }).setDepth(4);
      const verdictBadge = createGameText(this, 415, ry + 16, '', {
        fontFamily: DISPLAY_FONT,
        fontStyle: 'bold',
        fontSize: '18px',
        color: PALETTE.PARCHMENT,
      })
        .setOrigin(0.5)
        .setDepth(4);
      const identityText = createGameText(this, 64, ry + 29, '', {
        fontFamily: BODY_FONT,
        fontSize: '18px',
        color: PALETTE.INK_FADED,
        wordWrap: { width: 412 },
        lineSpacing: 0,
      }).setDepth(4);
      return { bg, nameText, verdictBadge, verdictBg, identityText, y: ry };
    });

    // Night II — Grand Vizier teaser hook box (clean double hairline, no ornate frame)
    const hookBox = this.add.graphics().setDepth(2);
    hookBox.fillStyle(0xc9b08e, 0.78);
    hookBox.fillRoundedRect(54, 648, 432, 84, 3);
    hookBox.lineStyle(1.5, RUBY_HEX, 0.88);
    hookBox.strokeRoundedRect(54, 648, 432, 84, 3);
    hookBox.lineStyle(0.8, RUBY_HEX, 0.55);
    hookBox.strokeRoundedRect(58, 652, 424, 76, 2);
    if (this.textures.exists('icon_wax_seal')) {
      this.add
        .image(GAME_WIDTH * 0.5, 648, 'icon_wax_seal')
        .setDisplaySize(22, 22)
        .setTint(RUBY_HEX)
        .setAlpha(0.92)
        .setDepth(4);
    }

    this.hookHeader = createGameText(this, GAME_WIDTH * 0.5, 666, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.RUBY,
      letterSpacing: 1,
    })
      .setOrigin(0.5)
      .setDepth(4);

    this.hookBody = createGameText(this, GAME_WIDTH * 0.5, 704, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '18px',
      color: PALETTE.INK_DARK,
      align: 'center',
      wordWrap: { width: 404 },
      lineSpacing: 0,
    })
      .setOrigin(0.5)
      .setDepth(4);

    // Grand embossed wax seal PLAY AGAIN CTA (y: 798)
    this.sealContainer = this.add.container(GAME_WIDTH * 0.5, 798).setDepth(4);
    const sealImg = this.add.image(0, 0, 'seal_begin').setScale(0.74);
    this.playAgainLabel = createGameText(this, 0, 66, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '20px',
      color: PALETTE.RUBY,
      letterSpacing: 1.8,
    }).setOrigin(0.5);
    this.sealContainer.add([sealImg, this.playAgainLabel]);

    const sealHit = this.add
      .circle(GAME_WIDTH * 0.5, 798, 62, 0x000000, 0)
      .setInteractive({ useHandCursor: true });

    sealHit.on('pointerover', () => {
      if (this.transitioning) return;
      this.tweens.add({ targets: this.sealContainer, scale: 1.05, duration: 120 });
    });
    sealHit.on('pointerout', () => {
      if (this.transitioning) return;
      this.tweens.add({ targets: this.sealContainer, scale: 1.0, duration: 120 });
    });
    sealHit.on('pointerdown', () => {
      if (this.transitioning) return;
      this.transitioning = true;
      soundEngine.unlock();
      soundEngine.playSealThump();
      this.engine.reset();
      this.cameras.main.fadeOut(280, 14, 11, 16);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start('ChamberScene');
      });
    });

    this.refreshLocale();
  }

  private switchLanguage(lang: Language): void {
    soundEngine.playParchment();
    this.engine.setLanguage(lang);
    this.refreshLocale();
  }

  private refreshLocale(): void {
    const state = this.engine.getState();
    const lang = state.language;
    const night = this.engine.getNight();
    const ending: EndingType = state.ending ?? 'FRAGILE_DAWN';
    const isSurvival = ending === 'IRON_DAWN' || ending === 'FRAGILE_DAWN';

    this.headerLabel.setText(t(lang, isSurvival ? 'ui.dawn_report_title' : 'ui.night_fall_title'));

    this.langBg.clear();
    this.langBg.fillStyle(SURFACE_HEX, 0.95);
    this.langBg.fillRoundedRect(404, 66, 80, 30, 3);
    this.langBg.lineStyle(1.2, GOLD_HEX, 0.88);
    this.langBg.strokeRoundedRect(404, 66, 80, 30, 3);
    this.enText
      .setColor(lang === 'en' ? PALETTE.GOLD : PALETTE.PARCHMENT)
      .setAlpha(lang === 'en' ? 1 : 0.72);
    this.trText
      .setColor(lang === 'tr' ? PALETTE.GOLD : PALETTE.PARCHMENT)
      .setAlpha(lang === 'tr' ? 1 : 0.72);

    const titleColor =
      ending === 'IRON_DAWN'
        ? PALETTE.TEAL
        : ending === 'FRAGILE_DAWN'
          ? PALETTE.INK_FADED
          : PALETTE.RUBY;

    this.endingTitle
      .setText(t(lang, `ui.ending_${ending}_title`))
      .setColor(titleColor);
    this.endingBody.setText(t(lang, `ui.ending_${ending}_body`));

    this.masterBadgeContainer.setVisible(state.masterInquisitor);
    this.masterBadgeText.setText(t(lang, 'ui.master_inquisitor'));

    // Stats strip (2x2 grid)
    const statSpecs = [
      { value: String(state.unrest), label: t(lang, 'ui.unrest'), color: state.unrest > 0 ? PALETTE.RUBY : PALETTE.INK_DARK },
      { value: String(state.threat), label: t(lang, 'ui.threat'), color: state.threat > 0 ? PALETTE.RUBY : PALETTE.INK_DARK },
      { value: String(state.assassinsCaught), label: t(lang, 'ui.caught'), color: PALETTE.TEAL },
      {
        value: `${state.contradictionsMatchedCount}/${state.totalContradictions}`,
        label: t(lang, 'ui.contradictions_exposed'),
        color: PALETTE.INK_DARK,
      },
    ];
    for (let i = 0; i < 4; i++) {
      this.statValues[i].setText(statSpecs[i].value).setColor(statSpecs[i].color);
      this.statLabels[i].setText(statSpecs[i].label);
    }

    // True identities
    this.identitiesHeader.setText(t(lang, 'ui.true_identities_header'));
    night.visitors.forEach((visitor, idx) => {
      const row = this.identityRows[idx];
      const rec = state.history.find((h) => h.visitorId === visitor.id);

      row.bg.clear();
      row.bg.fillStyle(0xd0ba90, 0.56);
      row.bg.fillRoundedRect(54, row.y, 432, 72, 3);
      row.bg.lineStyle(1, INK_FADED_HEX, 0.48);
      row.bg.strokeRoundedRect(54, row.y, 432, 72, 3);

      row.nameText.setText(toLocaleUpper(t(lang, visitor.nameKey), lang));
      row.identityText.setText(t(lang, visitor.trueIdentityKey));

      row.verdictBg.clear();
      if (rec) {
        const badgeColor =
          rec.verdict === 'GUARDS'
            ? RUBY_HEX
            : rec.verdict === 'ADMIT'
              ? TEAL_HEX
              : STONE_MID_HEX;
        row.verdictBg.fillStyle(badgeColor, 0.96);
        row.verdictBg.fillRoundedRect(352, row.y + 4, 126, 24, 3);
        row.verdictBadge.setText(t(lang, `ui.verdict_${rec.verdict}`)).setColor(PALETTE.PARCHMENT);
      } else {
        row.verdictBg.fillStyle(0x9b8662, 0.5);
        row.verdictBg.fillRoundedRect(352, row.y + 4, 126, 24, 3);
        row.verdictBadge.setText('—').setColor(PALETTE.INK_FADED);
      }
    });

    this.hookHeader.setText(t(lang, 'ui.next_night_header'));
    this.hookBody.setText(t(lang, night.nextNightHookKey));
    this.playAgainLabel.setText(t(lang, 'ui.play_again'));
  }
}
