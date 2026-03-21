import { ENEMIES } from '../data/enemies.js';
import { Enemy } from '../entities/Enemy.js';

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
    this.totalSpawned = 0;
    this.totalToSpawn = 0;

    // Listen for necromancer summon events
    this.scene.events.on('enemy-summon', (data) => {
      this.handleSummon(data);
    });
  }

  handleSummon(data) {
    const enemyData = ENEMIES[data.type];
    if (!enemyData) return;

    const scale = this.stageData.enemyScale || { hp: 1.0, speed: 1.0 };
    const scaledData = {
      ...enemyData,
      hp: Math.round(enemyData.hp * scale.hp),
      speed: Math.round(enemyData.speed * scale.speed),
    };

    for (let i = 0; i < data.count; i++) {
      this.scene.time.delayedCall(i * 200, () => {
        const enemy = new Enemy(this.scene, scaledData, data.path);
        // Start at the necromancer's death position
        enemy.sprite.x = data.x + (Math.random() - 0.5) * 20;
        enemy.sprite.y = data.y + (Math.random() - 0.5) * 20;
        enemy.pathIndex = data.pathIndex;
        this.enemies.push(enemy);
        this.totalSpawned++;
        this.totalToSpawn++;
      });
    }
  }

  startNextWave() {
    this.currentWave++;
    if (this.currentWave >= this.waves.length) {
      this.allWavesComplete = true;
      return;
    }

    this.waveActive = true;
    this.waveComplete = false;
    this.spawnTimers = [];
    this.totalSpawned = 0;
    this.totalToSpawn = 0;

    const wave = this.waves[this.currentWave];

    wave.groups.forEach((group) => {
      const pathKey = `path${group.path}`;
      const path = this.stageData[pathKey];
      const enemyData = ENEMIES[group.enemy];
      const delay = group.delay || 0;
      this.totalToSpawn += group.count;

      // Apply stage enemy scaling
      const scale = this.stageData.enemyScale || { hp: 1.0, speed: 1.0 };
      const scaledData = {
        ...enemyData,
        hp: Math.round(enemyData.hp * scale.hp),
        speed: Math.round(enemyData.speed * scale.speed),
      };

      for (let i = 0; i < group.count; i++) {
        const spawnTime = delay + i * group.interval;
        const timer = this.scene.time.delayedCall(spawnTime, () => {
          const enemy = new Enemy(this.scene, scaledData, path);
          // Pass base position for flying enemies
          if (scaledData.flying && this.stageData.base) {
            enemy.basePosition = this.stageData.base;
          }
          this.enemies.push(enemy);
          this.totalSpawned++;
        });
        this.spawnTimers.push(timer);
      }
    });
  }

  update(delta) {
    this.enemies.forEach((enemy) => enemy.update(delta));

    const reached = this.enemies.filter((e) => e.reachedBase);
    const dead = this.enemies.filter((e) => !e.alive && !e.reachedBase);

    // 기지 도달한 적 제거
    reached.forEach((e) => e.destroy());

    this.enemies = this.enemies.filter((e) => e.alive && !e.reachedBase);

    // 웨이브 완료 체크
    if (this.waveActive
      && this.totalSpawned >= this.totalToSpawn
      && this.enemies.length === 0
      && reached.length === 0
      && dead.length === 0) {
      // 아직 살아있는 적도 없고 모든 스폰 완료
      this.waveActive = false;
      this.waveComplete = true;
    }

    return { reached, dead };
  }

  get waveNumber() { return this.currentWave + 1; }
  get totalWaves() { return this.waves.length; }
}
