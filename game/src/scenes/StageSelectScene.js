import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { STAGES, CHAPTERS } from '../data/stages.js';
import { ProgressManager } from '../systems/ProgressManager.js';

export class StageSelectScene extends Phaser.Scene {
  constructor() {
    super('StageSelect');
  }

  create() {
    this.currentChapter = 0;
    this.progress = ProgressManager.load();

    this.cameras.main.fadeIn(400, 0, 0, 0);

    // Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0a1a2a, 0x0a1a2a, 0x0f2a3a, 0x0f2a3a);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Ambient sparkles
    for (let i = 0; i < 30; i++) {
      const sx = Phaser.Math.Between(0, GAME_WIDTH);
      const sy = Phaser.Math.Between(0, GAME_HEIGHT);
      const sparkle = this.add.circle(sx, sy, Phaser.Math.FloatBetween(0.5, 2), 0xffd740, 0);
      this.tweens.add({
        targets: sparkle,
        alpha: { from: 0, to: Phaser.Math.FloatBetween(0.1, 0.5) },
        duration: Phaser.Math.Between(1000, 2500),
        delay: Phaser.Math.Between(0, 2000),
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    }

    // Container for chapter content (so we can rebuild on chapter switch)
    this.contentGroup = this.add.group();

    this.renderChapter();
    this.createNavigation();
    this.createBackButton();
  }

  renderChapter() {
    // Clear previous content
    this.contentGroup.clear(true, true);

    const chapter = CHAPTERS[this.currentChapter];
    const chapterNum = this.currentChapter + 1;

    // Chapter title
    const title = this.add.text(GAME_WIDTH / 2, 60, `챕터 ${chapterNum} — ${chapter.name}`, {
      fontSize: '32px', color: '#ffd740', fontFamily: 'sans-serif',
      fontStyle: 'bold', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5);
    this.contentGroup.add(title);

    // Subtitle line
    const subtitle = this.add.text(GAME_WIDTH / 2, 100, `스테이지 ${chapter.stages[0] + 1} — ${chapter.stages[chapter.stages.length - 1] + 1}`, {
      fontSize: '14px', color: '#6a8a9a', fontFamily: 'sans-serif',
    }).setOrigin(0.5);
    this.contentGroup.add(subtitle);

    // Stage cards
    const cardW = 160;
    const cardH = 220;
    const gap = 20;
    const totalW = chapter.stages.length * cardW + (chapter.stages.length - 1) * gap;
    const startX = (GAME_WIDTH - totalW) / 2;
    const cardY = GAME_HEIGHT / 2 - 30;

    chapter.stages.forEach((stageIdx, i) => {
      const stage = STAGES[stageIdx];
      const stageNum = stageIdx + 1;
      const unlocked = this.progress.unlockedStages.includes(stageNum);
      const stars = this.progress.stageStars[stageNum] || 0;

      const cx = startX + i * (cardW + gap) + cardW / 2;
      const cy = cardY;

      this.createStageCard(cx, cy, cardW, cardH, stage, stageNum, stageIdx, unlocked, stars);
    });

    // Update arrow visibility
    this.updateArrows();
  }

  createStageCard(cx, cy, w, h, stage, stageNum, stageIdx, unlocked, stars) {
    const x = cx - w / 2;
    const y = cy - h / 2;

    // Card background
    const cardBg = this.add.graphics();
    if (unlocked) {
      cardBg.fillStyle(0x0d1a2e, 0.95);
      cardBg.fillRoundedRect(x, y, w, h, 12);
      cardBg.lineStyle(2, 0x3a6a8a, 0.6);
      cardBg.strokeRoundedRect(x, y, w, h, 12);
      // Top accent
      cardBg.fillStyle(0xffd740, 0.7);
      cardBg.fillRect(x + 8, y, w - 16, 3);
    } else {
      cardBg.fillStyle(0x0a0e18, 0.9);
      cardBg.fillRoundedRect(x, y, w, h, 12);
      cardBg.lineStyle(1.5, 0x2a3a4a, 0.4);
      cardBg.strokeRoundedRect(x, y, w, h, 12);
    }
    this.contentGroup.add(cardBg);

    // Stage number circle
    const numCircle = this.add.graphics();
    const numColor = unlocked ? 0xffd740 : 0x3a3a4a;
    numCircle.fillStyle(numColor, unlocked ? 0.25 : 0.15);
    numCircle.fillCircle(cx, y + 45, 25);
    numCircle.lineStyle(2, numColor, unlocked ? 0.7 : 0.3);
    numCircle.strokeCircle(cx, y + 45, 25);
    this.contentGroup.add(numCircle);

    const numText = this.add.text(cx, y + 45, `${stageNum}`, {
      fontSize: '22px', color: unlocked ? '#ffd740' : '#3a4a5a',
      fontFamily: 'sans-serif', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);
    this.contentGroup.add(numText);

    // Stage name
    const nameColor = unlocked ? '#ffffff' : '#4a5a6a';
    const nameText = this.add.text(cx, y + 90, stage.name, {
      fontSize: '16px', color: nameColor, fontFamily: 'sans-serif',
      fontStyle: 'bold', stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);
    this.contentGroup.add(nameText);

    // Stars or lock icon
    if (unlocked) {
      // Star display
      const starY = y + 125;
      for (let s = 0; s < 3; s++) {
        const filled = s < stars;
        const starText = this.add.text(cx - 30 + s * 30, starY, '\u2605', {
          fontSize: '24px',
          color: filled ? '#ffd740' : '#2a3a4a',
          stroke: filled ? '#c8a030' : '#1a2a3a', strokeThickness: 1,
        }).setOrigin(0.5);
        this.contentGroup.add(starText);
      }

      // Status text
      const statusText = stars > 0 ? '클리어' : '도전하기';
      const statusColor = stars > 0 ? '#6aba6a' : '#5ad8ff';
      const status = this.add.text(cx, y + 165, statusText, {
        fontSize: '13px', color: statusColor, fontFamily: 'sans-serif',
      }).setOrigin(0.5);
      this.contentGroup.add(status);

      // Hover glow
      const hoverGlow = this.add.graphics().setAlpha(0);
      hoverGlow.lineStyle(3, 0xffd740, 0.5);
      hoverGlow.strokeRoundedRect(x - 3, y - 3, w + 6, h + 6, 14);
      hoverGlow.lineStyle(6, 0xffd740, 0.15);
      hoverGlow.strokeRoundedRect(x - 6, y - 6, w + 12, h + 12, 16);
      this.contentGroup.add(hoverGlow);

      // Hit area for interaction
      const hitArea = this.add.rectangle(cx, cy, w, h, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      this.contentGroup.add(hitArea);

      hitArea.on('pointerover', () => {
        this.tweens.add({ targets: hoverGlow, alpha: 1, duration: 150 });
        nameText.setScale(1.05);
      });
      hitArea.on('pointerout', () => {
        this.tweens.add({ targets: hoverGlow, alpha: 0, duration: 150 });
        nameText.setScale(1);
      });
      hitArea.on('pointerdown', () => {
        this.cameras.main.fadeOut(400, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('Game', { stageIndex: stageIdx });
        });
      });
    } else {
      // Lock icon
      const lockText = this.add.text(cx, y + 130, '\uD83D\uDD12', {
        fontSize: '32px',
      }).setOrigin(0.5).setAlpha(0.4);
      this.contentGroup.add(lockText);

      const lockedLabel = this.add.text(cx, y + 170, '잠김', {
        fontSize: '13px', color: '#4a5a6a', fontFamily: 'sans-serif',
      }).setOrigin(0.5);
      this.contentGroup.add(lockedLabel);

      // Dim overlay
      const dimOverlay = this.add.graphics();
      dimOverlay.fillStyle(0x000000, 0.3);
      dimOverlay.fillRoundedRect(x, y, w, h, 12);
      this.contentGroup.add(dimOverlay);
    }
  }

  createNavigation() {
    // Left arrow
    this.leftArrow = this.add.text(30, GAME_HEIGHT / 2 - 30, '\u25C0', {
      fontSize: '40px', color: '#ffd740', fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setAlpha(0);
    this.leftArrow.setInteractive({ useHandCursor: true });
    this.leftArrow.on('pointerdown', () => {
      if (this.currentChapter > 0) {
        this.currentChapter--;
        this.renderChapter();
      }
    });
    this.leftArrow.on('pointerover', () => this.leftArrow.setScale(1.2));
    this.leftArrow.on('pointerout', () => this.leftArrow.setScale(1));

    // Right arrow
    this.rightArrow = this.add.text(GAME_WIDTH - 30, GAME_HEIGHT / 2 - 30, '\u25B6', {
      fontSize: '40px', color: '#ffd740', fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setAlpha(0);
    this.rightArrow.setInteractive({ useHandCursor: true });
    this.rightArrow.on('pointerdown', () => {
      if (this.currentChapter < CHAPTERS.length - 1) {
        // Check if next chapter is unlocked (first stage of chapter must be unlocked)
        const nextChapter = CHAPTERS[this.currentChapter + 1];
        const firstStageNum = nextChapter.stages[0] + 1;
        if (this.progress.unlockedStages.includes(firstStageNum)) {
          this.currentChapter++;
          this.renderChapter();
        }
      }
    });
    this.rightArrow.on('pointerover', () => this.rightArrow.setScale(1.2));
    this.rightArrow.on('pointerout', () => this.rightArrow.setScale(1));

    this.updateArrows();
  }

  updateArrows() {
    if (!this.leftArrow || !this.rightArrow) return;

    // Left arrow
    if (this.currentChapter > 0) {
      this.leftArrow.setAlpha(0.8).setInteractive({ useHandCursor: true });
    } else {
      this.leftArrow.setAlpha(0.15).disableInteractive();
    }

    // Right arrow — only show if next chapter exists and is unlocked
    if (this.currentChapter < CHAPTERS.length - 1) {
      const nextChapter = CHAPTERS[this.currentChapter + 1];
      const firstStageNum = nextChapter.stages[0] + 1;
      if (this.progress.unlockedStages.includes(firstStageNum)) {
        this.rightArrow.setAlpha(0.8).setInteractive({ useHandCursor: true });
      } else {
        this.rightArrow.setAlpha(0.15).disableInteractive();
      }
    } else {
      this.rightArrow.setAlpha(0.15).disableInteractive();
    }
  }

  createBackButton() {
    const btnY = GAME_HEIGHT - 55;
    const bw = 160;
    const bh = 44;
    const bx = GAME_WIDTH / 2 - bw / 2;
    const by = btnY - bh / 2;

    const btnBg = this.add.graphics();
    btnBg.fillStyle(0x1a0e30, 0.8);
    btnBg.fillRoundedRect(bx, by, bw, bh, 10);
    btnBg.lineStyle(1, 0xc8a860, 0.3);
    btnBg.strokeRoundedRect(bx, by, bw, bh, 10);

    const hoverGlow = this.add.graphics().setAlpha(0);
    hoverGlow.lineStyle(3, 0xc8a860, 0.4);
    hoverGlow.strokeRoundedRect(bx - 3, by - 3, bw + 6, bh + 6, 12);

    const btnText = this.add.text(GAME_WIDTH / 2, btnY, '\u25C0  \uB4A4\uB85C', {
      fontSize: '18px', color: '#c8a860', fontFamily: 'sans-serif',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const hitArea = this.add.rectangle(GAME_WIDTH / 2, btnY, bw, bh, 0x000000, 0)
      .setInteractive({ useHandCursor: true });

    hitArea.on('pointerover', () => {
      this.tweens.add({ targets: hoverGlow, alpha: 1, duration: 150 });
      btnText.setScale(1.05);
    });
    hitArea.on('pointerout', () => {
      this.tweens.add({ targets: hoverGlow, alpha: 0, duration: 150 });
      btnText.setScale(1);
    });
    hitArea.on('pointerdown', () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('Menu');
      });
    });
  }
}
