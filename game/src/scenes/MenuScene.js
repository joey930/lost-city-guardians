import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60, '잃어버린 도시의 수호자', {
      fontSize: '36px', color: '#ffd740', fontFamily: 'sans-serif',
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, '디 펜 스', {
      fontSize: '18px', color: '#8a7a5a', fontFamily: 'sans-serif', letterSpacing: 12,
    }).setOrigin(0.5);

    const startBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 80, '⚔️ 모험 시작', {
      fontSize: '24px', color: '#2a1a00', fontFamily: 'sans-serif',
      backgroundColor: '#ffd740', padding: { x: 30, y: 15 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    startBtn.on('pointerdown', () => this.scene.start('Game'));
  }
}
