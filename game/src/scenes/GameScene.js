import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, MAP_HEIGHT, MAP_AREA_HEIGHT, STARTING_GOLD, BASE_HP, GOLD_PER_SECOND, COLORS, MAP_WIDE_WIDTH } from '../config.js';
import { TOWERS } from '../data/towers.js';
import { STAGES } from '../data/stages.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { MapRenderer } from '../systems/MapRenderer.js';
import { WaveManager } from '../systems/WaveManager.js';
import { PlacementManager } from '../systems/PlacementManager.js';
import { CombatManager } from '../systems/CombatManager.js';
import { SoundManager } from '../systems/SoundManager.js';
import { SynergyManager } from '../systems/SynergyManager.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create(data) {
    // Determine which stage to load
    this.stageIndex = (data && typeof data.stageIndex === 'number') ? data.stageIndex : 0;
    this.stageData = STAGES[this.stageIndex];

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
    this.mapRenderer = new MapRenderer(this, this.stageData);
    this.mapRenderer.render();

    // Wider map camera setup
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    if (mapW > GAME_WIDTH) {
      this.cameras.main.setBounds(0, 0, mapW, GAME_HEIGHT);
      // Edge scrolling
      this.input.on('pointermove', (pointer) => {
        if (pointer.y < MAP_AREA_HEIGHT) {
          if (pointer.x < 50) {
            this.cameras.main.scrollX = Math.max(0, this.cameras.main.scrollX - 8);
          }
          if (pointer.x > GAME_WIDTH - 50) {
            this.cameras.main.scrollX = Math.min(mapW - GAME_WIDTH, this.cameras.main.scrollX + 8);
          }
        }
      });
    }

    // Systems
    this.waveManager = new WaveManager(this, this.stageData);
    this.placementManager = new PlacementManager(this, this.stageData);
    this.combatManager = new CombatManager(this, this.soundMgr);
    this.synergyManager = new SynergyManager(this, this.placementManager);

    // Beam gauge: increment by 1 each time any tower attacks
    this.events.on('tower-attacked', () => {
      this.synergyManager.incrementBeamGauge(1);
    });

    // UI
    this.createHUD();
    this.createTowerBar();
    this.createControls();

    // Input — placement clicks within map area
    this.input.on('pointerdown', (pointer) => {
      if (pointer.y < MAP_AREA_HEIGHT && pointer.y > 44) {
        const result = this.placementManager.tryPlace(pointer.worldX, pointer.worldY, this.gold);
        if (result) {
          this.gold -= result.cost;
          this.updateHUD();
          this.updateBarAffordability();
          this.soundMgr.playSfxPlace();
          this.synergyManager.checkSynergies();
        }
      }
    });

    this.input.on('pointermove', (pointer) => {
      if (pointer.y < MAP_AREA_HEIGHT && pointer.y > 44) {
        this.placementManager.showPreview(pointer.worldX, pointer.worldY);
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
      this.synergyManager.checkSynergies();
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
    }).setOrigin(0.5).setDepth(100).setAlpha(0).setScrollFactor(0);
  }

  createHUD() {
    const hudH = 40;
    // Top bar background — gradient darker at top edge
    const hudBg = this.add.graphics().setDepth(100).setScrollFactor(0);
    hudBg.fillGradientStyle(0x040a10, 0x040a10, 0x0c1a28, 0x0c1a28, 0.95, 0.95, 0.88, 0.88);
    hudBg.fillRect(0, 0, GAME_WIDTH, hudH);
    // Thin golden/amber bottom border
    hudBg.lineStyle(2, 0xc8a030, 0.6);
    hudBg.lineBetween(0, hudH, GAME_WIDTH, hudH);
    // Subtle inner glow line
    hudBg.lineStyle(1, 0xffd740, 0.12);
    hudBg.lineBetween(0, hudH - 1, GAME_WIDTH, hudH - 1);

    // Stage info (left) — warmer color
    this.add.text(16, 12, `🏰 ${this.stageData.chapter} — ${this.stageData.name}`, {
      fontSize: '14px', color: '#e8c878', fontFamily: 'sans-serif', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 2,
    }).setDepth(101).setScrollFactor(0);

    this.hud = {};
    // Wave icon + text (center-left)
    this.add.text(GAME_WIDTH / 2 - 80, 12, '💀', {
      fontSize: '15px',
    }).setDepth(101).setScrollFactor(0);
    this.hud.wave = this.add.text(GAME_WIDTH / 2 - 58, 12, '', {
      fontSize: '15px', color: '#ffffff', fontFamily: 'sans-serif', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setDepth(101).setScrollFactor(0);

    // Gold icon + text
    this.add.text(GAME_WIDTH / 2 + 70, 12, '💎', {
      fontSize: '15px',
    }).setDepth(101).setScrollFactor(0);
    this.hud.gold = this.add.text(GAME_WIDTH / 2 + 92, 12, '', {
      fontSize: '15px', color: '#5ad8ff', fontFamily: 'sans-serif', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setDepth(101).setScrollFactor(0);

    // HP icon + text
    this.add.text(GAME_WIDTH / 2 + 185, 12, '❤️', {
      fontSize: '15px',
    }).setDepth(101).setScrollFactor(0);
    this.hud.hp = this.add.text(GAME_WIDTH / 2 + 207, 12, '', {
      fontSize: '15px', color: '#ff7777', fontFamily: 'sans-serif', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setDepth(101).setScrollFactor(0);

    // Info (right)
    this.hud.info = this.add.text(GAME_WIDTH - 16, 13, '', {
      fontSize: '12px', color: '#aabbcc', fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(1, 0).setDepth(101).setScrollFactor(0);

    this.updateHUD();
  }

  createTowerBar() {
    const barH = GAME_HEIGHT - MAP_AREA_HEIGHT;
    // Bottom bar background — gradient darker at bottom
    const barBg = this.add.graphics().setDepth(50).setScrollFactor(0);
    barBg.fillGradientStyle(0x18283a, 0x18283a, 0x0a1420, 0x0a1420, 0.95, 0.95, 0.98, 0.98);
    barBg.fillRect(0, MAP_AREA_HEIGHT, GAME_WIDTH, barH);
    // Top border — subtle golden line
    barBg.lineStyle(2, 0x3a5a6a, 0.5);
    barBg.lineBetween(0, MAP_AREA_HEIGHT, GAME_WIDTH, MAP_AREA_HEIGHT);
    barBg.lineStyle(1, 0xc8a030, 0.25);
    barBg.lineBetween(0, MAP_AREA_HEIGHT + 1, GAME_WIDTH, MAP_AREA_HEIGHT + 1);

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
      const colorR = (tower.color >> 16) & 0xff;
      const colorG = (tower.color >> 8) & 0xff;
      const colorB = tower.color & 0xff;
      const colorStr = `rgba(${colorR},${colorG},${colorB},`;

      // Card background
      const cardBg = this.add.graphics().setDepth(51).setScrollFactor(0);
      cardBg.fillStyle(0x0d1624, 0.97);
      cardBg.fillRoundedRect(x, y, cardWidth, cardHeight, 6);
      // Colored top accent stripe (3px)
      cardBg.fillStyle(tower.color, 0.85);
      cardBg.fillRect(x + 4, y, cardWidth - 8, 3);
      // Border
      cardBg.lineStyle(1.5, tower.color, 0.35);
      cardBg.strokeRoundedRect(x, y, cardWidth, cardHeight, 6);

      // Character name — bold white, slightly larger
      this.add.text(x + cardWidth / 2, y + 15, tower.name, {
        fontSize: '14px', color: '#ffffff', fontFamily: 'sans-serif',
        fontStyle: 'bold', stroke: '#000000', strokeThickness: 2,
      }).setOrigin(0.5).setDepth(53).setScrollFactor(0);

      // Portrait image — more prominent, fill more of the card
      const portrait = this.add.image(x + cardWidth / 2, y + 55, `face_${key}`)
        .setDisplaySize(cardWidth - 8, 58).setDepth(53).setScrollFactor(0);

      // Rectangular mask for portrait
      const maskShape = this.make.graphics({ add: false });
      maskShape.fillStyle(0xffffff);
      maskShape.fillRoundedRect(x + 4, y + 22, cardWidth - 8, 64, 4);
      portrait.setMask(maskShape.createGeometryMask());

      // Dark gradient overlay at bottom of portrait
      const gradOverlay = this.add.graphics().setDepth(53).setScrollFactor(0);
      gradOverlay.fillGradientStyle(0x0d1624, 0x0d1624, 0x0d1624, 0x0d1624, 0, 0, 0.95, 0.95);
      gradOverlay.fillRect(x + 4, y + 74, cardWidth - 8, 12);

      // Cost at bottom — diamond icon + brighter color
      this.add.text(x + cardWidth / 2, y + 101, `💎 ${tower.cost}`, {
        fontSize: '13px', color: '#60dcff', fontFamily: 'sans-serif',
        fontStyle: 'bold', stroke: '#000000', strokeThickness: 2,
      }).setOrigin(0.5).setDepth(53).setScrollFactor(0);

      // Hover glow effect (hidden by default)
      const hoverGlow = this.add.graphics().setDepth(52).setAlpha(0).setScrollFactor(0);
      hoverGlow.lineStyle(3, tower.color, 0.5);
      hoverGlow.strokeRoundedRect(x - 2, y - 2, cardWidth + 4, cardHeight + 4, 8);

      // Dim overlay for unaffordable state
      const dimOverlay = this.add.graphics().setDepth(54).setAlpha(0).setScrollFactor(0);
      dimOverlay.fillStyle(0x000000, 0.55);
      dimOverlay.fillRoundedRect(x, y, cardWidth, cardHeight, 6);

      // Hit area
      const hitArea = this.add.rectangle(x + cardWidth / 2, y + cardHeight / 2, cardWidth, cardHeight, 0x000000, 0)
        .setInteractive({ useHandCursor: true }).setDepth(56).setScrollFactor(0);

      // Selection highlight — bright border + glow
      const highlight = this.add.graphics().setDepth(55).setAlpha(0).setScrollFactor(0);
      highlight.lineStyle(3, tower.color, 1);
      highlight.strokeRoundedRect(x - 2, y - 2, cardWidth + 4, cardHeight + 4, 8);
      highlight.fillStyle(tower.color, 0.12);
      highlight.fillRoundedRect(x, y, cardWidth, cardHeight, 6);
      // Outer glow for selected
      highlight.lineStyle(5, tower.color, 0.25);
      highlight.strokeRoundedRect(x - 4, y - 4, cardWidth + 8, cardHeight + 8, 10);

      this.barItems.push({ key, hitArea, highlight, icon: portrait, cost: tower.cost, hoverGlow, dimOverlay, cardBg });

      hitArea.on('pointerdown', (pointer) => {
        pointer.event.stopPropagation();
        this.selectBarItem(i);
        this.placementManager.selectTower(key);
        this.updateHUD();
      });

      hitArea.on('pointerover', () => {
        if (this.selectedBarItem !== i) {
          portrait.setScale(1.08);
          hoverGlow.setAlpha(1);
        }
      });
      hitArea.on('pointerout', () => {
        if (this.selectedBarItem !== i) {
          portrait.setScale(1);
          hoverGlow.setAlpha(0);
        }
      });
    });
  }

  selectBarItem(index) {
    this.clearBarSelection();
    this.selectedBarItem = index;
    const item = this.barItems[index];
    item.highlight.setAlpha(1);
    item.icon.setScale(1.12);
    item.hoverGlow.setAlpha(0);
  }

  clearBarSelection() {
    if (this.selectedBarItem !== null && this.barItems[this.selectedBarItem]) {
      const item = this.barItems[this.selectedBarItem];
      item.highlight.setAlpha(0);
      item.icon.setScale(1);
      item.hoverGlow.setAlpha(0);
    }
    this.selectedBarItem = null;
  }

  updateBarAffordability() {
    this.barItems.forEach((item) => {
      const affordable = this.gold >= item.cost;
      item.dimOverlay.setAlpha(affordable ? 0 : 1);
      item.icon.setAlpha(affordable ? 1 : 0.5);
    });
  }

  createControls() {
    // Start/next wave button — right side, larger and more prominent
    const btnX = GAME_WIDTH - 68;
    const btnY = MAP_AREA_HEIGHT + 40;
    const btnW = 116;
    const btnH = 50;

    this.startBtnBg = this.add.graphics().setDepth(55).setScrollFactor(0);
    this.drawStartBtn(0xffd740, 0xc8a030);

    this.startBtnText = this.add.text(btnX, btnY, '▶  시작', {
      fontSize: '20px', color: '#1a1a00', fontFamily: 'sans-serif', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(56).setScrollFactor(0);

    // Wave counter badge on start button
    this.waveBadge = this.add.graphics().setDepth(57).setScrollFactor(0);
    this.waveBadgeText = this.add.text(btnX + btnW / 2 - 6, btnY - btnH / 2 - 4, '', {
      fontSize: '11px', color: '#ffffff', fontFamily: 'sans-serif', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(58).setScrollFactor(0);
    this.updateWaveBadge();

    const startHit = this.add.rectangle(btnX, btnY, btnW, btnH, 0x000000, 0)
      .setInteractive({ useHandCursor: true }).setDepth(59).setScrollFactor(0);

    startHit.on('pointerover', () => {
      if (!this.waveManager.waveActive && !this.gameOver) {
        this.startBtnText.setScale(1.05);
      }
    });
    startHit.on('pointerout', () => {
      this.startBtnText.setScale(1);
    });

    startHit.on('pointerdown', () => {
      if (!this.waveManager.waveActive && !this.waveManager.allWavesComplete && !this.gameOver) {
        this.waveManager.startNextWave();
        this.startBtnText.setText('⏳ 진행중');
        this.drawStartBtn(0x555555, 0x444444);
        this.updateHUD();
        this.updateWaveBadge();
        this.showWaveAnnouncement();
        this.soundMgr.playSfxWaveStart();
        this.soundMgr.playBgm('battle');
      }
    });

    // Speed button — below start button, with visual toggle state
    const spdX = GAME_WIDTH - 68;
    const spdY = MAP_AREA_HEIGHT + 98;

    this.speedBtnBg = this.add.graphics().setDepth(55).setScrollFactor(0);
    this.drawSpeedBtn(false);

    this.speedText = this.add.text(spdX, spdY, '▶  1x', {
      fontSize: '15px', color: '#ffd740', fontFamily: 'sans-serif', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(56).setScrollFactor(0);

    const spdHit = this.add.rectangle(spdX, spdY, 100, 36, 0x000000, 0)
      .setInteractive({ useHandCursor: true }).setDepth(57).setScrollFactor(0);

    spdHit.on('pointerdown', () => {
      this.gameSpeed = this.gameSpeed === 1 ? 2 : 1;
      const is2x = this.gameSpeed === 2;
      this.speedText.setText(is2x ? '▶▶ 2x' : '▶  1x');
      this.speedText.setColor(is2x ? '#ffaa40' : '#ffd740');
      this.drawSpeedBtn(is2x);
    });
  }

  drawStartBtn(color1, color2) {
    const btnX = GAME_WIDTH - 68;
    const btnY = MAP_AREA_HEIGHT + 40;
    const btnW = 116;
    const btnH = 50;
    this.startBtnBg.clear();
    // Shadow
    this.startBtnBg.fillStyle(0x000000, 0.3);
    this.startBtnBg.fillRoundedRect(btnX - btnW / 2 + 2, btnY - btnH / 2 + 2, btnW, btnH, 10);
    // Main button
    this.startBtnBg.fillGradientStyle(color1, color1, color2, color2);
    this.startBtnBg.fillRoundedRect(btnX - btnW / 2, btnY - btnH / 2, btnW, btnH, 10);
    // Border
    this.startBtnBg.lineStyle(2, color1, 0.7);
    this.startBtnBg.strokeRoundedRect(btnX - btnW / 2, btnY - btnH / 2, btnW, btnH, 10);
    // Inner highlight line at top
    this.startBtnBg.lineStyle(1, 0xffffff, 0.2);
    this.startBtnBg.lineBetween(btnX - btnW / 2 + 8, btnY - btnH / 2 + 2, btnX + btnW / 2 - 8, btnY - btnH / 2 + 2);
  }

  drawSpeedBtn(active) {
    const spdX = GAME_WIDTH - 68;
    const spdY = MAP_AREA_HEIGHT + 98;
    this.speedBtnBg.clear();
    if (active) {
      this.speedBtnBg.fillStyle(0x2a1a08, 0.95);
      this.speedBtnBg.fillRoundedRect(spdX - 50, spdY - 18, 100, 36, 6);
      this.speedBtnBg.lineStyle(2, 0xffaa40, 0.6);
      this.speedBtnBg.strokeRoundedRect(spdX - 50, spdY - 18, 100, 36, 6);
    } else {
      this.speedBtnBg.fillStyle(0x0f1a2a, 0.9);
      this.speedBtnBg.fillRoundedRect(spdX - 50, spdY - 18, 100, 36, 6);
      this.speedBtnBg.lineStyle(1, 0xffd740, 0.3);
      this.speedBtnBg.strokeRoundedRect(spdX - 50, spdY - 18, 100, 36, 6);
    }
  }

  updateWaveBadge() {
    const btnX = GAME_WIDTH - 68;
    const btnY = MAP_AREA_HEIGHT + 40;
    const btnW = 116;
    const btnH = 50;
    this.waveBadge.clear();
    const wNum = this.waveManager.waveNumber;
    const wTotal = this.waveManager.totalWaves;
    const badgeText = `${wNum}/${wTotal}`;
    this.waveBadgeText.setText(badgeText);
    const bw = 36;
    const bh = 18;
    const bx = btnX + btnW / 2 - bw / 2 - 6;
    const by = btnY - btnH / 2 - bh / 2 - 2;
    this.waveBadge.fillStyle(0xee4444, 0.95);
    this.waveBadge.fillRoundedRect(bx, by, bw, bh, 9);
    this.waveBadge.lineStyle(1, 0xff6666, 0.6);
    this.waveBadge.strokeRoundedRect(bx, by, bw, bh, 9);
    this.waveBadgeText.setPosition(bx + bw / 2, by + bh / 2);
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
        wave.type === 'boss' ? 0xff0000 : 0xff8800, 0.15).setDepth(99).setScrollFactor(0);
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

    // Apply synergy passive effects before combat
    this.synergyManager.applyPassiveSynergies();

    this.combatManager.update(
      time, adjustedDelta,
      this.placementManager.towers,
      this.waveManager.enemies,
    );

    // Update tower ultimate gauges + auto-fire when ready
    this.placementManager.towers.forEach((tower) => {
      tower.updateUltimate(adjustedDelta);
      if (tower.ultimateReady && this.waveManager.enemies.length > 0) {
        tower.fireUltimate(this.waveManager.enemies, this.placementManager.towers);
      }
    });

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
      this.startBtnText.setText('▶  다음');
      this.drawStartBtn(0xffd740, 0xc8a030);
      this.updateWaveBadge();
      this.soundMgr.playBgm('idle');
    }
  }

  updateHUD() {
    this.hud.wave.setText(`웨이브 ${this.waveManager.waveNumber} / ${this.waveManager.totalWaves}`);
    this.hud.gold.setText(`${this.gold}`);
    this.hud.hp.setText(`${this.baseHp} / ${BASE_HP}`);

    if (this.placementManager.selectedTowerType) {
      const t = TOWERS[this.placementManager.selectedTowerType];
      this.hud.info.setText(`${t.name} 선택됨 (💎${t.cost}) — 우클릭: 취소`);
    } else {
      this.hud.info.setText('캐릭터를 선택하세요');
    }
  }

  showResult(victory) {
    // Stop BGM
    this.soundMgr.stopBgm();

    // Overlay
    const overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0)
      .setDepth(200);
    this.tweens.add({ targets: overlay, fillAlpha: 0.8, duration: 500 });

    // Result panel (taller to fit buttons)
    const panelY = GAME_HEIGHT / 2 - 10;
    const panelW = 400;
    const panelH = 320;
    const panel = this.add.graphics().setDepth(201).setAlpha(0);
    panel.fillStyle(0x12082a, 0.97);
    panel.fillRoundedRect(GAME_WIDTH / 2 - panelW / 2, panelY - panelH / 2, panelW, panelH, 16);
    panel.lineStyle(2, victory ? 0xffd740 : 0xff4444, 0.6);
    panel.strokeRoundedRect(GAME_WIDTH / 2 - panelW / 2, panelY - panelH / 2, panelW, panelH, 16);
    // Inner glow line
    panel.lineStyle(1, victory ? 0xffd740 : 0xff4444, 0.15);
    panel.strokeRoundedRect(GAME_WIDTH / 2 - panelW / 2 + 4, panelY - panelH / 2 + 4, panelW - 8, panelH - 8, 12);

    this.tweens.add({ targets: panel, alpha: 1, duration: 400, delay: 200 });

    // Stage clear title
    const stageNameText = this.stageData.name || `스테이지 ${this.stageIndex + 1}`;
    this.add.text(GAME_WIDTH / 2, panelY - panelH / 2 + 30, `${stageNameText}`, {
      fontSize: '14px', color: '#8a8aaa', fontFamily: 'sans-serif',
    }).setOrigin(0.5).setDepth(202);

    // Victory / Defeat title
    const title = victory ? '스테이지 클리어!' : '패배...';
    const titleColor = victory ? '#ffd740' : '#ff4444';
    const resultTitle = this.add.text(GAME_WIDTH / 2, panelY - 70, title, {
      fontSize: '36px', color: titleColor, fontFamily: 'sans-serif',
      fontStyle: 'bold', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(202).setAlpha(0).setScale(0.5);

    this.tweens.add({
      targets: resultTitle, alpha: 1, scaleX: 1, scaleY: 1,
      duration: 500, delay: 300, ease: 'Back.easeOut',
    });

    // Stars + progress save
    let starCount = 0;
    if (victory) {
      starCount = ProgressManager.calculateStars(this.baseHp, BASE_HP);
      ProgressManager.completeStage(this.stageIndex, starCount);

      for (let i = 0; i < 3; i++) {
        const sx = GAME_WIDTH / 2 - 50 + i * 50;
        const filled = i < starCount;
        const star = this.add.text(sx, panelY - 25, '★', {
          fontSize: '40px',
          color: filled ? '#ffd740' : '#333333',
          stroke: filled ? '#c8a030' : '#222222', strokeThickness: 2,
        }).setOrigin(0.5).setDepth(202).setAlpha(0).setScale(0);

        this.tweens.add({
          targets: star, alpha: 1, scaleX: 1, scaleY: 1,
          duration: 400, delay: 600 + i * 200, ease: 'Back.easeOut',
        });
      }
    }

    // Stats line
    const statsText = victory
      ? `기지 체력: ${this.baseHp}/${BASE_HP}  |  ${starCount === 3 ? '완벽!' : starCount === 2 ? '잘했어!' : '간신히...'}`
      : `기지가 파괴되었습니다...`;
    const stats = this.add.text(GAME_WIDTH / 2, panelY + 15, statsText, {
      fontSize: '13px', color: '#aaaaaa', fontFamily: 'sans-serif',
    }).setOrigin(0.5).setDepth(202).setAlpha(0);
    this.tweens.add({ targets: stats, alpha: 1, duration: 400, delay: 900 });

    // ── Buttons ──
    const btnStartY = panelY + 50;
    const hasNextStage = victory && (this.stageIndex + 1) < STAGES.length;

    if (victory && hasNextStage) {
      // "다음 스테이지" button (primary, golden)
      const nextStage = STAGES[this.stageIndex + 1];
      const nextBtnY = btnStartY;
      const nextBg = this.add.graphics().setDepth(202);
      nextBg.fillGradientStyle(0xffd740, 0xffd740, 0xc8a030, 0xc8a030);
      nextBg.fillRoundedRect(GAME_WIDTH / 2 - 90, nextBtnY - 20, 180, 44, 8);
      nextBg.lineStyle(2, 0xe8c840, 0.6);
      nextBg.strokeRoundedRect(GAME_WIDTH / 2 - 90, nextBtnY - 20, 180, 44, 8);

      const nextText = this.add.text(GAME_WIDTH / 2, nextBtnY + 2, `▶ 다음: ${nextStage.name}`, {
        fontSize: '15px', color: '#2a1a00', fontFamily: 'sans-serif', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(203);

      const nextHit = this.add.rectangle(GAME_WIDTH / 2, nextBtnY + 2, 180, 44, 0x000000, 0)
        .setInteractive({ useHandCursor: true }).setDepth(204);

      nextHit.on('pointerdown', () => {
        this.cameras.main.fadeOut(300, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('Game', { stageIndex: this.stageIndex + 1 });
        });
      });

      // "스테이지 선택" button (secondary, below)
      const selBtnY = btnStartY + 55;
      const selBg = this.add.graphics().setDepth(202);
      selBg.fillStyle(0x222233, 0.9);
      selBg.fillRoundedRect(GAME_WIDTH / 2 - 90, selBtnY - 18, 180, 38, 8);
      selBg.lineStyle(1, 0x555566, 0.5);
      selBg.strokeRoundedRect(GAME_WIDTH / 2 - 90, selBtnY - 18, 180, 38, 8);

      this.add.text(GAME_WIDTH / 2, selBtnY + 1, '스테이지 선택', {
        fontSize: '13px', color: '#999999', fontFamily: 'sans-serif',
      }).setOrigin(0.5).setDepth(203);

      const selHit = this.add.rectangle(GAME_WIDTH / 2, selBtnY + 1, 180, 38, 0x000000, 0)
        .setInteractive({ useHandCursor: true }).setDepth(204);
      selHit.on('pointerdown', () => {
        this.cameras.main.fadeOut(300, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('StageSelect');
        });
      });
    } else {
      // No next stage OR defeat — show retry + stage select
      const retryBtnY = btnStartY;

      if (!victory) {
        // "재도전" button (primary)
        const retryBg = this.add.graphics().setDepth(202);
        retryBg.fillGradientStyle(0xee6644, 0xee6644, 0xcc4422, 0xcc4422);
        retryBg.fillRoundedRect(GAME_WIDTH / 2 - 90, retryBtnY - 20, 180, 44, 8);
        retryBg.lineStyle(2, 0xff7755, 0.6);
        retryBg.strokeRoundedRect(GAME_WIDTH / 2 - 90, retryBtnY - 20, 180, 44, 8);

        this.add.text(GAME_WIDTH / 2, retryBtnY + 2, '🔄 재도전', {
          fontSize: '16px', color: '#ffffff', fontFamily: 'sans-serif', fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(203);

        const retryHit = this.add.rectangle(GAME_WIDTH / 2, retryBtnY + 2, 180, 44, 0x000000, 0)
          .setInteractive({ useHandCursor: true }).setDepth(204);
        retryHit.on('pointerdown', () => {
          this.cameras.main.fadeOut(300, 0, 0, 0);
          this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start('Game', { stageIndex: this.stageIndex });
          });
        });
      } else {
        // Victory on last stage — show "축하합니다!" message
        this.add.text(GAME_WIDTH / 2, retryBtnY, '🎉 모든 스테이지 클리어!', {
          fontSize: '16px', color: '#ffd740', fontFamily: 'sans-serif', fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(203);
      }

      // "스테이지 선택" button
      const selBtnY = victory ? btnStartY + 40 : btnStartY + 55;
      const selBg = this.add.graphics().setDepth(202);
      selBg.fillStyle(0x222233, 0.9);
      selBg.fillRoundedRect(GAME_WIDTH / 2 - 90, selBtnY - 18, 180, 38, 8);
      selBg.lineStyle(1, 0x555566, 0.5);
      selBg.strokeRoundedRect(GAME_WIDTH / 2 - 90, selBtnY - 18, 180, 38, 8);

      this.add.text(GAME_WIDTH / 2, selBtnY + 1, '스테이지 선택', {
        fontSize: '13px', color: '#999999', fontFamily: 'sans-serif',
      }).setOrigin(0.5).setDepth(203);

      const selHit = this.add.rectangle(GAME_WIDTH / 2, selBtnY + 1, 180, 38, 0x000000, 0)
        .setInteractive({ useHandCursor: true }).setDepth(204);
      selHit.on('pointerdown', () => {
        this.cameras.main.fadeOut(300, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('StageSelect');
        });
      });
    }
  }
}
