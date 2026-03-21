# 잃어버린 도시의 수호자 — 구현 계획

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 1개 스테이지에서 캐릭터 배치 → 적 웨이브 방어 → 승리/패배가 가능한 플레이어블 타워 디펜스 MVP

**Architecture:** Phaser 3 씬 기반 구조. GameScene이 핵심이며, WaveManager가 적 스폰을, PlacementManager가 타워 배치를, CombatManager가 전투 계산을 담당. 게임 데이터는 `src/data/`에 분리.

**Tech Stack:** Phaser 3.90+, Vite, JavaScript ES Modules

---

### Task 1: 프로젝트 초기 세팅

**Files:**
- Create: `game/package.json`
- Create: `game/vite.config.js`
- Create: `game/index.html`
- Create: `game/src/main.js`
- Create: `game/src/config.js`

**Step 1: 프로젝트 디렉토리 생성 및 npm 초기화**

```bash
mkdir -p game/src/{scenes,entities,systems,data} game/public
cd game
npm init -y
```

**Step 2: Phaser 및 Vite 설치**

```bash
cd game
npm install phaser
npm install --save-dev vite
```

**Step 3: package.json scripts 추가**

`game/package.json`의 scripts를 수정:
```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

**Step 4: vite.config.js 작성**

```js
// game/vite.config.js
export default {
  base: './',
  build: {
    chunkSizeWarningLimit: 1500
  }
};
```

**Step 5: index.html 작성**

```html
<!-- game/index.html -->
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>잃어버린 도시의 수호자 — 디펜스</title>
  <style>
    * { margin: 0; padding: 0; }
    body { background: #1a0e2e; overflow: hidden; }
  </style>
</head>
<body>
  <div id="game-container"></div>
  <script type="module" src="/src/main.js"></script>
</body>
</html>
```

**Step 6: config.js 작성**

```js
// game/src/config.js
export const GAME_WIDTH = 1024;
export const GAME_HEIGHT = 768;

export const TILE_SIZE = 64;
export const MAP_COLS = 16; // 1024 / 64
export const MAP_ROWS = 10; // 640 / 64 (하단 128px은 UI)

export const UI_HEIGHT = 128;
export const MAP_HEIGHT = GAME_HEIGHT - UI_HEIGHT;

export const COLORS = {
  BG: 0x1a0e2e,
  PATH: 0x3a2a1a,
  PLACEABLE: 0x1a3a1a,
  BLOCKED: 0x2a1a2a,
  GRID_LINE: 0x2a2a3a,
  GOLD: 0xffd740,
  RED: 0xff4444,
  WHITE: 0xffffff,
};

export const STARTING_GOLD = 200;
export const BASE_HP = 20;
export const GOLD_PER_SECOND = 2;
export const GOLD_PER_KILL = 10;
```

**Step 7: main.js 작성**

```js
// game/src/main.js
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from './config.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { GameScene } from './scenes/GameScene.js';

const config = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  parent: 'game-container',
  backgroundColor: COLORS.BG,
  scene: [BootScene, MenuScene, GameScene],
};

