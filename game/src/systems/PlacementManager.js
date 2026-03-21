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
    this.previewRange = null;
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
    if (this.previewRange) {
      this.previewRange.destroy();
      this.previewRange = null;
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

    const tower = new Tower(this.scene, towerData, tile.col, tile.row, this.selectedTowerType);
    this.towers.push(tower);
    this.occupiedTiles.add(tileKey);
    this.clearSelection();

    return { tower, cost: towerData.cost };
  }

  showPreview(worldX, worldY) {
    if (!this.selectedTowerType) return;

    const tile = this.mapRenderer.getTileAt(worldX, worldY);
    if (!tile) return;

    if (this.previewGraphics) this.previewGraphics.destroy();
    if (this.previewRange) this.previewRange.destroy();

    const x = tile.col * TILE_SIZE + TILE_SIZE / 2;
    const y = tile.row * TILE_SIZE + TILE_SIZE / 2;
    const canPlace = this.mapRenderer.isPlaceable(tile.col, tile.row)
      && !this.occupiedTiles.has(`${tile.col},${tile.row}`);

    const color = canPlace ? 0x44ff44 : 0xff4444;
    this.previewGraphics = this.scene.add.rectangle(x, y, TILE_SIZE - 2, TILE_SIZE - 2, color, 0.25)
      .setStrokeStyle(2, color, 0.5).setDepth(20);

    // Range preview
    if (canPlace) {
      const towerData = TOWERS[this.selectedTowerType];
      this.previewRange = this.scene.add.circle(x, y, towerData.range, 0xffffff, 0.05)
        .setStrokeStyle(1, 0xffffff, 0.15).setDepth(19);
    }
  }
}
