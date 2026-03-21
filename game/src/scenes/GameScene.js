import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, MAP_HEIGHT, STARTING_GOLD, BASE_HP, GOLD_PER_SECOND, COLORS } from '../config.js';
import { TOWERS } from '../data/towers.js';
import { STAGE_1 } from '../data/stages.js';
import { MapRenderer } from '../systems/MapRenderer.js';
import { WaveManager } from '../systems/WaveManager.js';
import { PlacementManager } from '../systems/PlacementManager.js';
import { CombatManager } from '../systems/CombatManager.js';
import { SoundManager } from '../systems/SoundManager.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    this.gold = STARTING_GOLD;
    this.baseHp = BASE_HP;
    this.gameOver = false;
    this.gameSpeed = 1;
    this.selectedBarItem = null;

    // Fade in
    this.cameras.main.fadeIn(400, 0, 0, 0);

    // Sound — init on first click (browser autoplay policy)
    this.soundMgr = new SoundManager(this);
    this.soundInited = false;
    this.input.once('pointerdown', async () => {
      this.soundMgr.init();
      this.soundInited = true;
      await this.soundMgr.loadBgm('idle', './bgm_idle.mp3');
      await this.soundMgr.loadBgm('battle', './bgm_battle.mp3');
      this.soundMgr.playBgm('idle');
    });

    // Map
    this.mapRenderer = new MapRenderer(this, STAGE_1);
    this.mapRenderer.render();

    // Systems
    this.waveManager = new WaveManager(this, STAGE_1);
    this.placementManager = new PlacementManager(this, this.mapRenderer);
    this.combatManager = new CombatManager(this, this.soundMgr);

    // UI
    this.createHUD();
    this.createTowerBar();
    this.createControls();

    // Input
    this.input.on('pointerdown', (pointer) => {
      if (pointer.y < MAP_HEIGHT && pointer.y > 44) {
        const result = this.placementManager.tryPlace(pointer.x, pointer.y, this.gold);
        if (result) {
          this.gold -= result.cost;
          this.updateHUD();
          this.updateBarAffordability();
          this.soundMgr.playSfxPlace();
        }
      }
    });

    this.input.on('pointermove', (pointer) => {
      if (pointer.y < MAP_HEIGHT && pointer.y > 44) {
        this.placementManager.showPreview(pointer.x, pointer.y);
      }
    });

    // Right click to cancel
    this.input.on('pointerdown', (pointer) => {
      if (pointer.rightButtonDown()) {
        this.placementManager.clearSelection();
        this.clearBarSelection();
        this.updateHUD();
      }
    });

    // Gold timer
    this.time.addEvent({
      delay: 1000,
      callback: () => {
        if (!this.gameOver) {
          this.gold += GOLD_PER_SECOND;
          this.updateHUD();
          this.updateBarAffordability();
        }
      },
      loop: true,
    });

    // Wave announcement
    this.waveAnnouncement = this.add.text(GAME_WIDTH / 2, MAP_HEIGHT / 2, '', {
      fontSize: '28px', color: '#ffd740', fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 4, fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(100).setAlpha(0);
  }

  createHUD() {
    // Top bar background
    const hudBg = this.add.graphics().setDepth(100);
    hudBg.fillStyle(0x0a0a1a, 0.9);
    hudBg.fillRect(0, 0, GAME_WIDTH, 44);
    hudBg.lineStyle(1, 0xffd740, 0.2);
    hudBg.lineBetween(0, 44, GAME_WIDTH, 44);

    // Stage info
    this.add.text(16, 14, `📍 ${STAGE_1.chapter} — ${STAGE_1.name}`, {
      fontSize: '13px', color: '#8a7a5a', fontFamily: 'sans-serif',
    }).setDepth(101);

    this.hud = {};
    this.hud.wave = this.add.text(300, 14, '', {
      fontSize: '14px', color: '#ffffff', fontFamily: 'sans-serif',
    }).setDepth(101);

    this.hud.gold = this.add.text(480, 14, '', {
      fontSize: '14px', color: '#ffd740', fontFamily: 'sans-serif', fontStyle: 'bold',
    }).setDepth(101);

    this.hud.hp = this.add.text(620, 14, '', {
      fontSize: '14px', color: '#ff6666', fontFamily: 'sans-serif',
    }).setDepth(101);

    this.hud.info = this.add.text(GAME_WIDTH - 16, 14, '', {
      fontSize: '12px', color: '#aaaaaa', fontFamily: 'sans-serif',
    }).setOrigin(1, 0).setDepth(101);

    this.updateHUD();
  }

  createTowerBar() {
    // Bottom bar background
    const barBg = this.add.graphics().setDepth(50);
    barBg.fillGradientStyle(0x0f0820, 0x0f0820, 0x1a0e2e, 0x1a0e2e);
    barBg.fillRect(0, MAP_HEIGHT, GAME_WIDTH, GAME_HEIGHT - MAP_HEIGHT);
    barBg.lineStyle(1, 0xffd740, 0.15);
    barBg.lineBetween(0, MAP_HEIGHT, GAME_WIDTH, MAP_HEIGHT);

    const keys = Object.keys(TOWERS);
    const cardWidth = 72;
    const startX = 12;
    this.barItems = [];

    keys.forEach((key, i) => {
      const tower = TOWERS[key];
      const x = startX + i * (cardWidth + 6);
      const y = MAP_HEIGHT + 8;

      // Card background
      const cardBg = this.add.graphics().setDepth(51);
      cardBg.fillStyle(0x1a1a2e, 0.9);
      cardBg.fillRoundedRect(x, y, cardWidth, 106, 8);
      cardBg.lineStyle(1, tower.color, 0.3);
      cardBg.strokeRoundedRect(x, y, cardWidth, 106, 8);

      // Color accent bar at top
      const accent = this.add.graphics().setDepth(52);
      accent.fillStyle(tower.color, 0.5);
      accent.fillRoundedRect(x + 2, y + 2, cardWidth - 4, 4, 2);

      // Face portrait with circular frame
      const faceX = x + cardWidth / 2;
      const faceY = y + 34;
      const frameRadius = 22;

      // Circle border
      this.add.circle(faceX, faceY, frameRadius + 2, tower.color, 0.4)
        .setStrokeStyle(2, tower.color, 0.7).setDepth(52);

      // Face image with circular mask
      const icon = this.add.image(faceX, faceY, `face_${key}`)
        .setDisplaySize(frameRadius * 2, frameRadius * 2).setDepth(53);

      const maskShape = this.make.graphics({ add: false });
      maskShape.fillStyle(0xffffff);
      maskShape.fillCircle(faceX, faceY, frameRadius);
      icon.setMask(maskShape.createGeometryMask());

      // Name
      this.add.text(x + cardWidth / 2, y + 65, tower.name, {
        fontSize: '11px', color: '#cccccc', fontFamily: 'sans-serif',
      }).setOrigin(0.5).setDepth(53);

      // Role
      const roleNames = {
        ranged: '원거리', support: '서포터', assassin: '암살',
        tech: '기술', aoe: '범위', buffer: '버퍼',
      };
      this.add.text(x + cardWidth / 2, y + 78, roleNames[tower.role] || tower.role, {
        fontSize: '8px', color: '#7a7a9a', fontFamily: 'sans-serif',
      }).setOrigin(0.5).setDepth(53);

      // Cost
      this.add.text(x + cardWidth / 2, y + 93, `💎 ${tower.cost}`, {
        fontSize: '11px', color: '#ffd740', fontFamily: 'sans-serif',
      }).setOrigin(0.5).setDepth(53);

      // Hit area
      const hitArea = this.add.rectangle(x + cardWidth / 2, y + 53, cardWidth, 106, 0x000000, 0)
        .setInteractive({ useHandCursor: true }).setDepth(54);

      // Selection highlight
      const highlight = this.add.graphics().setDepth(52).setAlpha(0);
      highlight.lineStyle(2, tower.color, 0.8);
      highlight.strokeRoundedRect(x, y, cardWidth, 106, 8);
      highlight.fillStyle(tower.color, 0.1);
      highlight.fillRoundedRect(x, y, cardWidth, 106, 8);

      this.barItems.push({ key, hitArea, highlight, icon, cost: tower.cost });

      hitArea.on('pointerdown', (pointer) => {
        pointer.event.stopPropagation();
        this.selectBarItem(i);
        this.placementManager.selectTower(key);
        this.updateHUD();
      });

      hitArea.on('pointerover', () => {
        if (this.selectedBarItem !== i) {
          icon.setScale(1.1);
        }
      });
      hitArea.on('pointerout', () => {
        if (this.selectedBarItem !== i) {
          icon.setScale(1);
        }
      });
    });
  }

  selectBarItem(index) {
    this.clearBarSelection();
    this.selectedBarItem = index;
    this.barItems[index].highlight.setAlpha(1);
    this.barItems[index].icon.setScale(1.15);
  }

  clearBarSelection() {
    if (this.selectedBarItem !== null && this.barItems[this.selectedBarItem]) {
      this.barItems[this.selectedBarItem].highlight.setAlpha(0);
      this.barItems[this.selectedBarItem].icon.setScale(1);
    }
    this.selectedBarItem = null;
  }

  updateBarAffordability() {
    this.barItems.forEach((item) => {
      const affordable = this.gold >= item.cost;
      item.icon.setAlpha(affordable ? 1 : 0.4);
    });
  }

  createControls() {
    // Start/next wave button
    const btnX = GAME_WIDTH - 80;
    const btnY = MAP_HEIGHT + 35;

    this.startBtnBg = this.add.graphics().setDepth(55);
    this.drawStartBtn(0xffd740, 0xc8a030);

    this.startBtnText = this.add.text(btnX, btnY, '▶ 시작', {
      fontSize: '16px', color: '#2a1a00', fontFamily: 'sans-serif', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(56);

    const startHit = this.add.rectangle(btnX, btnY, 100, 40, 0x000000, 0)
      .setInteractive({ useHandCursor: true }).setDepth(57);

    startHit.on('pointerdown', () => {
      if (!this.waveManager.waveActive && !this.waveManager.allWavesComplete && !this.gameOver) {
        this.waveManager.startNextWave();
        this.startBtnText.setText('진행중...');
        this.drawStartBtn(0x555555, 0x444444);
        this.updateHUD();
        this.showWaveAnnouncement();
        this.soundMgr.playSfxWaveStart();
        this.soundMgr.playBgm('battle');
      }
    });

    // Speed button
    const spdX = GAME_WIDTH - 80;
    const spdY = MAP_HEIGHT + 80;

    this.add.graphics().setDepth(55)
      .fillStyle(0x1a1a2e, 0.8)
      .fillRoundedRect(spdX - 40, spdY - 16, 80, 32, 6)
      .lineStyle(1, 0xffd740, 0.2)
      .strokeRoundedRect(spdX - 40, spdY - 16, 80, 32, 6);

    this.speedText = this.add.text(spdX, spdY, '▶ 1x', {
      fontSize: '13px', color: '#ffd740', fontFamily: 'sans-serif',
    }).setOrigin(0.5).setDepth(56);

    const spdHit = this.add.rectangle(spdX, spdY, 80, 32, 0x000000, 0)
      .setInteractive({ useHandCursor: true }).setDepth(57);

    spdHit.on('pointerdown', () => {
      this.gameSpeed = this.gameSpeed === 1 ? 2 : 1;
      this.speedText.setText(this.gameSpeed === 1 ? '▶ 1x' : '▶▶ 2x');
    });
  }

  drawStartBtn(color1, color2) {
    const btnX = GAME_WIDTH - 80;
    const btnY = MAP_HEIGHT + 35;
    this.startBtnBg.clear();
    this.startBtnBg.fillGradientStyle(color1, color1, color2, color2);
    this.startBtnBg.fillRoundedRect(btnX - 50, btnY - 20, 100, 40, 8);
    this.startBtnBg.lineStyle(2, color1, 0.5);
    this.startBtnBg.strokeRoundedRect(btnX - 50, btnY - 20, 100, 40, 8);
  }

  showWaveAnnouncement() {
    const wave = this.waveManager.waves[this.waveManager.currentWave];
    const typeLabel = wave.type === 'rush' ? '⚠️ 러시 웨이브!' :
      wave.type === 'boss' ? '💀 보스 웨이브!' :
      `웨이브 ${this.waveManager.waveNumber}`;

    this.waveAnnouncement.setText(typeLabel);
    this.waveAnnouncement.setAlpha(1).setScale(0.5);

    const color = wave.type === 'rush' ? '#ff8844' :
      wave.type === 'boss' ? '#ff4444' : '#ffd740';
    this.waveAnnouncement.setColor(color);

    this.tweens.add({
      targets: this.waveAnnouncement,
      scaleX: 1, scaleY: 1, duration: 300, ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: this.waveAnnouncement,
      alpha: 0, delay: 1200, duration: 500,
    });

    // Screen flash for rush/boss
    if (wave.type === 'rush' || wave.type === 'boss') {
      const flash = this.add.rectangle(GAME_WIDTH / 2, MAP_HEIGHT / 2, GAME_WIDTH, MAP_HEIGHT,
        wave.type === 'boss' ? 0xff0000 : 0xff8800, 0.15).setDepth(99);
      this.tweens.add({
        targets: flash, alpha: 0, duration: 500,
        onComplete: () => flash.destroy(),
      });
    }
  }

  update(time, delta) {
    if (this.gameOver) return;

    const adjustedDelta = delta * this.gameSpeed;

    const { reached, dead } = this.waveManager.update(adjustedDelta);

    reached.forEach((enemy) => {
      this.baseHp -= enemy.damage;
      this.cameras.main.shake(200, 0.005);
      this.soundMgr.playSfxBaseHit();
    });

    dead.forEach((enemy) => {
      this.gold += enemy.reward;
      this.soundMgr.playSfxDeath();
    });

    this.combatManager.update(
      time, adjustedDelta,
      this.placementManager.towers,
      this.waveManager.enemies,
    );

    if (reached.length > 0 || dead.length > 0) {
      this.updateHUD();
      this.updateBarAffordability();
    }

    // Defeat
    if (this.baseHp <= 0) {
      this.baseHp = 0;
      this.gameOver = true;
      this.cameras.main.shake(500, 0.01);
      this.time.delayedCall(600, () => this.showResult(false));
      return;
    }

    // Victory
    if (this.waveManager.allWavesComplete && this.waveManager.enemies.length === 0) {
      this.gameOver = true;
      this.time.delayedCall(500, () => this.showResult(true));
      return;
    }

    // Wave complete → enable next wave button, switch to idle BGM
    if (this.waveManager.waveComplete && !this.waveManager.allWavesComplete) {
      this.startBtnText.setText('▶ 다음');
      this.drawStartBtn(0xffd740, 0xc8a030);
      this.soundMgr.playBgm('idle');
    }
  }

  updateHUD() {
    this.hud.wave.setText(`⚔️ 웨이브 ${this.waveManager.waveNumber} / ${this.waveManager.totalWaves}`);
    this.hud.gold.setText(`💎 ${this.gold}`);
    this.hud.hp.setText(`❤️ ${this.baseHp} / ${BASE_HP}`);

    if (this.placementManager.selectedTowerType) {
      const t = TOWERS[this.placementManager.selectedTowerType];
      this.hud.info.setText(`${t.name} 선택됨 (💎${t.cost}) — 우클릭: 취소`);
    } else {
      this.hud.info.setText('캐릭터를 선택하세요');
    }
  }

  showResult(victory) {
    // Overlay
    const overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0)
      .setDepth(200);
    this.tweens.add({ targets: overlay, fillAlpha: 0.75, duration: 500 });

    // Result panel
    const panelY = GAME_HEIGHT / 2;
    const panel = this.add.graphics().setDepth(201).setAlpha(0);
    panel.fillStyle(0x1a0e2e, 0.95);
    panel.fillRoundedRect(GAME_WIDTH / 2 - 180, panelY - 120, 360, 240, 16);
    panel.lineStyle(2, victory ? 0xffd740 : 0xff4444, 0.5);
    panel.strokeRoundedRect(GAME_WIDTH / 2 - 180, panelY - 120, 360, 240, 16);

    this.tweens.add({ targets: panel, alpha: 1, duration: 400, delay: 200 });

    // Title
    const title = victory ? '승리!' : '패배...';
    const titleColor = victory ? '#ffd740' : '#ff4444';
    const resultTitle = this.add.text(GAME_WIDTH / 2, panelY - 80, title, {
      fontSize: '40px', color: titleColor, fontFamily: 'sans-serif',
      fontStyle: 'bold', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(202).setAlpha(0).setScale(0.5);

    this.tweens.add({
      targets: resultTitle, alpha: 1, scaleX: 1, scaleY: 1,
      duration: 500, delay: 300, ease: 'Back.easeOut',
    });

    // Stars
    if (victory) {
      const ratio = this.baseHp / BASE_HP;
      const starCount = ratio > 0.8 ? 3 : ratio > 0.4 ? 2 : 1;

      for (let i = 0; i < 3; i++) {
        const sx = GAME_WIDTH / 2 - 50 + i * 50;
        const filled = i < starCount;
        const star = this.add.text(sx, panelY - 25, '★', {
          fontSize: '36px',
          color: filled ? '#ffd740' : '#333333',
          stroke: filled ? '#c8a030' : '#222222', strokeThickness: 2,
        }).setOrigin(0.5).setDepth(202).setAlpha(0).setScale(0);

        this.tweens.add({
          targets: star, alpha: 1, scaleX: 1, scaleY: 1,
          duration: 400, delay: 600 + i * 200, ease: 'Back.easeOut',
        });
      }
    }

    // Stats
    this.add.text(GAME_WIDTH / 2, panelY + 20, `기지 체력: ${this.baseHp} / ${BASE_HP}`, {
      fontSize: '14px', color: '#aaaaaa', fontFamily: 'sans-serif',
    }).setOrigin(0.5).setDepth(202).setAlpha(0);

    this.tweens.add({
      targets: this.children.getByName('stats'),
      alpha: 1, delay: 800,
    });

    // Menu button
    const menuBtnBg = this.add.graphics().setDepth(202);
    menuBtnBg.fillStyle(0x333344);
    menuBtnBg.fillRoundedRect(GAME_WIDTH / 2 - 80, panelY + 55, 160, 44, 8);
    menuBtnBg.lineStyle(1, 0x666677);
    menuBtnBg.strokeRoundedRect(GAME_WIDTH / 2 - 80, panelY + 55, 160, 44, 8);

    const menuBtn = this.add.text(GAME_WIDTH / 2, panelY + 77, '메뉴로 돌아가기', {
      fontSize: '16px', color: '#ffffff', fontFamily: 'sans-serif',
    }).setOrigin(0.5).setDepth(203);

    const menuHit = this.add.rectangle(GAME_WIDTH / 2, panelY + 77, 160, 44, 0x000000, 0)
      .setInteractive({ useHandCursor: true }).setDepth(204);

    menuHit.on('pointerdown', () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('Menu');
      });
    });
  }
}