new Phaser.Game(config);
```

**Step 8: 빈 씬 파일 생성**

```js
// game/src/scenes/BootScene.js
import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    this.scene.start('Menu');
  }
}
```

```js
// game/src/scenes/MenuScene.js
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../config.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60, '잃어버린 도시의 수호자', {
      fontSize: '36px', color: '#ffd740', fontFamily: 'sans-serif'
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, '디 펜 스', {
      fontSize: '18px', color: '#8a7a5a', fontFamily: 'sans-serif', letterSpacing: 12
    }).setOrigin(0.5);

    const startBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 80, '⚔️ 모험 시작', {
      fontSize: '24px', color: '#2a1a00', fontFamily: 'sans-serif',
      backgroundColor: '#ffd740', padding: { x: 30, y: 15 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    startBtn.on('pointerdown', () => this.scene.start('Game'));
  }
}
```

```js
// game/src/scenes/GameScene.js
import Phaser from 'phaser';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    this.add.text(512, 384, 'Game Scene - Coming Soon', {
      fontSize: '24px', color: '#ffffff'
    }).setOrigin(0.5);
  }
}
```

**Step 9: 개발 서버 실행 확인**

```bash
cd game
npm run dev
```

Expected: 브라우저에서 보라색 배경 + "잃어버린 도시의 수호자" 메뉴 화면 표시

**Step 10: 커밋**

```bash
git add game/
git commit -m "feat: initialize Phaser 3 + Vite project with basic scene structure"
```

---

### Task 2: 게임 데이터 정의

**Files:**
- Create: `game/src/data/towers.js`
- Create: `game/src/data/enemies.js`
- Create: `game/src/data/stages.js`

**Step 1: 타워(캐릭터) 데이터 작성**

```js
// game/src/data/towers.js
export const TOWERS = {
  sophie: {
    name: '소피', nameEn: 'Sophie',
    emoji: '🧠', color: 0x5a9aff,
    role: 'ranged', cost: 120,
    damage: 25, attackSpeed: 1000, range: 150,
    special: 'aoe_weak', // 범위 내 적 전체 약한 데미지
    specialDamage: 8, specialRange: 120,
  },
  keefe: {
    name: '키프', nameEn: 'Keefe',
    emoji: '💫', color: 0xee7a4a,
    role: 'support', cost: 80,
    damage: 10, attackSpeed: 1500, range: 130,
    special: 'slow', // 이동속도 감소
    slowPercent: 0.3, specialRange: 130,
  },
  fitz: {
    name: '피츠', nameEn: 'Fitz',
    emoji: '🎯', color: 0x4ac8e8,
    role: 'ranged', cost: 90,
    damage: 45, attackSpeed: 1200, range: 160,
    special: 'single_high', // 단일 대상 고데미지
  },
  biana: {
    name: '비아나', nameEn: 'Biana',
    emoji: '👻', color: 0xd88aee,
    role: 'assassin', cost: 100,
    damage: 35, attackSpeed: 800, range: 100,
    special: 'clone', // 분신 생성 확률
    cloneChance: 0.2,
  },
  dex: {
    name: '덱스', nameEn: 'Dex',
    emoji: '🔧', color: 0x4aea6a,
    role: 'tech', cost: 85,
    damage: 15, attackSpeed: 2000, range: 110,
    special: 'trap', // 감속 함정
    trapDuration: 3000, trapSlow: 0.5,
  },
  tam: {
    name: '탐', nameEn: 'Tam',
    emoji: '🌑', color: 0x9a6aee,
    role: 'aoe', cost: 95,
    damage: 8, attackSpeed: 500, range: 120,
    special: 'dot', // 지속 데미지
    dotDamage: 3, dotDuration: 2000,
  },
  linh: {
    name: '린', nameEn: 'Linh',
    emoji: '🌊', color: 0x4ac8ff,
    role: 'aoe', cost: 100,
    damage: 20, attackSpeed: 1400, range: 140,
    special: 'knockback', // 넉백
    knockbackForce: 30,
  },
  wylie: {
    name: '와일리', nameEn: 'Wylie',
    emoji: '✨', color: 0xffd740,
    role: 'buffer', cost: 95,
    damage: 5, attackSpeed: 1000, range: 100,
    special: 'buff', // 주변 아군 버프
    buffPercent: 0.25, buffRange: 150,
  },
};
```

**Step 2: 적 데이터 작성**

```js
// game/src/data/enemies.js
export const ENEMIES = {
  grunt: {
    name: '보병', emoji: '👤',
    hp: 50, speed: 80, color: 0x888888,
    damage: 1, reward: 10,
  },
  scout: {
    name: '스카우트', emoji: '🏃',
    hp: 25, speed: 150, color: 0xaaaa44,
    damage: 1, reward: 15,
  },
  ogre: {
    name: '오그레', emoji: '👹',
    hp: 200, speed: 40, color: 0x44aa44,
    damage: 2, reward: 25,
    knockbackResist: true,
  },
  boss: {
    name: '보스', emoji: '💀',
    hp: 500, speed: 35, color: 0xcc4444,
    damage: 5, reward: 100,
    knockbackResist: true,
    buffNearby: true, // 주변 적 공격력 증가
  },
};
```

**Step 3: 스테이지 데이터 작성**

```js
// game/src/data/stages.js
// 맵: 16x10 그리드. 0=배치가능, 1=경로A, 2=경로B, 3=배치불가
export const STAGE_1 = {
  name: '학교 정문',
  chapter: '폭스파이어',
  map: [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 1, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2, 0, 0, 0],
    [0, 0, 1, 1, 1, 1, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0],
    [0, 0, 0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0],
    [0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 2, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 1, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 1, 3],
  ],
  // 경로 웨이포인트 (타일 좌표 [col, row])
  pathA: [
    [0, 1], [1, 1], [2, 1], [2, 2], [2, 3], [3, 3], [4, 3], [5, 3],
    [5, 4], [5, 5], [6, 5], [7, 5], [8, 5], [8, 6], [8, 7],
    [9, 7], [10, 7], [11, 7], [12, 7], [13, 7], [14, 7], [14, 8], [14, 9],
  ],
  pathB: [
    [12, 0], [12, 1], [12, 2], [11, 2], [10, 2], [9, 2], [8, 2],
    [8, 3], [8, 4], [8, 5], [8, 6], [8, 7], [9, 7], [10, 7],
    [11, 7], [12, 7], [12, 8], [12, 9], [13, 9], [14, 9],
  ],
  // 기지 위치 (타일 좌표)
  base: [15, 9],
  // 웨이브 구성
  waves: [
    {
      type: 'normal',
      groups: [
        { enemy: 'grunt', count: 5, path: 'A', interval: 800 },
      ],
    },
    {
      type: 'normal',
      groups: [
        { enemy: 'grunt', count: 8, path: 'A', interval: 700 },
      ],
    },
    {
      type: 'rush',
      groups: [
        { enemy: 'grunt', count: 6, path: 'A', interval: 600 },
        { enemy: 'ogre', count: 2, path: 'B', interval: 1500 },
      ],
    },
    {
      type: 'normal',
      groups: [
        { enemy: 'grunt', count: 5, path: 'A', interval: 600 },
        { enemy: 'scout', count: 4, path: 'A', interval: 500 },
      ],
    },
    {
      type: 'boss',
      groups: [
        { enemy: 'grunt', count: 4, path: 'A', interval: 800 },
        { enemy: 'boss', count: 1, path: 'A', interval: 0, delay: 3000 },
      ],
    },
  ],
};
```

**Step 4: 커밋**

```bash
git add game/src/data/
git commit -m "feat: add tower, enemy, and stage data definitions"
```

---

### Task 3: 맵 렌더링 + 그리드 시스템

**Files:**
- Modify: `game/src/scenes/GameScene.js`
- Create: `game/src/systems/MapRenderer.js`

**Step 1: MapRenderer 작성**

```js
// game/src/systems/MapRenderer.js
import { TILE_SIZE, COLORS, MAP_HEIGHT } from '../config.js';

