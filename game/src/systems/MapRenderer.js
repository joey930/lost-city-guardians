import { GAME_WIDTH, MAP_AREA_HEIGHT } from '../config.js';

export class MapRenderer {
  constructor(scene, stageData) {
    this.scene = scene;
    this.stageData = stageData;
  }

  render() {
    this.drawGrassBackground();
    this.drawPaths();
    this.drawWaterFeature();
    this.drawDecorations();
    this.drawEdgeVignette();
    this.drawBase();
  }

  // ── Layer 0: Full grass tile background ──
  drawGrassBackground() {
    const cols = Math.ceil(GAME_WIDTH / 64);
    const rows = Math.ceil(MAP_AREA_HEIGHT / 64);
    const grassFrames = [23, 23, 23, 23, 23, 23, 23, 23]; // tile024 variants (mostly plain grass)

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const frame = grassFrames[Math.floor(Math.random() * grassFrames.length)];
        this.scene.add.image(c * 64 + 32, r * 64 + 32, 'tileset', frame)
          .setDisplaySize(64, 64).setDepth(0);
      }
    }

    // Add subtle darker grass patches for variation
    const rng = new Phaser.Math.RandomDataGenerator(['grass22']);
    for (let i = 0; i < 20; i++) {
      const px = rng.between(0, GAME_WIDTH);
      const py = rng.between(0, MAP_AREA_HEIGHT);
      const patch = this.scene.add.circle(px, py, rng.between(30, 80), 0x2a6a22, 0.12)
        .setDepth(0);
    }
  }

  // ── Layer 1: Enemy paths (smooth procedural curves) ──
  drawPaths() {
    // Draw path B first (behind), then path A
    this._drawSinglePath(this.stageData.pathB, 0.4);
    this._drawSinglePath(this.stageData.pathA, 0.55);
  }

  _drawSinglePath(waypoints, alpha) {
    if (!waypoints || waypoints.length < 2) return;
    const g = this.scene.add.graphics().setDepth(1);

    // Grass-dirt edge (dark brown, widest)
    g.lineStyle(52, 0x6a5a3a, alpha * 0.7);
    this._strokeWaypoints(g, waypoints);

    // Main dirt fill
    g.lineStyle(44, 0xc4a46a, alpha);
    this._strokeWaypoints(g, waypoints);

    // Lighter center highlight
    g.lineStyle(28, 0xd8c088, alpha * 0.35);
    this._strokeWaypoints(g, waypoints);

    // Very light center line
    g.lineStyle(8, 0xe8d4a0, alpha * 0.2);
    this._strokeWaypoints(g, waypoints);

    // Pebbles & dirt detail
    const rng = new Phaser.Math.RandomDataGenerator(['pebbles']);
    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      for (let s = 0; s < 4; s++) {
        const t = (s + 0.3) / 4;
        const px = a.x + (b.x - a.x) * t + rng.between(-14, 14);
        const py = a.y + (b.y - a.y) * t + rng.between(-14, 14);
        g.fillStyle(rng.frac() > 0.5 ? 0xaa8a55 : 0x9a7a45, 0.15 + rng.frac() * 0.1);
        g.fillCircle(px, py, 1 + rng.frac() * 2.5);
      }
    }
  }

  _strokeWaypoints(g, waypoints) {
    g.beginPath();
    g.moveTo(waypoints[0].x, waypoints[0].y);
    for (let i = 1; i < waypoints.length; i++) {
      g.lineTo(waypoints[i].x, waypoints[i].y);
    }
    g.strokePath();
  }

  // ── Layer 2: Water feature ──
  drawWaterFeature() {
    const g = this.scene.add.graphics().setDepth(2);

    const streamPoints = [
      { x: 0, y: 430 }, { x: 50, y: 450 }, { x: 110, y: 475 },
      { x: 170, y: 500 }, { x: 220, y: 520 }, { x: 260, y: 545 },
      { x: 280, y: 575 }, { x: 285, y: 610 }, { x: 280, y: 650 },
    ];

    // Bank (dark edge)
    g.lineStyle(28, 0x3a6a3a, 0.5);
    this._strokeWaypoints(g, streamPoints);

    // Water body
    g.lineStyle(20, 0x3088bb, 0.7);
    this._strokeWaypoints(g, streamPoints);

    // Inner highlight
    g.lineStyle(10, 0x5aaddd, 0.4);
    this._strokeWaypoints(g, streamPoints);

    // Center sparkle
    g.lineStyle(4, 0x8ad4ee, 0.3);
    this._strokeWaypoints(g, streamPoints);

    // Animated shimmer
    for (let i = 1; i < streamPoints.length - 1; i += 2) {
      const wave = this.scene.add.ellipse(
        streamPoints[i].x, streamPoints[i].y,
        12, 3, 0xaaddff, 0.2,
      ).setDepth(2);
      this.scene.tweens.add({
        targets: wave,
        alpha: { from: 0.1, to: 0.3 },
        scaleX: { from: 0.7, to: 1.4 },
        duration: 1500 + i * 200,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    }
  }

  // ── Layer 3: Decorations (Kenney tiles + generated) ──
  drawDecorations() {
    // Trees using Kenney tileset frames (tree tiles are around 130-134)
    const treePositions = [
      { x: 50, y: 40, f: 131 }, { x: 160, y: 50, f: 132 }, { x: 340, y: 35, f: 130 },
      { x: 500, y: 45, f: 131 }, { x: 650, y: 30, f: 132 }, { x: 920, y: 40, f: 130 },
      { x: 40, y: 130, f: 131 }, { x: 30, y: 400, f: 132 },
      { x: 990, y: 180, f: 130 }, { x: 1000, y: 420, f: 131 },
      { x: 100, y: 100, f: 130 }, { x: 290, y: 90, f: 132 },
      { x: 450, y: 100, f: 131 }, { x: 850, y: 120, f: 130 },
      { x: 180, y: 430, f: 132 }, { x: 40, y: 550, f: 131 },
      { x: 600, y: 570, f: 130 }, { x: 750, y: 560, f: 132 },
      { x: 420, y: 590, f: 131 }, { x: 950, y: 580, f: 130 },
      // Extra background trees
      { x: 80, y: 600, f: 132 }, { x: 320, y: 610, f: 130 },
      { x: 700, y: 600, f: 131 }, { x: 870, y: 610, f: 132 },
    ];

    treePositions.forEach((pos) => {
      const isEdge = pos.x < 60 || pos.x > 970 || pos.y < 60 || pos.y > 590;
      const img = this.scene.add.image(pos.x, pos.y, 'tileset', pos.f)
        .setDisplaySize(72, 72).setDepth(isEdge ? 3 : 30)
        .setAlpha(isEdge ? 0.9 : 0.85);

      this.scene.tweens.add({
        targets: img,
        angle: { from: -1.2, to: 1.2 },
        duration: 3000 + Math.random() * 2000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: Math.random() * 1000,
      });
    });

    // Rock clusters (Kenney rock tiles around 135-137)
    const rockPositions = [
      { x: 440, y: 280, f: 135 }, { x: 160, y: 380, f: 136 },
      { x: 680, y: 450, f: 135 }, { x: 550, y: 140, f: 136 },
      { x: 820, y: 200, f: 135 }, { x: 950, y: 470, f: 136 },
    ];
    rockPositions.forEach((pos) => {
      this.scene.add.image(pos.x, pos.y, 'tileset', pos.f)
        .setDisplaySize(48, 48).setAlpha(0.7).setDepth(2);
    });

    // Flower/bush clusters (use existing generated textures as fallback)
    if (this.scene.textures.exists('bush')) {
      const bushPositions = [
        { x: 70, y: 200 }, { x: 300, y: 340 }, { x: 190, y: 550 },
        { x: 480, y: 200 }, { x: 720, y: 180 }, { x: 880, y: 300 },
      ];
      bushPositions.forEach((pos) => {
        this.scene.add.image(pos.x, pos.y, 'bush')
          .setScale(0.7 + Math.random() * 0.3).setAlpha(0.7).setDepth(2);
      });
    }

    if (this.scene.textures.exists('flower_patch')) {
      const flowerPositions = [
        { x: 120, y: 80 }, { x: 380, y: 160 }, { x: 660, y: 560 },
        { x: 900, y: 120 }, { x: 250, y: 480 },
      ];
      flowerPositions.forEach((pos) => {
        this.scene.add.image(pos.x, pos.y, 'flower_patch')
          .setScale(0.8).setAlpha(0.6).setDepth(2);
      });
    }
  }

  // ── Layer 4: Edge vignette for depth ──
  drawEdgeVignette() {
    const g = this.scene.add.graphics().setDepth(35);

    // Top edge dark hills
    g.fillStyle(0x1e5518, 0.5);
    g.fillEllipse(100, -25, 300, 80);
    g.fillEllipse(400, -20, 250, 70);
    g.fillEllipse(700, -30, 350, 90);
    g.fillEllipse(950, -15, 200, 60);

    // Bottom edge
    g.fillStyle(0x1a4e15, 0.4);
    g.fillEllipse(150, MAP_AREA_HEIGHT + 20, 280, 70);
    g.fillEllipse(500, MAP_AREA_HEIGHT + 25, 320, 80);
    g.fillEllipse(850, MAP_AREA_HEIGHT + 15, 250, 60);
  }

  // ── Layer 5: Base castle ──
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
