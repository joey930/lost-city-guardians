import Phaser from 'phaser';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    this.add.text(512, 384, 'Game Scene - Coming Soon', {
      fontSize: '24px', color: '#ffffff',
    }).setOrigin(0.5);
  }
}