export class MapRenderer {
  constructor(scene, stageData) {
    this.scene = scene;
    this.stageData = stageData;
    this.mapGroup = scene.add.group();
  }

  render() {
    const { map } = this.stageData;

    for (let row = 0; row < map.length; row++) {
      for (let col = 0; col < map[row].length; col++) {
        const x = col * TILE_SIZE;
        const y = row * TILE_SIZE;
        const tile = map[row][col];

        let color;
        if (tile === 1 || tile === 2) {
          color = COLORS.PATH;
        } else if (tile === 0) {
          color = COLORS.PLACEABLE;
        } else {
          color = COLORS.BLOCKED;
        }

        const rect = this.scene.add.rectangle(
          x + TILE_SIZE / 2, y + TILE_SIZE / 2,
          TILE_SIZE - 1, TILE_SIZE - 1, color
        );
        this.mapGroup.add(rect);
      }
    }

    // 기지 표시
    const [bCol, bRow] = this.stageData.base;
    this.scene.add.text(
      bCol * TILE_SIZE + TILE_SIZE / 2,
      bRow * TILE_SIZE + TILE_SIZE / 2,
      '🏰', { fontSize: '32px' }
    ).setOrigin(0.5);
  }

  getTileAt(worldX, worldY) {
    const col = Math.floor(worldX / TILE_SIZE);
    const row = Math.floor(worldY / TILE_SIZE);
    if (row < 0 || row >= this.stageData.map.length) return null;
    if (col < 0 || col >= this.stageData.map[0].length) return null;
    return { col, row, type: this.stageData.map[row][col] };
  }

  isPlaceable(col, row) {
    const map = this.stageData.map;
    if (row < 0 || row >= map.length) return false;
    if (col < 0 || col >= map[0].length) return false;
    return map[row][col] === 0;
  }
}
```

**Step 2: GameScene에서 맵 렌더링**

```js
// game/src/scenes/GameScene.js
import Phaser from 'phaser';
import { STAGE_1 } from '../data/stages.js';
import { MapRenderer } from '../systems/MapRenderer.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    this.mapRenderer = new MapRenderer(this, STAGE_1);
    this.mapRenderer.render();
  }
}
```

**Step 3: 개발 서버에서 확인**

Expected: 그리드 맵이 표시됨. 경로는 갈색, 배치 가능 영역은 초록, 기지에 🏰 아이콘

**Step 4: 커밋**

```bash
git add game/src/
git commit -m "feat: add map renderer with grid and path visualization"
```

---

### Task 4: 적 이동 시스템

**Files:**
- Create: `game/src/entities/Enemy.js`
- Create: `game/src/systems/WaveManager.js`
- Modify: `game/src/scenes/GameScene.js`

**Step 1: Enemy 엔티티 작성**

```js
// game/src/entities/Enemy.js
import { TILE_SIZE } from '../config.js';

