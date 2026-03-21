import { MAP_AREA_HEIGHT, GAME_WIDTH } from '../config.js';
import { TOWERS } from '../data/towers.js';
import { Tower } from '../entities/Tower.js';

export class PlacementManager {
  constructor(scene, stageData) {
    this.scene = scene;
    this.stageData = stageData;
    this.towers = [];
    this.selectedTowerType = null;
    this.previewGraphics = null;
    this.previewRange = null;
    this.previewValid = false;

    // Build path collision data — sample points along both paths
    this.pathPoints = [];
    this.pathRadius = 28; // how far from path center is blocked
    this._samplePath(stageData.pathA);
    this._samplePath(stageData.pathB);
  }

  _samplePath(waypoints) {
    if (!waypoints) return;
    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const steps = Math.ceil(dist / 8); // sample every ~8px
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        this.pathPoints.push({
          x: a.x + dx * t,
          y: a.y + dy * t,
        });
      }
    }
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

  // Check if a position is valid for placement
  isValidPosition(x, y) {
    // Out of bounds check
    if (x < 30 || x > GAME_WIDTH - 30 || y < 40 || y > MAP_AREA_HEIGHT - 20) {
      return false;
    }

    // Too close to path?
    for (const p of this.pathPoints) {
      const dx = x - p.x;
      const dy = y - p.y;
      if (dx * dx + dy * dy < this.pathRadius * this.pathRadius) {
        return false;
      }
    }

    // Too close to base?
    const base = this.stageData.base;
    const bDx = x - base.x;
    const bDy = y - base.y;
    if (bDx * bDx + bDy * bDy < 40 * 40) {
      return false;
    }

    // Too close to another tower?
    for (const tower of this.towers) {
      const tDx = x - tower.x;
      const tDy = y - tower.y;
      if (tDx * tDx + tDy * tDy < 50 * 50) {
        return false;
      }
    }

    return true;
  }

  // Snap to grid (32px grid for clean placement)
  snapPosition(worldX, worldY) {
    const gridSize = 32;
    return {
      x: Math.round(worldX / gridSize) * gridSize,
      y: Math.round(worldY / gridSize) * gridSize,
    };
  }

  tryPlace(worldX, worldY, gold) {
    if (!this.selectedTowerType) return null;

    const pos = this.snapPosition(worldX, worldY);
    if (!this.isValidPosition(pos.x, pos.y)) return null;

    const towerData = TOWERS[this.selectedTowerType];
    if (gold < towerData.cost) return null;

    const spotId = `${pos.x}_${pos.y}`;
    const tower = new Tower(this.scene, towerData, pos.x, pos.y, this.selectedTowerType, spotId);
    this.towers.push(tower);
    this.clearSelection();

    return { tower, cost: towerData.cost };
  }

  showPreview(worldX, worldY) {
    if (!this.selectedTowerType) return;

    if (this.previewGraphics) this.previewGraphics.destroy();
    if (this.previewRange) this.previewRange.destroy();
    this.previewGraphics = null;
    this.previewRange = null;

    const pos = this.snapPosition(worldX, worldY);
    const valid = this.isValidPosition(pos.x, pos.y);

    const color = valid ? 0x44ff44 : 0xff4444;
    this.previewGraphics = this.scene.add.circle(pos.x, pos.y, 22, color, 0.2)
      .setStrokeStyle(2, color, 0.5).setDepth(20);

    if (valid) {
      const towerData = TOWERS[this.selectedTowerType];
      this.previewRange = this.scene.add.circle(pos.x, pos.y, towerData.range, 0xffffff, 0.05)
        .setStrokeStyle(1, 0xffffff, 0.15).setDepth(19);
    }
  }

  // Free a spot (for selling)
  freeSpot(spotId) {
    // No spot tracking needed for free placement
  }
}
