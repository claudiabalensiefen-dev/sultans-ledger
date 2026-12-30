import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { ChamberScene } from './scenes/ChamberScene';
import { LedgerOverlayScene } from './scenes/LedgerOverlayScene';
import { EndingScene } from './scenes/EndingScene';
import { GAME_HEIGHT, GAME_WIDTH, PALETTE } from './game/Theme';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  parent: 'game-root',
  backgroundColor: PALETTE.SHADOW,
  antialias: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: {
    activePointers: 2,
  },
  scene: [BootScene, TitleScene, ChamberScene, LedgerOverlayScene, EndingScene],
};

new Phaser.Game(config);