export class Enemy {
  constructor(scene, data, path) {
    this.scene = scene;
    this.data = { ...data };
    this.hp = data.hp;
    this.maxHp = data.hp;
    this.speed = data.speed;
    this.baseSpeed = data.speed;
    this.damage = data.damage;
    this.reward = data.reward;
    this.path = path;
    this.pathIndex = 0;
    this.alive = true;
    this.reachedBase = false;

    // 시작 위치
    const [startCol, startRow] = path[0];
    const x = startCol * TILE_SIZE + TILE_SIZE / 2;
    const y = startRow * TILE_SIZE + TILE_SIZE / 2;

    // 이모지 스프라이트
    this.sprite = scene.add.text(x, y, data.emoji, {
      fontSize: '28px',
    }).setOrigin(0.5);

    // HP 바
    this.hpBarBg = scene.add.rectangle(x, y - 22, 40, 6, 0x333333);
    this.hpBarFill = scene.add.rectangle(x, y - 22, 40, 6, 0x44cc44);

    this.pathIndex = 1; // 다음 목표 웨이포인트
  }

  update(delta) {
    if (!this.alive || this.reachedBase) return;

    if (this.pathIndex >= this.path.length) {
      this.reachedBase = true;
      return;
    }

    const [targetCol, targetRow] = this.path[this.pathIndex];
    const targetX = targetCol * TILE_SIZE + TILE_SIZE / 2;
    const targetY = targetRow * TILE_SIZE + TILE_SIZE / 2;

    const dx = targetX - this.sprite.x;
    const dy = targetY - this.sprite.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    const moveDistance = this.speed * (delta / 1000);

    if (dist <= moveDistance) {
      this.sprite.x = targetX;
      this.sprite.y = targetY;
      this.pathIndex++;
    } else {
      this.sprite.x += (dx / dist) * moveDistance;
      this.sprite.y += (dy / dist) * moveDistance;
    }

    // HP 바 위치 업데이트
    this.hpBarBg.x = this.sprite.x;
    this.hpBarBg.y = this.sprite.y - 22;
    this.hpBarFill.x = this.sprite.x - (40 - (this.hp / this.maxHp) * 40) / 2;
    this.hpBarFill.y = this.sprite.y - 22;
    this.hpBarFill.width = (this.hp / this.maxHp) * 40;
  }

  takeDamage(amount) {
    this.hp -= amount;
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
      this.destroy();
    }
  }

  destroy() {
    this.sprite.destroy();
    this.hpBarBg.destroy();
    this.hpBarFill.destroy();
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }
}
```

**Step 2: WaveManager 작성**

```js
// game/src/systems/WaveManager.js
import { ENEMIES } from '../data/enemies.js';
import { Enemy } from '../entities/Enemy.js';
import { TILE_SIZE } from '../config.js';

export class WaveManager {
  constructor(scene, stageData) {
    this.scene = scene;
    this.stageData = stageData;
    this.waves = stageData.waves;
    this.currentWave = -1;
    this.enemies = [];
    this.waveActive = false;
    this.spawnTimers = [];
    this.waveComplete = false;
    this.allWavesComplete = false;
  }

  startNextWave() {
    this.currentWave++;
    if (this.currentWave >= this.waves.length) {
      this.allWavesComplete = true;
      return;
    }

    this.waveActive = true;
    this.waveComplete = false;
    const wave = this.waves[this.currentWave];

    wave.groups.forEach((group) => {
      const pathKey = `path${group.path}`;
      const path = this.stageData[pathKey];
      const enemyData = ENEMIES[group.enemy];
      const delay = group.delay || 0;

      for (let i = 0; i < group.count; i++) {
        const spawnTime = delay + i * group.interval;
        const timer = this.scene.time.delayedCall(spawnTime, () => {
          const enemy = new Enemy(this.scene, enemyData, path);
          this.enemies.push(enemy);
        });
        this.spawnTimers.push(timer);
      }
    });
  }

  update(delta) {
    // 적 업데이트
    this.enemies.forEach((enemy) => enemy.update(delta));

    // 죽었거나 기지 도달한 적 정리
    const reached = this.enemies.filter((e) => e.reachedBase);
    const dead = this.enemies.filter((e) => !e.alive && !e.reachedBase);

    this.enemies = this.enemies.filter((e) => e.alive && !e.reachedBase);

    // 현재 웨이브의 모든 적이 처리되었는지 확인
    if (this.waveActive && this.enemies.length === 0 && this.spawnTimers.every((t) => t.hasDispatched)) {
      this.waveActive = false;
      this.waveComplete = true;
    }

    return { reached, dead };
  }

