import { GAME_WIDTH, MAP_HEIGHT } from '../config.js';

export class MapRenderer {
  constructor(scene, stageData) {
    this.scene = scene;
    this.stageData = stageData;
  }

  render() {
    this.drawTileMap();
    this.drawDecorations();
    this.drawWaterFeature();
    this.drawPaths();
    this.drawPlacementSpots();
    this.drawBase();
  }

  // ── Layer 0: Tile-based background from Kenney tilesheet ──
  drawTileMap() {
    const { tileMap } = this.stageData;
    if (!tileMap) {
      // Fallback: fill with solid green if no tileMap defined
      const g = this.scene.add.graphics().setDepth(0);
      g.fillStyle(0x3a7a30);
      g.fillRect(0, 0, GAME_WIDTH, MAP_HEIGHT);
      return;
    }

    for (let row = 0; row < tileMap.length; row++) {
      for (let col = 0; col < tileMap[row].length; col++) {
        const frame = tileMap[row][col];
        const x = col * 64 + 32;
        const y = row * 64 + 32;
        this.scene.add.image(x, y, 'tileset', frame)
          .setDisplaySize(64, 64)
          .setDepth(0);
      }
    }
  }

  // ── Layer 1: Decorations (trees, rocks, bushes from tilesheet) ──
  drawDecorations() {
    const { decorations } = this.stageData;
    if (!decorations) return;

    decorations.forEach((deco) => {
      const img = this.scene.add.image(deco.x, deco.y, 'tileset', deco.frame)
        .setDisplaySize(64, 64)
        .setDepth(deco.depth || 2);

      if (deco.scale) img.setScale(deco.scale);

      // Gentle sway animation for trees/bushes (frames 130-133)
      if (deco.frame >= 130 && deco.frame <= 133) {
        this.scene.tweens.add({
          targets: img,
          angle: { from: -1.5, to: 1.5 },
          duration: 3000 + Math.random() * 2000,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
          delay: Math.random() * 1000,
        });
      }
    });
  }

  // ── Layer 2: Enemy paths (drawn on top of tiles for smooth curves) ──
  drawPaths() {
    const g = this.scene.add.graphics().setDepth(1);
    this._drawSinglePath(g, this.stageData.pathA);
    this._drawSinglePath(g, this.stageData.pathB);
  }

  _drawSinglePath(g, waypoints) {
    if (waypoints.length < 2) return;

    // Dark edge (wider)
    g.lineStyle(46, 0x8a7a4a, 0.5);
    g.beginPath();
    g.moveTo(waypoints[0].x, waypoints[0].y);
    for (let i = 1; i < waypoints.length; i++) {
      g.lineTo(waypoints[i].x, waypoints[i].y);
    }
    g.strokePath();

    // Main dirt path
    g.lineStyle(40, 0xc4a46a, 0.65);
    g.beginPath();
    g.moveTo(waypoints[0].x, waypoints[0].y);
    for (let i = 1; i < waypoints.length; i++) {
      g.lineTo(waypoints[i].x, waypoints[i].y);
    }
    g.strokePath();

    // Inner lighter highlight
    g.lineStyle(24, 0xd4b87a, 0.2);
    g.beginPath();
    g.moveTo(waypoints[0].x, waypoints[0].y);
    for (let i = 1; i < waypoints.length; i++) {
      g.lineTo(waypoints[i].x, waypoints[i].y);
    }
    g.strokePath();

    // Scattered path details (small pebbles/texture)
    const rng = new Phaser.Math.RandomDataGenerator(['pathDeco']);
    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const steps = 3;
      for (let s = 0; s < steps; s++) {
        const t = (s + 0.5) / steps;
        const px = a.x + (b.x - a.x) * t + rng.between(-12, 12);
        const py = a.y + (b.y - a.y) * t + rng.between(-12, 12);
        g.fillStyle(0xb09458, 0.15 + rng.frac() * 0.1);
        g.fillCircle(px, py, 2 + rng.frac() * 3);
      }
    }
  }

  // ── Layer 3: Water features ──
  drawWaterFeature() {
    const g = this.scene.add.graphics().setDepth(3);

    // A small stream crossing the lower-left area
    const streamPoints = [
      { x: 0, y: 420 },
      { x: 40, y: 435 },
      { x: 90, y: 460 },
      { x: 140, y: 480 },
      { x: 200, y: 495 },
      { x: 260, y: 510 },
      { x: 310, y: 530 },
      { x: 340, y: 560 },
      { x: 350, y: 600 },
      { x: 345, y: 650 },
    ];

    // Water body
    g.lineStyle(18, 0x2a7aaa, 0.6);
    g.beginPath();
    g.moveTo(streamPoints[0].x, streamPoints[0].y);
    for (let i = 1; i < streamPoints.length; i++) {
      g.lineTo(streamPoints[i].x, streamPoints[i].y);
    }
    g.strokePath();

    // Foam / lighter edges
    g.lineStyle(22, 0x6abadd, 0.15);
    g.beginPath();
    g.moveTo(streamPoints[0].x, streamPoints[0].y);
    for (let i = 1; i < streamPoints.length; i++) {
      g.lineTo(streamPoints[i].x, streamPoints[i].y);
    }
    g.strokePath();

    // Inner highlight
    g.lineStyle(8, 0x5aadcc, 0.35);
    g.beginPath();
    g.moveTo(streamPoints[0].x, streamPoints[0].y);
    for (let i = 1; i < streamPoints.length; i++) {
      g.lineTo(streamPoints[i].x, streamPoints[i].y);
    }
    g.strokePath();

    // Animated wave shimmer
    for (let i = 1; i < streamPoints.length - 1; i += 2) {
      const wave = this.scene.add.ellipse(
        streamPoints[i].x, streamPoints[i].y,
        14, 4, 0x8ad4ee, 0.25,
      ).setDepth(3);
      this.scene.tweens.add({
        targets: wave,
        alpha: { from: 0.1, to: 0.35 },
        scaleX: { from: 0.8, to: 1.3 },
        duration: 1500 + i * 200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  // ── Layer 4: Placement spots ──
  drawPlacementSpots() {
    // Spots are drawn/managed by PlacementManager
  }

  // ── Layer 7: Base castle ──
  drawBase() {
    const base = this.stageData.base;

    // Castle glow
    const glow = this.scene.add.circle(base.x, base.y, 50, 0xffd740, 0.08).setDepth(4);
    this.scene.tweens.add({
      targets: glow,
      alpha: { from: 0.04, to: 0.12 },
      duration: 2000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });

    this.scene.add.image(base.x, base.y, 'base_castle')
      .setDisplaySize(76, 76).setDepth(5);

    this.scene.add.text(base.x, base.y + 34, '폭스파이어', {
      fontSize: '9px', color: '#ffd740', fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(6);
  }
}
