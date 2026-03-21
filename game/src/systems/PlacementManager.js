import { MAP_AREA_HEIGHT } from '../config.js';
import { TOWERS } from '../data/towers.js';
import { Tower } from '../entities/Tower.js';

export class PlacementManager {
  constructor(scene, stageData) {
    this.scene = scene;
    this.stageData = stageData;
    this.towers = [];
    this.selectedTowerType = null;
    this.occupiedSpots = new Set();   // track by spot id
    this.previewGraphics = null;
    this.previewRange = null;
    this.spotGraphics = [];           // visual indicators for each spot
    this.snapRadius = 40;             // px radius for snapping to a spot

    this.drawAvailableSpots();
  }

  // ── Draw available placement spots ──
  drawAvailableSpots() {
    // Clean up old graphics
    this.spotGraphics.forEach((obj) => {
      if (obj.outer) obj.outer.destroy();
      if (obj.inner) obj.inner.destroy();
    });
    this.spotGraphics = [];

    const spots = this.stageData.placementSpots;
    spots.forEach((spot) => {
      const occupied = this.occupiedSpots.has(spot.id);

      // Dashed-look circle (outer ring)
      const outer = this.scene.add.circle(spot.x, spot.y, 22, 0x000000, 0)
        .setStrokeStyle(2, occupied ? 0x555555 : 0x88cc88, occupied ? 0.2 : 0.45)
        .setDepth(8);

      // Inner subtle glow
      const inner = this.scene.add.circle(spot.x, spot.y, 18, 0x88cc88, occupied ? 0 : 0.08)
        .setDepth(7);

      if (!occupied) {
        // Subtle pulse
        this.scene.tweens.add({
          targets: inner,
          alpha: { from: 0.05, to: 0.15 },
          duration: 1800,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        this.scene.tweens.add({
          targets: outer,
          scaleX: { from: 0.95, to: 1.05 },
          scaleY: { from: 0.95, to: 1.05 },
          duration: 1800,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }

      this.spotGraphics.push({ id: spot.id, outer, inner });
    });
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

  // Find the nearest unoccupied spot within snapRadius of (worldX, worldY)
  findNearestSpot(worldX, worldY) {
    let best = null;
    let bestDist = Infinity;

    for (const spot of this.stageData.placementSpots) {
      if (this.occupiedSpots.has(spot.id)) continue;
      const dx = worldX - spot.x;
      const dy = worldY - spot.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < bestDist && dist <= this.snapRadius) {
        bestDist = dist;
        best = spot;
      }
    }
    return best;
  }

  tryPlace(worldX, worldY, gold) {
    if (!this.selectedTowerType) return null;

    const spot = this.findNearestSpot(worldX, worldY);
    if (!spot) return null;

    const towerData = TOWERS[this.selectedTowerType];
    if (gold < towerData.cost) return null;

    const tower = new Tower(this.scene, towerData, spot.x, spot.y, this.selectedTowerType, spot.id);
    this.towers.push(tower);
    this.occupiedSpots.add(spot.id);
    this.clearSelection();

    // Refresh spot visuals
    this.drawAvailableSpots();

    return { tower, cost: towerData.cost };
  }

  showPreview(worldX, worldY) {
    if (!this.selectedTowerType) return;

    if (this.previewGraphics) this.previewGraphics.destroy();
    if (this.previewRange) this.previewRange.destroy();
    this.previewGraphics = null;
    this.previewRange = null;

    const spot = this.findNearestSpot(worldX, worldY);
    if (!spot) return;

    const color = 0x44ff44;
    this.previewGraphics = this.scene.add.circle(spot.x, spot.y, 20, color, 0.2)
      .setStrokeStyle(2, color, 0.6).setDepth(20);

    const towerData = TOWERS[this.selectedTowerType];
    this.previewRange = this.scene.add.circle(spot.x, spot.y, towerData.range, 0xffffff, 0.05)
      .setStrokeStyle(1, 0xffffff, 0.15).setDepth(19);
  }

  // Free a spot (for selling)
  freeSpot(spotId) {
    this.occupiedSpots.delete(spotId);
    this.drawAvailableSpots();
  }
}
