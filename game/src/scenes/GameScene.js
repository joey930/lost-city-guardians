import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, MAP_HEIGHT, MAP_AREA_HEIGHT, STARTING_GOLD, BASE_HP, GOLD_PER_SECOND, COLORS } from '../config.js';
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
    this.placementManager = new PlacementManager(this, STAGE_1);
    this.combatManager = new CombatManager(this, this.soundMgr);

    // UI
    this.createHUD();
    this.createTowerBar();
    this.createControls();

    // Input — placement clicks within map area
    this.input.on('pointerdown', (pointer) => {
      if (pointer.y < MAP_AREA_HEIGHT && pointer.y > 44) {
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
      if (pointer.y < MAP_AREA_HEIGHT && pointer.y > 44) {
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

    // Tower upgrade event
    this.events.on('tower-upgrade', (tower) => {
      const cost = tower.getUpgradeCost();
      if (cost === null || this.gold < cost) return;
      this.gold -= cost;
      tower.upgrade();
      this.soundMgr.playSfxPlace();
      this.updateHUD();
      this.updateBarAffordability();
    });

    // Tower sell event
    this.events.on('tower-sell', (tower) => {
      this.gold += tower.sellValue;
      // Free the placement spot
      this.placementManager.freeSpot(tower.spotId);
      this.placementManager.towers = this.placementManager.towers.filter((t) => t !== tower);
      tower.destroy();
      this.soundMgr.playSfxDeath();
      this.updateHUD();
      this.updateBarAffordability();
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
    this.waveAnnouncement = this.add.text(GAME_WIDTH / 2, MAP_AREA_HEIGHT / 2, '', {
      fontSize: '28px', color: '#ffd740', fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 4, fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(100).setAlpha(0);
  }

  createHUD() {
    // Top bar background — dark semi-transparent
    const hudBg = this.add.graphics().setDepth(100);
    hudBg.fillStyle(0x0a1520, 0.85);
    hudBg.fillRect(0, 0, GAME_WIDTH, 36);
    hudBg.lineStyle(1, 0x3a5a6a, 0.4);
    hudBg.lineBetween(0, 36, GAME_WIDTH, 36);

    // Stage info (left)
    this.add.text(16, 10, `🏰 ${STAGE_1.chapter} — ${STAGE_1.name}`, {
      fontSize: '13px', color: '#ccaa77', fontFamily: 'sans-serif', fontStyle: 'bold',
    }).setDepth(101);

    this.hud = {};
    // Wave (center-left)
    this.hud.wave = this.add.text(GAME_WIDTH / 2 - 60, 10, '', {
      fontSize: '14px', color: '#ffffff', fontFamily: 'sans-serif', fontStyle: 'bold',
    }).setDepth(101);

    // Gold
    this.hud.gold = this.add.text(GAME_WIDTH / 2 + 80, 10, '', {
      fontSize: '14px', color: '#4ac8ff', fontFamily: 'sans-serif', fontStyle: 'bold',
    }).setDepth(101);

    // HP
    this.hud.hp = this.add.text(GAME_WIDTH / 2 + 190, 10, '', {
      fontSize: '14px', color: '#ff6666', fontFamily: 'sans-serif', fontStyle: 'bold',
    }).setDepth(101);

    // Info (right)
    this.hud.info = this.add.text(GAME_WIDTH - 16, 10, '', {
      fontSize: '12px', color: '#99aabb', fontFamily: 'sans-serif',
    }).setOrigin(1, 0).setDepth(101);

    this.updateHUD();
  }

  createTowerBar() {
    // Bottom bar background — dark teal like screenshot
    const barBg = this.add.graphics().setDepth(50);
    barBg.fillStyle(0x1a2a3a, 0.95);
    barBg.fillRect(0, MAP_AREA_HEIGHT, GAME_WIDTH, GAME_HEIGHT - MAP_AREA_HEIGHT);
    barBg.lineStyle(2, 0x3a5a6a, 0.6);
    barBg.lineBetween(0, MAP_AREA_HEIGHT, GAME_WIDTH, MAP_AREA_HEIGHT);

    const keys = Object.keys(TOWERS);
    const cardWidth = 90;
    const cardHeight = 118;
    const gap = 6;
    const startX = 8;
    this.barItems = [];

    keys.forEach((key, i) => {
      const tower = TOWERS[key];
      const x = startX + i * (cardWidth + gap);
      const y = MAP_AREA_HEIGHT + 5;

      // Card background with colored border
      const cardBg = this.add.graphics().setDepth(51);
      cardBg.fillStyle(0x0f1a2a, 0.95);
      cardBg.fillRoundedRect(x, y, cardWidth, cardHeight, 6);
      cardBg.lineStyle(2, tower.color, 0.6);
      cardBg.strokeRoundedRect(x, y, cardWidth, cardHeight, 6);

      // Character name on top
      this.add.text(x + cardWidth / 2, y + 12, tower.name, {
        fontSize: '13px', color: '#ffffff', fontFamily: 'sans-serif',
        fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(53);

      // Portrait image (upper body)
      const portrait = this.add.image(x + cardWidth / 2, y + 56, `face_${key}`)
        .setDisplaySize(cardWidth - 12, 54).setDepth(53);

      // Rectangular mask for portrait
      const maskShape = this.make.graphics({ add: false });
      maskShape.fillStyle(0xffffff);
      maskShape.fillRoundedRect(x + 6, y + 24, cardWidth - 12, 60, 4);
      portrait.setMask(maskShape.createGeometryMask());

      // Dark gradient overlay at bottom of portrait
      const gradOverlay = this.add.graphics().setDepth(53);
      gradOverlay.fillGradientStyle(0x0f1a2a, 0x0f1a2a, 0x0f1a2a, 0x0f1a2a, 0, 0, 0.9, 0.9);
      gradOverlay.fillRect(x + 6, y + 72, cardWidth - 12, 12);

      // Cost at bottom
      this.add.text(x + cardWidth / 2, y + 100, `💎 ${tower.cost}`, {
        fontSize: '13px', color: '#4ac8ff', fontFamily: 'sans-serif',
        fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(53);

      // Hit area
      const hitArea = this.add.rectangle(x + cardWidth / 2, y + cardHeight / 2, cardWidth, cardHeight, 0x000000, 0)
        .setInteractive({ useHandCursor: true }).setDepth(54);

      // Selection highlight
      const highlight = this.add.graphics().setDepth(55).setAlpha(0);
      highlight.lineStyle(3, tower.color, 1);
      highlight.strokeRoundedRect(x - 1, y - 1, cardWidth + 2, cardHeight + 2, 7);
      highlight.fillStyle(tower.color, 0.15);
      highlight.fillRoundedRect(x, y, cardWidth, cardHeight, 6);

      const icon = portrait; // for affordability alpha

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
    // Start/next wave button — right side
    const btnX = GAME_WIDTH - 62;
    const btnY = MAP_AREA_HEIGHT + 42;

    this.startBtnBg = this.add.graphics().setDepth(55);
    this.drawStartBtn(0xffd740, 0xc8a030);

    this.startBtnText = this.add.text(btnX, btnY, '▶ 시작', {
      fontSize: '18px', color: '#1a1a00', fontFamily: 'sans-serif', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(56);

    const startHit = this.add.rectangle(btnX, btnY, 110, 50, 0x000000, 0)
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

    // Speed button — below start button
    const spdX = GAME_WIDTH - 62;
    const spdY = MAP_AREA_HEIGHT + 96;

    this.add.graphics().setDepth(55)
      .fillStyle(0x0f1a2a, 0.9)
      .fillRoundedRect(spdX - 45, spdY - 18, 90, 36, 6)
      .lineStyle(1, 0xffd740, 0.3)
      .strokeRoundedRect(spdX - 45, spdY - 18, 90, 36, 6);

    this.speedText = this.add.text(spdX, spdY, '▶ 1x', {
      fontSize: '14px', color: '#ffd740', fontFamily: 'sans-serif', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(56);

    const spdHit = this.add.rectangle(spdX, spdY, 90, 36, 0x000000, 0)
      .setInteractive({ useHandCursor: true }).setDepth(57);

    spdHit.on('pointerdown', () => {
      this.gameSpeed = this.gameSpeed === 1 ? 2 : 1;
      this.speedText.setText(this.gameSpeed === 1 ? '▶ 1x' : '▶▶ 2x');
    });
  }

  drawStartBtn(color1, color2) {
    const btnX = GAME_WIDTH - 62;
    const btnY = MAP_AREA_HEIGHT + 42;
    this.startBtnBg.clear();
    this.startBtnBg.fillGradientStyle(color1, color1, color2, color2);
    this.startBtnBg.fillRoundedRect(btnX - 50, btnY - 22, 100, 44, 8);
    this.startBtnBg.lineStyle(2, color1, 0.6);
    this.startBtnBg.strokeRoundedRect(btnX - 50, btnY - 22, 100, 44, 8);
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
      const flash = this.add.rectangle(GAME_WIDTH / 2, MAP_AREA_HEIGHT / 2, GAME_WIDTH, MAP_AREA_HEIGHT,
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