  get waveNumber() { return this.currentWave + 1; }
  get totalWaves() { return this.waves.length; }
}
```

**Step 3: GameScene에 적 이동 연결**

GameScene.js의 `create()`에 WaveManager 추가, `update()`에서 매 프레임 적 업데이트.

```js
// game/src/scenes/GameScene.js
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, STARTING_GOLD, BASE_HP, GOLD_PER_SECOND, GOLD_PER_KILL, COLORS } from '../config.js';
import { STAGE_1 } from '../data/stages.js';
import { MapRenderer } from '../systems/MapRenderer.js';
import { WaveManager } from '../systems/WaveManager.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    this.gold = STARTING_GOLD;
    this.baseHp = BASE_HP;
    this.gameOver = false;

    this.mapRenderer = new MapRenderer(this, STAGE_1);
    this.mapRenderer.render();

    this.waveManager = new WaveManager(this, STAGE_1);

    // HUD
    this.hud = {};
    this.hud.wave = this.add.text(16, GAME_HEIGHT - 120, '', { fontSize: '16px', color: '#ffffff' });
    this.hud.gold = this.add.text(250, GAME_HEIGHT - 120, '', { fontSize: '16px', color: '#ffd740' });
    this.hud.hp = this.add.text(450, GAME_HEIGHT - 120, '', { fontSize: '16px', color: '#ff6666' });
    this.updateHUD();

    // 시작 버튼
    this.startBtn = this.add.text(GAME_WIDTH - 120, GAME_HEIGHT - 120, '▶ 시작', {
      fontSize: '20px', color: '#2a1a00', backgroundColor: '#ffd740',
      padding: { x: 16, y: 8 },
    }).setInteractive({ useHandCursor: true });

    this.startBtn.on('pointerdown', () => {
      if (!this.waveManager.waveActive && !this.waveManager.allWavesComplete) {
        this.waveManager.startNextWave();
        this.updateHUD();
      }
    });

    // 골드 자동 생성 타이머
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

  update(time, delta) {
    if (this.gameOver) return;

    const { reached, dead } = this.waveManager.update(delta);

    // 기지 도달한 적 처리
    reached.forEach((enemy) => {
      this.baseHp -= enemy.damage;
      enemy.destroy();
    });

    // 처치한 적 보상
    dead.forEach((enemy) => {
      this.gold += enemy.reward;
    });

    if (reached.length > 0 || dead.length > 0) {
      this.updateHUD();
    }

    // 패배 체크
    if (this.baseHp <= 0) {
      this.baseHp = 0;
      this.gameOver = true;
      this.showResult(false);
    }

    // 승리 체크
    if (this.waveManager.allWavesComplete && this.waveManager.enemies.length === 0) {
      this.gameOver = true;
      this.showResult(true);
    }

    // 웨이브 완료 시 버튼 텍스트 업데이트
    if (this.waveManager.waveComplete) {
      this.startBtn.setText('▶ 다음 웨이브');
    }
  }

  updateHUD() {
    this.hud.wave.setText(`웨이브 ${this.waveManager.waveNumber}/${this.waveManager.totalWaves}`);
    this.hud.gold.setText(`💎 ${this.gold}`);
    this.hud.hp.setText(`❤️ ${this.baseHp}/${BASE_HP}`);
  }

  showResult(victory) {
    const overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.7);
    const text = victory ? '🎉 승리!' : '💀 패배...';
    const color = victory ? '#ffd740' : '#ff4444';

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 30, text, {
      fontSize: '48px', color, fontFamily: 'sans-serif',
    }).setOrigin(0.5);

    const menuBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 50, '메뉴로 돌아가기', {
      fontSize: '20px', color: '#ffffff', backgroundColor: '#333333',
      padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    menuBtn.on('pointerdown', () => this.scene.start('Menu'));
  }
}
```

**Step 4: 개발 서버에서 확인**

Expected: 시작 버튼 클릭 시 적 이모지가 경로를 따라 이동, 기지 도달 시 HP 감소

**Step 5: 커밋**

```bash
git add game/src/
git commit -m "feat: add enemy movement along paths with wave system"
```

---

### Task 5: 타워 배치 시스템

**Files:**
- Create: `game/src/entities/Tower.js`
- Create: `game/src/systems/PlacementManager.js`
- Modify: `game/src/scenes/GameScene.js`

**Step 1: Tower 엔티티 작성**

```js
// game/src/entities/Tower.js
import { TILE_SIZE } from '../config.js';

