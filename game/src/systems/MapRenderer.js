import { GAME_WIDTH, MAP_AREA_HEIGHT } from '../config.js';

export class MapRenderer {
  constructor(scene, stageData) {
    this.scene = scene;
    this.stageData = stageData;
    this.theme = stageData.theme || 'forest';
    this.decoSeed = stageData.decoSeed || 'default_deco';
  }

  render() {
    this.drawGrassBackground();
    this.drawPaths();
    if (this.theme === 'forest') {
      this.drawWaterFeature();
    } else if (this.theme === 'city') {
      this.drawCityFeatures();
    } else if (this.theme === 'dark') {
      this.drawDarkFeatures();
    }
    this.drawDecorations();
    this.drawEdgeVignette();
    this.drawBase();
  }

  // ── Helper: get interpolated points along a path at regular intervals ──
  _getPathPoints(waypoints, spacing = 30) {
    if (!waypoints || waypoints.length < 2) return [];
    const points = [];
    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const steps = Math.max(1, Math.floor(dist / spacing));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        points.push({
          x: a.x + dx * t,
          y: a.y + dy * t,
          angle: Math.atan2(dy, dx),
        });
      }
    }
    const last = waypoints[waypoints.length - 1];
    const prev = waypoints[waypoints.length - 2];
    points.push({
      x: last.x,
      y: last.y,
      angle: Math.atan2(last.y - prev.y, last.x - prev.x),
    });
    return points;
  }

  // ── Helper: check if a point is near any path ──
  _isNearPath(px, py, margin = 30) {
    const paths = [this.stageData.pathA, this.stageData.pathB];
    for (const wp of paths) {
      if (!wp) continue;
      for (let i = 0; i < wp.length - 1; i++) {
        const a = wp[i];
        const b = wp[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len2 = dx * dx + dy * dy;
        if (len2 === 0) continue;
        let t = ((px - a.x) * dx + (py - a.y) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = a.x + t * dx;
        const cy = a.y + t * dy;
        const d2 = (px - cx) * (px - cx) + (py - cy) * (py - cy);
        if (d2 < margin * margin) return true;
      }
    }
    return false;
  }

  // ── Theme color helpers ──
  _getThemeColors() {
    if (this.theme === 'city') {
      return {
        grassPatch: 0x1e5a1a,
        grassPatchAlphaBase: 0.12,
        lightPatch: 0x3a8a3a,
        lightPatchAlpha: 0.08,
        tuftShade1: 0x2e6a24,
        tuftShade2: 0x24602a,
        flowerColors: [0xccccdd, 0xaaaabb, 0x999999, 0xbbbbcc, 0x888888, 0xddddee],
        edgeDark: 0x0a1a10,
        pathEdge: 0x8888aa,
        pathFill: 0xaaaacc,
        pathHighlight: 0xbbbbdd,
        pathCenter: 0xccccee,
        pathPebble1: 0x9999aa,
        pathPebble2: 0x888899,
        pathRock1: 0x999988,
        pathRock2: 0x888877,
        pathEdgeGrass1: 0x2e6a24,
        pathEdgeGrass2: 0x246020,
        pathArrow: 0x3a3a4a,
      };
    } else if (this.theme === 'dark') {
      return {
        grassPatch: 0x1a2a22,
        grassPatchAlphaBase: 0.15,
        lightPatch: 0x2a4a3a,
        lightPatchAlpha: 0.06,
        tuftShade1: 0x1a3a20,
        tuftShade2: 0x142a18,
        flowerColors: [0x9966cc, 0x7744aa, 0x553388, 0xaa77dd, 0x8855bb, 0x6633aa],
        edgeDark: 0x0a0a18,
        pathEdge: 0x5a3a6a,
        pathFill: 0x7a5a8a,
        pathHighlight: 0x8a6a9a,
        pathCenter: 0x9a7aaa,
        pathPebble1: 0x6a5a7a,
        pathPebble2: 0x5a4a6a,
        pathRock1: 0x665577,
        pathRock2: 0x554466,
        pathEdgeGrass1: 0x1a3a20,
        pathEdgeGrass2: 0x142a18,
        pathArrow: 0x2a1a3a,
      };
    }
    // forest (default)
    return {
      grassPatch: 0x2a6a22,
      grassPatchAlphaBase: 0.10,
      lightPatch: 0x4aaa44,
      lightPatchAlpha: 0.07,
      tuftShade1: 0x3a8a30,
      tuftShade2: 0x2e7a28,
      flowerColors: [0xff88aa, 0xffdd44, 0xffffff, 0xff6688, 0xaaddff, 0xffaacc],
      edgeDark: 0x0a2a08,
      pathEdge: 0x5a4a2a,
      pathFill: 0xc4a46a,
      pathHighlight: 0xd8c088,
      pathCenter: 0xe8d4a0,
      pathPebble1: 0xaa8a55,
      pathPebble2: 0x9a7a45,
      pathRock1: 0x888877,
      pathRock2: 0x777766,
      pathEdgeGrass1: 0x3a8a30,
      pathEdgeGrass2: 0x2e7a28,
      pathArrow: 0x3a2a1a,
    };
  }

  // ── Layer 0: Full grass tile background with rich variation ──
  drawGrassBackground() {
    const tc = this._getThemeColors();
    const cols = Math.ceil(GAME_WIDTH / 64);
    const rows = Math.ceil(MAP_AREA_HEIGHT / 64);
    const grassFrames = [24]; // frame 24 = pure green grass tile

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const frame = grassFrames[Math.floor(Math.random() * grassFrames.length)];
        const img = this.scene.add.image(c * 64 + 32, r * 64 + 32, 'tileset', frame)
          .setDisplaySize(64, 64).setDepth(0);

        // Tint grass tiles for non-forest themes
        if (this.theme === 'city') {
          img.setTint(0xbbccbb);
        } else if (this.theme === 'dark') {
          img.setTint(0x667788);
        }
      }
    }

    // --- Darker terrain patches for variation ---
    const rng = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_grass']);
    for (let i = 0; i < 35; i++) {
      const px = rng.between(0, GAME_WIDTH);
      const py = rng.between(0, MAP_AREA_HEIGHT);
      const radius = rng.between(30, 100);
      this.scene.add.circle(px, py, radius, tc.grassPatch, tc.grassPatchAlphaBase + rng.frac() * 0.08)
        .setDepth(0);
    }

    // --- Lighter patches ---
    for (let i = 0; i < 18; i++) {
      const px = rng.between(40, GAME_WIDTH - 40);
      const py = rng.between(40, MAP_AREA_HEIGHT - 40);
      this.scene.add.ellipse(px, py, rng.between(40, 90), rng.between(25, 55), tc.lightPatch, tc.lightPatchAlpha)
        .setDepth(0);
    }

    // --- Small grass tufts/blades (tiny green rectangles) ---
    const gTufts = this.scene.add.graphics().setDepth(0.5);
    for (let i = 0; i < 200; i++) {
      const gx = rng.between(0, GAME_WIDTH);
      const gy = rng.between(0, MAP_AREA_HEIGHT);
      if (this._isNearPath(gx, gy, 20)) continue;
      const shade = rng.frac() > 0.5 ? tc.tuftShade1 : tc.tuftShade2;
      const alpha = 0.15 + rng.frac() * 0.2;
      gTufts.fillStyle(shade, alpha);
      const h = rng.between(3, 8);
      const w = 1 + rng.frac() * 1.5;
      gTufts.fillRect(gx - w / 2, gy - h, w, h);
      // Second blade slightly angled
      if (rng.frac() > 0.4) {
        gTufts.fillRect(gx + 1, gy - h + 1, w, h - 1);
      }
    }

    // --- Small flowers/details scattered in grass ---
    const flowerColors = tc.flowerColors;
    for (let i = 0; i < 80; i++) {
      const fx = rng.between(20, GAME_WIDTH - 20);
      const fy = rng.between(20, MAP_AREA_HEIGHT - 20);
      if (this._isNearPath(fx, fy, 25)) continue;
      const color = flowerColors[rng.between(0, flowerColors.length - 1)];
      const size = 1.5 + rng.frac() * 2;
      this.scene.add.circle(fx, fy, size, color, 0.4 + rng.frac() * 0.3)
        .setDepth(0.6);
      // Tiny green stem
      gTufts.fillStyle(this.theme === 'dark' ? 0x224422 : 0x338833, 0.3);
      gTufts.fillRect(fx - 0.5, fy, 1, 3 + rng.frac() * 2);
    }

    // --- Gradient darkening toward edges ---
    const edgeG = this.scene.add.graphics().setDepth(0.8);
    // Top gradient
    for (let i = 0; i < 6; i++) {
      const a = 0.06 * (6 - i) / 6;
      edgeG.fillStyle(tc.edgeDark, a);
      edgeG.fillRect(0, i * 18, GAME_WIDTH, 18);
    }
    // Bottom gradient
    for (let i = 0; i < 6; i++) {
      const a = 0.06 * (6 - i) / 6;
      edgeG.fillStyle(tc.edgeDark, a);
      edgeG.fillRect(0, MAP_AREA_HEIGHT - (i + 1) * 18, GAME_WIDTH, 18);
    }
    // Left gradient
    for (let i = 0; i < 5; i++) {
      const a = 0.04 * (5 - i) / 5;
      edgeG.fillStyle(tc.edgeDark, a);
      edgeG.fillRect(i * 16, 0, 16, MAP_AREA_HEIGHT);
    }
    // Right gradient
    for (let i = 0; i < 5; i++) {
      const a = 0.04 * (5 - i) / 5;
      edgeG.fillStyle(tc.edgeDark, a);
      edgeG.fillRect(GAME_WIDTH - (i + 1) * 16, 0, 16, MAP_AREA_HEIGHT);
    }
  }

  // ── Layer 1: Enemy paths with enhanced transitions ──
  drawPaths() {
    // Draw path B first (behind), then path A
    this._drawSinglePath(this.stageData.pathB, 0.4, 'pathB');
    this._drawSinglePath(this.stageData.pathA, 0.55, 'pathA');
  }

  _drawSinglePath(waypoints, alpha, id) {
    if (!waypoints || waypoints.length < 2) return;
    const tc = this._getThemeColors();

    // --- Path shadow (offset below) ---
    const gs = this.scene.add.graphics().setDepth(0.9);
    gs.lineStyle(36, 0x000000, alpha * 0.12);
    this._strokeSmooth(gs, waypoints, 2, 3); // offset down-right

    const g = this.scene.add.graphics().setDepth(1);

    // Edge (widest)
    g.lineStyle(42, tc.pathEdge, alpha * 0.6);
    this._strokeWaypoints(g, waypoints);

    // Main fill
    g.lineStyle(34, tc.pathFill, alpha);
    this._strokeWaypoints(g, waypoints);

    // Lighter center highlight
    g.lineStyle(20, tc.pathHighlight, alpha * 0.35);
    this._strokeWaypoints(g, waypoints);

    // Very light center line
    g.lineStyle(7, tc.pathCenter, alpha * 0.2);
    this._strokeWaypoints(g, waypoints);

    // --- Pebbles & detail ---
    const rng = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_' + id + '_pebbles']);
    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      for (let s = 0; s < 6; s++) {
        const t = (s + 0.2) / 6;
        const px = a.x + (b.x - a.x) * t + rng.between(-14, 14);
        const py = a.y + (b.y - a.y) * t + rng.between(-14, 14);
        g.fillStyle(rng.frac() > 0.5 ? tc.pathPebble1 : tc.pathPebble2, 0.15 + rng.frac() * 0.1);
        g.fillCircle(px, py, 1 + rng.frac() * 2.5);
      }
    }

    // --- Small rocks along path edges ---
    const pathPts = this._getPathPoints(waypoints, 40);
    const rngRocks = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_' + id + '_edgerocks']);
    for (const pt of pathPts) {
      if (rngRocks.frac() > 0.35) continue;
      const side = rngRocks.frac() > 0.5 ? 1 : -1;
      const offset = 17 + rngRocks.frac() * 6;
      const rx = pt.x + Math.cos(pt.angle + Math.PI / 2) * offset * side;
      const ry = pt.y + Math.sin(pt.angle + Math.PI / 2) * offset * side;
      const rockColor = rngRocks.frac() > 0.5 ? tc.pathRock1 : tc.pathRock2;
      const rockSize = 1.5 + rngRocks.frac() * 2.5;
      g.fillStyle(rockColor, 0.3 + rngRocks.frac() * 0.15);
      g.fillCircle(rx, ry, rockSize);
    }

    // --- Grass tufts along path edges (transition softening) ---
    const gEdge = this.scene.add.graphics().setDepth(1.1);
    const rngEdge = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_' + id + '_edgegrass']);
    for (const pt of pathPts) {
      if (rngEdge.frac() > 0.5) continue;
      const side = rngEdge.frac() > 0.5 ? 1 : -1;
      const offset = 15 + rngEdge.frac() * 7;
      const gx = pt.x + Math.cos(pt.angle + Math.PI / 2) * offset * side;
      const gy = pt.y + Math.sin(pt.angle + Math.PI / 2) * offset * side;
      const shade = rngEdge.frac() > 0.5 ? tc.pathEdgeGrass1 : tc.pathEdgeGrass2;
      gEdge.fillStyle(shade, 0.25 + rngEdge.frac() * 0.2);
      const h = 4 + rngEdge.frac() * 5;
      gEdge.fillRect(gx - 1, gy - h, 2, h);
      gEdge.fillRect(gx + 1.5, gy - h + 1, 1.5, h - 1);
    }

    // --- Path direction arrows ---
    const arrowG = this.scene.add.graphics().setDepth(1.2);
    const arrowPts = this._getPathPoints(waypoints, 70);
    for (let i = 0; i < arrowPts.length; i++) {
      const pt = arrowPts[i];
      // Skip off-screen points
      if (pt.x < 5 || pt.x > GAME_WIDTH - 5 || pt.y < 5 || pt.y > MAP_AREA_HEIGHT - 5) continue;
      const angle = pt.angle;
      const size = 5;
      arrowG.fillStyle(tc.pathArrow, 0.12);
      // Draw a small triangle pointing in direction of travel
      const tipX = pt.x + Math.cos(angle) * size;
      const tipY = pt.y + Math.sin(angle) * size;
      const lX = pt.x + Math.cos(angle + 2.5) * size;
      const lY = pt.y + Math.sin(angle + 2.5) * size;
      const rX = pt.x + Math.cos(angle - 2.5) * size;
      const rY = pt.y + Math.sin(angle - 2.5) * size;
      arrowG.fillTriangle(tipX, tipY, lX, lY, rX, rY);
    }
  }

  _strokeSmooth(g, waypoints, offX, offY) {
    g.beginPath();
    g.moveTo(waypoints[0].x + offX, waypoints[0].y + offY);
    for (let i = 1; i < waypoints.length; i++) {
      g.lineTo(waypoints[i].x + offX, waypoints[i].y + offY);
    }
    g.strokePath();
  }

  _strokeWaypoints(g, waypoints) {
    g.beginPath();
    g.moveTo(waypoints[0].x, waypoints[0].y);
    for (let i = 1; i < waypoints.length; i++) {
      g.lineTo(waypoints[i].x, waypoints[i].y);
    }
    g.strokePath();
  }

  // ── Layer 2: Water feature (forest theme only) ──
  drawWaterFeature() {
    const g = this.scene.add.graphics().setDepth(2);

    const streamPoints = [
      { x: 0, y: 430 }, { x: 50, y: 450 }, { x: 110, y: 475 },
      { x: 170, y: 500 }, { x: 220, y: 520 }, { x: 260, y: 545 },
      { x: 280, y: 575 }, { x: 285, y: 610 }, { x: 280, y: 650 },
    ];

    // Bank (dark earthy edge)
    g.lineStyle(36, 0x3a5a2a, 0.5);
    this._strokeWaypoints(g, streamPoints);

    // Dark water edge
    g.lineStyle(30, 0x1a5588, 0.5);
    this._strokeWaypoints(g, streamPoints);

    // Water body
    g.lineStyle(24, 0x2899dd, 0.75);
    this._strokeWaypoints(g, streamPoints);

    // Inner mid highlight
    g.lineStyle(14, 0x44bbee, 0.45);
    this._strokeWaypoints(g, streamPoints);

    // Center sparkle
    g.lineStyle(6, 0x88ddff, 0.35);
    this._strokeWaypoints(g, streamPoints);

    // Bright center line
    g.lineStyle(2, 0xaaeeff, 0.2);
    this._strokeWaypoints(g, streamPoints);

    // --- Animated shimmer waves ---
    for (let i = 1; i < streamPoints.length - 1; i++) {
      const wave = this.scene.add.ellipse(
        streamPoints[i].x, streamPoints[i].y,
        14, 3, 0x88ddff, 0.2,
      ).setDepth(2);
      this.scene.tweens.add({
        targets: wave,
        alpha: { from: 0.08, to: 0.3 },
        scaleX: { from: 0.6, to: 1.5 },
        duration: 1400 + i * 180,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    }

    // --- Animated bubbles ---
    const rngBubble = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_bubbles']);
    for (let i = 0; i < 12; i++) {
      const segIdx = rngBubble.between(0, streamPoints.length - 2);
      const t = rngBubble.frac();
      const a = streamPoints[segIdx];
      const b = streamPoints[segIdx + 1];
      const bx = a.x + (b.x - a.x) * t + rngBubble.between(-6, 6);
      const by = a.y + (b.y - a.y) * t + rngBubble.between(-6, 6);
      const bubbleSize = 1.2 + rngBubble.frac() * 2;

      const bubble = this.scene.add.circle(bx, by, bubbleSize, 0xcceeFF, 0.3)
        .setDepth(2.1);
      this.scene.tweens.add({
        targets: bubble,
        alpha: { from: 0.15, to: 0.45 },
        y: by - 8 - rngBubble.frac() * 12,
        x: bx + rngBubble.between(-8, 8),
        scaleX: { from: 1, to: 0.3 },
        scaleY: { from: 1, to: 0.3 },
        duration: 2000 + rngBubble.frac() * 2000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rngBubble.frac() * 2000,
      });
    }

    // --- Foam at bends ---
    const foamPoints = [
      streamPoints[2], streamPoints[4], streamPoints[6],
    ];
    for (const fp of foamPoints) {
      for (let f = 0; f < 4; f++) {
        const fx = fp.x + (Math.random() - 0.5) * 16;
        const fy = fp.y + (Math.random() - 0.5) * 10;
        const foam = this.scene.add.circle(fx, fy, 1.5 + Math.random() * 2, 0xeeffff, 0.25)
          .setDepth(2.2);
        this.scene.tweens.add({
          targets: foam,
          alpha: { from: 0.1, to: 0.35 },
          scaleX: { from: 0.8, to: 1.4 },
          scaleY: { from: 0.8, to: 1.3 },
          duration: 1000 + Math.random() * 1000,
          yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
          delay: Math.random() * 1500,
        });
      }
    }

    // --- Stone bridge ---
    this._drawBridge(streamPoints);
  }

  // ── City theme: stone ruins/pillars instead of water ──
  drawCityFeatures() {
    const rng = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_city']);
    const g = this.scene.add.graphics().setDepth(2);

    // Stone ruins/pillars scattered
    for (let i = 0; i < 8; i++) {
      const px = rng.between(60, GAME_WIDTH - 60);
      const py = rng.between(60, MAP_AREA_HEIGHT - 60);
      if (this._isNearPath(px, py, 40)) continue;

      // Pillar base shadow
      g.fillStyle(0x000000, 0.08);
      g.fillEllipse(px + 2, py + 3, 22, 10);

      // Pillar body
      g.fillStyle(0x888899, 0.4);
      g.fillRect(px - 5, py - 18, 10, 22);

      // Pillar cap
      g.fillStyle(0x999aaa, 0.35);
      g.fillRect(px - 7, py - 20, 14, 4);

      // Cracks
      g.lineStyle(1, 0x555566, 0.2);
      g.beginPath();
      g.moveTo(px - 2, py - 15);
      g.lineTo(px + 1, py - 8);
      g.lineTo(px - 1, py - 2);
      g.strokePath();
    }

    // Stone wall fragments near edges
    const wallFragments = [
      { x: 20, y: rng.between(100, 500) },
      { x: GAME_WIDTH - 20, y: rng.between(100, 500) },
      { x: rng.between(100, 400), y: 20 },
      { x: rng.between(600, 900), y: MAP_AREA_HEIGHT - 20 },
    ];
    for (const wf of wallFragments) {
      const w = rng.between(30, 60);
      const h = rng.between(8, 15);
      g.fillStyle(0x777788, 0.3);
      g.fillRect(wf.x - w / 2, wf.y - h / 2, w, h);
      // Top edge lighter
      g.fillStyle(0x999aaa, 0.2);
      g.fillRect(wf.x - w / 2, wf.y - h / 2, w, 3);
    }
  }

  // ── Dark theme: purple fog patches, purple embers ──
  drawDarkFeatures() {
    const rng = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_dark']);

    // Purple fog patches (semi-transparent circles)
    for (let i = 0; i < 12; i++) {
      const px = rng.between(40, GAME_WIDTH - 40);
      const py = rng.between(40, MAP_AREA_HEIGHT - 40);
      const radius = rng.between(40, 100);
      const fog = this.scene.add.circle(px, py, radius, 0x5a3a7a, 0.06 + rng.frac() * 0.06)
        .setDepth(2);
      this.scene.tweens.add({
        targets: fog,
        alpha: { from: 0.03, to: 0.12 },
        scaleX: { from: 0.9, to: 1.15 },
        scaleY: { from: 0.9, to: 1.1 },
        duration: 4000 + rng.frac() * 3000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 2000,
      });
    }

    // Additional dark overlay for ominous atmosphere
    const darkOverlay = this.scene.add.graphics().setDepth(0.9);
    darkOverlay.fillStyle(0x1a0a2a, 0.15);
    darkOverlay.fillRect(0, 0, GAME_WIDTH, MAP_AREA_HEIGHT);
  }

  _drawBridge(streamPoints) {
    // Find intersection of paths with water
    const paths = [this.stageData.pathA, this.stageData.pathB];
    for (const wp of paths) {
      if (!wp) continue;
      for (let i = 0; i < wp.length - 1; i++) {
        const px = (wp[i].x + wp[i + 1].x) / 2;
        const py = (wp[i].y + wp[i + 1].y) / 2;
        for (let j = 0; j < streamPoints.length - 1; j++) {
          const sx = (streamPoints[j].x + streamPoints[j + 1].x) / 2;
          const sy = (streamPoints[j].y + streamPoints[j + 1].y) / 2;
          const dist = Math.sqrt((px - sx) * (px - sx) + (py - sy) * (py - sy));
          if (dist < 40) {
            // Draw a simple stone bridge
            const bridgeG = this.scene.add.graphics().setDepth(2.5);
            const bx = (px + sx) / 2;
            const by = (py + sy) / 2;
            const pathAngle = Math.atan2(wp[i + 1].y - wp[i].y, wp[i + 1].x - wp[i].x);

            // Stone bridge planks
            bridgeG.fillStyle(0x998877, 0.7);
            const cos = Math.cos(pathAngle);
            const sin = Math.sin(pathAngle);
            for (let p = -2; p <= 2; p++) {
              const plankX = bx + cos * p * 6;
              const plankY = by + sin * p * 6;
              const perpX = -sin * 14;
              const perpY = cos * 14;
              bridgeG.fillStyle(0x887766, 0.6);
              bridgeG.fillRect(plankX - perpX - 2, plankY - perpY - 1.5, Math.abs(perpX * 2) + 4, 3);
            }
            // Bridge rails
            bridgeG.fillStyle(0x665544, 0.5);
            const railOff = 14;
            bridgeG.fillCircle(bx - sin * railOff, by + cos * railOff, 3);
            bridgeG.fillCircle(bx + sin * railOff, by - cos * railOff, 3);
            return; // Only draw one bridge
          }
        }
      }
    }
  }

  // ── Layer 3: Decorations — theme-aware ──
  drawDecorations() {
    const rngDeco = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_deco']);
    const shadowG = this.scene.add.graphics().setDepth(0.7);

    if (this.theme === 'forest') {
      this._drawForestDecorations(rngDeco, shadowG);
    } else if (this.theme === 'city') {
      this._drawCityDecorations(rngDeco, shadowG);
    } else if (this.theme === 'dark') {
      this._drawDarkDecorations(rngDeco, shadowG);
    }

    // --- Grass patches at different heights (all themes) ---
    const rngGrass = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_grasspatches']);
    const tc = this._getThemeColors();
    for (let i = 0; i < 30; i++) {
      const gx = rngGrass.between(30, GAME_WIDTH - 30);
      const gy = rngGrass.between(30, MAP_AREA_HEIGHT - 30);
      if (this._isNearPath(gx, gy, 22)) continue;

      let c1, c2;
      if (this.theme === 'city') {
        c1 = { r: 0x24, g: 0x60, b: 0x20 };
        c2 = { r: 0x3a, g: 0x8a, b: 0x3a };
      } else if (this.theme === 'dark') {
        c1 = { r: 0x14, g: 0x2a, b: 0x18 };
        c2 = { r: 0x2a, g: 0x4a, b: 0x3a };
      } else {
        c1 = { r: 0x2e, g: 0x7a, b: 0x28 };
        c2 = { r: 0x5a, g: 0xba, b: 0x44 };
      }

      const shade = Phaser.Display.Color.Interpolate.ColorWithColor(
        c1, c2, 100, rngGrass.between(0, 100),
      );
      const color = Phaser.Display.Color.GetColor(shade.r, shade.g, shade.b);
      this.scene.add.ellipse(gx, gy,
        rngGrass.between(12, 30), rngGrass.between(6, 14),
        color, 0.12 + rngGrass.frac() * 0.1,
      ).setDepth(0.6);
    }
  }

  _drawForestDecorations(rng, shadowG) {
    // ── Large tree canopies (frame 130) ──
    const bigTrees = this._generateTreePositions(rng, 32);

    // Draw shadows
    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > 980 || pos.y < 50 || pos.y > 600;
      const shadowSize = isEdge ? 45 + rng.frac() * 15 : 35 + rng.frac() * 12;
      shadowG.fillStyle(0x0a1a08, 0.12 + rng.frac() * 0.06);
      shadowG.fillEllipse(pos.x + 6, pos.y + 10, shadowSize * 1.3, shadowSize * 0.8);
    });

    // Mushrooms / small bushes near tree bases
    const detailG = this.scene.add.graphics().setDepth(2.8);
    bigTrees.forEach((pos) => {
      if (rng.frac() > 0.45) return;
      const mx = pos.x + rng.between(-18, 18);
      const my = pos.y + rng.between(10, 25);
      if (rng.frac() > 0.5) {
        // Mushroom
        detailG.fillStyle(0xddccaa, 0.4);
        detailG.fillRect(mx - 1, my - 4, 2, 4);
        detailG.fillStyle(0xcc4444, 0.35);
        detailG.fillEllipse(mx, my - 5, 6, 4);
        detailG.fillStyle(0xffffff, 0.25);
        detailG.fillCircle(mx - 1, my - 5.5, 0.7);
        detailG.fillCircle(mx + 1.5, my - 4.5, 0.5);
      } else {
        // Small bush
        detailG.fillStyle(0x2a7722, 0.25);
        detailG.fillEllipse(mx, my, 8 + rng.frac() * 6, 5 + rng.frac() * 3);
        detailG.fillStyle(0x338833, 0.2);
        detailG.fillEllipse(mx + 2, my - 1, 6, 4);
      }
    });

    // Large tree canopies
    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > 980 || pos.y < 50 || pos.y > 600;
      const size = isEdge ? 110 + rng.frac() * 30 : 90 + rng.frac() * 20;
      const img = this.scene.add.image(pos.x, pos.y, 'tileset', 130)
        .setDisplaySize(size, size).setDepth(isEdge ? 3 : 32)
        .setAlpha(0.92);

      this.scene.tweens.add({
        targets: img,
        angle: { from: -1, to: 1 },
        duration: 3500 + rng.frac() * 2000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 1500,
      });
    });

    // Small trees (frame 131)
    const smallTrees = this._generateSmallTreePositions(rng, 10);
    smallTrees.forEach((pos) => {
      shadowG.fillStyle(0x0a1a08, 0.08 + rng.frac() * 0.04);
      shadowG.fillEllipse(pos.x + 4, pos.y + 7, 25, 15);
    });
    smallTrees.forEach((pos) => {
      const size = 50 + rng.frac() * 20;
      this.scene.add.image(pos.x, pos.y, 'tileset', 131)
        .setDisplaySize(size, size).setDepth(31).setAlpha(0.85);
    });

    // Leaf accents (frame 132)
    const leaves = this._generateLeafPositions(rng, 8);
    leaves.forEach((pos) => {
      this.scene.add.image(pos.x, pos.y, 'tileset', 132)
        .setDisplaySize(40, 40).setDepth(31).setAlpha(0.7);
    });

    // Rocks (frames 135, 136)
    const rocks = this._generateRockPositions(rng, 8);
    rocks.forEach((pos) => {
      shadowG.fillStyle(0x0a0a0a, 0.08);
      shadowG.fillEllipse(pos.x + 3, pos.y + 4, pos.s * 0.8, pos.s * 0.4);
    });
    rocks.forEach((pos) => {
      this.scene.add.image(pos.x, pos.y, 'tileset', pos.f)
        .setDisplaySize(pos.s, pos.s).setAlpha(0.65).setDepth(2);
    });
  }

  _drawCityDecorations(rng, shadowG) {
    // Fewer trees, more rocks for city theme
    const bigTrees = this._generateTreePositions(rng, 14);

    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > 980 || pos.y < 50 || pos.y > 600;
      const shadowSize = isEdge ? 40 + rng.frac() * 12 : 30 + rng.frac() * 10;
      shadowG.fillStyle(0x0a1a10, 0.10 + rng.frac() * 0.05);
      shadowG.fillEllipse(pos.x + 6, pos.y + 10, shadowSize * 1.3, shadowSize * 0.8);
    });

    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > 980 || pos.y < 50 || pos.y > 600;
      const size = isEdge ? 100 + rng.frac() * 25 : 80 + rng.frac() * 18;
      const img = this.scene.add.image(pos.x, pos.y, 'tileset', 130)
        .setDisplaySize(size, size).setDepth(isEdge ? 3 : 32)
        .setAlpha(0.75).setTint(0xaabbaa);

      this.scene.tweens.add({
        targets: img,
        angle: { from: -0.8, to: 0.8 },
        duration: 4000 + rng.frac() * 2000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 1500,
      });
    });

    // More rocks for city
    const rocks = this._generateRockPositions(rng, 14);
    rocks.forEach((pos) => {
      shadowG.fillStyle(0x0a0a0a, 0.10);
      shadowG.fillEllipse(pos.x + 3, pos.y + 4, pos.s * 0.9, pos.s * 0.45);
    });
    rocks.forEach((pos) => {
      this.scene.add.image(pos.x, pos.y, 'tileset', pos.f)
        .setDisplaySize(pos.s + 4, pos.s + 4).setAlpha(0.7).setDepth(2)
        .setTint(0xaaaacc);
    });
  }

  _drawDarkDecorations(rng, shadowG) {
    // Dead/dark trees
    const bigTrees = this._generateTreePositions(rng, 24);

    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > 980 || pos.y < 50 || pos.y > 600;
      const shadowSize = isEdge ? 50 + rng.frac() * 15 : 38 + rng.frac() * 12;
      shadowG.fillStyle(0x0a0a18, 0.15 + rng.frac() * 0.08);
      shadowG.fillEllipse(pos.x + 6, pos.y + 10, shadowSize * 1.3, shadowSize * 0.8);
    });

    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > 980 || pos.y < 50 || pos.y > 600;
      const size = isEdge ? 110 + rng.frac() * 30 : 90 + rng.frac() * 20;
      const img = this.scene.add.image(pos.x, pos.y, 'tileset', 130)
        .setDisplaySize(size, size).setDepth(isEdge ? 3 : 32)
        .setAlpha(0.85).setTint(0x445566);

      this.scene.tweens.add({
        targets: img,
        angle: { from: -1.2, to: 1.2 },
        duration: 3000 + rng.frac() * 2500,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 1500,
      });
    });

    // Dark rocks
    const rocks = this._generateRockPositions(rng, 10);
    rocks.forEach((pos) => {
      shadowG.fillStyle(0x0a0a18, 0.12);
      shadowG.fillEllipse(pos.x + 3, pos.y + 4, pos.s * 0.8, pos.s * 0.4);
    });
    rocks.forEach((pos) => {
      this.scene.add.image(pos.x, pos.y, 'tileset', pos.f)
        .setDisplaySize(pos.s, pos.s).setAlpha(0.6).setDepth(2)
        .setTint(0x667788);
    });
  }

  // ── Procedural position generators (seeded) ──
  _generateTreePositions(rng, count) {
    const positions = [];
    // Always place edge trees
    const edgePositions = [
      // Top edge
      ...Array.from({ length: Math.min(count, 6) }, (_, i) => ({
        x: rng.between(30 + i * 150, 80 + i * 150),
        y: rng.between(10, 35),
      })),
      // Bottom edge
      ...Array.from({ length: Math.min(Math.floor(count * 0.4), 4) }, (_, i) => ({
        x: rng.between(40 + i * 200, 120 + i * 200),
        y: rng.between(605, 630),
      })),
      // Left edge
      { x: rng.between(15, 30), y: rng.between(80, 250) },
      { x: rng.between(15, 30), y: rng.between(350, 520) },
      // Right edge
      { x: rng.between(995, 1015), y: rng.between(100, 300) },
      { x: rng.between(995, 1015), y: rng.between(400, 550) },
    ];
    positions.push(...edgePositions);

    // Inner scattered trees
    const remaining = count - positions.length;
    for (let i = 0; i < Math.max(0, remaining); i++) {
      const x = rng.between(60, GAME_WIDTH - 60);
      const y = rng.between(60, MAP_AREA_HEIGHT - 60);
      if (!this._isNearPath(x, y, 50)) {
        positions.push({ x, y });
      }
    }
    return positions;
  }

  _generateSmallTreePositions(rng, count) {
    const positions = [];
    for (let i = 0; i < count; i++) {
      const x = rng.between(30, GAME_WIDTH - 30);
      const y = rng.between(30, MAP_AREA_HEIGHT - 30);
      if (!this._isNearPath(x, y, 40)) {
        positions.push({ x, y });
      }
    }
    return positions;
  }

  _generateLeafPositions(rng, count) {
    const positions = [];
    for (let i = 0; i < count; i++) {
      positions.push({
        x: rng.between(40, GAME_WIDTH - 40),
        y: rng.between(20, MAP_AREA_HEIGHT - 20),
      });
    }
    return positions;
  }

  _generateRockPositions(rng, count) {
    const positions = [];
    for (let i = 0; i < count; i++) {
      const x = rng.between(60, GAME_WIDTH - 60);
      const y = rng.between(60, MAP_AREA_HEIGHT - 60);
      if (!this._isNearPath(x, y, 30)) {
        positions.push({
          x, y,
          f: rng.frac() > 0.5 ? 135 : 136,
          s: rng.between(24, 38),
        });
      }
    }
    return positions;
  }

  // ── Layer 4: Edge vignette + atmospheric effects ──
  drawEdgeVignette() {
    const g = this.scene.add.graphics().setDepth(35);

    if (this.theme === 'forest') {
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
    } else if (this.theme === 'city') {
      // Stone/gray hills
      g.fillStyle(0x3a3a44, 0.4);
      g.fillEllipse(100, -25, 300, 80);
      g.fillEllipse(400, -20, 250, 70);
      g.fillEllipse(700, -30, 350, 90);
      g.fillEllipse(950, -15, 200, 60);

      g.fillStyle(0x333344, 0.35);
      g.fillEllipse(150, MAP_AREA_HEIGHT + 20, 280, 70);
      g.fillEllipse(500, MAP_AREA_HEIGHT + 25, 320, 80);
      g.fillEllipse(850, MAP_AREA_HEIGHT + 15, 250, 60);
    } else if (this.theme === 'dark') {
      // Dark purple hills
      g.fillStyle(0x1a0a2a, 0.6);
      g.fillEllipse(100, -25, 300, 80);
      g.fillEllipse(400, -20, 250, 70);
      g.fillEllipse(700, -30, 350, 90);
      g.fillEllipse(950, -15, 200, 60);

      g.fillStyle(0x150a25, 0.5);
      g.fillEllipse(150, MAP_AREA_HEIGHT + 20, 280, 70);
      g.fillEllipse(500, MAP_AREA_HEIGHT + 25, 320, 80);
      g.fillEllipse(850, MAP_AREA_HEIGHT + 15, 250, 60);
    }

    // --- Corner vignette ---
    const vg = this.scene.add.graphics().setDepth(34);
    const cornerSize = this.theme === 'dark' ? 280 : 200;
    const cornerAlpha = this.theme === 'dark' ? 0.15 : 0.08;
    vg.fillStyle(0x000000, cornerAlpha);
    vg.fillEllipse(0, 0, cornerSize, cornerSize);
    vg.fillEllipse(GAME_WIDTH, 0, cornerSize, cornerSize);
    vg.fillEllipse(0, MAP_AREA_HEIGHT, cornerSize, cornerSize);
    vg.fillEllipse(GAME_WIDTH, MAP_AREA_HEIGHT, cornerSize, cornerSize);

    // --- Darker vignette for dark theme ---
    if (this.theme === 'dark') {
      const darkVig = this.scene.add.graphics().setDepth(34.5);
      // Side darkening
      darkVig.fillStyle(0x0a0a1a, 0.12);
      darkVig.fillRect(0, 0, 60, MAP_AREA_HEIGHT);
      darkVig.fillRect(GAME_WIDTH - 60, 0, 60, MAP_AREA_HEIGHT);
      darkVig.fillRect(0, 0, GAME_WIDTH, 40);
      darkVig.fillRect(0, MAP_AREA_HEIGHT - 40, GAME_WIDTH, 40);
    }

    // --- Atmospheric: floating particles ---
    const rngPart = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_particles']);
    const particleColor = this.theme === 'dark' ? 0xaa66ff : 0xffffff;
    const particleCount = this.theme === 'dark' ? 35 : 25;
    for (let i = 0; i < particleCount; i++) {
      const px = rngPart.between(20, GAME_WIDTH - 20);
      const py = rngPart.between(20, MAP_AREA_HEIGHT - 20);
      const size = 1 + rngPart.frac() * 1.5;
      const baseAlpha = this.theme === 'dark' ? 0.12 : 0.08;
      const particle = this.scene.add.circle(px, py, size, particleColor, baseAlpha + rngPart.frac() * 0.1)
        .setDepth(36);

      this.scene.tweens.add({
        targets: particle,
        alpha: { from: 0.04, to: this.theme === 'dark' ? 0.25 : 0.18 },
        x: px + rngPart.between(-30, 30),
        y: py + rngPart.between(-20, 20),
        duration: 5000 + rngPart.frac() * 5000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rngPart.frac() * 3000,
      });
    }

    // --- Light rays (forest and city only) ---
    if (this.theme !== 'dark') {
      const rayG = this.scene.add.graphics().setDepth(33);
      const rayCount = 5;
      const rayColor = this.theme === 'city' ? 0xddddaa : 0xffee88;
      for (let i = 0; i < rayCount; i++) {
        const startX = GAME_WIDTH - 50 + i * 10;
        const startY = -20 + i * 15;
        const rayAlpha = 0.018 + Math.random() * 0.015;
        const rayWidth = 25 + Math.random() * 35;
        const rayLen = 300 + Math.random() * 250;

        rayG.fillStyle(rayColor, rayAlpha);

        const angle = (Math.PI / 4) + (Math.random() - 0.5) * 0.15;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const hw = rayWidth / 2;

        const x1 = startX - sin * hw;
        const y1 = startY + cos * hw;
        const x2 = startX + sin * hw;
        const y2 = startY - cos * hw;
        const x3 = startX - cos * rayLen + sin * hw;
        const y3 = startY - sin * rayLen - cos * hw;
        const x4 = startX - cos * rayLen - sin * hw;
        const y4 = startY - sin * rayLen + cos * hw;

        rayG.beginPath();
        rayG.moveTo(x1, y1);
        rayG.lineTo(x2, y2);
        rayG.lineTo(x3, y3);
        rayG.lineTo(x4, y4);
        rayG.closePath();
        rayG.fillPath();
      }
    }
  }

  // ── Layer 5: Base castle ──
  drawBase() {
    const base = this.stageData.base;

    // Castle glow
    const glowColor = this.theme === 'dark' ? 0xaa66ff : 0xffd740;
    const glow = this.scene.add.circle(base.x, base.y, 50, glowColor, 0.08).setDepth(4);
    this.scene.tweens.add({
      targets: glow,
      alpha: { from: 0.04, to: 0.12 },
      duration: 2000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });

    this.scene.add.image(base.x, base.y, 'base_castle')
      .setDisplaySize(76, 76).setDepth(5);

    const labelColor = this.theme === 'dark' ? '#aa77ff' : '#ffd740';
    this.scene.add.text(base.x, base.y + 34, this.stageData.chapter || '폭스파이어', {
      fontSize: '9px', color: labelColor, fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(6);
  }
}
