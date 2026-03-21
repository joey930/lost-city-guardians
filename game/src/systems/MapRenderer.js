import { GAME_WIDTH, MAP_HEIGHT } from '../config.js';

export class MapRenderer {
  constructor(scene, stageData) {
    this.scene = scene;
    this.stageData = stageData;
  }

  render() {
    this.drawBackground();
    this.drawTerrainPatches();
    this.drawWaterFeature();
    this.drawPaths();
    this.drawPlacementSpots();
    this.addDecorations();
    this.drawForegroundHills();
    this.drawBase();
  }

  // ── Layer 0: Background ──
  drawBackground() {
    const g = this.scene.add.graphics().setDepth(0);

    // Rich green gradient fill
    g.fillGradientStyle(0x3a7a30, 0x3a7a30, 0x2d6626, 0x2d6626);
    g.fillRect(0, 0, GAME_WIDTH, MAP_HEIGHT);

    // Subtle darker patches for depth
    const rng = new Phaser.Math.RandomDataGenerator(['bg01']);
    for (let i = 0; i < 18; i++) {
      const px = rng.between(0, GAME_WIDTH);
      const py = rng.between(0, MAP_HEIGHT);
      const r = rng.between(50, 140);
      g.fillStyle(0x2a6620, 0.25 + rng.frac() * 0.15);
      g.fillEllipse(px, py, r * 2, r * 1.2);
    }
  }

  // ── Layer 1: Terrain shapes ──
  drawTerrainPatches() {
    const g = this.scene.add.graphics().setDepth(1);
    const rng = new Phaser.Math.RandomDataGenerator(['terrain77']);
    const greens = [0x4a8a3a, 0x3d7a30, 0x55aa44, 0x4e9940, 0x3b8035];

    for (let i = 0; i < 40; i++) {
      const px = rng.between(-40, GAME_WIDTH + 40);
      const py = rng.between(-20, MAP_HEIGHT + 20);
      const rx = rng.between(40, 120);
      const ry = rng.between(30, 90);
      const color = greens[rng.between(0, greens.length - 1)];
      g.fillStyle(color, 0.3 + rng.frac() * 0.25);
      g.fillEllipse(px, py, rx * 2, ry * 2);
    }
  }

  // ── Layer 2: Enemy paths ──
  drawPaths() {
    const g = this.scene.add.graphics().setDepth(2);
    this._drawSinglePath(g, this.stageData.pathA);
    this._drawSinglePath(g, this.stageData.pathB);
  }