export class Tower {
  constructor(scene, data, col, row) {
    this.scene = scene;
    this.data = data;
    this.col = col;
    this.row = row;
    this.x = col * TILE_SIZE + TILE_SIZE / 2;
    this.y = row * TILE_SIZE + TILE_SIZE / 2;
    this.lastAttackTime = 0;

    // 배경 원
    this.bg = scene.add.circle(this.x, this.y, 24, data.color, 0.3);
    this.bg.setStrokeStyle(2, data.color);

    // 이모지
    this.sprite = scene.add.text(this.x, this.y, data.emoji, {
      fontSize: '24px',
    }).setOrigin(0.5);

    // 사거리 표시 (선택 시만 보임)
    this.rangeCircle = scene.add.circle(this.x, this.y, data.range, 0xffffff, 0.05);
    this.rangeCircle.setStrokeStyle(1, 0xffffff, 0.2);
    this.rangeCircle.setVisible(false);
  }

  showRange() { this.rangeCircle.setVisible(true); }
  hideRange() { this.rangeCircle.setVisible(false); }

  canAttack(time) {
    return time - this.lastAttackTime >= this.data.attackSpeed;
  }

  attack(time) {
    this.lastAttackTime = time;
  }

  destroy() {
    this.bg.destroy();
    this.sprite.destroy();
    this.rangeCircle.destroy();
  }
}
```

**Step 2: PlacementManager 작성**

```js
// game/src/systems/PlacementManager.js
import { TILE_SIZE, MAP_HEIGHT } from '../config.js';
import { TOWERS } from '../data/towers.js';
import { Tower } from '../entities/Tower.js';

export class PlacementManager {
  constructor(scene, mapRenderer) {
    this.scene = scene;
    this.mapRenderer = mapRenderer;
    this.towers = [];
    this.selectedTowerType = null;
    this.occupiedTiles = new Set();
    this.previewGraphics = null;
  }

  selectTower(towerKey) {
    this.selectedTowerType = towerKey;
  }

  clearSelection() {
    this.selectedTowerType = null;
    if (this.previewGraphics) {
      this.previewGraphics.destroy();
      this.previewGraphics = null;
    }
  }

  tryPlace(worldX, worldY, gold) {
    if (!this.selectedTowerType) return null;

    const tile = this.mapRenderer.getTileAt(worldX, worldY);
    if (!tile) return null;

    const tileKey = `${tile.col},${tile.row}`;
    if (!this.mapRenderer.isPlaceable(tile.col, tile.row)) return null;
    if (this.occupiedTiles.has(tileKey)) return null;

    const towerData = TOWERS[this.selectedTowerType];
    if (gold < towerData.cost) return null;

    const tower = new Tower(this.scene, towerData, tile.col, tile.row);
    this.towers.push(tower);
    this.occupiedTiles.add(tileKey);
    this.clearSelection();

    return { tower, cost: towerData.cost };
  }

  showPreview(worldX, worldY) {
    if (!this.selectedTowerType) return;

    const tile = this.mapRenderer.getTileAt(worldX, worldY);
    if (!tile) return;

    if (this.previewGraphics) {
      this.previewGraphics.destroy();
    }

    const x = tile.col * TILE_SIZE + TILE_SIZE / 2;
    const y = tile.row * TILE_SIZE + TILE_SIZE / 2;
    const canPlace = this.mapRenderer.isPlaceable(tile.col, tile.row)
      && !this.occupiedTiles.has(`${tile.col},${tile.row}`);

    const color = canPlace ? 0x44ff44 : 0xff4444;
    this.previewGraphics = this.scene.add.rectangle(x, y, TILE_SIZE - 2, TILE_SIZE - 2, color, 0.3);
  }
}
```

**Step 3: GameScene에 배치 UI 연결**

GameScene의 `create()`에 하단 캐릭터 바 추가, 클릭 이벤트 연결:

`create()` 마지막에 추가:
```js
    // PlacementManager
    this.placementManager = new PlacementManager(this, this.mapRenderer);

    // 캐릭터 선택 바
    this.createTowerBar();

    // 맵 클릭으로 배치
    this.input.on('pointerdown', (pointer) => {
      if (pointer.y < MAP_HEIGHT) {
        const result = this.placementManager.tryPlace(pointer.x, pointer.y, this.gold);
        if (result) {
          this.gold -= result.cost;
          this.updateHUD();
        }
      }
    });

    // 마우스 이동으로 미리보기
    this.input.on('pointermove', (pointer) => {
      if (pointer.y < MAP_HEIGHT) {
        this.placementManager.showPreview(pointer.x, pointer.y);
      }
    });
