import { TILE_SIZE, COLORS } from '../config.js';

export class MapRenderer {
  constructor(scene, stageData) {
    this.scene = scene;
    this.stageData = stageData;
  }

  render() {
    const { map } = this.stageData;

    for (let row = 0; row < map.length; row++) {
      for (let col = 0; col < map[row].length; col++) {
        const x = col * TILE_SIZE + TILE_SIZE / 2;
        const y = row * TILE_SIZE + TILE_SIZE / 2;
        const tile = map[row][col];

        let textureKey;
        if (tile === 1 || tile === 2) {
          textureKey = 'tile_path';
        } else if (tile === 0) {
          textureKey = 'tile_grass';
        } else {
          textureKey = 'tile_blocked';
        }

        this.scene.add.image(x, y, textureKey).setDisplaySize(TILE_SIZE, TILE_SIZE);
      }
    }

    // 경로 가이드라인
    this.drawPath(this.stageData.pathA, 0x8a6a3a, 0.35);
    if (this.stageData.pathB) {
      this.drawPath(this.stageData.pathB, 0x6a5a3a, 0.25);
    }

    // 장식 (배치 가능 영역에 랜덤 나무/돌)
    this.addDecorations(map);

    // 기지
    const [bCol, bRow] = this.stageData.base;
    const baseX = bCol * TILE_SIZE + TILE_SIZE / 2;
    const baseY = bRow * TILE_SIZE + TILE_SIZE / 2;

    // 기지 글로우
    const glow = this.scene.add.circle(baseX, baseY, 40, 0xffd740, 0.1).setDepth(4);
    this.scene.tweens.add({
      targets: glow, alpha: { from: 0.05, to: 0.2 },
      duration: 1500, yoyo: true, repeat: -1,
    });

    this.scene.add.image(baseX, baseY, 'base_castle')
      .setDisplaySize(TILE_SIZE * 1.1, TILE_SIZE * 1.1).setDepth(5);

    this.scene.add.text(baseX, baseY + 28, '폭스파이어', {
      fontSize: '9px', color: '#ffd740', fontFamily: 'sans-serif',
    }).setOrigin(0.5).setDepth(6);
  }

  drawPath(path, color, alpha) {
    const graphics = this.scene.add.graphics();
    graphics.lineStyle(4, color, alpha);
    graphics.beginPath();

    path.forEach(([col, row], i) => {
      const x = col * TILE_SIZE + TILE_SIZE / 2;
      const y = row * TILE_SIZE + TILE_SIZE / 2;
      if (i === 0) graphics.moveTo(x, y);
      else graphics.lineTo(x, y);
    });

    graphics.strokePath();

    // Dotted overlay
    graphics.lineStyle(1, 0xffffff, alpha * 0.3);
    for (let i = 0; i < path.length - 1; i++) {
      const [c1, r1] = path[i];
      const [c2, r2] = path[i + 1];
      const x1 = c1 * TILE_SIZE + TILE_SIZE / 2;
      const y1 = r1 * TILE_SIZE + TILE_SIZE / 2;
      const x2 = c2 * TILE_SIZE + TILE_SIZE / 2;
      const y2 = r2 * TILE_SIZE + TILE_SIZE / 2;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      graphics.fillStyle(0xffffff, alpha * 0.2);
      graphics.fillCircle(mx, my, 2);
    }
  }

  addDecorations(map) {
    const rng = new Phaser.Math.RandomDataGenerator(['deco']);
    for (let row = 0; row < map.length; row++) {
      for (let col = 0; col < map[row].length; col++) {
        if (map[row][col] !== 0) continue;
        if (rng.frac() > 0.15) continue;

        const x = col * TILE_SIZE + rng.between(12, TILE_SIZE - 12);
        const y = row * TILE_SIZE + rng.between(12, TILE_SIZE - 12);
        const isTree = rng.frac() > 0.4;

        const deco = this.scene.add.image(x, y, isTree ? 'deco_tree' : 'deco_rock')
          .setAlpha(0.4 + rng.frac() * 0.3)
          .setScale(0.6 + rng.frac() * 0.5)
          .setDepth(1);

        if (isTree) {
          this.scene.tweens.add({
            targets: deco, angle: { from: -2, to: 2 },
            duration: 2000 + rng.between(0, 1000),
            yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
          });
        }
      }
    }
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