  _drawSinglePath(g, waypoints) {
    if (waypoints.length < 2) return;

    // Dark edge (wider)
    g.lineStyle(46, 0x8a7a4a, 0.7);
    g.beginPath();
    g.moveTo(waypoints[0].x, waypoints[0].y);
    for (let i = 1; i < waypoints.length; i++) {
      g.lineTo(waypoints[i].x, waypoints[i].y);
    }
    g.strokePath();

    // Main dirt path
    g.lineStyle(40, 0xc4a46a, 0.85);
    g.beginPath();
    g.moveTo(waypoints[0].x, waypoints[0].y);
    for (let i = 1; i < waypoints.length; i++) {
      g.lineTo(waypoints[i].x, waypoints[i].y);
    }
    g.strokePath();

    // Inner lighter highlight
    g.lineStyle(24, 0xd4b87a, 0.3);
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
        g.fillStyle(0xb09458, 0.2 + rng.frac() * 0.15);
        g.fillCircle(px, py, 2 + rng.frac() * 3);
      }
    }
  }

  // ── Layer 3: Water features ──
  drawWaterFeature() {
    const g = this.scene.add.graphics().setDepth(3);

    // A small stream crossing the upper-left area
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
    // We just store references for easy access
  }

  // ── Layer 5: Decorations ──
  addDecorations() {
    const rng = new Phaser.Math.RandomDataGenerator(['deco55']);

    // Large trees clustered around map edges
    const edgeTreePositions = [
      // Top edge
      { x: 60, y: 30 }, { x: 180, y: 50 }, { x: 350, y: 25 },
      { x: 480, y: 40 }, { x: 620, y: 20 }, { x: 900, y: 35 },
      // Bottom edge
      { x: 80, y: 610 }, { x: 420, y: 620 },
      { x: 600, y: 615 }, { x: 750, y: 625 },
      // Left edge
      { x: 25, y: 120 }, { x: 30, y: 380 },
      // Right edge
      { x: 990, y: 200 }, { x: 1000, y: 400 },
      // Scattered in non-path areas
      { x: 100, y: 130 }, { x: 300, y: 100 },
      { x: 450, y: 120 }, { x: 850, y: 150 },
      { x: 200, y: 400 }, { x: 50, y: 520 },
    ];

    edgeTreePositions.forEach((pos) => {
      const variant = rng.between(0, 2);
      const scale = 0.7 + rng.frac() * 0.5;
      const isEdge = pos.x < 40 || pos.x > 980 || pos.y < 50 || pos.y > 600;
      const depth = isEdge ? 3 : 30; // Edge trees behind, field trees in front

      const tree = this.scene.add.image(pos.x, pos.y, `tree_large_${variant}`)
        .setScale(scale).setDepth(depth)
        .setAlpha(isEdge ? 0.9 : 0.85);

      // Gentle sway
      this.scene.tweens.add({
        targets: tree,
        angle: { from: -1.5, to: 1.5 },
        duration: 3000 + rng.between(0, 2000),
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.between(0, 1000),
      });
    });

    // Bushes
    const bushPositions = [
      { x: 70, y: 200 }, { x: 300, y: 340 }, { x: 190, y: 550 },
      { x: 480, y: 200 }, { x: 720, y: 180 }, { x: 880, y: 300 },
      { x: 150, y: 470 }, { x: 600, y: 550 }, { x: 950, y: 580 },
    ];
    bushPositions.forEach((pos) => {
      this.scene.add.image(pos.x, pos.y, 'bush')
        .setScale(0.6 + rng.frac() * 0.4)
        .setAlpha(0.7 + rng.frac() * 0.2)
        .setDepth(2);
    });

    // Rocks
    const rockPositions = [
      { x: 440, y: 280 }, { x: 160, y: 380 }, { x: 680, y: 450 },
      { x: 550, y: 140 }, { x: 820, y: 240 }, { x: 950, y: 460 },
    ];
    rockPositions.forEach((pos) => {
      this.scene.add.image(pos.x, pos.y, 'rock_cluster')
        .setScale(0.4 + rng.frac() * 0.4)
        .setAlpha(0.6 + rng.frac() * 0.2)
        .setDepth(2);
    });

    // Flower patches
    const flowerPositions = [
      { x: 120, y: 80 }, { x: 380, y: 160 }, { x: 660, y: 560 },
      { x: 900, y: 120 }, { x: 250, y: 480 }, { x: 780, y: 540 },
    ];
    flowerPositions.forEach((pos) => {
      this.scene.add.image(pos.x, pos.y, 'flower_patch')
        .setScale(0.7 + rng.frac() * 0.4)
        .setAlpha(0.6)
        .setDepth(2);
    });
  }

  // ── Layer 6: Foreground hills/cliffs ──
  drawForegroundHills() {
    const g = this.scene.add.graphics().setDepth(35);

    // Top edge dark hills
    g.fillStyle(0x1e5518, 0.6);
    g.fillEllipse(100, -20, 300, 80);
    g.fillEllipse(400, -15, 250, 70);
    g.fillEllipse(700, -25, 350, 90);
    g.fillEllipse(950, -10, 200, 60);

    // Bottom edge dark hills
    g.fillStyle(0x1a4e15, 0.5);
    g.fillEllipse(150, MAP_HEIGHT + 15, 280, 70);
    g.fillEllipse(500, MAP_HEIGHT + 20, 320, 80);
    g.fillEllipse(850, MAP_HEIGHT + 10, 250, 60);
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
