import { GAME_WIDTH, MAP_AREA_HEIGHT } from '../config.js';

export class MapRenderer {
  constructor(scene, stageData) {
    this.scene = scene;
    this.stageData = stageData;
    this.theme = stageData.theme || 'forest';
    this.terrain = stageData.terrain || 'grass';
    this.decoSeed = stageData.decoSeed || 'default_deco';
  }

  render() {
    this.drawGrassBackground();
    this.drawPaths();
    // Theme-specific features (water only for grass/swamp terrains)
    if (this.terrain === 'grass' && this.theme === 'forest') {
      this.drawWaterFeature();
    }
    if (this.theme === 'city') {
      this.drawCityFeatures();
    } else if (this.theme === 'dark') {
      this.drawDarkFeatures();
    } else if (this.theme === 'swamp') {
      this.drawSwampFeatures();
    } else if (this.theme === 'neverseen') {
      this.drawNeverseenFeatures();
    }
    this.drawDecorations();
    this.drawEdgeVignette();
    this.drawBase();

    // Dark/neverseen theme: final dark overlay on top of everything except UI
    if (this.theme === 'dark') {
      this._drawDarkOverlay();
    } else if (this.theme === 'neverseen') {
      this._drawNeverseenOverlay();
    }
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
    // Terrain-specific path color overrides
    const terrainPathColors = this._getTerrainPathColors();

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
        ...terrainPathColors,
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
        ...terrainPathColors,
      };
    }
    if (this.theme === 'swamp') {
      return {
        grassPatch: 0x3a5a2a,
        grassPatchAlphaBase: 0.14,
        lightPatch: 0x4a6a3a,
        lightPatchAlpha: 0.06,
        tuftShade1: 0x2a4a1e,
        tuftShade2: 0x1e3a16,
        flowerColors: [0x88aa44, 0xaacc55, 0x667722, 0x99bb33, 0x556611, 0xbbdd66],
        edgeDark: 0x0a1a08,
        pathEdge: 0x4a3a20,
        pathFill: 0x6a5a30,
        pathHighlight: 0x7a6a40,
        pathCenter: 0x8a7a50,
        pathPebble1: 0x6a5a3a,
        pathPebble2: 0x5a4a2a,
        pathRock1: 0x665544,
        pathRock2: 0x554433,
        pathEdgeGrass1: 0x2a4a1e,
        pathEdgeGrass2: 0x1e3a16,
        pathArrow: 0x3a2a18,
        ...terrainPathColors,
      };
    } else if (this.theme === 'neverseen') {
      return {
        grassPatch: 0x1a1020,
        grassPatchAlphaBase: 0.18,
        lightPatch: 0x2a1a30,
        lightPatchAlpha: 0.06,
        tuftShade1: 0x1a1020,
        tuftShade2: 0x120a18,
        flowerColors: [0xff4444, 0xcc2222, 0xaa1111, 0xff6666, 0x991111, 0xdd3333],
        edgeDark: 0x0a0510,
        pathEdge: 0x8a2a2a,
        pathFill: 0x4a4a55,
        pathHighlight: 0x5a5a65,
        pathCenter: 0x6a6a75,
        pathPebble1: 0x4a3a3a,
        pathPebble2: 0x3a2a2a,
        pathRock1: 0x443344,
        pathRock2: 0x332233,
        pathEdgeGrass1: 0x1a1020,
        pathEdgeGrass2: 0x120a18,
        pathArrow: 0x2a1018,
        ...terrainPathColors,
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
      ...terrainPathColors,
    };
  }

  // ── Terrain-specific path color overrides ──
  _getTerrainPathColors() {
    switch (this.terrain) {
      case 'stone':
        return {
          pathEdge: 0x888888,
          pathFill: 0xaaaaaa,
          pathHighlight: 0xbbbbbb,
          pathCenter: 0xcccccc,
          pathPebble1: 0x999999,
          pathPebble2: 0x888888,
          pathRock1: 0x999999,
          pathRock2: 0x888888,
        };
      case 'desert':
        return {
          pathEdge: 0xaa8855,
          pathFill: 0xccaa66,
          pathHighlight: 0xddbb77,
          pathCenter: 0xeecc88,
          pathPebble1: 0xbb9966,
          pathPebble2: 0xaa8855,
        };
      case 'swamp':
        return {
          pathEdge: 0x4a3a20,
          pathFill: 0x6a5a30,
          pathHighlight: 0x7a6a40,
          pathCenter: 0x8a7a50,
        };
      case 'gravel':
        return {
          pathEdge: 0x333333,
          pathFill: 0x555555,
          pathHighlight: 0x666666,
          pathCenter: 0x777777,
          pathPebble1: 0x444444,
          pathPebble2: 0x3a3a3a,
          pathRock1: 0x555555,
          pathRock2: 0x444444,
        };
      case 'lava':
        return {
          pathEdge: 0x882222,
          pathFill: 0x444444,
          pathHighlight: 0x555555,
          pathCenter: 0x666666,
          pathPebble1: 0x3a2a2a,
          pathPebble2: 0x2a1a1a,
          pathRock1: 0x443333,
          pathRock2: 0x332222,
        };
      default: // grass
        return {};
    }
  }

  // ── Layer 0: Full grass tile background with rich variation ──
  drawGrassBackground() {
    const tc = this._getThemeColors();
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const cols = Math.ceil(mapW / 64);
    const rows = Math.ceil(MAP_AREA_HEIGHT / 64);
    const grassFrames = [24]; // frame 24 = pure green grass tile

    // Determine tile tint based on terrain
    const terrainTint = this._getTerrainTileTint();

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const frame = grassFrames[Math.floor(Math.random() * grassFrames.length)];
        const img = this.scene.add.image(c * 64 + 32, r * 64 + 32, 'tileset', frame)
          .setDisplaySize(64, 64).setDepth(0);

        if (terrainTint !== null) {
          img.setTint(terrainTint);
        }
      }
    }

    // --- Darker terrain patches for variation ---
    const rng = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_grass']);
    for (let i = 0; i < 50; i++) {
      const px = rng.between(0, mapW);
      const py = rng.between(0, MAP_AREA_HEIGHT);
      const radius = rng.between(30, 120);
      this.scene.add.circle(px, py, radius, tc.grassPatch, tc.grassPatchAlphaBase + rng.frac() * 0.10)
        .setDepth(0);
    }

    // --- Lighter patches ---
    for (let i = 0; i < 25; i++) {
      const px = rng.between(40, mapW - 40);
      const py = rng.between(40, MAP_AREA_HEIGHT - 40);
      this.scene.add.ellipse(px, py, rng.between(40, 100), rng.between(25, 60), tc.lightPatch, tc.lightPatchAlpha + rng.frac() * 0.04)
        .setDepth(0);
    }

    // --- Dappled sunlight (grass terrain only) ---
    if (this.terrain === 'grass') {
      this._drawDappledSunlight(rng);
    }

    // --- Terrain-specific background features ---
    this._drawTerrainFeatures(rng, mapW);

    // --- Small grass tufts/blades (skip for stone, gravel, lava) ---
    const skipTufts = this.terrain === 'stone' || this.terrain === 'gravel' || this.terrain === 'lava';
    const gTufts = this.scene.add.graphics().setDepth(0.5);
    if (!skipTufts) {
      for (let i = 0; i < 350; i++) {
        const gx = rng.between(0, mapW);
        const gy = rng.between(0, MAP_AREA_HEIGHT);
        if (this._isNearPath(gx, gy, 20)) continue;
        const shade = rng.frac() > 0.5 ? tc.tuftShade1 : tc.tuftShade2;
        const alpha = 0.18 + rng.frac() * 0.25;
        gTufts.fillStyle(shade, alpha);
        const h = rng.between(3, 10);
        const w = 1 + rng.frac() * 1.5;
        gTufts.fillRect(gx - w / 2, gy - h, w, h);
        if (rng.frac() > 0.35) {
          gTufts.fillRect(gx + 1, gy - h + 1, w, h - 1);
        }
        if (rng.frac() > 0.6) {
          gTufts.fillRect(gx - 2, gy - h + 2, w * 0.8, h - 2);
        }
      }
    }

    // --- Small flowers/details (skip for stone, gravel, lava, desert) ---
    const skipFlowers = this.terrain === 'stone' || this.terrain === 'gravel' || this.terrain === 'lava' || this.terrain === 'desert';
    const flowerColors = tc.flowerColors;
    if (!skipFlowers) {
      for (let i = 0; i < 120; i++) {
        const fx = rng.between(20, mapW - 20);
        const fy = rng.between(20, MAP_AREA_HEIGHT - 20);
        if (this._isNearPath(fx, fy, 25)) continue;
        const color = flowerColors[rng.between(0, flowerColors.length - 1)];
        const size = 1.5 + rng.frac() * 2.5;
        this.scene.add.circle(fx, fy, size, color, 0.4 + rng.frac() * 0.35)
          .setDepth(0.6);
        gTufts.fillStyle(this.theme === 'dark' ? 0x224422 : 0x338833, 0.3);
        gTufts.fillRect(fx - 0.5, fy, 1, 3 + rng.frac() * 2);

        const clusterCount = rng.between(0, 2);
        for (let c = 0; c < clusterCount; c++) {
          const cx = fx + rng.between(-8, 8);
          const cy = fy + rng.between(-6, 6);
          if (this._isNearPath(cx, cy, 20)) continue;
          const cColor = flowerColors[rng.between(0, flowerColors.length - 1)];
          const cSize = 1.2 + rng.frac() * 2;
        this.scene.add.circle(cx, cy, cSize, cColor, 0.35 + rng.frac() * 0.3)
          .setDepth(0.6);
        gTufts.fillRect(cx - 0.5, cy, 1, 2 + rng.frac() * 2);
      }
    }
    } // end if (!skipFlowers)

    // --- Gradient darkening toward edges ---
    const edgeG = this.scene.add.graphics().setDepth(0.8);
    // Top gradient
    for (let i = 0; i < 6; i++) {
      const a = 0.06 * (6 - i) / 6;
      edgeG.fillStyle(tc.edgeDark, a);
      edgeG.fillRect(0, i * 18, mapW, 18);
    }
    // Bottom gradient
    for (let i = 0; i < 6; i++) {
      const a = 0.06 * (6 - i) / 6;
      edgeG.fillStyle(tc.edgeDark, a);
      edgeG.fillRect(0, MAP_AREA_HEIGHT - (i + 1) * 18, mapW, 18);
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
      edgeG.fillRect(mapW - (i + 1) * 16, 0, 16, MAP_AREA_HEIGHT);
    }
  }

  // ── Dappled sunlight spots (forest only) ──
  _drawDappledSunlight(rng) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    for (let i = 0; i < 40; i++) {
      const sx = rng.between(30, mapW - 30);
      const sy = rng.between(30, MAP_AREA_HEIGHT - 30);
      const radius = rng.between(4, 12);
      const spot = this.scene.add.circle(sx, sy, radius, 0xffee88, 0.04 + rng.frac() * 0.06)
        .setDepth(0.7);
      this.scene.tweens.add({
        targets: spot,
        alpha: { from: 0.02, to: 0.10 },
        scaleX: { from: 0.8, to: 1.2 },
        scaleY: { from: 0.8, to: 1.1 },
        duration: 3000 + rng.frac() * 4000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 3000,
      });
    }
  }

  // ── Terrain tile tint helper ──
  _getTerrainTileTint() {
    switch (this.terrain) {
      case 'grass': return this.theme === 'forest' ? null : (this.theme === 'city' ? 0xbbccbb : null);
      case 'stone': return 0x999999;
      case 'desert': return 0xddbb88;
      case 'swamp': return 0x556644;
      case 'gravel': return 0x555555;
      case 'lava': return 0x332222;
      default:
        // Fallback to old theme-based tinting
        if (this.theme === 'city') return 0xbbccbb;
        if (this.theme === 'dark') return 0x556677;
        if (this.theme === 'swamp') return 0x6a8a5a;
        if (this.theme === 'neverseen') return 0x2a1a2a;
        return null;
    }
  }

  // ── Terrain-specific background decorations ──
  _drawTerrainFeatures(rng, mapW) {
    switch (this.terrain) {
      case 'stone': this._drawStoneTerrainFeatures(rng, mapW); break;
      case 'desert': this._drawDesertTerrainFeatures(rng, mapW); break;
      case 'gravel': this._drawGravelTerrainFeatures(rng, mapW); break;
      case 'lava': this._drawLavaTerrainFeatures(rng, mapW); break;
      default: break; // grass and swamp handled elsewhere
    }
  }

  // ── Stone terrain: cobblestone patches, cracked floor, rocks ──
  _drawStoneTerrainFeatures(rng, mapW) {
    const g = this.scene.add.graphics().setDepth(0.4);

    // Cobblestone patches (clusters of small gray circles)
    for (let i = 0; i < 40; i++) {
      const cx = rng.between(30, mapW - 30);
      const cy = rng.between(30, MAP_AREA_HEIGHT - 30);
      for (let s = 0; s < rng.between(6, 14); s++) {
        const sx = cx + rng.between(-18, 18);
        const sy = cy + rng.between(-14, 14);
        const stoneSize = 2 + rng.frac() * 4;
        const shade = rng.frac() > 0.5 ? 0x8a8a8a : 0x7a7a7a;
        g.fillStyle(shade, 0.18 + rng.frac() * 0.12);
        g.fillCircle(sx, sy, stoneSize);
        // Highlight on top
        g.fillStyle(0xaaaaaa, 0.08);
        g.fillCircle(sx - 0.5, sy - 0.5, stoneSize * 0.4);
      }
    }

    // Cracked stone floor lines
    g.lineStyle(0.8, 0x666666, 0.15);
    for (let i = 0; i < 30; i++) {
      const sx = rng.between(20, mapW - 20);
      const sy = rng.between(20, MAP_AREA_HEIGHT - 20);
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + rng.between(-30, 30), sy + rng.between(-20, 20));
      g.lineTo(sx + rng.between(-40, 40), sy + rng.between(-30, 30));
      g.strokePath();
    }

    // More rocks (no flowers)
    for (let i = 0; i < 25; i++) {
      const rx = rng.between(40, mapW - 40);
      const ry = rng.between(40, MAP_AREA_HEIGHT - 40);
      if (this._isNearPath(rx, ry, 20)) continue;
      const rockSize = 3 + rng.frac() * 5;
      g.fillStyle(rng.frac() > 0.5 ? 0x777777 : 0x888888, 0.3 + rng.frac() * 0.2);
      g.fillCircle(rx, ry, rockSize);
      g.fillStyle(0x999999, 0.15);
      g.fillCircle(rx - 1, ry - 1, rockSize * 0.5);
    }
  }

  // ── Desert terrain: sand dunes, cacti, desert rocks, heat shimmer ──
  _drawDesertTerrainFeatures(rng, mapW) {
    const g = this.scene.add.graphics().setDepth(0.4);

    // Sand dunes (large tan ellipses)
    for (let i = 0; i < 15; i++) {
      const dx = rng.between(40, mapW - 40);
      const dy = rng.between(40, MAP_AREA_HEIGHT - 40);
      const duneW = rng.between(80, 200);
      const duneH = rng.between(30, 60);
      g.fillStyle(0xccaa77, 0.12 + rng.frac() * 0.08);
      this.scene.add.ellipse(dx, dy, duneW, duneH, 0xccaa77, 0.10 + rng.frac() * 0.06)
        .setDepth(0.3);
    }

    // Cacti (tall green rectangles with arms)
    for (let i = 0; i < 10; i++) {
      const cx = rng.between(60, mapW - 60);
      const cy = rng.between(100, MAP_AREA_HEIGHT - 60);
      if (this._isNearPath(cx, cy, 40)) continue;

      const cactusH = rng.between(18, 35);
      // Shadow
      g.fillStyle(0x000000, 0.08);
      g.fillEllipse(cx + 3, cy + 3, 12, 5);
      // Main stem
      g.fillStyle(0x3a8a2a, 0.55);
      g.fillRect(cx - 3, cy - cactusH, 6, cactusH);
      // Left arm
      if (rng.frac() > 0.3) {
        const armY = cy - cactusH * 0.6;
        g.fillRect(cx - 10, armY, 7, 4);
        g.fillRect(cx - 10, armY - 8, 4, 8);
      }
      // Right arm
      if (rng.frac() > 0.3) {
        const armY = cy - cactusH * 0.4;
        g.fillRect(cx + 3, armY, 7, 4);
        g.fillRect(cx + 7, armY - 10, 4, 10);
      }
      // Darker lines (texture)
      g.lineStyle(0.5, 0x2a6a1a, 0.3);
      g.beginPath();
      g.moveTo(cx, cy - cactusH + 2);
      g.lineTo(cx, cy - 2);
      g.strokePath();
    }

    // Desert rocks
    for (let i = 0; i < 15; i++) {
      const rx = rng.between(40, mapW - 40);
      const ry = rng.between(40, MAP_AREA_HEIGHT - 40);
      if (this._isNearPath(rx, ry, 25)) continue;
      const rockW = rng.between(8, 20);
      const rockH = rng.between(5, 12);
      g.fillStyle(0x998866, 0.35 + rng.frac() * 0.15);
      g.fillEllipse(rx, ry, rockW, rockH);
      g.fillStyle(0xbbaa88, 0.15);
      g.fillEllipse(rx - 1, ry - 1, rockW * 0.6, rockH * 0.5);
    }

    // Heat shimmer particles (wavy transparent lines)
    for (let i = 0; i < 20; i++) {
      const sx = rng.between(40, mapW - 40);
      const sy = rng.between(60, MAP_AREA_HEIGHT - 60);
      const shimmer = this.scene.add.ellipse(sx, sy, rng.between(20, 50), 2, 0xffeedd, 0.04)
        .setDepth(0.6);
      this.scene.tweens.add({
        targets: shimmer,
        y: sy - 10 - rng.frac() * 15,
        alpha: { from: 0.02, to: 0.08 },
        scaleX: { from: 0.8, to: 1.4 },
        duration: 2000 + rng.frac() * 3000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 2000,
      });
    }
  }

  // ── Gravel terrain: scattered gravel, dead stumps, ash particles ──
  _drawGravelTerrainFeatures(rng, mapW) {
    const g = this.scene.add.graphics().setDepth(0.4);

    // Scattered gravel rocks (many small circles)
    for (let i = 0; i < 200; i++) {
      const gx = rng.between(10, mapW - 10);
      const gy = rng.between(10, MAP_AREA_HEIGHT - 10);
      const gravelSize = 1 + rng.frac() * 3;
      const shade = rng.frac() > 0.5 ? 0x4a4a4a : 0x5a5a5a;
      g.fillStyle(shade, 0.2 + rng.frac() * 0.15);
      g.fillCircle(gx, gy, gravelSize);
    }

    // Dead stumps instead of trees
    for (let i = 0; i < 12; i++) {
      const sx = rng.between(60, mapW - 60);
      const sy = rng.between(60, MAP_AREA_HEIGHT - 60);
      if (this._isNearPath(sx, sy, 35)) continue;

      const stumpH = rng.between(6, 14);
      const stumpW = rng.between(8, 14);
      // Shadow
      g.fillStyle(0x000000, 0.10);
      g.fillEllipse(sx + 2, sy + 3, stumpW + 4, 5);
      // Stump body
      g.fillStyle(0x4a3a2a, 0.5);
      g.fillRect(sx - stumpW / 2, sy - stumpH, stumpW, stumpH);
      // Top ring
      g.fillStyle(0x5a4a3a, 0.4);
      g.fillEllipse(sx, sy - stumpH, stumpW + 2, 5);
      // Ring lines
      g.lineStyle(0.5, 0x3a2a1a, 0.3);
      g.strokeCircle(sx, sy - stumpH, stumpW * 0.3);
    }

    // Ash particles floating
    for (let i = 0; i < 25; i++) {
      const ax = rng.between(20, mapW - 20);
      const ay = rng.between(20, MAP_AREA_HEIGHT - 20);
      const ash = this.scene.add.circle(ax, ay, 1 + rng.frac() * 1.5, 0x888888, 0.12)
        .setDepth(36);
      this.scene.tweens.add({
        targets: ash,
        y: ay - 20 - rng.frac() * 30,
        x: ax + rng.between(-15, 15),
        alpha: { from: 0.08, to: 0.02 },
        duration: 4000 + rng.frac() * 4000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 3000,
      });
    }
  }

  // ── Lava terrain: lava pools, volcanic rocks, fire embers, red fog ──
  _drawLavaTerrainFeatures(rng, mapW) {
    const g = this.scene.add.graphics().setDepth(0.4);

    // Lava pools (orange-red circles with animated glow)
    for (let i = 0; i < 10; i++) {
      const lx = rng.between(60, mapW - 60);
      const ly = rng.between(60, MAP_AREA_HEIGHT - 60);
      if (this._isNearPath(lx, ly, 40)) continue;
      const poolSize = rng.between(12, 35);

      // Dark outer ring
      this.scene.add.circle(lx, ly, poolSize + 4, 0x1a0a0a, 0.5).setDepth(0.3);
      // Lava pool
      const pool = this.scene.add.circle(lx, ly, poolSize, 0xcc4411, 0.45).setDepth(0.35);
      // Inner bright lava
      this.scene.add.circle(lx, ly, poolSize * 0.5, 0xff6622, 0.35).setDepth(0.36);
      // Animated glow
      this.scene.tweens.add({
        targets: pool,
        alpha: { from: 0.35, to: 0.6 },
        scaleX: { from: 0.95, to: 1.05 },
        scaleY: { from: 0.95, to: 1.05 },
        duration: 1500 + rng.frac() * 1500,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 1000,
      });
    }

    // Volcanic rocks (jagged dark shapes)
    for (let i = 0; i < 20; i++) {
      const rx = rng.between(40, mapW - 40);
      const ry = rng.between(40, MAP_AREA_HEIGHT - 40);
      if (this._isNearPath(rx, ry, 25)) continue;
      const rockSize = rng.between(6, 18);
      // Jagged shape using triangles
      g.fillStyle(0x2a1a1a, 0.5 + rng.frac() * 0.2);
      g.fillTriangle(
        rx, ry - rockSize,
        rx - rockSize * 0.7, ry + rockSize * 0.3,
        rx + rockSize * 0.8, ry + rockSize * 0.4,
      );
      // Second triangle for jagged effect
      if (rng.frac() > 0.4) {
        g.fillStyle(0x3a2222, 0.4);
        g.fillTriangle(
          rx + rockSize * 0.3, ry - rockSize * 0.8,
          rx - rockSize * 0.2, ry + rockSize * 0.2,
          rx + rockSize * 0.9, ry,
        );
      }
    }

    // Lava crack lines on ground
    g.lineStyle(1.5, 0xcc3311, 0.15);
    for (let i = 0; i < 20; i++) {
      const sx = rng.between(40, mapW - 40);
      const sy = rng.between(40, MAP_AREA_HEIGHT - 40);
      g.beginPath();
      g.moveTo(sx, sy);
      let cx = sx, cy = sy;
      for (let s = 0; s < rng.between(3, 7); s++) {
        cx += rng.between(-25, 25);
        cy += rng.between(-15, 15);
        g.lineTo(cx, cy);
      }
      g.strokePath();
    }

    // Fire embers floating
    for (let i = 0; i < 30; i++) {
      const ex = rng.between(20, mapW - 20);
      const ey = rng.between(20, MAP_AREA_HEIGHT - 20);
      const emberColor = rng.frac() > 0.5 ? 0xff4422 : 0xff8833;
      const ember = this.scene.add.circle(ex, ey, 1 + rng.frac() * 1.5, emberColor, 0.15)
        .setDepth(36);
      this.scene.tweens.add({
        targets: ember,
        y: ey - 25 - rng.frac() * 35,
        x: ex + rng.between(-12, 12),
        alpha: { from: 0.1, to: 0.4 },
        scaleX: { from: 1, to: 0.3 },
        scaleY: { from: 1, to: 0.3 },
        duration: 2500 + rng.frac() * 3000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 2000,
      });
    }

    // Red fog near edges
    for (let i = 0; i < 12; i++) {
      const isEdge = rng.frac() > 0.5;
      const fx = isEdge ? (rng.frac() > 0.5 ? rng.between(10, 100) : rng.between(mapW - 100, mapW - 10)) : rng.between(40, mapW - 40);
      const fy = isEdge ? rng.between(20, MAP_AREA_HEIGHT - 20) : (rng.frac() > 0.5 ? rng.between(10, 80) : rng.between(MAP_AREA_HEIGHT - 80, MAP_AREA_HEIGHT - 10));
      const fogSize = rng.between(40, 100);
      const fog = this.scene.add.circle(fx, fy, fogSize, 0x881111, 0.06 + rng.frac() * 0.04)
        .setDepth(0.5);
      this.scene.tweens.add({
        targets: fog,
        alpha: { from: 0.03, to: 0.12 },
        scaleX: { from: 0.8, to: 1.2 },
        scaleY: { from: 0.8, to: 1.15 },
        duration: 3000 + rng.frac() * 3000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 2000,
      });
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

    // --- Path shadow (offset below) for depth ---
    const gs = this.scene.add.graphics().setDepth(0.9);
    gs.lineStyle(40, 0x000000, alpha * 0.18);
    this._strokeSmooth(gs, waypoints, 3, 3);

    const g = this.scene.add.graphics().setDepth(1);

    // Edge (widest)
    g.lineStyle(44, tc.pathEdge, alpha * 0.65);
    this._strokeWaypoints(g, waypoints);

    // Main fill
    g.lineStyle(36, tc.pathFill, alpha);
    this._strokeWaypoints(g, waypoints);

    // Lighter center highlight
    g.lineStyle(22, tc.pathHighlight, alpha * 0.4);
    this._strokeWaypoints(g, waypoints);

    // Very light center line
    g.lineStyle(8, tc.pathCenter, alpha * 0.25);
    this._strokeWaypoints(g, waypoints);

    // --- Pebbles & detail ---
    const rng = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_' + id + '_pebbles']);
    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      for (let s = 0; s < 8; s++) {
        const t = (s + 0.2) / 8;
        const px = a.x + (b.x - a.x) * t + rng.between(-14, 14);
        const py = a.y + (b.y - a.y) * t + rng.between(-14, 14);
        g.fillStyle(rng.frac() > 0.5 ? tc.pathPebble1 : tc.pathPebble2, 0.18 + rng.frac() * 0.12);
        g.fillCircle(px, py, 1 + rng.frac() * 2.5);
      }
    }

    // --- Path edge stones (small dark circles along path borders) ---
    const pathPts = this._getPathPoints(waypoints, 25);
    const rngStones = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_' + id + '_edgestones']);
    for (const pt of pathPts) {
      if (rngStones.frac() > 0.45) continue;
      const side = rngStones.frac() > 0.5 ? 1 : -1;
      const offset = 19 + rngStones.frac() * 5;
      const sx = pt.x + Math.cos(pt.angle + Math.PI / 2) * offset * side;
      const sy = pt.y + Math.sin(pt.angle + Math.PI / 2) * offset * side;
      const stoneColor = rngStones.frac() > 0.5 ? 0x555544 : 0x444433;
      const stoneSize = 1.5 + rngStones.frac() * 3;
      g.fillStyle(stoneColor, 0.35 + rngStones.frac() * 0.2);
      g.fillCircle(sx, sy, stoneSize);
    }

    // --- Small rocks along path edges ---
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
      if (rngEdge.frac() > 0.35) continue;
      const side = rngEdge.frac() > 0.5 ? 1 : -1;
      const offset = 14 + rngEdge.frac() * 8;
      const gx = pt.x + Math.cos(pt.angle + Math.PI / 2) * offset * side;
      const gy = pt.y + Math.sin(pt.angle + Math.PI / 2) * offset * side;
      const shade = rngEdge.frac() > 0.5 ? tc.pathEdgeGrass1 : tc.pathEdgeGrass2;
      gEdge.fillStyle(shade, 0.3 + rngEdge.frac() * 0.25);
      const h = 4 + rngEdge.frac() * 6;
      gEdge.fillRect(gx - 1, gy - h, 2, h);
      gEdge.fillRect(gx + 1.5, gy - h + 1, 1.5, h - 1);
      // Third grass blade for denser edge
      if (rngEdge.frac() > 0.4) {
        gEdge.fillRect(gx - 2.5, gy - h + 2, 1.5, h - 2);
      }
    }

    // --- Grass clumps along path edges (2-3px green rectangles) ---
    const gClumps = this.scene.add.graphics().setDepth(1.05);
    const rngClump = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_' + id + '_clumps']);
    for (const pt of pathPts) {
      if (rngClump.frac() > 0.4) continue;
      const side = rngClump.frac() > 0.5 ? 1 : -1;
      const offset = 18 + rngClump.frac() * 6;
      const cx = pt.x + Math.cos(pt.angle + Math.PI / 2) * offset * side;
      const cy = pt.y + Math.sin(pt.angle + Math.PI / 2) * offset * side;
      gClumps.fillStyle(tc.pathEdgeGrass1, 0.2 + rngClump.frac() * 0.15);
      gClumps.fillRect(cx - 1, cy - 3, 2, 3);
      gClumps.fillRect(cx + 1, cy - 2, 2, 2);
      gClumps.fillRect(cx - 2, cy - 2, 2, 2);
    }

    // --- Path direction arrows ---
    const arrowG = this.scene.add.graphics().setDepth(1.2);
    const arrowPts = this._getPathPoints(waypoints, 70);
    for (let i = 0; i < arrowPts.length; i++) {
      const pt = arrowPts[i];
      // Skip off-screen points
      if (pt.x < 5 || pt.x > (this.stageData.mapWidth || GAME_WIDTH) - 5 || pt.y < 5 || pt.y > MAP_AREA_HEIGHT - 5) continue;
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

    // --- Fallen log decoration ---
    this._drawFallenLog();
  }

  // ── Fallen log near stream (forest) ──
  _drawFallenLog() {
    const rng = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_fallenlog']);
    const lx = rng.between(80, 200);
    const ly = rng.between(380, 440);
    if (this._isNearPath(lx, ly, 35)) return;

    const logG = this.scene.add.graphics().setDepth(2.3);
    const angle = rng.frac() * 0.4 - 0.2;

    // Shadow
    logG.fillStyle(0x000000, 0.12);
    logG.fillEllipse(lx + 3, ly + 5, 50, 10);

    // Log body (brown rectangle)
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    logG.fillStyle(0x6b4226, 0.7);
    // Draw rotated rectangle using fill path
    const hw = 22, hh = 5;
    logG.beginPath();
    logG.moveTo(lx - hw * cos + hh * sin, ly - hw * sin - hh * cos);
    logG.lineTo(lx + hw * cos + hh * sin, ly + hw * sin - hh * cos);
    logG.lineTo(lx + hw * cos - hh * sin, ly + hw * sin + hh * cos);
    logG.lineTo(lx - hw * cos - hh * sin, ly - hw * sin + hh * cos);
    logG.closePath();
    logG.fillPath();

    // Bark texture lines
    logG.lineStyle(1, 0x4a3018, 0.4);
    for (let i = -18; i < 18; i += 4) {
      const bx = lx + i * cos;
      const by = ly + i * sin;
      logG.beginPath();
      logG.moveTo(bx - 3 * sin, by + 3 * cos);
      logG.lineTo(bx + 3 * sin, by - 3 * cos);
      logG.strokePath();
    }

    // Circular end (cut face)
    const endX = lx - hw * cos;
    const endY = ly - hw * sin;
    logG.fillStyle(0x8b6340, 0.6);
    logG.fillCircle(endX, endY, 6);
    logG.fillStyle(0xa07850, 0.4);
    logG.fillCircle(endX, endY, 3);
    // Ring lines
    logG.lineStyle(0.5, 0x6b4226, 0.3);
    logG.strokeCircle(endX, endY, 4);

    // Moss on top
    logG.fillStyle(0x3a7a30, 0.35);
    logG.fillEllipse(lx + 5, ly - 4, 15, 4);
  }

  // ── City theme: enhanced stone ruins, pillars, cobblestone ──
  drawCityFeatures() {
    const rng = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_city']);
    const g = this.scene.add.graphics().setDepth(2);

    this._drawRuins(rng, g);
    this._drawCobblestonePatches(rng, g);
    this._drawBrokenPillars(rng, g);
    this._drawCrackedFloorTiles(rng, g);
    this._drawTorchEffects(rng);
  }

  // ── City: Ruined stone walls ──
  _drawRuins(rng, g) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const ruins = [];
    for (let i = 0; i < 6; i++) {
      const rx = rng.between(60, mapW - 60);
      const ry = rng.between(60, MAP_AREA_HEIGHT - 60);
      if (this._isNearPath(rx, ry, 45)) continue;
      ruins.push({ x: rx, y: ry });

      // Wall shadow
      g.fillStyle(0x000000, 0.12);
      g.fillEllipse(rx + 4, ry + 6, 55, 15);

      // Wall base (thick gray rectangle)
      const wallW = rng.between(35, 60);
      const wallH = rng.between(15, 28);
      g.fillStyle(0x777788, 0.55);
      g.fillRect(rx - wallW / 2, ry - wallH, wallW, wallH);

      // Stone block lines (horizontal)
      g.lineStyle(1, 0x555566, 0.3);
      for (let j = 0; j < wallH; j += rng.between(5, 8)) {
        g.beginPath();
        g.moveTo(rx - wallW / 2, ry - wallH + j);
        g.lineTo(rx + wallW / 2, ry - wallH + j);
        g.strokePath();
      }
      // Vertical mortar lines
      for (let j = 0; j < wallW; j += rng.between(8, 14)) {
        const lineH = rng.between(4, wallH - 2);
        const lineY = ry - wallH + rng.between(0, wallH - lineH);
        g.beginPath();
        g.moveTo(rx - wallW / 2 + j, lineY);
        g.lineTo(rx - wallW / 2 + j, lineY + lineH);
        g.strokePath();
      }

      // Broken top edge (irregular)
      g.fillStyle(0x888899, 0.45);
      for (let j = 0; j < wallW; j += rng.between(3, 7)) {
        const bh = rng.between(2, 8);
        g.fillRect(rx - wallW / 2 + j, ry - wallH - bh, rng.between(3, 6), bh);
      }

      // Top highlight
      g.fillStyle(0x999aaa, 0.25);
      g.fillRect(rx - wallW / 2, ry - wallH, wallW, 2);

      // Cracks
      g.lineStyle(1, 0x444455, 0.3);
      for (let c = 0; c < rng.between(1, 3); c++) {
        const cx = rx + rng.between(-wallW / 3, wallW / 3);
        g.beginPath();
        g.moveTo(cx, ry - wallH + rng.between(2, 6));
        g.lineTo(cx + rng.between(-5, 5), ry - rng.between(2, wallH / 2));
        g.lineTo(cx + rng.between(-8, 8), ry - rng.between(0, 4));
        g.strokePath();
      }

      // Scattered rubble at base
      for (let r = 0; r < rng.between(3, 7); r++) {
        const rbx = rx + rng.between(-wallW / 2 - 5, wallW / 2 + 5);
        const rby = ry + rng.between(2, 12);
        g.fillStyle(0x666677, 0.35 + rng.frac() * 0.15);
        g.fillCircle(rbx, rby, 1.5 + rng.frac() * 3);
      }
    }

    // Stone wall fragments near edges
    const wallFragments = [
      { x: 20, y: rng.between(100, 500), w: rng.between(40, 70) },
      { x: mapW - 20, y: rng.between(100, 500), w: rng.between(40, 70) },
      { x: rng.between(100, 400), y: 20, w: rng.between(50, 80) },
      { x: rng.between(600, 900), y: MAP_AREA_HEIGHT - 20, w: rng.between(50, 80) },
    ];
    for (const wf of wallFragments) {
      const h = rng.between(10, 20);
      g.fillStyle(0x777788, 0.35);
      g.fillRect(wf.x - wf.w / 2, wf.y - h / 2, wf.w, h);
      // Top edge lighter
      g.fillStyle(0x999aaa, 0.25);
      g.fillRect(wf.x - wf.w / 2, wf.y - h / 2, wf.w, 3);
      // Stone lines
      g.lineStyle(0.5, 0x555566, 0.2);
      for (let j = 0; j < wf.w; j += rng.between(8, 14)) {
        g.beginPath();
        g.moveTo(wf.x - wf.w / 2 + j, wf.y - h / 2);
        g.lineTo(wf.x - wf.w / 2 + j, wf.y + h / 2);
        g.strokePath();
      }
    }
  }

  // ── City: Cobblestone patches near path ──
  _drawCobblestonePatches(rng, g) {
    const paths = [this.stageData.pathA, this.stageData.pathB];
    for (const wp of paths) {
      if (!wp) continue;
      const pts = this._getPathPoints(wp, 60);
      for (const pt of pts) {
        if (rng.frac() > 0.35) continue;
        const side = rng.frac() > 0.5 ? 1 : -1;
        const offset = 25 + rng.frac() * 15;
        const cx = pt.x + Math.cos(pt.angle + Math.PI / 2) * offset * side;
        const cy = pt.y + Math.sin(pt.angle + Math.PI / 2) * offset * side;

        // Cluster of small gray circles
        for (let s = 0; s < rng.between(5, 12); s++) {
          const sx = cx + rng.between(-10, 10);
          const sy = cy + rng.between(-8, 8);
          const stoneSize = 1.5 + rng.frac() * 3;
          const shade = rng.frac() > 0.5 ? 0x888899 : 0x7a7a88;
          g.fillStyle(shade, 0.25 + rng.frac() * 0.15);
          g.fillCircle(sx, sy, stoneSize);
          // Highlight on top
          g.fillStyle(0xaaaabb, 0.1);
          g.fillCircle(sx - 0.5, sy - 0.5, stoneSize * 0.5);
        }
      }
    }
  }

  // ── City: Broken pillars ──
  _drawBrokenPillars(rng, g) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    for (let i = 0; i < 5; i++) {
      const px = rng.between(80, mapW - 80);
      const py = rng.between(80, MAP_AREA_HEIGHT - 80);
      if (this._isNearPath(px, py, 40)) continue;

      const pillarH = rng.between(20, 40);
      const pillarW = rng.between(8, 14);

      // Shadow
      g.fillStyle(0x000000, 0.10);
      g.fillEllipse(px + 4, py + 5, pillarW * 2, pillarW * 0.8);

      // Pillar base
      g.fillStyle(0x999aaa, 0.15);
      g.fillRect(px - pillarW / 2 - 3, py - 3, pillarW + 6, 6);

      // Pillar body
      g.fillStyle(0x888899, 0.5);
      g.fillRect(px - pillarW / 2, py - pillarH, pillarW, pillarH);

      // Vertical flutes (pillar detail)
      g.lineStyle(0.5, 0x777788, 0.3);
      for (let f = 0; f < pillarW; f += 3) {
        g.beginPath();
        g.moveTo(px - pillarW / 2 + f, py - pillarH);
        g.lineTo(px - pillarW / 2 + f, py);
        g.strokePath();
      }

      // Broken/darker top
      g.fillStyle(0x666677, 0.4);
      // Irregular top
      for (let j = 0; j < pillarW; j += rng.between(2, 4)) {
        const bh = rng.between(2, 6);
        g.fillRect(px - pillarW / 2 + j, py - pillarH - bh, rng.between(2, 4), bh);
      }

      // Pillar cap (if not too broken)
      if (rng.frac() > 0.4) {
        g.fillStyle(0x999aaa, 0.4);
        g.fillRect(px - pillarW / 2 - 2, py - pillarH - 3, pillarW + 4, 4);
      }

      // Cracks on pillar
      g.lineStyle(1, 0x555566, 0.25);
      g.beginPath();
      g.moveTo(px - 2, py - pillarH + 4);
      g.lineTo(px + 1, py - pillarH / 2);
      g.lineTo(px - 1, py - 4);
      g.strokePath();
    }
  }

  // ── City: Cracked floor tiles near ruins ──
  _drawCrackedFloorTiles(rng, g) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    for (let i = 0; i < 8; i++) {
      const tx = rng.between(60, mapW - 60);
      const ty = rng.between(60, MAP_AREA_HEIGHT - 60);
      if (this._isNearPath(tx, ty, 30)) continue;

      const tileSize = rng.between(20, 40);
      const gridStep = rng.between(8, 14);

      // Faint tile grid
      g.lineStyle(0.5, 0xaaaaaa, 0.08);
      for (let gx = 0; gx < tileSize; gx += gridStep) {
        g.beginPath();
        g.moveTo(tx + gx, ty);
        g.lineTo(tx + gx, ty + tileSize);
        g.strokePath();
      }
      for (let gy = 0; gy < tileSize; gy += gridStep) {
        g.beginPath();
        g.moveTo(tx, ty + gy);
        g.lineTo(tx + tileSize, ty + gy);
        g.strokePath();
      }

      // Cracks across tiles
      g.lineStyle(0.5, 0x666677, 0.12);
      g.beginPath();
      g.moveTo(tx + rng.between(0, tileSize), ty);
      g.lineTo(tx + rng.between(0, tileSize), ty + tileSize);
      g.strokePath();
    }
  }

  // ── City: Torch/fire effects on pillars ──
  _drawTorchEffects(rng) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    for (let i = 0; i < 4; i++) {
      const tx = rng.between(80, mapW - 80);
      const ty = rng.between(80, MAP_AREA_HEIGHT - 80);
      if (this._isNearPath(tx, ty, 35)) continue;

      // Torch base
      const torchG = this.scene.add.graphics().setDepth(2.5);
      torchG.fillStyle(0x554433, 0.5);
      torchG.fillRect(tx - 2, ty - 8, 4, 10);

      // Fire glow
      const glow = this.scene.add.circle(tx, ty - 10, 12, 0xff8833, 0.08)
        .setDepth(2.4);
      this.scene.tweens.add({
        targets: glow,
        alpha: { from: 0.04, to: 0.14 },
        scaleX: { from: 0.8, to: 1.3 },
        scaleY: { from: 0.8, to: 1.2 },
        duration: 300 + rng.frac() * 400,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });

      // Flame particles
      for (let f = 0; f < 3; f++) {
        const flame = this.scene.add.circle(
          tx + rng.between(-2, 2), ty - 10 - f * 2,
          2 + rng.frac() * 2,
          f === 0 ? 0xff6622 : (f === 1 ? 0xffaa33 : 0xffdd44),
          0.4 + rng.frac() * 0.3,
        ).setDepth(2.6);
        this.scene.tweens.add({
          targets: flame,
          alpha: { from: 0.2, to: 0.6 },
          y: ty - 14 - f * 3,
          scaleX: { from: 0.6, to: 1.3 },
          scaleY: { from: 0.8, to: 1.4 },
          duration: 200 + rng.frac() * 300,
          yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
          delay: rng.frac() * 200,
        });
      }
    }
  }

  // ── Dark theme: purple fog, crystals, glowing eyes, dead trees ──
  drawDarkFeatures() {
    const rng = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_dark']);

    this._drawFogPatches(rng);
    this._drawCrystalFormations(rng);
    this._drawGlowingEyes(rng);
    this._drawEerieLights(rng);
  }

  // ── Dark: Heavy purple fog patches ──
  _drawFogPatches(rng) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    for (let i = 0; i < 18; i++) {
      const px = rng.between(20, mapW - 20);
      const py = rng.between(20, MAP_AREA_HEIGHT - 20);
      const radius = rng.between(50, 130);
      const fogColor = rng.frac() > 0.5 ? 0x4a2a6a : 0x5a3a7a;
      const fog = this.scene.add.circle(px, py, radius, fogColor, 0.08 + rng.frac() * 0.08)
        .setDepth(2);
      this.scene.tweens.add({
        targets: fog,
        alpha: { from: 0.04, to: 0.16 },
        scaleX: { from: 0.85, to: 1.2 },
        scaleY: { from: 0.85, to: 1.15 },
        duration: 3500 + rng.frac() * 3500,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 2500,
      });
    }
  }

  // ── Dark: Purple crystal formations ──
  _drawCrystalFormations(rng) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const crystalG = this.scene.add.graphics().setDepth(2.5);
    for (let i = 0; i < 7; i++) {
      const cx = rng.between(60, mapW - 60);
      const cy = rng.between(60, MAP_AREA_HEIGHT - 60);
      if (this._isNearPath(cx, cy, 40)) continue;

      // Crystal cluster: 2-4 shards
      const shardCount = rng.between(2, 4);
      for (let s = 0; s < shardCount; s++) {
        const sx = cx + rng.between(-8, 8);
        const sy = cy + rng.between(-4, 4);
        const height = rng.between(10, 22);
        const width = rng.between(4, 8);

        // Crystal shadow
        crystalG.fillStyle(0x000000, 0.15);
        crystalG.fillEllipse(sx + 3, sy + 3, width + 2, 4);

        // Crystal body (triangle pointing up)
        const crystalColor = rng.frac() > 0.5 ? 0x8844cc : 0xaa55ee;
        crystalG.fillStyle(crystalColor, 0.6);
        crystalG.fillTriangle(
          sx, sy - height,           // top
          sx - width / 2, sy,       // bottom left
          sx + width / 2, sy,       // bottom right
        );

        // Crystal highlight (lighter edge)
        crystalG.fillStyle(0xcc88ff, 0.3);
        crystalG.fillTriangle(
          sx, sy - height,
          sx - width / 4, sy - height / 3,
          sx - width / 2, sy,
        );

        // Inner glow line
        crystalG.lineStyle(1, 0xdd99ff, 0.35);
        crystalG.beginPath();
        crystalG.moveTo(sx, sy - height + 2);
        crystalG.lineTo(sx, sy - 2);
        crystalG.strokePath();
      }

      // Base glow
      const baseGlow = this.scene.add.circle(cx, cy, 15, 0x8844cc, 0.06)
        .setDepth(2.4);
      this.scene.tweens.add({
        targets: baseGlow,
        alpha: { from: 0.03, to: 0.12 },
        duration: 2000 + rng.frac() * 2000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 1500,
      });
    }
  }

  // ── Dark: Glowing red eyes in dark tree areas ──
  _drawGlowingEyes(rng) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    for (let i = 0; i < 8; i++) {
      const ex = rng.between(40, mapW - 40);
      const ey = rng.between(40, MAP_AREA_HEIGHT - 40);
      if (this._isNearPath(ex, ey, 50)) continue;

      const eyeSpacing = 4 + rng.frac() * 3;

      // Left eye
      const leftEye = this.scene.add.circle(ex - eyeSpacing / 2, ey, 1.5, 0xff2222, 0.0)
        .setDepth(33);
      // Right eye
      const rightEye = this.scene.add.circle(ex + eyeSpacing / 2, ey, 1.5, 0xff2222, 0.0)
        .setDepth(33);

      // Eye glow background
      const eyeGlow = this.scene.add.circle(ex, ey, 8, 0xff0000, 0.0)
        .setDepth(32.5);

      const delay = rng.between(2000, 8000);
      const dur = rng.between(3000, 6000);

      // Eyes fade in and out slowly
      this.scene.tweens.add({
        targets: [leftEye, rightEye],
        alpha: { from: 0.0, to: 0.7 },
        duration: dur,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: delay,
        hold: rng.between(1000, 3000),
      });
      this.scene.tweens.add({
        targets: eyeGlow,
        alpha: { from: 0.0, to: 0.06 },
        duration: dur,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: delay,
        hold: rng.between(1000, 3000),
      });
    }
  }

  // ── Dark: Eerie scattered light sources ──
  _drawEerieLights(rng) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const lightColors = [0x44ff66, 0x8844cc, 0x66aaff, 0xaa44ff];
    for (let i = 0; i < 10; i++) {
      const lx = rng.between(40, mapW - 40);
      const ly = rng.between(40, MAP_AREA_HEIGHT - 40);
      const color = lightColors[rng.between(0, lightColors.length - 1)];
      const light = this.scene.add.circle(lx, ly, 3 + rng.frac() * 4, color, 0.06)
        .setDepth(2.3);

      this.scene.tweens.add({
        targets: light,
        alpha: { from: 0.02, to: 0.12 },
        scaleX: { from: 0.7, to: 1.4 },
        scaleY: { from: 0.7, to: 1.3 },
        duration: 2500 + rng.frac() * 3000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 2000,
      });
    }
  }

  // ── Dark: Semi-transparent dark overlay ──
  _drawDarkOverlay() {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const overlay = this.scene.add.graphics().setDepth(33);
    overlay.fillStyle(0x1a0a2a, 0.3);
    overlay.fillRect(0, 0, mapW, MAP_AREA_HEIGHT);
  }

  _drawNeverseenOverlay() {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const overlay = this.scene.add.graphics().setDepth(33);
    overlay.fillStyle(0x10051a, 0.35);
    overlay.fillRect(0, 0, mapW, MAP_AREA_HEIGHT);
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
            // Draw a wooden bridge with planks
            const bridgeG = this.scene.add.graphics().setDepth(2.5);
            const bx = (px + sx) / 2;
            const by = (py + sy) / 2;
            const pathAngle = Math.atan2(wp[i + 1].y - wp[i].y, wp[i + 1].x - wp[i].x);

            const cos = Math.cos(pathAngle);
            const sin = Math.sin(pathAngle);

            // Bridge shadow
            bridgeG.fillStyle(0x000000, 0.15);
            bridgeG.fillEllipse(bx + 3, by + 5, 38, 14);

            // Bridge platform base
            bridgeG.fillStyle(0x6b5533, 0.6);
            const perpX = -sin * 16;
            const perpY = cos * 16;
            // Wide plank platform
            for (let p = -3; p <= 3; p++) {
              const plankX = bx + cos * p * 5;
              const plankY = by + sin * p * 5;
              bridgeG.fillStyle(p % 2 === 0 ? 0x7a6644 : 0x6b5533, 0.65);
              bridgeG.fillRect(
                plankX - Math.abs(perpX) - 2,
                plankY - Math.abs(perpY) / 2 - 1.5,
                Math.abs(perpX * 2) + 4,
                3,
              );
            }

            // Plank gap lines
            bridgeG.lineStyle(0.5, 0x443322, 0.3);
            for (let p = -3; p <= 3; p++) {
              const plankX = bx + cos * p * 5;
              const plankY = by + sin * p * 5;
              bridgeG.beginPath();
              bridgeG.moveTo(plankX - Math.abs(perpX) - 2, plankY);
              bridgeG.lineTo(plankX + Math.abs(perpX) + 2, plankY);
              bridgeG.strokePath();
            }

            // Bridge rails (thicker)
            bridgeG.fillStyle(0x554422, 0.55);
            const railOff = 15;
            bridgeG.fillCircle(bx - sin * railOff, by + cos * railOff, 4);
            bridgeG.fillCircle(bx + sin * railOff, by - cos * railOff, 4);
            // Rail posts
            bridgeG.fillStyle(0x665533, 0.4);
            bridgeG.fillRect(bx - sin * railOff - 1.5, by + cos * railOff - 8, 3, 8);
            bridgeG.fillRect(bx + sin * railOff - 1.5, by - cos * railOff - 8, 3, 8);

            // Rail highlights
            bridgeG.fillStyle(0x887755, 0.3);
            bridgeG.fillCircle(bx - sin * railOff, by + cos * railOff - 1, 2);
            bridgeG.fillCircle(bx + sin * railOff, by - cos * railOff - 1, 2);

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
    } else if (this.theme === 'swamp') {
      this._drawSwampDecorations(rngDeco, shadowG);
    } else if (this.theme === 'neverseen') {
      this._drawNeverseenDecorations(rngDeco, shadowG);
    }

    // --- Grass patches at different heights (all themes) ---
    const rngGrass = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_grasspatches']);
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const tc = this._getThemeColors();
    for (let i = 0; i < 30; i++) {
      const gx = rngGrass.between(30, mapW - 30);
      const gy = rngGrass.between(30, MAP_AREA_HEIGHT - 30);
      if (this._isNearPath(gx, gy, 22)) continue;

      let c1, c2;
      if (this.theme === 'city') {
        c1 = { r: 0x24, g: 0x60, b: 0x20 };
        c2 = { r: 0x3a, g: 0x8a, b: 0x3a };
      } else if (this.theme === 'dark') {
        c1 = { r: 0x14, g: 0x2a, b: 0x18 };
        c2 = { r: 0x2a, g: 0x4a, b: 0x3a };
      } else if (this.theme === 'swamp') {
        c1 = { r: 0x2a, g: 0x4a, b: 0x1e };
        c2 = { r: 0x4a, g: 0x6a, b: 0x3a };
      } else if (this.theme === 'neverseen') {
        c1 = { r: 0x1a, g: 0x10, b: 0x20 };
        c2 = { r: 0x2a, g: 0x1a, b: 0x30 };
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
    // ── Large tree canopies ──
    const bigTrees = this._generateTreePositions(rng, 32);

    // Draw shadows (larger, offset right for sun direction)
    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > (this.stageData.mapWidth || GAME_WIDTH) - 44 || pos.y < 50 || pos.y > 600;
      const shadowSize = isEdge ? 50 + rng.frac() * 18 : 40 + rng.frac() * 14;
      shadowG.fillStyle(0x0a1a08, 0.14 + rng.frac() * 0.08);
      shadowG.fillEllipse(pos.x + 8, pos.y + 12, shadowSize * 1.4, shadowSize * 0.85);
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

    // Large tree canopies: 3-layer overlapping circles for depth
    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > (this.stageData.mapWidth || GAME_WIDTH) - 44 || pos.y < 50 || pos.y > 600;
      const baseSize = isEdge ? 110 + rng.frac() * 30 : 90 + rng.frac() * 20;
      const depth = isEdge ? 3 : 32;

      // Use tileset image as base
      const img = this.scene.add.image(pos.x, pos.y, 'tileset', 130)
        .setDisplaySize(baseSize, baseSize).setDepth(depth)
        .setAlpha(0.92);

      this.scene.tweens.add({
        targets: img,
        angle: { from: -1, to: 1 },
        duration: 3500 + rng.frac() * 2000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 1500,
      });

      // Layer 1: Dark base shadow circle (larger, offset down)
      const canopyG = this.scene.add.graphics().setDepth(depth + 0.1);
      const r1 = baseSize * 0.38;
      canopyG.fillStyle(0x1a4a12, 0.25);
      canopyG.fillCircle(pos.x + 2, pos.y + 4, r1);

      // Layer 2: Mid green circle (slightly offset)
      canopyG.fillStyle(0x2e7a22, 0.2);
      canopyG.fillCircle(pos.x - 3, pos.y - 2, r1 * 0.85);

      // Layer 3: Bright highlight circle (top-left, small)
      canopyG.fillStyle(0x4aaa3a, 0.18);
      canopyG.fillCircle(pos.x - 5, pos.y - 6, r1 * 0.55);

      // Tiny bright specular highlight
      canopyG.fillStyle(0x66cc55, 0.12);
      canopyG.fillCircle(pos.x - 7, pos.y - 8, r1 * 0.25);
    });

    // Small trees (frame 131)
    const smallTrees = this._generateSmallTreePositions(rng, 10);
    smallTrees.forEach((pos) => {
      shadowG.fillStyle(0x0a1a08, 0.10 + rng.frac() * 0.05);
      shadowG.fillEllipse(pos.x + 5, pos.y + 8, 28, 16);
    });
    smallTrees.forEach((pos) => {
      const size = 50 + rng.frac() * 20;
      this.scene.add.image(pos.x, pos.y, 'tileset', 131)
        .setDisplaySize(size, size).setDepth(31).setAlpha(0.85);

      // Small canopy layers too
      const sg = this.scene.add.graphics().setDepth(31.1);
      sg.fillStyle(0x1a4a12, 0.15);
      sg.fillCircle(pos.x + 1, pos.y + 2, size * 0.2);
      sg.fillStyle(0x3a8a2a, 0.12);
      sg.fillCircle(pos.x - 2, pos.y - 1, size * 0.15);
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
      shadowG.fillStyle(0x0a0a0a, 0.10);
      shadowG.fillEllipse(pos.x + 4, pos.y + 5, pos.s * 0.9, pos.s * 0.45);
    });
    rocks.forEach((pos) => {
      this.scene.add.image(pos.x, pos.y, 'tileset', pos.f)
        .setDisplaySize(pos.s, pos.s).setAlpha(0.65).setDepth(2);
    });

    // ── Foreground trees (depth 36+) overlapping bottom ──
    this._drawForegroundTrees(rng, 'forest');
  }

  _drawCityDecorations(rng, shadowG) {
    // Fewer, withered trees for city theme
    const bigTrees = this._generateTreePositions(rng, 14);

    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > (this.stageData.mapWidth || GAME_WIDTH) - 44 || pos.y < 50 || pos.y > 600;
      const shadowSize = isEdge ? 45 + rng.frac() * 14 : 35 + rng.frac() * 12;
      shadowG.fillStyle(0x0a1a10, 0.12 + rng.frac() * 0.06);
      shadowG.fillEllipse(pos.x + 7, pos.y + 11, shadowSize * 1.3, shadowSize * 0.8);
    });

    // Withered trees: brown tinted, fewer leaves, darker
    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > (this.stageData.mapWidth || GAME_WIDTH) - 44 || pos.y < 50 || pos.y > 600;
      const size = isEdge ? 100 + rng.frac() * 25 : 80 + rng.frac() * 18;
      const depth = isEdge ? 3 : 32;

      const img = this.scene.add.image(pos.x, pos.y, 'tileset', 130)
        .setDisplaySize(size, size).setDepth(depth)
        .setAlpha(0.65).setTint(0x8a9977);

      this.scene.tweens.add({
        targets: img,
        angle: { from: -0.8, to: 0.8 },
        duration: 4000 + rng.frac() * 2000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 1500,
      });

      // Withered canopy: sparse darker overlay circles
      const wg = this.scene.add.graphics().setDepth(depth + 0.1);
      wg.fillStyle(0x3a4a30, 0.15);
      wg.fillCircle(pos.x + 2, pos.y + 3, size * 0.22);
      // Brown/dead patches
      wg.fillStyle(0x6a5a3a, 0.12);
      wg.fillCircle(pos.x - 4, pos.y - 2, size * 0.15);

      // Draw bare branch stubs poking out
      wg.lineStyle(1.5, 0x554433, 0.3);
      for (let b = 0; b < rng.between(2, 4); b++) {
        const angle = rng.frac() * Math.PI * 2;
        const branchLen = size * 0.25 + rng.frac() * size * 0.15;
        wg.beginPath();
        wg.moveTo(pos.x, pos.y);
        wg.lineTo(
          pos.x + Math.cos(angle) * branchLen,
          pos.y + Math.sin(angle) * branchLen,
        );
        wg.strokePath();
      }
    });

    // More rocks for city
    const rocks = this._generateRockPositions(rng, 14);
    rocks.forEach((pos) => {
      shadowG.fillStyle(0x0a0a0a, 0.12);
      shadowG.fillEllipse(pos.x + 4, pos.y + 5, pos.s * 0.9, pos.s * 0.45);
    });
    rocks.forEach((pos) => {
      this.scene.add.image(pos.x, pos.y, 'tileset', pos.f)
        .setDisplaySize(pos.s + 4, pos.s + 4).setAlpha(0.7).setDepth(2)
        .setTint(0xaaaacc);
    });

    // Foreground trees
    this._drawForegroundTrees(rng, 'city');
  }

  _drawDarkDecorations(rng, shadowG) {
    // Dead/dark trees
    const bigTrees = this._generateTreePositions(rng, 24);

    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > (this.stageData.mapWidth || GAME_WIDTH) - 44 || pos.y < 50 || pos.y > 600;
      const shadowSize = isEdge ? 55 + rng.frac() * 18 : 42 + rng.frac() * 14;
      shadowG.fillStyle(0x0a0a18, 0.18 + rng.frac() * 0.10);
      shadowG.fillEllipse(pos.x + 7, pos.y + 12, shadowSize * 1.4, shadowSize * 0.85);
    });

    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > (this.stageData.mapWidth || GAME_WIDTH) - 44 || pos.y < 50 || pos.y > 600;
      const size = isEdge ? 110 + rng.frac() * 30 : 90 + rng.frac() * 20;
      const depth = isEdge ? 3 : 32;

      // Use tileset as a base but heavily tinted dark
      const img = this.scene.add.image(pos.x, pos.y, 'tileset', 130)
        .setDisplaySize(size, size).setDepth(depth)
        .setAlpha(0.75).setTint(0x334455);

      this.scene.tweens.add({
        targets: img,
        angle: { from: -1.2, to: 1.2 },
        duration: 3000 + rng.frac() * 2500,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 1500,
      });

      // Draw dead twisted branches (angular lines)
      this._drawDeadTreeBranches(pos, size, depth, rng);
    });

    // Dark rocks
    const rocks = this._generateRockPositions(rng, 10);
    rocks.forEach((pos) => {
      shadowG.fillStyle(0x0a0a18, 0.14);
      shadowG.fillEllipse(pos.x + 4, pos.y + 5, pos.s * 0.9, pos.s * 0.45);
    });
    rocks.forEach((pos) => {
      this.scene.add.image(pos.x, pos.y, 'tileset', pos.f)
        .setDisplaySize(pos.s, pos.s).setAlpha(0.6).setDepth(2)
        .setTint(0x556677);
    });

    // Foreground trees
    this._drawForegroundTrees(rng, 'dark');
  }

  // ── Dead twisted tree branches (dark theme) ──
  _drawDeadTreeBranches(pos, size, depth, rng) {
    const branchG = this.scene.add.graphics().setDepth(depth + 0.2);
    const branchCount = rng.between(3, 6);

    for (let b = 0; b < branchCount; b++) {
      const angle = rng.frac() * Math.PI * 2;
      const len1 = size * 0.25 + rng.frac() * size * 0.2;

      // Main branch
      branchG.lineStyle(2, 0x1a1a2a, 0.5);
      const endX = pos.x + Math.cos(angle) * len1;
      const endY = pos.y + Math.sin(angle) * len1;
      branchG.beginPath();
      branchG.moveTo(pos.x, pos.y);
      branchG.lineTo(endX, endY);
      branchG.strokePath();

      // Sub-branch (angular)
      if (rng.frac() > 0.3) {
        const subAngle = angle + (rng.frac() - 0.5) * 1.2;
        const subLen = len1 * 0.5 + rng.frac() * len1 * 0.3;
        branchG.lineStyle(1.5, 0x1a1a2a, 0.35);
        branchG.beginPath();
        branchG.moveTo(endX, endY);
        branchG.lineTo(
          endX + Math.cos(subAngle) * subLen,
          endY + Math.sin(subAngle) * subLen,
        );
        branchG.strokePath();

        // Tiny twig
        if (rng.frac() > 0.5) {
          const twigAngle = subAngle + (rng.frac() - 0.5) * 1.5;
          const twigLen = subLen * 0.4;
          const midX = endX + Math.cos(subAngle) * subLen;
          const midY = endY + Math.sin(subAngle) * subLen;
          branchG.lineStyle(1, 0x1a1a2a, 0.25);
          branchG.beginPath();
          branchG.moveTo(midX, midY);
          branchG.lineTo(
            midX + Math.cos(twigAngle) * twigLen,
            midY + Math.sin(twigAngle) * twigLen,
          );
          branchG.strokePath();
        }
      }
    }
  }

  // ── Foreground trees at depth 36+ for parallax depth ──
  _drawForegroundTrees(rng, theme) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const positions = [
      // Bottom left area
      { x: rng.between(20, 120), y: MAP_AREA_HEIGHT - rng.between(10, 40) },
      { x: rng.between(140, 280), y: MAP_AREA_HEIGHT - rng.between(5, 30) },
      // Bottom right area
      { x: rng.between(mapW - 120, mapW - 20), y: MAP_AREA_HEIGHT - rng.between(10, 40) },
      { x: rng.between(mapW - 280, mapW - 140), y: MAP_AREA_HEIGHT - rng.between(5, 30) },
      // Additional center-bottom
      { x: rng.between(350, 500), y: MAP_AREA_HEIGHT + rng.between(5, 25) },
      { x: rng.between(600, 750), y: MAP_AREA_HEIGHT + rng.between(5, 25) },
    ];

    positions.forEach((pos) => {
      const size = 130 + rng.frac() * 50;
      let tint, alpha;

      if (theme === 'forest') {
        tint = undefined;
        alpha = 0.85;
      } else if (theme === 'city') {
        tint = 0x8a9977;
        alpha = 0.6;
      } else if (theme === 'swamp') {
        tint = 0x5a6a3a;
        alpha = 0.75;
      } else if (theme === 'neverseen') {
        tint = 0x1a0a1a;
        alpha = 0.8;
      } else {
        tint = 0x222233;
        alpha = 0.8;
      }

      // Foreground shadow
      const fgShadow = this.scene.add.graphics().setDepth(35.5);
      fgShadow.fillStyle(0x000000, 0.12);
      fgShadow.fillEllipse(pos.x + 8, pos.y + 14, size * 0.7, size * 0.3);

      const img = this.scene.add.image(pos.x, pos.y, 'tileset', 130)
        .setDisplaySize(size, size).setDepth(36)
        .setAlpha(alpha);

      if (tint) img.setTint(tint);

      this.scene.tweens.add({
        targets: img,
        angle: { from: -0.8, to: 0.8 },
        duration: 4000 + rng.frac() * 2000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 2000,
      });

      // Canopy depth layers on foreground trees too
      if (theme === 'forest') {
        const fgCanopy = this.scene.add.graphics().setDepth(36.1);
        fgCanopy.fillStyle(0x1a4a12, 0.2);
        fgCanopy.fillCircle(pos.x + 3, pos.y + 5, size * 0.22);
        fgCanopy.fillStyle(0x3a8a2a, 0.15);
        fgCanopy.fillCircle(pos.x - 4, pos.y - 3, size * 0.17);
        fgCanopy.fillStyle(0x55bb44, 0.10);
        fgCanopy.fillCircle(pos.x - 6, pos.y - 7, size * 0.10);
      } else if (theme === 'dark' || theme === 'neverseen') {
        // Dark/neverseen foreground: dead branches
        this._drawDeadTreeBranches(pos, size, 36, rng);
      } else if (theme === 'swamp') {
        const fgCanopy = this.scene.add.graphics().setDepth(36.1);
        fgCanopy.fillStyle(0x1a3a12, 0.18);
        fgCanopy.fillCircle(pos.x + 2, pos.y + 4, size * 0.2);
        fgCanopy.fillStyle(0x2a5a22, 0.12);
        fgCanopy.fillCircle(pos.x - 3, pos.y - 2, size * 0.15);
      }
    });
  }

  // ── Procedural position generators (seeded) ──
  _generateTreePositions(rng, count) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const positions = [];
    // Always place edge trees
    const spacing = Math.max(150, Math.floor(mapW / Math.min(count, 6)));
    const edgePositions = [
      // Top edge
      ...Array.from({ length: Math.min(count, 6) }, (_, i) => ({
        x: rng.between(30 + i * spacing, 80 + i * spacing),
        y: rng.between(10, 35),
      })),
      // Bottom edge
      ...Array.from({ length: Math.min(Math.floor(count * 0.4), 4) }, (_, i) => ({
        x: rng.between(40 + i * Math.floor(mapW / 4), 120 + i * Math.floor(mapW / 4)),
        y: rng.between(605, 630),
      })),
      // Left edge
      { x: rng.between(15, 30), y: rng.between(80, 250) },
      { x: rng.between(15, 30), y: rng.between(350, 520) },
      // Right edge
      { x: rng.between(mapW - 30, mapW - 10), y: rng.between(100, 300) },
      { x: rng.between(mapW - 30, mapW - 10), y: rng.between(400, 550) },
    ];
    positions.push(...edgePositions);

    // Inner scattered trees
    const remaining = count - positions.length;
    for (let i = 0; i < Math.max(0, remaining); i++) {
      const x = rng.between(60, mapW - 60);
      const y = rng.between(60, MAP_AREA_HEIGHT - 60);
      if (!this._isNearPath(x, y, 50)) {
        positions.push({ x, y });
      }
    }
    return positions;
  }

  _generateSmallTreePositions(rng, count) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const positions = [];
    for (let i = 0; i < count; i++) {
      const x = rng.between(30, mapW - 30);
      const y = rng.between(30, MAP_AREA_HEIGHT - 30);
      if (!this._isNearPath(x, y, 40)) {
        positions.push({ x, y });
      }
    }
    return positions;
  }

  _generateLeafPositions(rng, count) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const positions = [];
    for (let i = 0; i < count; i++) {
      positions.push({
        x: rng.between(40, mapW - 40),
        y: rng.between(20, MAP_AREA_HEIGHT - 20),
      });
    }
    return positions;
  }

  _generateRockPositions(rng, count) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const positions = [];
    for (let i = 0; i < count; i++) {
      const x = rng.between(60, mapW - 60);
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
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const g = this.scene.add.graphics().setDepth(35);

    if (this.theme === 'forest') {
      // Top edge dark hills
      g.fillStyle(0x1e5518, 0.5);
      g.fillEllipse(100, -25, 300, 80);
      g.fillEllipse(400, -20, 250, 70);
      g.fillEllipse(700, -30, 350, 90);
      g.fillEllipse(mapW - 70, -15, 200, 60);

      // Bottom edge
      g.fillStyle(0x1a4e15, 0.4);
      g.fillEllipse(150, MAP_AREA_HEIGHT + 20, 280, 70);
      g.fillEllipse(500, MAP_AREA_HEIGHT + 25, 320, 80);
      g.fillEllipse(mapW - 170, MAP_AREA_HEIGHT + 15, 250, 60);
    } else if (this.theme === 'city') {
      // Stone/gray hills
      g.fillStyle(0x3a3a44, 0.4);
      g.fillEllipse(100, -25, 300, 80);
      g.fillEllipse(400, -20, 250, 70);
      g.fillEllipse(700, -30, 350, 90);
      g.fillEllipse(mapW - 70, -15, 200, 60);

      g.fillStyle(0x333344, 0.35);
      g.fillEllipse(150, MAP_AREA_HEIGHT + 20, 280, 70);
      g.fillEllipse(500, MAP_AREA_HEIGHT + 25, 320, 80);
      g.fillEllipse(mapW - 170, MAP_AREA_HEIGHT + 15, 250, 60);
    } else if (this.theme === 'dark') {
      // Dark purple hills (thicker)
      g.fillStyle(0x1a0a2a, 0.7);
      g.fillEllipse(100, -20, 320, 90);
      g.fillEllipse(400, -15, 280, 80);
      g.fillEllipse(700, -25, 380, 100);
      g.fillEllipse(mapW - 70, -10, 220, 70);

      g.fillStyle(0x150a25, 0.6);
      g.fillEllipse(150, MAP_AREA_HEIGHT + 15, 300, 80);
      g.fillEllipse(500, MAP_AREA_HEIGHT + 20, 350, 90);
      g.fillEllipse(mapW - 170, MAP_AREA_HEIGHT + 10, 270, 70);
    } else if (this.theme === 'swamp') {
      // Murky green hills
      g.fillStyle(0x1a3a12, 0.55);
      g.fillEllipse(100, -25, 300, 80);
      g.fillEllipse(400, -20, 280, 75);
      g.fillEllipse(700, -30, 350, 90);
      g.fillEllipse(mapW - 70, -15, 200, 60);

      g.fillStyle(0x142e10, 0.45);
      g.fillEllipse(150, MAP_AREA_HEIGHT + 20, 280, 70);
      g.fillEllipse(500, MAP_AREA_HEIGHT + 25, 320, 80);
      g.fillEllipse(mapW - 170, MAP_AREA_HEIGHT + 15, 250, 60);
    } else if (this.theme === 'neverseen') {
      // Very dark purple/red hills
      g.fillStyle(0x150518, 0.8);
      g.fillEllipse(100, -20, 320, 95);
      g.fillEllipse(400, -15, 300, 85);
      g.fillEllipse(700, -25, 380, 100);
      g.fillEllipse(mapW - 50, -10, 250, 80);

      g.fillStyle(0x100515, 0.7);
      g.fillEllipse(150, MAP_AREA_HEIGHT + 15, 300, 80);
      g.fillEllipse(500, MAP_AREA_HEIGHT + 20, 350, 90);
      g.fillEllipse(mapW - 150, MAP_AREA_HEIGHT + 10, 280, 75);
      if (mapW > 1024) {
        g.fillEllipse(1000, -20, 300, 85);
        g.fillEllipse(1100, MAP_AREA_HEIGHT + 15, 280, 70);
      }
    }

    // --- Corner vignette ---
    const vg = this.scene.add.graphics().setDepth(34);
    const isDark = this.theme === 'dark' || this.theme === 'neverseen';
    const cornerSize = isDark ? 320 : 200;
    const cornerAlpha = isDark ? 0.2 : 0.08;
    vg.fillStyle(0x000000, cornerAlpha);
    vg.fillEllipse(0, 0, cornerSize, cornerSize);
    vg.fillEllipse(mapW, 0, cornerSize, cornerSize);
    vg.fillEllipse(0, MAP_AREA_HEIGHT, cornerSize, cornerSize);
    vg.fillEllipse(mapW, MAP_AREA_HEIGHT, cornerSize, cornerSize);

    // --- Darker vignette for dark/neverseen theme ---
    if (this.theme === 'dark') {
      const darkVig = this.scene.add.graphics().setDepth(34.5);
      darkVig.fillStyle(0x0a0a1a, 0.18);
      darkVig.fillRect(0, 0, 80, MAP_AREA_HEIGHT);
      darkVig.fillRect(mapW - 80, 0, 80, MAP_AREA_HEIGHT);
      darkVig.fillRect(0, 0, mapW, 50);
      darkVig.fillRect(0, MAP_AREA_HEIGHT - 50, mapW, 50);
    } else if (this.theme === 'neverseen') {
      const nVig = this.scene.add.graphics().setDepth(34.5);
      // Heavy vignette — near black at edges
      nVig.fillStyle(0x050208, 0.25);
      nVig.fillRect(0, 0, 100, MAP_AREA_HEIGHT);
      nVig.fillRect(mapW - 100, 0, 100, MAP_AREA_HEIGHT);
      nVig.fillRect(0, 0, mapW, 60);
      nVig.fillRect(0, MAP_AREA_HEIGHT - 60, mapW, 60);
    }

    // --- Atmospheric: floating particles ---
    const rngPart = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_particles']);
    let particleColor, particleCount;
    if (this.theme === 'dark' || this.theme === 'neverseen') {
      particleColor = this.theme === 'neverseen' ? 0xff4444 : 0xaa66ff;
      particleCount = 45;
    } else if (this.theme === 'swamp') {
      particleColor = 0xaaff44;
      particleCount = 30;
    } else {
      particleColor = 0xffffff;
      particleCount = 25;
    }

    for (let i = 0; i < particleCount; i++) {
      const px = rngPart.between(20, mapW - 20);
      const py = rngPart.between(20, MAP_AREA_HEIGHT - 20);
      const isDarkTheme = this.theme === 'dark' || this.theme === 'neverseen';
      const size = isDarkTheme ? 1.5 + rngPart.frac() * 2.5 : 1 + rngPart.frac() * 1.5;
      const baseAlpha = isDarkTheme ? 0.15 : 0.08;

      // For dark theme, mix purple and red embers
      let pColor = particleColor;
      if (this.theme === 'dark') {
        const colorChoices = [0xaa66ff, 0xcc44aa, 0xff4466, 0x8844cc, 0xdd66ff];
        pColor = colorChoices[rngPart.between(0, colorChoices.length - 1)];
      } else if (this.theme === 'neverseen') {
        const colorChoices = [0xff4444, 0xcc2222, 0xff6644, 0xaa1111, 0xff3366];
        pColor = colorChoices[rngPart.between(0, colorChoices.length - 1)];
      } else if (this.theme === 'swamp') {
        const colorChoices = [0xaaff44, 0x88dd22, 0xccff66, 0xffff44, 0x66cc22];
        pColor = colorChoices[rngPart.between(0, colorChoices.length - 1)];
      }

      const particle = this.scene.add.circle(px, py, size, pColor, baseAlpha + rngPart.frac() * 0.12)
        .setDepth(36);

      this.scene.tweens.add({
        targets: particle,
        alpha: { from: 0.04, to: isDarkTheme ? 0.3 : 0.18 },
        x: px + rngPart.between(-35, 35),
        y: py + rngPart.between(-25, 25),
        duration: 4000 + rngPart.frac() * 5000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rngPart.frac() * 3000,
      });
    }

    // --- Light rays (forest and city only) ---
    if (this.theme !== 'dark' && this.theme !== 'neverseen') {
      const rayG = this.scene.add.graphics().setDepth(33);
      const rayCount = 5;
      const rayColor = this.theme === 'city' ? 0xddddaa : 0xffee88;
      for (let i = 0; i < rayCount; i++) {
        const startX = mapW - 50 + i * 10;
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
  // ── Swamp theme features ──
  drawSwampFeatures() {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const rng = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_swamp']);

    // Murky water pools
    for (let i = 0; i < 12; i++) {
      const px = rng.between(40, mapW - 40);
      const py = rng.between(40, MAP_AREA_HEIGHT - 40);
      if (this._isNearPath(px, py, 35)) continue;
      const radius = rng.between(15, 40);

      // Dark teal pool
      const pool = this.scene.add.circle(px, py, radius, 0x1a4a4a, 0.35).setDepth(2);
      // Lighter inner
      this.scene.add.circle(px, py, radius * 0.6, 0x2a6a5a, 0.2).setDepth(2.1);

      // Animated ripple
      const ripple = this.scene.add.circle(px, py, radius * 0.3, 0x3a8a7a, 0.15).setDepth(2.2);
      this.scene.tweens.add({
        targets: ripple,
        scaleX: { from: 0.5, to: 1.8 },
        scaleY: { from: 0.5, to: 1.8 },
        alpha: { from: 0.15, to: 0 },
        duration: 2500 + rng.frac() * 2000,
        repeat: -1, ease: 'Sine.easeOut',
        delay: rng.frac() * 2000,
      });
    }

    // Dead reeds/cattails
    const reedG = this.scene.add.graphics().setDepth(2.5);
    for (let i = 0; i < 30; i++) {
      const rx = rng.between(30, mapW - 30);
      const ry = rng.between(30, MAP_AREA_HEIGHT - 30);
      if (this._isNearPath(rx, ry, 25)) continue;

      // Thin vertical line (reed stem)
      const h = rng.between(12, 28);
      reedG.lineStyle(1.5, 0x4a5a2a, 0.4 + rng.frac() * 0.2);
      reedG.beginPath();
      reedG.moveTo(rx, ry);
      reedG.lineTo(rx + rng.between(-2, 2), ry - h);
      reedG.strokePath();

      // Small oval top (cattail head)
      if (rng.frac() > 0.4) {
        reedG.fillStyle(0x5a3a1a, 0.5);
        reedG.fillEllipse(rx + rng.between(-1, 1), ry - h - 3, 3, 6);
      }
    }

    // Toxic fog wisps
    for (let i = 0; i < 14; i++) {
      const fx = rng.between(20, mapW - 20);
      const fy = rng.between(20, MAP_AREA_HEIGHT - 20);
      const fogSize = rng.between(30, 80);
      const fog = this.scene.add.circle(fx, fy, fogSize, 0x8aaa2a, 0.06 + rng.frac() * 0.06).setDepth(2.3);
      this.scene.tweens.add({
        targets: fog,
        alpha: { from: 0.03, to: 0.12 },
        x: fx + rng.between(-30, 30),
        y: fy + rng.between(-15, 15),
        scaleX: { from: 0.8, to: 1.3 },
        scaleY: { from: 0.8, to: 1.2 },
        duration: 4000 + rng.frac() * 4000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 3000,
      });
    }

    // Mushrooms near water
    const mushG = this.scene.add.graphics().setDepth(2.6);
    for (let i = 0; i < 16; i++) {
      const mx = rng.between(40, mapW - 40);
      const my = rng.between(40, MAP_AREA_HEIGHT - 40);
      if (this._isNearPath(mx, my, 20)) continue;

      // Stem
      mushG.fillStyle(0xddccaa, 0.4);
      mushG.fillRect(mx - 1, my - 5, 2, 5);
      // Red cap
      mushG.fillStyle(0xcc3333, 0.45);
      mushG.fillEllipse(mx, my - 6, 7, 5);
      // White dots on cap
      mushG.fillStyle(0xffffff, 0.3);
      mushG.fillCircle(mx - 1, my - 7, 0.8);
      mushG.fillCircle(mx + 1.5, my - 5.5, 0.6);
    }

    // Fireflies (pulsing yellow dots)
    for (let i = 0; i < 20; i++) {
      const ffx = rng.between(20, mapW - 20);
      const ffy = rng.between(20, MAP_AREA_HEIGHT - 20);
      const firefly = this.scene.add.circle(ffx, ffy, 1.5 + rng.frac() * 1.5, 0xffff44, 0.1).setDepth(36);
      this.scene.tweens.add({
        targets: firefly,
        alpha: { from: 0.05, to: 0.5 },
        x: ffx + rng.between(-20, 20),
        y: ffy + rng.between(-15, 15),
        duration: 2000 + rng.frac() * 3000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 2500,
      });
    }

    // Gnarled swamp trees (dark brown tint with hanging moss)
    const treeG = this.scene.add.graphics().setDepth(2.4);
    for (let i = 0; i < 8; i++) {
      const tx = rng.between(60, mapW - 60);
      const ty = rng.between(60, MAP_AREA_HEIGHT - 60);
      if (this._isNearPath(tx, ty, 50)) continue;

      // Hanging moss (small green dots below canopy area)
      for (let m = 0; m < rng.between(3, 7); m++) {
        const mossX = tx + rng.between(-20, 20);
        const mossY = ty + rng.between(10, 30);
        treeG.fillStyle(0x4a7a3a, 0.25 + rng.frac() * 0.15);
        treeG.fillCircle(mossX, mossY, 1.5 + rng.frac() * 2);
        // Hanging strand
        treeG.lineStyle(0.8, 0x4a7a3a, 0.2);
        treeG.beginPath();
        treeG.moveTo(mossX, mossY);
        treeG.lineTo(mossX + rng.between(-3, 3), mossY + rng.between(4, 10));
        treeG.strokePath();
      }
    }
  }

  _drawSwampDecorations(rng, shadowG) {
    // Dark, mossy trees
    const bigTrees = this._generateTreePositions(rng, 20);

    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > (this.stageData.mapWidth || GAME_WIDTH) - 44 || pos.y < 50 || pos.y > 600;
      const shadowSize = isEdge ? 50 + rng.frac() * 16 : 38 + rng.frac() * 12;
      shadowG.fillStyle(0x0a1a08, 0.16 + rng.frac() * 0.08);
      shadowG.fillEllipse(pos.x + 7, pos.y + 11, shadowSize * 1.35, shadowSize * 0.82);
    });

    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > (this.stageData.mapWidth || GAME_WIDTH) - 44 || pos.y < 50 || pos.y > 600;
      const size = isEdge ? 105 + rng.frac() * 28 : 85 + rng.frac() * 18;
      const depth = isEdge ? 3 : 32;

      const img = this.scene.add.image(pos.x, pos.y, 'tileset', 130)
        .setDisplaySize(size, size).setDepth(depth)
        .setAlpha(0.8).setTint(0x5a6a3a);

      this.scene.tweens.add({
        targets: img,
        angle: { from: -0.8, to: 0.8 },
        duration: 4000 + rng.frac() * 2500,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 1500,
      });

      // Mossy canopy
      const cg = this.scene.add.graphics().setDepth(depth + 0.1);
      cg.fillStyle(0x1a3a12, 0.22);
      cg.fillCircle(pos.x + 2, pos.y + 3, size * 0.28);
      cg.fillStyle(0x2a5a22, 0.15);
      cg.fillCircle(pos.x - 3, pos.y - 2, size * 0.2);
    });

    // Swamp rocks (dark, mossy)
    const rocks = this._generateRockPositions(rng, 10);
    rocks.forEach((pos) => {
      shadowG.fillStyle(0x0a0a0a, 0.12);
      shadowG.fillEllipse(pos.x + 4, pos.y + 5, pos.s * 0.9, pos.s * 0.45);
    });
    rocks.forEach((pos) => {
      this.scene.add.image(pos.x, pos.y, 'tileset', pos.f)
        .setDisplaySize(pos.s, pos.s).setAlpha(0.6).setDepth(2)
        .setTint(0x5a6a4a);
    });

    this._drawForegroundTrees(rng, 'swamp');
  }

  // ── Neverseen theme features ──
  drawNeverseenFeatures() {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;
    const rng = new Phaser.Math.RandomDataGenerator([this.decoSeed + '_neverseen']);

    // Neverseen eye symbols on the ground
    const eyeG = this.scene.add.graphics().setDepth(2);
    for (let i = 0; i < 8; i++) {
      const ex = rng.between(60, mapW - 60);
      const ey = rng.between(60, MAP_AREA_HEIGHT - 60);
      if (this._isNearPath(ex, ey, 35)) continue;

      // Red circle (eye)
      eyeG.fillStyle(0x8a2222, 0.25);
      eyeG.fillCircle(ex, ey, 12);
      eyeG.lineStyle(1.5, 0xaa3333, 0.3);
      eyeG.strokeCircle(ex, ey, 12);
      // Dark pupil
      eyeG.fillStyle(0x1a0a0a, 0.5);
      eyeG.fillCircle(ex, ey, 5);
      // Highlight
      eyeG.fillStyle(0xff4444, 0.2);
      eyeG.fillCircle(ex - 2, ey - 2, 2);
    }

    // Purple energy pillars
    for (let i = 0; i < 6; i++) {
      const px = rng.between(60, mapW - 60);
      const py = rng.between(60, MAP_AREA_HEIGHT - 60);
      if (this._isNearPath(px, py, 40)) continue;

      const pillarH = rng.between(30, 55);
      const pillarW = rng.between(5, 10);

      // Pillar body (purple rectangle)
      const pillarG = this.scene.add.graphics().setDepth(2.5);
      pillarG.fillStyle(0x6622aa, 0.5);
      pillarG.fillRect(px - pillarW / 2, py - pillarH, pillarW, pillarH);
      // Lighter inner line
      pillarG.fillStyle(0x8844cc, 0.3);
      pillarG.fillRect(px - 1, py - pillarH + 2, 2, pillarH - 4);

      // Glow effect
      const glow = this.scene.add.circle(px, py - pillarH / 2, pillarW + 8, 0x8844cc, 0.06).setDepth(2.4);
      this.scene.tweens.add({
        targets: glow,
        alpha: { from: 0.03, to: 0.15 },
        scaleX: { from: 0.8, to: 1.3 },
        scaleY: { from: 0.9, to: 1.2 },
        duration: 1500 + rng.frac() * 2000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 1500,
      });
    }

    // Dark fortification walls along edges
    const wallG = this.scene.add.graphics().setDepth(2.3);
    for (let i = 0; i < 6; i++) {
      const wx = rng.between(40, mapW - 40);
      const wy = rng.frac() > 0.5 ? rng.between(10, 40) : rng.between(MAP_AREA_HEIGHT - 40, MAP_AREA_HEIGHT - 10);
      const wallW = rng.between(60, 120);
      const wallH = rng.between(12, 22);
      wallG.fillStyle(0x2a2a3a, 0.5);
      wallG.fillRect(wx - wallW / 2, wy - wallH / 2, wallW, wallH);
      // Stone lines
      wallG.lineStyle(0.5, 0x3a3a4a, 0.3);
      for (let j = 0; j < wallW; j += rng.between(10, 18)) {
        wallG.beginPath();
        wallG.moveTo(wx - wallW / 2 + j, wy - wallH / 2);
        wallG.lineTo(wx - wallW / 2 + j, wy + wallH / 2);
        wallG.strokePath();
      }
    }

    // Red crystal shards
    const crystalG = this.scene.add.graphics().setDepth(2.6);
    for (let i = 0; i < 10; i++) {
      const cx = rng.between(40, mapW - 40);
      const cy = rng.between(40, MAP_AREA_HEIGHT - 40);
      if (this._isNearPath(cx, cy, 25)) continue;

      const shardH = rng.between(8, 18);
      const shardW = rng.between(4, 8);
      crystalG.fillStyle(0xcc2222, 0.5);
      crystalG.fillTriangle(cx, cy - shardH, cx - shardW / 2, cy, cx + shardW / 2, cy);
      // Highlight edge
      crystalG.fillStyle(0xff4444, 0.25);
      crystalG.fillTriangle(cx, cy - shardH, cx - shardW / 4, cy - shardH / 3, cx - shardW / 2, cy);

      // Red glow
      const sGlow = this.scene.add.circle(cx, cy - shardH / 2, shardW + 4, 0xff2222, 0.04).setDepth(2.5);
      this.scene.tweens.add({
        targets: sGlow,
        alpha: { from: 0.02, to: 0.1 },
        duration: 2000 + rng.frac() * 2000,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 1500,
      });
    }

    // Smoke/fire effects (dark particles rising)
    for (let i = 0; i < 12; i++) {
      const sx = rng.between(30, mapW - 30);
      const sy = rng.between(30, MAP_AREA_HEIGHT - 30);
      const smoke = this.scene.add.circle(sx, sy, 2 + rng.frac() * 3, 0x1a1a2a, 0.15).setDepth(2.7);
      this.scene.tweens.add({
        targets: smoke,
        alpha: { from: 0.1, to: 0 },
        y: sy - 20 - rng.frac() * 30,
        x: sx + rng.between(-10, 10),
        scaleX: { from: 1, to: 2 },
        scaleY: { from: 1, to: 2 },
        duration: 3000 + rng.frac() * 3000,
        repeat: -1, ease: 'Sine.easeOut',
        delay: rng.frac() * 2000,
      });
    }

    // Chains hanging (thin gray lines with small links)
    const chainG = this.scene.add.graphics().setDepth(2.8);
    for (let i = 0; i < 8; i++) {
      const cx = rng.between(40, mapW - 40);
      const cy = rng.between(10, 50);
      const chainLen = rng.between(30, 70);

      chainG.lineStyle(1, 0x6a6a7a, 0.35);
      chainG.beginPath();
      chainG.moveTo(cx, cy);
      // Zigzag chain links
      for (let l = 0; l < chainLen; l += 6) {
        const lx = cx + ((l / 6) % 2 === 0 ? 2 : -2);
        chainG.lineTo(lx, cy + l);
      }
      chainG.strokePath();

      // Small link circles
      for (let l = 0; l < chainLen; l += 6) {
        chainG.fillStyle(0x7a7a8a, 0.25);
        chainG.fillCircle(cx, cy + l, 1.5);
      }
    }
  }

  _drawNeverseenDecorations(rng, shadowG) {
    const mapW = this.stageData.mapWidth || GAME_WIDTH;

    // Dead, dark twisted trees
    const bigTrees = this._generateTreePositions(rng, 18);

    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > mapW - 44 || pos.y < 50 || pos.y > 600;
      const shadowSize = isEdge ? 52 + rng.frac() * 16 : 40 + rng.frac() * 12;
      shadowG.fillStyle(0x0a0510, 0.2 + rng.frac() * 0.1);
      shadowG.fillEllipse(pos.x + 7, pos.y + 12, shadowSize * 1.4, shadowSize * 0.85);
    });

    bigTrees.forEach((pos) => {
      const isEdge = pos.x < 50 || pos.x > mapW - 44 || pos.y < 50 || pos.y > 600;
      const size = isEdge ? 110 + rng.frac() * 30 : 88 + rng.frac() * 20;
      const depth = isEdge ? 3 : 32;

      const img = this.scene.add.image(pos.x, pos.y, 'tileset', 130)
        .setDisplaySize(size, size).setDepth(depth)
        .setAlpha(0.7).setTint(0x221122);

      this.scene.tweens.add({
        targets: img,
        angle: { from: -1, to: 1 },
        duration: 3500 + rng.frac() * 2500,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        delay: rng.frac() * 1500,
      });

      // Dead branches
      this._drawDeadTreeBranches(pos, size, depth, rng);
    });

    // Dark rocks
    const rocks = this._generateRockPositions(rng, 12);
    rocks.forEach((pos) => {
      shadowG.fillStyle(0x0a0510, 0.15);
      shadowG.fillEllipse(pos.x + 4, pos.y + 5, pos.s * 0.9, pos.s * 0.45);
    });
    rocks.forEach((pos) => {
      this.scene.add.image(pos.x, pos.y, 'tileset', pos.f)
        .setDisplaySize(pos.s, pos.s).setAlpha(0.55).setDepth(2)
        .setTint(0x3a2a3a);
    });

    this._drawForegroundTrees(rng, 'neverseen');
  }

  drawBase() {
    const base = this.stageData.base;
    const chapter = this.stageData.chapter;

    // Select base texture and glow color per chapter
    let baseTexture = 'base_foxfire';
    let glowColor = 0xffd740;
    let labelText = '폭스파이어';
    let labelColor = '#ffd740';

    if (chapter === '잃어버린 도시') {
      baseTexture = 'base_lostcity';
      glowColor = 0xccddff;
      labelText = '에터날리아';
      labelColor = '#ccddff';
    } else if (chapter === '엑실리움') {
      baseTexture = 'base_exillium';
      glowColor = 0xcc8844;
      labelText = '엑실리움 캠프';
      labelColor = '#cc8844';
    } else if (chapter === '네버신 본거지') {
      baseTexture = 'base_neverseen';
      glowColor = 0x882244;
      labelText = '네버신 은신처';
      labelColor = '#ff6666';
    }

    // Base glow
    const glow = this.scene.add.circle(base.x, base.y, 50, glowColor, 0.08).setDepth(4);
    this.scene.tweens.add({
      targets: glow,
      alpha: { from: 0.04, to: 0.12 },
      duration: 2000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });

    // Base image
    this.scene.add.image(base.x, base.y, baseTexture)
      .setDisplaySize(76, 76).setDepth(5);

    // Chapter-specific animated effects
    if (chapter === '잃어버린 도시') {
      // Rising light sparkles
      for (let i = 0; i < 6; i++) {
        const sparkle = this.scene.add.circle(
          base.x + (Math.random() - 0.5) * 40,
          base.y + 20,
          1.5, 0xeeeeff, 0.6
        ).setDepth(5);
        this.scene.tweens.add({
          targets: sparkle,
          y: base.y - 30 - Math.random() * 20,
          alpha: 0,
          duration: 2000 + Math.random() * 1500,
          delay: i * 400,
          repeat: -1,
          onRepeat: () => {
            sparkle.x = base.x + (Math.random() - 0.5) * 40;
            sparkle.y = base.y + 20;
            sparkle.alpha = 0.6;
          },
        });
      }
    } else if (chapter === '엑실리움') {
      // Flickering campfire glow
      const campfire = this.scene.add.circle(base.x, base.y + 3, 8, 0xff8833, 0.25).setDepth(5);
      this.scene.tweens.add({
        targets: campfire,
        alpha: { from: 0.15, to: 0.35 },
        scaleX: { from: 0.9, to: 1.1 },
        scaleY: { from: 0.9, to: 1.15 },
        duration: 300 + Math.random() * 200,
        yoyo: true, repeat: -1,
        ease: 'Sine.easeInOut',
      });
    } else if (chapter === '네버신 본거지') {
      // Pulsing red eye glow
      const eyeGlow = this.scene.add.circle(base.x, base.y - 5, 12, 0xcc2222, 0.15).setDepth(5);
      this.scene.tweens.add({
        targets: eyeGlow,
        alpha: { from: 0.08, to: 0.25 },
        scale: { from: 0.9, to: 1.2 },
        duration: 1500, yoyo: true, repeat: -1,
        ease: 'Sine.easeInOut',
      });
      // Shadow wisps
      for (let i = 0; i < 4; i++) {
        const wisp = this.scene.add.ellipse(
          base.x + (i % 2 === 0 ? -1 : 1) * (15 + i * 5),
          base.y + (Math.random() - 0.5) * 20,
          6, 14, 0x1a0a2a, 0.2
        ).setDepth(5);
        this.scene.tweens.add({
          targets: wisp,
          y: wisp.y - 10 - Math.random() * 10,
          alpha: 0,
          duration: 2500 + Math.random() * 1000,
          delay: i * 500,
          yoyo: true, repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    } else {
      // Foxfire: rainbow light particles rotating around the base
      const rainbowColors = [0xff4444, 0xffaa44, 0xffff44, 0x44ff66, 0x4488ff, 0xaa44ff];
      rainbowColors.forEach((color, i) => {
        const angle = (i / rainbowColors.length) * Math.PI * 2;
        const radius = 28;
        const particle = this.scene.add.circle(
          base.x + Math.cos(angle) * radius,
          base.y + Math.sin(angle) * radius,
          2, color, 0.5
        ).setDepth(5);
        this.scene.tweens.add({
          targets: particle,
          angle: 360,
          duration: 4000,
          repeat: -1,
          ease: 'Linear',
          onUpdate: () => {
            const t = (Date.now() / 4000 + i / rainbowColors.length) % 1;
            const a = t * Math.PI * 2;
            particle.x = base.x + Math.cos(a) * radius;
            particle.y = base.y + Math.sin(a) * radius;
          },
        });
      });
    }

    // Label
    this.scene.add.text(base.x, base.y + 34, labelText, {
      fontSize: '9px', color: labelColor, fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(6);
  }
}