```

`createTowerBar()` 메서드 추가:
```js
  createTowerBar() {
    const barY = GAME_HEIGHT - 90;
    const keys = Object.keys(TOWERS);
    const startX = 16;

    keys.forEach((key, i) => {
      const tower = TOWERS[key];
      const x = startX + i * 80;

      const bg = this.add.rectangle(x + 30, barY + 20, 70, 55, 0x1a1a2a)
        .setStrokeStyle(1, tower.color, 0.5)
        .setInteractive({ useHandCursor: true });

      this.add.text(x + 30, barY + 8, tower.emoji, { fontSize: '20px' }).setOrigin(0.5);
      this.add.text(x + 30, barY + 28, tower.name, { fontSize: '10px', color: '#cccccc' }).setOrigin(0.5);
      this.add.text(x + 30, barY + 42, `💎${tower.cost}`, { fontSize: '10px', color: '#ffd740' }).setOrigin(0.5);

      bg.on('pointerdown', () => {
        this.placementManager.selectTower(key);
      });
    });
  }
```

**Step 4: 개발 서버에서 확인**

Expected: 하단 바에서 캐릭터 클릭 → 맵 위에 초록/빨강 미리보기 → 배치 가능 영역 클릭 시 캐릭터 배치, 골드 차감

**Step 5: 커밋**

```bash
git add game/src/
git commit -m "feat: add tower placement with selection bar and preview"
```

---

### Task 6: 전투 시스템 (타워 공격 + 투사체)

**Files:**
- Create: `game/src/entities/Projectile.js`
- Create: `game/src/systems/CombatManager.js`
- Modify: `game/src/scenes/GameScene.js`

**Step 1: Projectile 엔티티 작성**

```js
// game/src/entities/Projectile.js
export class Projectile {
  constructor(scene, x, y, target, damage, color) {
    this.scene = scene;
    this.target = target;
    this.damage = damage;
    this.speed = 300;
    this.alive = true;

    this.sprite = scene.add.circle(x, y, 4, color);
    this.sprite.setStrokeStyle(1, 0xffffff, 0.5);
  }

  update(delta) {
    if (!this.alive) return;
    if (!this.target.alive) {
      this.destroy();
      return;
    }

    const dx = this.target.x - this.sprite.x;
    const dy = this.target.y - this.sprite.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 8) {
      this.target.takeDamage(this.damage);
      this.destroy();
      return;
    }

    const move = this.speed * (delta / 1000);
    this.sprite.x += (dx / dist) * move;
    this.sprite.y += (dy / dist) * move;
  }

  destroy() {
    this.alive = false;
    this.sprite.destroy();
  }
}
```

**Step 2: CombatManager 작성**

```js
// game/src/systems/CombatManager.js
import { Projectile } from '../entities/Projectile.js';

export class CombatManager {
  constructor(scene) {
    this.scene = scene;
    this.projectiles = [];
  }

  update(time, delta, towers, enemies) {
    // 타워 공격
    towers.forEach((tower) => {
      if (!tower.canAttack(time)) return;

      // 사거리 내 가장 앞선 적 찾기 (pathIndex 높은 적 우선)
      let bestTarget = null;
      let bestProgress = -1;

      enemies.forEach((enemy) => {
        if (!enemy.alive) return;
        const dx = enemy.x - tower.x;
        const dy = enemy.y - tower.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist <= tower.data.range && enemy.pathIndex > bestProgress) {
          bestTarget = enemy;
          bestProgress = enemy.pathIndex;
        }
      });

      if (bestTarget) {
        tower.attack(time);
        const projectile = new Projectile(
          this.scene, tower.x, tower.y,
          bestTarget, tower.data.damage, tower.data.color
        );
        this.projectiles.push(projectile);

        // 특수 능력: AoE 약한 데미지 (소피)
        if (tower.data.special === 'aoe_weak') {
          enemies.forEach((enemy) => {
            if (!enemy.alive || enemy === bestTarget) return;
            const dx = enemy.x - tower.x;
            const dy = enemy.y - tower.y;
            if (Math.sqrt(dx * dx + dy * dy) <= tower.data.specialRange) {
              enemy.takeDamage(tower.data.specialDamage);
            }
          });
        }

        // 특수 능력: 감속 (키프)
        if (tower.data.special === 'slow') {
          enemies.forEach((enemy) => {
            if (!enemy.alive) return;
            const dx = enemy.x - tower.x;
            const dy = enemy.y - tower.y;
            if (Math.sqrt(dx * dx + dy * dy) <= tower.data.specialRange) {
              enemy.speed = enemy.baseSpeed * (1 - tower.data.slowPercent);
              // 3초 후 복구
              this.scene.time.delayedCall(3000, () => {
                if (enemy.alive) enemy.speed = enemy.baseSpeed;
              });
            }
          });
        }
      }
    });

