import Phaser from 'phaser';
import { LedgerEngine } from '../engine/LedgerEngine';
import type { EndingType, Language } from '../engine/types';
import { t } from '../data/locales';
import { NIGHT_1 } from '../data/nights/night1';
import { soundEngine } from '../audio/SoundEngine';
import {
  AMBER_HEX,
  BODY_FONT,
  BRASS_HEX,
  DISPLAY_FONT,
  GAME_HEIGHT,
  GAME_WIDTH,
  INK_FADED_HEX,
  PALETTE,
  POISON_HEX,
  RUBY_HEX,
  SHADOW_HEX,
  addSymmetricDivider,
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
    this.cameras.main.fadeIn(420, 13, 10, 11);

    // Darkened stone chamber + full parchment Dawn Report folio
    this.add.image(0, 0, 'chamber_bg').setOrigin(0, 0).setTint(0x5d524c);
    this.add.image(GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5, 'parchment_bg');
    addUiFrame(this, GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5, 468, 864, 'ui_border_ornate', 16, INK_FADED_HEX, 0.58, 2);

    // Header bar (y: 58..88)
    this.headerLabel = createGameText(this, 52, 62, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '12px',
      color: PALETTE.INK_FADED,
      letterSpacing: 2,
    }).setDepth(3);

    this.langBg = this.add.graphics().setDepth(2);
    addUiFrame(this, 455, 70, 66, 28, 'ui_border_compact', 10, INK_FADED_HEX, 0.72, 3);
    this.enText = createGameText(this, 439, 70, 'EN', {
      fontFamily: DISPLAY_FONT,
      fontSize: '10px',
      color: PALETTE.RUBY,
    })
      .setOrigin(0.5)
      .setDepth(4);
    this.trText = createGameText(this, 471, 70, 'TR', {
      fontFamily: DISPLAY_FONT,
      fontSize: '10px',
      color: PALETTE.INK_FADED,
    })
      .setOrigin(0.5)
      .setDepth(4);
    createGameText(this, 455, 69, '|', {
      fontFamily: DISPLAY_FONT,
      fontSize: '10px',
      color: PALETTE.INK_FADED,
    })
      .setOrigin(0.5)
      .setDepth(4);

    this.add
      .zone(439, 70, 32, 28)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.switchLanguage('en'));
    this.add
      .zone(471, 70, 32, 28)
      .setInteractive({ useHandCursor: true })
      .setDepth(5)
      .on('pointerdown', () => this.switchLanguage('tr'));

    // Ending title & narrative body
    this.endingTitle = createGameText(this, GAME_WIDTH * 0.5, 108, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '23px',
      color: PALETTE.RUBY,
      align: 'center',
      wordWrap: { width: 424 },
      letterSpacing: 1.5,
    })
      .setOrigin(0.5)
      .setDepth(3);

    this.endingBody = createGameText(this, GAME_WIDTH * 0.5, 158, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '15px',
      color: PALETTE.INK_DARK,
      align: 'center',
      wordWrap: { width: 424 },
      lineSpacing: 3,
    })
      .setOrigin(0.5)
      .setDepth(3);

    // Master Inquisitor double-ribbon crimson-gold badge with twin eye emblems
    this.masterBadgeContainer = this.add.container(GAME_WIDTH * 0.5, 208).setDepth(4);
    const badgeBg = this.add.graphics();
    badgeBg.fillStyle(RUBY_HEX, 0.96);
    badgeBg.fillRoundedRect(-124, -14, 248, 28, 3);
    const badgeFrame = this.textures.exists('ui_border_compact')
      ? this.add
          .nineslice(0, 0, 'ui_border_compact', undefined, 248, 28, 10, 10, 10, 10)
          .setTint(AMBER_HEX)
          .setAlpha(0.95)
      : (() => {
          const g = this.add.graphics();
          g.lineStyle(1.4, AMBER_HEX, 0.95);
          g.strokeRoundedRect(-124, -14, 248, 28, 3);
          return g;
        })();
    this.masterBadgeText = createGameText(this, 0, 0, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '11px',
      color: '#F5D68E',
      letterSpacing: 2,
    }).setOrigin(0.5);
    const badgeChildren: Phaser.GameObjects.GameObject[] = [badgeBg, badgeFrame, this.masterBadgeText];
    if (this.textures.exists('icon_eye')) {
      badgeChildren.push(
        this.add.image(-106, 0, 'icon_eye').setDisplaySize(14, 14).setTint(0xf5d68e),
        this.add.image(106, 0, 'icon_eye').setDisplaySize(14, 14).setTint(0xf5d68e),
      );
    }
    this.masterBadgeContainer.add(badgeChildren);

    // 4-column stat box (y: 232..292)
    const statBox = this.add.graphics().setDepth(2);
    statBox.fillStyle(0xc9b288, 0.65);
    statBox.fillRoundedRect(52, 232, 436, 60, 4);
    for (let i = 1; i < 4; i++) {
      const sx = 52 + (436 / 4) * i;
      statBox.lineStyle(0.8, INK_FADED_HEX, 0.32);
      statBox.lineBetween(sx, 240, sx, 284);
    }
    addUiFrame(this, 270, 262, 436, 60, 'ui_border_plaque', 14, INK_FADED_HEX, 0.72, 3);

    this.statLabels = [];
    this.statValues = [];
    for (let i = 0; i < 4; i++) {
      const cx = 52 + (436 / 4) * (i + 0.5);
      const val = createGameText(this, cx, 253, '0', {
        fontFamily: DISPLAY_FONT,
        fontStyle: 'bold',
        fontSize: '20px',
        color: PALETTE.INK_DARK,
      })
        .setOrigin(0.5)
        .setDepth(4);
      const lbl = createGameText(this, cx, 277, '', {
        fontFamily: DISPLAY_FONT,
        fontSize: '8.5px',
        color: PALETTE.INK_FADED,
        align: 'center',
      })
        .setOrigin(0.5)
        .setDepth(4);
      this.statValues.push(val);
      this.statLabels.push(lbl);
    }

    // True Identities dossier (y: 306..584)
    this.identitiesHeader = createGameText(this, 52, 306, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '12px',
      color: PALETTE.INK_FADED,
      letterSpacing: 1.5,
    }).setDepth(3);

    addSymmetricDivider(this, GAME_WIDTH * 0.5, 326, 436, 'ui_divider_filigree', INK_FADED_HEX, 0.62, 3, 10);

    const night = this.engine.getNight();
    this.identityRows = night.visitors.map((_v, idx) => {
      const ry = 334 + idx * 63;
      const bg = this.add.graphics().setDepth(2);
      addUiFrame(this, 270, ry + 28, 436, 56, 'ui_border_filigree', 14, INK_FADED_HEX, 0.48, 3);
      const verdictBg = this.add.graphics().setDepth(3);
      const nameText = createGameText(this, 62, ry + 7, '', {
        fontFamily: DISPLAY_FONT,
        fontStyle: 'bold',
        fontSize: '13px',
        color: PALETTE.INK_DARK,
      }).setDepth(4);
      const verdictBadge = createGameText(this, 434, ry + 15, '', {
        fontFamily: DISPLAY_FONT,
        fontStyle: 'bold',
        fontSize: '9px',
        color: '#F3D695',
      })
        .setOrigin(0.5)
        .setDepth(4);
      const identityText = createGameText(this, 62, ry + 26, '', {
        fontFamily: BODY_FONT,
        fontSize: '12.5px',
        color: PALETTE.INK_FADED,
        wordWrap: { width: 416 },
        lineSpacing: 1,
      }).setDepth(4);
      return { bg, nameText, verdictBadge, verdictBg, identityText, y: ry };
    });

    // Night II — Grand Vizier teaser hook box (y: 598..696)
    const hookBox = this.add.graphics().setDepth(2);
    hookBox.fillStyle(0xc9b08e, 0.78);
    hookBox.fillRoundedRect(52, 598, 436, 98, 4);
    addUiFrame(this, 270, 647, 436, 98, 'ui_border_ornate', 16, RUBY_HEX, 0.85, 3);
    if (this.textures.exists('icon_wax_seal')) {
      this.add
        .image(GAME_WIDTH * 0.5, 598, 'icon_wax_seal')
        .setDisplaySize(22, 22)
        .setTint(RUBY_HEX)
        .setAlpha(0.88)
        .setDepth(4);
    }

    this.hookHeader = createGameText(this, GAME_WIDTH * 0.5, 616, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '12px',
      color: PALETTE.RUBY,
      letterSpacing: 1.5,
    })
      .setOrigin(0.5)
      .setDepth(4);

    this.hookBody = createGameText(this, GAME_WIDTH * 0.5, 654, '', {
      fontFamily: BODY_FONT,
      fontStyle: 'italic',
      fontSize: '14px',
      color: PALETTE.INK_DARK,
      align: 'center',
      wordWrap: { width: 400 },
      lineSpacing: 3,
    })
      .setOrigin(0.5)
      .setDepth(4);

    // Grand embossed wax seal PLAY AGAIN CTA (y: 796)
    this.sealContainer = this.add.container(GAME_WIDTH * 0.5, 796).setDepth(4);
    const sealImg = this.add.image(0, 0, 'seal_begin').setScale(0.84);
    this.playAgainLabel = createGameText(this, 0, 80, '', {
      fontFamily: DISPLAY_FONT,
      fontStyle: 'bold',
      fontSize: '15px',
      color: PALETTE.RUBY,
      letterSpacing: 2.5,
    }).setOrigin(0.5);
    this.sealContainer.add([sealImg, this.playAgainLabel]);

    const sealHit = this.add
      .circle(GAME_WIDTH * 0.5, 796, 68, 0x000000, 0)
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
      this.cameras.main.fadeOut(280, 13, 10, 11);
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
    this.langBg.fillStyle(0xc8b28c, 0.92);
    this.langBg.fillRoundedRect(422, 56, 66, 28, 3);
    this.enText.setColor(lang === 'en' ? PALETTE.RUBY : PALETTE.INK_FADED);
    this.trText.setColor(lang === 'tr' ? PALETTE.RUBY : PALETTE.INK_FADED);

    const titleColor =
      ending === 'IRON_DAWN'
        ? PALETTE.POISON
        : ending === 'FRAGILE_DAWN'
          ? '#7B5014'
          : PALETTE.RUBY;

    this.endingTitle
      .setText(t(lang, `ui.ending_${ending}_title`))
      .setColor(titleColor);
    this.endingBody.setText(t(lang, `ui.ending_${ending}_body`));

    this.masterBadgeContainer.setVisible(state.masterInquisitor);
    this.masterBadgeText.setText(t(lang, 'ui.master_inquisitor'));

    // Stats strip
    const statSpecs = [
      { value: String(state.unrest), label: t(lang, 'ui.unrest'), color: state.unrest > 0 ? PALETTE.RUBY : PALETTE.INK_DARK },
      { value: String(state.threat), label: t(lang, 'ui.threat'), color: state.threat > 0 ? PALETTE.RUBY : PALETTE.INK_DARK },
      { value: String(state.assassinsCaught), label: t(lang, 'ui.caught'), color: PALETTE.POISON },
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
      row.bg.fillRoundedRect(52, row.y, 436, 56, 3);

      row.nameText.setText(t(lang, visitor.nameKey).toUpperCase());
      row.identityText.setText(t(lang, visitor.trueIdentityKey));

      row.verdictBg.clear();
      if (rec) {
        const badgeColor =
          rec.verdict === 'GUARDS'
            ? RUBY_HEX
            : rec.verdict === 'ADMIT'
              ? POISON_HEX
              : 0x6f4c1e;
        row.verdictBg.fillStyle(badgeColor, 0.94);
        row.verdictBg.fillRoundedRect(386, row.y + 6, 94, 18, 3);
        row.verdictBg.lineStyle(0.8, BRASS_HEX, 0.8);
        row.verdictBg.strokeRoundedRect(386, row.y + 6, 94, 18, 3);
        row.verdictBadge.setText(t(lang, `ui.verdict_${rec.verdict}`)).setColor('#F4DC9E');
      } else {
        row.verdictBg.fillStyle(0x9b8662, 0.5);
        row.verdictBg.fillRoundedRect(386, row.y + 6, 94, 18, 3);
        row.verdictBadge.setText('—').setColor(PALETTE.INK_FADED);
      }
    });

    this.hookHeader.setText(t(lang, 'ui.next_night_header'));
    this.hookBody.setText(t(lang, night.nextNightHookKey));
    this.playAgainLabel.setText(t(lang, 'ui.play_again'));
  }
}
