import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { TOWERS } from '../data/towers.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    // Background gradient
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1a0a2a, 0x1a0a2a, 0x0f0820, 0x0f0820);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Floating orbs
    for (let i = 0; i < 5; i++) {
      const orb = this.add.circle(
        Phaser.Math.Between(100, GAME_WIDTH - 100),
        Phaser.Math.Between(100, GAME_HEIGHT - 100),
        Phaser.Math.Between(40, 100),
        [0x4a2aaa, 0xaa6a20, 0x2a6aee, 0x6a2a8a, 0xffd740][i],
        0.06,
      );
      this.tweens.add({
        targets: orb,
        x: orb.x + Phaser.Math.Between(-60, 60),
        y: orb.y + Phaser.Math.Between(-40, 40),
        duration: 4000 + i * 1000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    }

    // Particle field
    for (let i = 0; i < 30; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, GAME_WIDTH),
        Phaser.Math.Between(0, GAME_HEIGHT),
        Phaser.Math.Between(1, 2),
        0xffd740, Phaser.Math.FloatBetween(0.1, 0.4),
      );
      this.tweens.add({
        targets: star,
        alpha: 0,
        duration: 2000 + Phaser.Math.Between(0, 2000),
        yoyo: true, repeat: -1,
      });
    }

    // Crest
    const crest = this.add.circle(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 130, 35, 0xffd740, 0.3)
      .setStrokeStyle(3, 0xc8a030);
    this.tweens.add({
      targets: crest,
      scaleX: 1.1, scaleY: 1.1,
      duration: 2000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 130, '⚜', {
      fontSize: '28px', color: '#ffd740',
    }).setOrigin(0.5);

    // Title
    const title = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 70, '잃어버린 도시의 수호자', {
      fontSize: '40px', color: '#ffd740', fontFamily: 'sans-serif',
      stroke: '#8a6a10', strokeThickness: 2,
    }).setOrigin(0.5).setAlpha(0);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 30, '디  펜  스', {
      fontSize: '16px', color: '#8a7a5a', fontFamily: 'sans-serif',
      letterSpacing: 16,
    }).setOrigin(0.5).setAlpha(0);

    // Fade in
    this.tweens.add({ targets: title, alpha: 1, y: title.y + 5, duration: 800, ease: 'Power2' });

    // Title shimmer
    this.tweens.add({
      targets: title, alpha: { from: 0.85, to: 1 },
      duration: 2000, yoyo: true, repeat: -1,
    });

    // Buttons
    const btnConfigs = [
      { text: '⚔️  모험 시작', primary: true, action: () => this.startGame() },
      { text: '👥  수호자 정보', primary: false, action: () => {} },
      { text: '⚙️  설정', primary: false, action: () => {} },
    ];

    btnConfigs.forEach((cfg, i) => {
      const y = GAME_HEIGHT / 2 + 40 + i * 55;
      const btnBg = this.add.graphics();

      if (cfg.primary) {
        btnBg.fillGradientStyle(0xffd740, 0xffd740, 0xc8a030, 0xc8a030);
        btnBg.fillRoundedRect(GAME_WIDTH / 2 - 130, y - 22, 260, 44, 10);
        btnBg.lineStyle(2, 0xe8c840);
        btnBg.strokeRoundedRect(GAME_WIDTH / 2 - 130, y - 22, 260, 44, 10);
      } else {
        btnBg.fillStyle(0x1a0e30, 0.8);
        btnBg.fillRoundedRect(GAME_WIDTH / 2 - 130, y - 22, 260, 44, 10);
        btnBg.lineStyle(1, 0xc8a860, 0.3);
        btnBg.strokeRoundedRect(GAME_WIDTH / 2 - 130, y - 22, 260, 44, 10);
      }

      const textColor = cfg.primary ? '#2a1a00' : '#c8a860';
      const btnText = this.add.text(GAME_WIDTH / 2, y, cfg.text, {
        fontSize: '18px', color: textColor, fontFamily: 'sans-serif',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      const hitArea = this.add.rectangle(GAME_WIDTH / 2, y, 260, 44, 0x000000, 0)
        .setInteractive({ useHandCursor: true });

      hitArea.on('pointerover', () => {
        btnText.setScale(1.05);
      });
      hitArea.on('pointerout', () => {
        btnText.setScale(1);
      });
      hitArea.on('pointerdown', cfg.action);
    });

    // Character row at bottom
    const keys = Object.keys(TOWERS);
    const charStartX = GAME_WIDTH / 2 - (keys.length * 50) / 2;

    keys.forEach((key, i) => {
      const x = charStartX + i * 54 + 24;
      const y = GAME_HEIGHT - 60;
      const thumb = this.add.image(x, y, `tower_${key}`)
        .setDisplaySize(40, 40).setAlpha(0);

      const ring = this.add.circle(x, y, 22, 0x000000, 0)
        .setStrokeStyle(2, TOWERS[key].color, 0.4);

      this.tweens.add({
        targets: thumb,
        alpha: 0.8, duration: 500, delay: 200 + i * 80,
      });
      this.tweens.add({
        targets: [thumb, ring],
        y: y - 3, duration: 2000 + i * 200,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    });
  }

  startGame() {
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('Game');
    });
  }
}
