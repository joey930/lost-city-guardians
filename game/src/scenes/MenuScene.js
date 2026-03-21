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

    // Animated sparkle particles in the background
    for (let i = 0; i < 50; i++) {
      const sparkleX = Phaser.Math.Between(0, GAME_WIDTH);
      const sparkleY = Phaser.Math.Between(0, GAME_HEIGHT);
      const sparkleSize = Phaser.Math.FloatBetween(0.5, 2.5);
      const sparkleColor = Phaser.Math.RND.pick([0xffd740, 0xffe880, 0xffffff, 0xc8a030, 0x8ac8ff]);
      const sparkle = this.add.circle(sparkleX, sparkleY, sparkleSize, sparkleColor, 0);

      // Staggered fade in/out with random timing for sparkle effect
      this.tweens.add({
        targets: sparkle,
        alpha: { from: 0, to: Phaser.Math.FloatBetween(0.15, 0.7) },
        scale: { from: 0.3, to: 1.2 },
        duration: Phaser.Math.Between(800, 1800),
        delay: Phaser.Math.Between(0, 3000),
        yoyo: true, repeat: -1,
        ease: 'Sine.easeInOut',
      });

      // Slow drift
      this.tweens.add({
        targets: sparkle,
        x: sparkleX + Phaser.Math.Between(-20, 20),
        y: sparkleY + Phaser.Math.Between(-30, -5),
        duration: Phaser.Math.Between(4000, 8000),
        yoyo: true, repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Crest
    const crest = this.add.circle(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 140, 35, 0xffd740, 0.3)
      .setStrokeStyle(3, 0xc8a030);
    this.tweens.add({
      targets: crest,
      scaleX: 1.1, scaleY: 1.1,
      duration: 2000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 140, '⚜', {
      fontSize: '28px', color: '#ffd740',
    }).setOrigin(0.5);

    // Title — with gentle floating animation
    const title = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 80, '잃어버린 도시의 수호자', {
      fontSize: '40px', color: '#ffd740', fontFamily: 'sans-serif',
      stroke: '#8a6a10', strokeThickness: 2,
    }).setOrigin(0.5).setAlpha(0);

    const subtitle1 = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 38, '디  펜  스', {
      fontSize: '16px', color: '#8a7a5a', fontFamily: 'sans-serif',
      letterSpacing: 16,
    }).setOrigin(0.5).setAlpha(0);

    // Version / tagline subtitle
    const tagline = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 18, 'v1.0  —  도시를 지켜라', {
      fontSize: '12px', color: '#6a5a4a', fontFamily: 'sans-serif',
    }).setOrigin(0.5).setAlpha(0);

    // Fade in
    this.tweens.add({ targets: title, alpha: 1, y: title.y + 5, duration: 800, ease: 'Power2' });
    this.tweens.add({ targets: subtitle1, alpha: 0.8, duration: 800, delay: 200, ease: 'Power2' });
    this.tweens.add({ targets: tagline, alpha: 0.6, duration: 600, delay: 500, ease: 'Power2' });

    // Title gentle floating effect
    this.tweens.add({
      targets: title,
      y: title.y + 5 + 4,
      duration: 3000, yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Title shimmer
    this.tweens.add({
      targets: title, alpha: { from: 0.85, to: 1 },
      duration: 2000, yoyo: true, repeat: -1,
    });

    // Float subtitle along with title
    this.tweens.add({
      targets: [subtitle1, tagline],
      y: '+=4',
      duration: 3000, yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut', delay: 200,
    });

    // Buttons — with improved hover effects (scale + glow)
    const btnConfigs = [
      { text: '⚔️  모험 시작', primary: true, action: () => this.startGame() },
      { text: '👥  수호자 정보', primary: false, action: () => {} },
      { text: '⚙️  설정', primary: false, action: () => {} },
    ];

    btnConfigs.forEach((cfg, i) => {
      const y = GAME_HEIGHT / 2 + 40 + i * 55;
      const btnBg = this.add.graphics();
      const bw = 260;
      const bh = 44;
      const bx = GAME_WIDTH / 2 - bw / 2;
      const by = y - bh / 2;

      if (cfg.primary) {
        btnBg.fillGradientStyle(0xffd740, 0xffd740, 0xc8a030, 0xc8a030);
        btnBg.fillRoundedRect(bx, by, bw, bh, 10);
        btnBg.lineStyle(2, 0xe8c840);
        btnBg.strokeRoundedRect(bx, by, bw, bh, 10);
      } else {
        btnBg.fillStyle(0x1a0e30, 0.8);
        btnBg.fillRoundedRect(bx, by, bw, bh, 10);
        btnBg.lineStyle(1, 0xc8a860, 0.3);
        btnBg.strokeRoundedRect(bx, by, bw, bh, 10);
      }

      // Hover glow graphics (hidden by default)
      const hoverGlow = this.add.graphics().setAlpha(0);
      const glowColor = cfg.primary ? 0xffd740 : 0xc8a860;
      hoverGlow.lineStyle(4, glowColor, 0.4);
      hoverGlow.strokeRoundedRect(bx - 3, by - 3, bw + 6, bh + 6, 12);
      hoverGlow.lineStyle(8, glowColor, 0.12);
      hoverGlow.strokeRoundedRect(bx - 6, by - 6, bw + 12, bh + 12, 14);

      const textColor = cfg.primary ? '#2a1a00' : '#c8a860';
      const btnText = this.add.text(GAME_WIDTH / 2, y, cfg.text, {
        fontSize: '18px', color: textColor, fontFamily: 'sans-serif',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      const hitArea = this.add.rectangle(GAME_WIDTH / 2, y, bw, bh, 0x000000, 0)
        .setInteractive({ useHandCursor: true });

      hitArea.on('pointerover', () => {
        this.tweens.add({
          targets: btnText, scaleX: 1.06, scaleY: 1.06,
          duration: 150, ease: 'Quad.easeOut',
        });
        this.tweens.add({
          targets: hoverGlow, alpha: 1,
          duration: 200, ease: 'Quad.easeOut',
        });
      });
      hitArea.on('pointerout', () => {
        this.tweens.add({
          targets: btnText, scaleX: 1, scaleY: 1,
          duration: 150, ease: 'Quad.easeOut',
        });
        this.tweens.add({
          targets: hoverGlow, alpha: 0,
          duration: 200, ease: 'Quad.easeOut',
        });
      });
      hitArea.on('pointerdown', cfg.action);
    });

    // "Click anywhere to start" text — fades in/out
    const clickText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 28, '아무 곳이나 클릭하여 시작', {
      fontSize: '13px', color: '#7a6a5a', fontFamily: 'sans-serif',
    }).setOrigin(0.5).setAlpha(0);

    // Delay appearance then pulse
    this.tweens.add({
      targets: clickText,
      alpha: 0.6,
      duration: 1000, delay: 1500,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: clickText,
          alpha: { from: 0.6, to: 0.2 },
          duration: 1500, yoyo: true, repeat: -1,
          ease: 'Sine.easeInOut',
        });
      },
    });

    // Click anywhere to start (except on buttons)
    this.input.on('pointerdown', (pointer) => {
      // Only trigger if not clicking on a button area
      const btnStartY = GAME_HEIGHT / 2 + 18;
      const btnEndY = GAME_HEIGHT / 2 + 40 + 2 * 55 + 22;
      if (pointer.y < btnStartY || pointer.y > btnEndY) {
        if (pointer.x < GAME_WIDTH / 2 - 130 || pointer.x > GAME_WIDTH / 2 + 130) {
          this.startGame();
        }
      }
    });

    // Character row at bottom
    const keys = Object.keys(TOWERS);
    const charStartX = GAME_WIDTH / 2 - (keys.length * 50) / 2;

    keys.forEach((key, i) => {
      const x = charStartX + i * 54 + 24;
      const y = GAME_HEIGHT - 65;
      const thumb = this.add.image(x, y, `char_${key}`)
        .setDisplaySize(44, 44).setAlpha(0);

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
      this.scene.start('StageSelect');
    });
  }
}