    // 투사체 업데이트
    this.projectiles.forEach((p) => p.update(delta));
    this.projectiles = this.projectiles.filter((p) => p.alive);
  }
}
```

**Step 3: GameScene에 CombatManager 연결**

`create()`에 추가:
```js
    this.combatManager = new CombatManager(this);
```

`update()`에 추가 (waveManager.update 뒤에):
```js
    this.combatManager.update(
      time, delta,
      this.placementManager.towers,
      this.waveManager.enemies
    );
```

**Step 4: 개발 서버에서 확인**

Expected: 배치된 캐릭터가 사거리 내 적에게 투사체 발사, 적 HP 감소, 처치 시 적 사라짐 + 골드 획득

**Step 5: 커밋**

```bash
git add game/src/
git commit -m "feat: add combat system with projectiles and tower special abilities"
```

---

### Task 7: UI 마무리 + 게임 흐름 완성

**Files:**
- Modify: `game/src/scenes/GameScene.js`
- Modify: `game/src/scenes/MenuScene.js`

**Step 1: HUD 개선**

GameScene의 HUD를 상단으로 이동하고 배경 추가:

`create()`에서 HUD 부분을 교체:
```js
    // HUD 배경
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
```

`updateHUD()`에 추가:
```js
    if (this.placementManager.selectedTowerType) {
      const t = TOWERS[this.placementManager.selectedTowerType];
      this.hud.info.setText(`선택: ${t.name} (💎${t.cost})`);
    } else {
      this.hud.info.setText('캐릭터를 선택하세요');
    }
```

**Step 2: 속도 조절 버튼**

`create()`에 추가:
```js
    this.gameSpeed = 1;
    const speedBtn = this.add.text(GAME_WIDTH - 80, GAME_HEIGHT - 50, '▶ 1x', {
      fontSize: '16px', color: '#ffd740', backgroundColor: '#1a1a2a',
      padding: { x: 10, y: 5 },
    }).setInteractive({ useHandCursor: true });

    speedBtn.on('pointerdown', () => {
      this.gameSpeed = this.gameSpeed === 1 ? 2 : 1;
      speedBtn.setText(this.gameSpeed === 1 ? '▶ 1x' : '▶▶ 2x');
      this.time.timeScale = this.gameSpeed;
    });
```

`update()`에서 delta에 속도 적용:
```js
    const adjustedDelta = delta * this.gameSpeed;
```

그리고 waveManager.update와 combatManager.update에 `adjustedDelta` 전달.

**Step 3: 결과 화면에 별점 추가**

`showResult()`를 수정:
```js
  showResult(victory) {
    const overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.7)
      .setDepth(200);

    const text = victory ? '🎉 승리!' : '💀 패배...';
    const color = victory ? '#ffd740' : '#ff4444';

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60, text, {
      fontSize: '48px', color, fontFamily: 'sans-serif',
    }).setOrigin(0.5).setDepth(201);

    // 별점 (HP 기준)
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
      padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(201);

    menuBtn.on('pointerdown', () => this.scene.start('Menu'));
  }
```

**Step 4: 개발 서버에서 확인**

Expected: 전체 게임 루프 작동 — 메뉴 → 배치 → 전투 → 웨이브 진행 → 승리/패배 → 메뉴

**Step 5: 커밋**

```bash
git add game/src/
git commit -m "feat: complete game loop with HUD, speed control, and result screen"
```

---

### Task 8: 밸런스 조정 및 최종 테스트

**Files:**
- Modify: `game/src/data/towers.js` (필요 시 수치 조정)
- Modify: `game/src/data/enemies.js` (필요 시 수치 조정)
- Modify: `game/src/data/stages.js` (필요 시 웨이브 조정)

**Step 1: 플레이 테스트**

게임을 처음부터 끝까지 플레이하며 확인:
- [ ] 시작 골드(200)로 최소 1~2명 배치 가능한가?
- [ ] 웨이브 1~2를 버틸 수 있는 난이도인가?
- [ ] 러시 웨이브(3)에서 긴장감이 있는가?
- [ ] 보스 웨이브(5)가 어렵지만 클리어 가능한가?
- [ ] 게임 속도 조절이 작동하는가?

**Step 2: 수치 조정**

플레이 테스트 결과에 따라 `towers.js`, `enemies.js`, `stages.js` 수치 조정.

**Step 3: 최종 커밋**

```bash
git add game/
git commit -m "feat: balance pass and MVP complete for stage 1"
```
