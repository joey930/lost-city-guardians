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

        this.scene.add.rectangle(
          x + TILE_SIZE / 2, y + TILE_SIZE / 2,
          TILE_SIZE - 1, TILE_SIZE - 1, color,
        );
      }
    }

    // 경로 표시 (밝은 선)
    this.drawPath(this.stageData.pathA, 0x5a4a2a);
    if (this.stageData.pathB) {
      this.drawPath(this.stageData.pathB, 0x4a3a2a);
    }

    // 기지 표시
    const [bCol, bRow] = this.stageData.base;
    this.scene.add.text(
      bCol * TILE_SIZE + TILE_SIZE / 2,
      bRow * TILE_SIZE + TILE_SIZE / 2,
      '🏰', { fontSize: '32px' },
    ).setOrigin(0.5).setDepth(5);
  }

  drawPath(path, color) {
    const graphics = this.scene.add.graphics();
    graphics.lineStyle(3, color, 0.4);
    graphics.beginPath();

    path.forEach(([col, row], i) => {
      const x = col * TILE_SIZE + TILE_SIZE / 2;
      const y = row * TILE_SIZE + TILE_SIZE / 2;
      if (i === 0) graphics.moveTo(x, y);
      else graphics.lineTo(x, y);
    });

    graphics.strokePath();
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
