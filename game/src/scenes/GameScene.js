import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, MAP_HEIGHT, STARTING_GOLD, BASE_HP, GOLD_PER_SECOND, COLORS } from '../config.js';
import { TOWERS } from '../data/towers.js';
import { STAGE_1 } from '../data/stages.js';
import { MapRenderer } from '../systems/MapRenderer.js';
import { WaveManager } from '../systems/WaveManager.js';
import { PlacementManager } from '../systems/PlacementManager.js';
import { CombatManager } from '../systems/CombatManager.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    this.gold = STARTING_GOLD;
    this.baseHp = BASE_HP;
    this.gameOver = false;
    this.gameSpeed = 1;

    // 맵
    this.mapRenderer = new MapRenderer(this, STAGE_1);
    this.mapRenderer.render();

    // 시스템
    this.waveManager = new WaveManager(this, STAGE_1);
    this.placementManager = new PlacementManager(this, this.mapRenderer);
    this.combatManager = new CombatManager(this);

    // UI 배경 (하단 바)
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 64, GAME_WIDTH, 128, 0x0a0a1a, 0.95)
      .setDepth(50);

    // HUD (상단)
    this.add.rectangle(GAME_WIDTH / 2, 20, GAME_WIDTH, 40, 0x0a0a1a, 0.8)
      .setDepth(100);

    this.hud = {};
    this.hud.wave = this.add.text(16, 12, '', {
      fontSize: '16px', color: '#ffffff',
    }).setDepth(101);
    this.hud.gold = this.add.text(200, 12, '', {
      fontSize: '16px', color: '#ffd740',
    }).setDepth(101);
    this.hud.hp = this.add.text(380, 12, '', {
      fontSize: '16px', color: '#ff6666',
    }).setDepth(101);
    this.hud.info = this.add.text(GAME_WIDTH - 16, 12, '', {
      fontSize: '14px', color: '#aaaaaa',
    }).setOrigin(1, 0).setDepth(101);

    this.updateHUD();

    // 캐릭터 선택 바
    this.createTowerBar();

    // 시작/다음 웨이브 버튼
    this.startBtn = this.add.text(GAME_WIDTH - 130, GAME_HEIGHT - 100, '▶ 시작', {
      fontSize: '18px', color: '#2a1a00', backgroundColor: '#ffd740',
      padding: { x: 14, y: 8 }, fontFamily: 'sans-serif',
    }).setInteractive({ useHandCursor: true }).setDepth(60);

    this.startBtn.on('pointerdown', () => {
      if (!this.waveManager.waveActive && !this.waveManager.allWavesComplete && !this.gameOver) {
        this.waveManager.startNextWave();
        this.startBtn.setText('진행 중...');
        this.startBtn.setBackgroundColor('#666666');
        this.updateHUD();
      }
    });

    // 속도 버튼
    const speedBtn = this.add.text(GAME_WIDTH - 130, GAME_HEIGHT - 55, '▶ 1x', {
      fontSize: '14px', color: '#ffd740', backgroundColor: '#1a1a2a',
      padding: { x: 10, y: 5 }, fontFamily: 'sans-serif',
    }).setInteractive({ useHandCursor: true }).setDepth(60);

    speedBtn.on('pointerdown', () => {
      this.gameSpeed = this.gameSpeed === 1 ? 2 : 1;
      speedBtn.setText(this.gameSpeed === 1 ? '▶ 1x' : '▶▶ 2x');
    });

    // 맵 클릭 → 배치
    this.input.on('pointerdown', (pointer) => {
      if (pointer.y < MAP_HEIGHT && pointer.y > 40) {
        const result = this.placementManager.tryPlace(pointer.x, pointer.y, this.gold);
        if (result) {
          this.gold -= result.cost;
          this.updateHUD();
        }
      }
    });

    // 마우스 이동 → 미리보기
    this.input.on('pointermove', (pointer) => {
      if (pointer.y < MAP_HEIGHT && pointer.y > 40) {
        this.placementManager.showPreview(pointer.x, pointer.y);
      }
    });

    // 골드 자동 생성
    this.time.addEvent({
      delay: 1000,
      callback: () => {
        if (!this.gameOver) {
          this.gold += GOLD_PER_SECOND;
          this.updateHUD();
        }
      },
      loop: true,
    });
  }

  createTowerBar() {
    const barY = GAME_HEIGHT - 95;
    const keys = Object.keys(TOWERS);
    const startX = 16;

    keys.forEach((key, i) => {
      const tower = TOWERS[key];
      const x = startX + i * 75;

      const bg = this.add.rectangle(x + 28, barY + 22, 66, 55, 0x1a1a2a)
        .setStrokeStyle(1, tower.color, 0.5)
        .setInteractive({ useHandCursor: true })
        .setDepth(55);

      this.add.text(x + 28, barY + 8, tower.emoji, {
        fontSize: '20px',
      }).setOrigin(0.5).setDepth(56);

      this.add.text(x + 28, barY + 26, tower.name, {
        fontSize: '10px', color: '#cccccc', fontFamily: 'sans-serif',
      }).setOrigin(0.5).setDepth(56);

      this.add.text(x + 28, barY + 40, `💎${tower.cost}`, {
        fontSize: '10px', color: '#ffd740', fontFamily: 'sans-serif',
      }).setOrigin(0.5).setDepth(56);

      bg.on('pointerdown', (pointer) => {
        pointer.event.stopPropagation();
        this.placementManager.selectTower(key);
        this.updateHUD();
      });
    });
  }

  update(time, delta) {
    if (this.gameOver) return;

    const adjustedDelta = delta * this.gameSpeed;
    const adjustedTime = time;

    const { reached, dead } = this.waveManager.update(adjustedDelta);

    reached.forEach((enemy) => {
      this.baseHp -= enemy.damage;
    });

    dead.forEach((enemy) => {
      this.gold += enemy.reward;
    });

    this.combatManager.update(
      adjustedTime, adjustedDelta,
      this.placementManager.towers,
      this.waveManager.enemies,
    );

    if (reached.length > 0 || dead.length > 0) {
      this.updateHUD();
    }

    // 패배
    if (this.baseHp <= 0) {
      this.baseHp = 0;
      this.gameOver = true;
      this.showResult(false);
      return;
    }

    // 승리
    if (this.waveManager.allWavesComplete && this.waveManager.enemies.length === 0) {
      this.gameOver = true;
      this.showResult(true);
      return;
    }

    // 웨이브 완료 → 다음 웨이브 버튼
    if (this.waveManager.waveComplete && !this.waveManager.allWavesComplete) {
      this.startBtn.setText('▶ 다음 웨이브');
      this.startBtn.setBackgroundColor('#ffd740');
    }
  }

  updateHUD() {
    this.hud.wave.setText(`웨이브 ${this.waveManager.waveNumber}/${this.waveManager.totalWaves}`);
    this.hud.gold.setText(`💎 ${this.gold}`);
    this.hud.hp.setText(`❤️ ${this.baseHp}/${BASE_HP}`);

    if (this.placementManager.selectedTowerType) {
      const t = TOWERS[this.placementManager.selectedTowerType];
      this.hud.info.setText(`선택: ${t.name} (💎${t.cost})`);
    } else {
      this.hud.info.setText('캐릭터를 선택하세요');
    }
  }

  showResult(victory) {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.7)
      .setDepth(200);

    const text = victory ? '🎉 승리!' : '💀 패배...';
    const color = victory ? '#ffd740' : '#ff4444';

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60, text, {
      fontSize: '48px', color, fontFamily: 'sans-serif',
    }).setOrigin(0.5).setDepth(201);

    if (victory) {
      const ratio = this.baseHp / BASE_HP;
      const stars = ratio > 0.8 ? 3 : ratio > 0.4 ? 2 : 1;
      const starText = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 10, starText, {
        fontSize: '36px', color: '#ffd740',
      }).setOrigin(0.5).setDepth(201);
    }

    const menuBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 50, '메뉴로 돌아가기', {
      fontSize: '20px', color: '#ffffff', backgroundColor: '#333333',
      padding: { x: 20, y: 10 }, fontFamily: 'sans-serif',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(201);

    menuBtn.on('pointerdown', () => this.scene.start('Menu'));
  }
}
