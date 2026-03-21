import Phaser from 'phaser';
import { TILE_SIZE } from '../config.js';
import { TOWERS } from '../data/towers.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    const characters = ['sophie', 'keefe', 'fitz', 'biana', 'dex', 'tam', 'linh', 'wylie'];
    characters.forEach((name) => {
      this.load.image(`char_${name}`, `./characters/${name}.png`);       // full (menu)
      this.load.image(`face_${name}`, `./characters/faces/${name}.png`); // face crop (bar)
      this.load.image(`pixel_${name}`, `./characters/pixel/${name}.png`); // pixel (in-game)
    });

    // Kenney Tower Defense tilesheet (128x128 per tile, 23 cols x 13 rows)
    this.load.spritesheet('tileset', './assets/tilesheet.png', {
      frameWidth: 128, frameHeight: 128,
    });
  }

  create() {
    this.generateTileTextures();
    this.generateTreeTextures();
    this.generateTowerTextures();
    this.generateEnemyTextures();
    this.generateProjectileTextures();
    this.generateUITextures();
    this.scene.start('Menu');
  }

  // ─── TILES ───────────────────────────────────────────
  generateTileTextures() {
    const s = TILE_SIZE;

    // ── Grass tile (lush multi-tone) ──
    for (let variant = 0; variant < 4; variant++) {
      const g = this.make.graphics({ add: false });
      const baseGreens = [0x4a8a3a, 0x3d7a30, 0x458838, 0x3a7530];
      g.fillStyle(baseGreens[variant]);
      g.fillRect(0, 0, s, s);

      // Grass texture patches
      for (let i = 0; i < 20; i++) {
        const px = Phaser.Math.Between(0, s);
        const py = Phaser.Math.Between(0, s);
        const patchColors = [0x55aa44, 0x4d9940, 0x3d8830, 0x5ab848, 0x468a3a];
        g.fillStyle(Phaser.Utils.Array.GetRandom(patchColors), 0.4 + Math.random() * 0.3);
        g.fillCircle(px, py, Phaser.Math.Between(3, 10));
      }

      // Small grass blades
      for (let i = 0; i < 8; i++) {
        const bx = Phaser.Math.Between(4, s - 4);
        const by = Phaser.Math.Between(4, s - 4);
        g.fillStyle(0x5ec850, 0.3 + Math.random() * 0.3);
        g.fillRect(bx, by, 1, Phaser.Math.Between(2, 5));
      }

      // Occasional tiny flowers
      if (variant === 0 || variant === 2) {
        for (let i = 0; i < 2; i++) {
          const fx = Phaser.Math.Between(8, s - 8);
          const fy = Phaser.Math.Between(8, s - 8);
          const flowerColors = [0xff88aa, 0xffdd44, 0xaaaaff, 0xffffff];
          g.fillStyle(Phaser.Utils.Array.GetRandom(flowerColors), 0.6);
          g.fillCircle(fx, fy, 2);
          g.fillStyle(0x55aa44, 0.5);
          g.fillRect(fx, fy + 2, 1, 3);
        }
      }

      g.generateTexture(`tile_grass_${variant}`, s, s);
      g.destroy();
    }

    // ── Path tile (dirt with pebbles) ──
    for (let variant = 0; variant < 3; variant++) {
      const g = this.make.graphics({ add: false });
      const baseDirts = [0xc4a46a, 0xb8985e, 0xccaa70];
      g.fillStyle(baseDirts[variant]);
      g.fillRect(0, 0, s, s);

      // Sand/dirt texture
      for (let i = 0; i < 15; i++) {
        const px = Phaser.Math.Between(0, s);
        const py = Phaser.Math.Between(0, s);
        const dirtShades = [0xd4b47a, 0xb89858, 0xc8a868, 0xaa8848];
        g.fillStyle(Phaser.Utils.Array.GetRandom(dirtShades), 0.3 + Math.random() * 0.3);
        g.fillCircle(px, py, Phaser.Math.Between(2, 8));
      }

      // Small pebbles
      for (let i = 0; i < 4; i++) {
        const rx = Phaser.Math.Between(6, s - 6);
        const ry = Phaser.Math.Between(6, s - 6);
        g.fillStyle(0x887755, 0.4);
        g.fillEllipse(rx, ry, Phaser.Math.Between(3, 6), Phaser.Math.Between(2, 4));
      }

      g.generateTexture(`tile_path_${variant}`, s, s);
      g.destroy();
    }

    // ── Path border tiles (grass-to-path transition) ──
    const dirs = ['top', 'bottom', 'left', 'right'];
    dirs.forEach((dir) => {
      const g = this.make.graphics({ add: false });
      // Base is path
      g.fillStyle(0xc4a46a);
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 8; i++) {
        g.fillStyle(0xd4b47a, 0.3);
        g.fillCircle(Phaser.Math.Between(0, s), Phaser.Math.Between(0, s), Phaser.Math.Between(2, 6));
      }

      // Grass edge with organic irregular border
      g.fillStyle(0x4a8a3a);
      if (dir === 'top') {
        for (let x = 0; x < s; x += 2) {
          const h = 12 + Math.sin(x * 0.3) * 5 + Math.sin(x * 0.7) * 3;
          g.fillRect(x, 0, 2, h);
        }
        g.fillStyle(0x55aa44, 0.5);
        for (let x = 0; x < s; x += 3) {
          const h = 10 + Math.sin(x * 0.3) * 5;
          g.fillRect(x, h - 2, 1, 3);
        }
      } else if (dir === 'bottom') {
        for (let x = 0; x < s; x += 2) {
          const h = 12 + Math.sin(x * 0.3) * 5 + Math.sin(x * 0.7) * 3;
          g.fillRect(x, s - h, 2, h);
        }
      } else if (dir === 'left') {
        for (let y = 0; y < s; y += 2) {
          const w = 12 + Math.sin(y * 0.3) * 5 + Math.sin(y * 0.7) * 3;
          g.fillRect(0, y, w, 2);
        }
      } else {
        for (let y = 0; y < s; y += 2) {
          const w = 12 + Math.sin(y * 0.3) * 5 + Math.sin(y * 0.7) * 3;
          g.fillRect(s - w, y, w, 2);
        }
      }
      // Dark border line
      g.fillStyle(0x6a5a3a, 0.6);
      if (dir === 'top') {
        for (let x = 0; x < s; x += 2) {
          const h = 12 + Math.sin(x * 0.3) * 5 + Math.sin(x * 0.7) * 3;
          g.fillRect(x, h - 1, 2, 2);
        }
      } else if (dir === 'bottom') {
        for (let x = 0; x < s; x += 2) {
          const h = 12 + Math.sin(x * 0.3) * 5 + Math.sin(x * 0.7) * 3;
          g.fillRect(x, s - h, 2, 2);
        }
      } else if (dir === 'left') {
        for (let y = 0; y < s; y += 2) {
          const w = 12 + Math.sin(y * 0.3) * 5 + Math.sin(y * 0.7) * 3;
          g.fillRect(w - 1, y, 2, 2);
        }
      } else {
        for (let y = 0; y < s; y += 2) {
          const w = 12 + Math.sin(y * 0.3) * 5 + Math.sin(y * 0.7) * 3;
          g.fillRect(s - w, y, 2, 2);
        }
      }
      g.generateTexture(`tile_path_edge_${dir}`, s, s);
      g.destroy();
    });

    // ── Blocked tile (dark stone) ──
    const blocked = this.make.graphics({ add: false });
    blocked.fillStyle(0x3a3545);
    blocked.fillRect(0, 0, s, s);
    for (let i = 0; i < 6; i++) {
      blocked.fillStyle(0x44404f, 0.4);
      blocked.fillRect(
        Phaser.Math.Between(2, s - 12), Phaser.Math.Between(2, s - 12),
        Phaser.Math.Between(6, 14), Phaser.Math.Between(4, 10),
      );
    }
    blocked.generateTexture('tile_blocked', s, s);
    blocked.destroy();

    // ── Tower platform (wooden base) ──
    const platform = this.make.graphics({ add: false });
    const pw = 56;
    const ph = 40;
    // Stone/wood circular platform
    platform.fillStyle(0x8a7a5a);
    platform.fillEllipse(pw / 2, ph - 8, pw - 4, 20);
    platform.fillStyle(0x9a8a68);
    platform.fillEllipse(pw / 2, ph - 12, pw - 8, 16);
    platform.fillStyle(0xaa9a78);
    platform.fillEllipse(pw / 2, ph - 14, pw - 14, 10);
    // Stone rim
    platform.lineStyle(2, 0x6a5a3a, 0.6);
    platform.strokeEllipse(pw / 2, ph - 8, pw - 4, 20);
    // Top surface highlight
    platform.fillStyle(0xbbaa88, 0.3);
    platform.fillEllipse(pw / 2, ph - 16, pw - 20, 8);
    platform.generateTexture('tower_platform', pw, ph);
    platform.destroy();

    // ── Base: Foxfire Crystal Academy ──
    {
      const g = this.make.graphics({ add: false });
      const s = 90;
      const cx = s / 2, cy = s / 2;
      // Glowing aura
      g.fillStyle(0xffd740, 0.06);
      g.fillCircle(cx, cy, 42);
      g.fillStyle(0xccddee, 0.05);
      g.fillCircle(cx, cy, 38);
      // Glass/crystal walls (semi-transparent overlapping rectangles)
      g.fillStyle(0xccddee, 0.25);
      g.fillRect(cx - 22, cy - 16, 44, 34);
      g.fillStyle(0xaabbcc, 0.2);
      g.fillRect(cx - 18, cy - 20, 36, 38);
      g.fillStyle(0xddeeff, 0.18);
      g.fillRect(cx - 14, cy - 12, 28, 30);
      // Grand crystal pyramid (main triangular shape)
      g.fillStyle(0xccddee, 0.9);
      g.fillTriangle(cx, cy - 36, cx - 28, cy + 18, cx + 28, cy + 18);
      // Inner diamond facet
      g.fillStyle(0xddeeff, 0.7);
      g.fillTriangle(cx, cy - 28, cx - 20, cy + 12, cx + 20, cy + 12);
      // Shimmering silver highlight
      g.fillStyle(0xeef4ff, 0.5);
      g.fillTriangle(cx, cy - 22, cx - 12, cy + 6, cx + 12, cy + 6);
      // Golden crest emblem at center
      g.fillStyle(0xffd740, 0.9);
      g.fillCircle(cx, cy - 4, 7);
      g.fillStyle(0xffec80, 0.8);
      g.fillCircle(cx, cy - 4, 4);
      // Gold trim lines
      g.lineStyle(1, 0xffd740, 0.7);
      g.lineBetween(cx, cy - 36, cx - 28, cy + 18);
      g.lineBetween(cx, cy - 36, cx + 28, cy + 18);
      g.lineBetween(cx - 28, cy + 18, cx + 28, cy + 18);
      // Rainbow prism light effects
      const prismColors = [0xff4444, 0x4488ff, 0x44ff66, 0xffdd44, 0xff66cc, 0x44ffff];
      prismColors.forEach((c, i) => {
        const angle = (i / prismColors.length) * Math.PI * 2;
        const r = 16;
        g.fillStyle(c, 0.6);
        g.fillCircle(cx + Math.cos(angle) * r, cy - 4 + Math.sin(angle) * r, 2);
      });
      // Base platform
      g.fillStyle(0xbbbbcc, 0.5);
      g.fillEllipse(cx, cy + 22, 50, 12);
      g.generateTexture('base_foxfire', s, s);
      g.destroy();
    }

    // ── Base: Lost Cities (Eternalia) ──
    {
      const g = this.make.graphics({ add: false });
      const s = 90;
      const cx = s / 2, cy = s / 2;
      // Luminous glow
      g.fillStyle(0xccddff, 0.07);
      g.fillCircle(cx, cy, 42);
      g.fillStyle(0xeeeeff, 0.05);
      g.fillCircle(cx, cy, 36);
      // Base platform (gold trim)
      g.fillStyle(0xffd740, 0.4);
      g.fillEllipse(cx, cy + 24, 56, 14);
      g.fillStyle(0xeeeeff, 0.5);
      g.fillEllipse(cx, cy + 22, 50, 10);
      // Domed structure at center (large rounded rect)
      g.fillStyle(0xeeeeff, 0.85);
      g.fillRoundedRect(cx - 18, cy - 8, 36, 30, { tl: 16, tr: 16, bl: 2, br: 2 });
      // Gold dome trim
      g.lineStyle(1.5, 0xffd740, 0.7);
      g.strokeRoundedRect(cx - 18, cy - 8, 36, 30, { tl: 16, tr: 16, bl: 2, br: 2 });
      // Crystal spires (3 tall narrow triangles)
      g.fillStyle(0xccddff, 0.9);
      g.fillTriangle(cx - 20, cy - 6, cx - 26, cy + 18, cx - 14, cy + 18); // left spire
      g.fillStyle(0xeeeeff, 0.95);
      g.fillTriangle(cx, cy - 34, cx - 8, cy + 2, cx + 8, cy + 2);         // center spire (tallest)
      g.fillStyle(0xccddff, 0.9);
      g.fillTriangle(cx + 20, cy - 6, cx + 14, cy + 18, cx + 26, cy + 18); // right spire
      // Spire highlights
      g.fillStyle(0xffffff, 0.4);
      g.fillTriangle(cx, cy - 28, cx - 3, cy - 2, cx + 3, cy - 2);
      // Gold tips on spires
      g.fillStyle(0xffd740, 0.9);
      g.fillCircle(cx, cy - 34, 2.5);
      g.fillCircle(cx - 20, cy - 6, 2);
      g.fillCircle(cx + 20, cy - 6, 2);
      // Windows (warm glow)
      g.fillStyle(0xffd740, 0.6);
      g.fillCircle(cx, cy + 4, 4);
      g.fillCircle(cx - 8, cy + 10, 2.5);
      g.fillCircle(cx + 8, cy + 10, 2.5);
      // Iridescent shimmer dots
      const shimmerColors = [0xff8888, 0x88ff88, 0x8888ff, 0xffff88, 0xff88ff, 0x88ffff];
      shimmerColors.forEach((c, i) => {
        const angle = (i / shimmerColors.length) * Math.PI * 2 + 0.3;
        g.fillStyle(c, 0.35);
        g.fillCircle(cx + Math.cos(angle) * 22, cy - 2 + Math.sin(angle) * 18, 1.5);
      });
      // Precious metal trim lines
      g.lineStyle(1, 0xffd740, 0.5);
      g.lineBetween(cx - 26, cy + 18, cx + 26, cy + 18);
      g.generateTexture('base_lostcity', s, s);
      g.destroy();
    }

    // ── Base: Exillium Outcast Camp ──
    {
      const g = this.make.graphics({ add: false });
      const s = 90;
      const cx = s / 2, cy = s / 2;
      // Dim campfire glow
      g.fillStyle(0xcc8844, 0.06);
      g.fillCircle(cx, cy + 4, 34);
      // Rough stone base (irregular)
      g.fillStyle(0x555544, 0.9);
      g.fillRect(cx - 22, cy - 10, 44, 32);
      g.fillStyle(0x443333, 0.85);
      g.fillRect(cx - 18, cy - 14, 36, 8);
      g.fillStyle(0x665544, 0.8);
      g.fillRect(cx - 20, cy + 12, 40, 10);
      // Rough stone wall texture (irregular blocks)
      g.fillStyle(0x4a4438, 0.7);
      g.fillRect(cx - 20, cy - 8, 14, 10);
      g.fillRect(cx + 2, cy - 8, 16, 10);
      g.fillRect(cx - 16, cy + 4, 12, 8);
      g.fillRect(cx + 6, cy + 2, 14, 10);
      // Stone lines
      g.lineStyle(1, 0x333322, 0.4);
      g.lineBetween(cx - 22, cy, cx + 22, cy);
      g.lineBetween(cx - 18, cy - 6, cx + 18, cy - 6);
      g.lineBetween(cx, cy - 14, cx, cy + 22);
      // Wooden posts/stakes around perimeter
      g.fillStyle(0x6a5030);
      g.fillRect(cx - 26, cy - 16, 4, 34);
      g.fillRect(cx + 22, cy - 16, 4, 34);
      g.fillRect(cx - 14, cy - 20, 3, 10);
      g.fillRect(cx + 11, cy - 20, 3, 10);
      g.fillRect(cx - 26, cy + 14, 52, 3);
      // Stake tops (pointed)
      g.fillStyle(0x7a6040);
      g.fillTriangle(cx - 26, cy - 16, cx - 22, cy - 16, cx - 24, cy - 22);
      g.fillTriangle(cx + 22, cy - 16, cx + 26, cy - 16, cx + 24, cy - 22);
      // Tattered banner/flag on top
      g.fillStyle(0x7a5533, 0.8);
      g.fillRect(cx, cy - 28, 2, 16);
      g.fillStyle(0x884422, 0.7);
      g.fillTriangle(cx + 2, cy - 28, cx + 2, cy - 18, cx + 14, cy - 22);
      // Ragged edge on banner
      g.fillStyle(0x000000, 0.0);
      g.fillTriangle(cx + 10, cy - 28, cx + 14, cy - 22, cx + 12, cy - 25);
      // Campfire glow at center
      g.fillStyle(0xff8833, 0.5);
      g.fillCircle(cx, cy + 4, 5);
      g.fillStyle(0xffaa44, 0.7);
      g.fillCircle(cx, cy + 4, 3);
      g.fillStyle(0xffdd66, 0.8);
      g.fillCircle(cx, cy + 4, 1.5);
      g.generateTexture('base_exillium', s, s);
      g.destroy();
    }

    // ── Base: Neverseen Shadow Lair ──
    {
      const g = this.make.graphics({ add: false });
      const s = 90;
      const cx = s / 2, cy = s / 2;
      // Shadow aura
      g.fillStyle(0x1a0a2a, 0.1);
      g.fillCircle(cx, cy, 42);
      g.fillStyle(0x442244, 0.08);
      g.fillCircle(cx, cy, 36);
      // Dark stone columns flanking entrance
      g.fillStyle(0x2a1a3a, 0.95);
      g.fillRect(cx - 28, cy - 18, 10, 40);
      g.fillRect(cx + 18, cy - 18, 10, 40);
      // Column caps
      g.fillStyle(0x3a2a4a, 0.9);
      g.fillRect(cx - 30, cy - 22, 14, 6);
      g.fillRect(cx + 16, cy - 22, 14, 6);
      g.fillRect(cx - 30, cy + 18, 14, 6);
      g.fillRect(cx + 16, cy + 18, 14, 6);
      // Dark cave entrance (arch shape)
      g.fillStyle(0x0a0010, 0.95);
      g.fillRoundedRect(cx - 18, cy - 14, 36, 36, { tl: 18, tr: 18, bl: 0, br: 0 });
      // Inner cave darkness
      g.fillStyle(0x050008, 0.9);
      g.fillRoundedRect(cx - 14, cy - 10, 28, 28, { tl: 14, tr: 14, bl: 0, br: 0 });
      // Purple/red glow from inside
      g.fillStyle(0x882244, 0.3);
      g.fillRoundedRect(cx - 10, cy, 20, 18, { tl: 6, tr: 6, bl: 0, br: 0 });
      g.fillStyle(0xaa3355, 0.15);
      g.fillRoundedRect(cx - 14, cy + 4, 28, 14, { tl: 4, tr: 4, bl: 0, br: 0 });
      // Giant red eye symbol (Neverseen emblem)
      g.fillStyle(0xcc2222, 0.9);
      g.fillEllipse(cx, cy - 6, 18, 10);
      // Eye pupil
      g.fillStyle(0x220000, 0.95);
      g.fillCircle(cx, cy - 6, 4);
      // Eye highlight
      g.fillStyle(0xff4444, 0.6);
      g.fillCircle(cx + 2, cy - 8, 1.5);
      // Eye corners (pointed)
      g.fillStyle(0xcc2222, 0.8);
      g.fillTriangle(cx - 12, cy - 6, cx - 9, cy - 10, cx - 9, cy - 2);
      g.fillTriangle(cx + 12, cy - 6, cx + 9, cy - 10, cx + 9, cy - 2);
      // Chain decorations (thin gray lines)
      g.lineStyle(1, 0x666666, 0.5);
      g.lineBetween(cx - 28, cy - 10, cx - 18, cy - 4);
      g.lineBetween(cx + 28, cy - 10, cx + 18, cy - 4);
      g.lineBetween(cx - 26, cy + 6, cx - 18, cy + 10);
      g.lineBetween(cx + 26, cy + 6, cx + 18, cy + 10);
      // Chain links (small circles)
      g.lineStyle(1, 0x777777, 0.4);
      g.strokeCircle(cx - 23, cy - 7, 2);
      g.strokeCircle(cx + 23, cy - 7, 2);
      // Shadow wisps (dark translucent arcs)
      g.fillStyle(0x1a0a2a, 0.2);
      g.fillEllipse(cx - 20, cy - 10, 10, 20);
      g.fillEllipse(cx + 20, cy - 10, 10, 20);
      g.fillStyle(0x2a1a3a, 0.15);
      g.fillEllipse(cx, cy + 20, 40, 8);
      // Base ground
      g.fillStyle(0x1a0a2a, 0.6);
      g.fillEllipse(cx, cy + 24, 56, 12);
      g.generateTexture('base_neverseen', s, s);
      g.destroy();
    }
  }

  // ─── TREES ───────────────────────────────────────────
  generateTreeTextures() {
    // Large lush tree (like reference images - round layered canopy)
    for (let variant = 0; variant < 3; variant++) {
      const g = this.make.graphics({ add: false });
      const tw = 80;
      const th = 90;

      // Trunk
      g.fillStyle(0x5a4030);
      g.fillRect(tw / 2 - 6, th - 30, 12, 30);
      g.fillStyle(0x6a5040);
      g.fillRect(tw / 2 - 4, th - 28, 8, 26);
      // Trunk details
      g.lineStyle(1, 0x4a3020, 0.4);
      g.lineBetween(tw / 2 - 2, th - 26, tw / 2 - 2, th - 4);
      g.lineBetween(tw / 2 + 2, th - 24, tw / 2 + 3, th - 6);

      // Root bumps
      g.fillStyle(0x5a4030);
      g.fillEllipse(tw / 2 - 8, th - 4, 10, 6);
      g.fillEllipse(tw / 2 + 8, th - 4, 10, 6);

      // Canopy layers (back to front, dark to light)
      const canopyColors = [
        [0x2a6a22, 0x307828, 0x388830],
        [0x286620, 0x2e7226, 0x36822e],
        [0x2c6e24, 0x32782a, 0x3a8a32],
      ];
      const colors = canopyColors[variant];

      // Back shadow canopy
      g.fillStyle(0x1a4a15, 0.6);
      g.fillCircle(tw / 2, th - 44, 32);

      // Main canopy layers
      g.fillStyle(colors[0]);
      g.fillCircle(tw / 2 - 10, th - 40, 24);
      g.fillCircle(tw / 2 + 12, th - 42, 22);
      g.fillCircle(tw / 2, th - 52, 26);

      g.fillStyle(colors[1]);
      g.fillCircle(tw / 2 - 6, th - 46, 20);
      g.fillCircle(tw / 2 + 8, th - 48, 18);
      g.fillCircle(tw / 2 + 2, th - 56, 22);

      // Light top highlights
      g.fillStyle(colors[2]);
      g.fillCircle(tw / 2 - 4, th - 54, 14);
      g.fillCircle(tw / 2 + 6, th - 52, 12);

      // Highlight spots (sunlight)
      g.fillStyle(0x55bb44, 0.3);
      g.fillCircle(tw / 2 - 8, th - 58, 8);
      g.fillCircle(tw / 2 + 4, th - 56, 6);

      // Shadow underneath
      g.fillStyle(0x000000, 0.15);
      g.fillEllipse(tw / 2, th - 2, 30, 8);

      g.generateTexture(`tree_large_${variant}`, tw, th);
      g.destroy();
    }

    // Small bush
    const bush = this.make.graphics({ add: false });
    bush.fillStyle(0x000000, 0.1);
    bush.fillEllipse(20, 26, 28, 8);
    bush.fillStyle(0x2a6a22);
    bush.fillCircle(12, 18, 10);
    bush.fillCircle(22, 16, 12);
    bush.fillCircle(30, 18, 9);
    bush.fillStyle(0x358830);
    bush.fillCircle(16, 14, 8);
    bush.fillCircle(24, 13, 9);
    bush.fillStyle(0x44aa3a, 0.4);
    bush.fillCircle(20, 12, 5);
    bush.generateTexture('bush', 40, 30);
    bush.destroy();

    // Rock cluster
    const rock = this.make.graphics({ add: false });
    rock.fillStyle(0x000000, 0.1);
    rock.fillEllipse(16, 22, 24, 6);
    rock.fillStyle(0x666658);
    rock.fillEllipse(16, 16, 22, 14);
    rock.fillStyle(0x777768);
    rock.fillEllipse(14, 14, 16, 10);
    rock.fillStyle(0x888878, 0.4);
    rock.fillEllipse(12, 12, 8, 5);
    // Small rock next to it
    rock.fillStyle(0x5a5a4a);
    rock.fillEllipse(26, 19, 8, 6);
    rock.generateTexture('rock_cluster', 32, 26);
    rock.destroy();

    // Flower patch
    const flowers = this.make.graphics({ add: false });
    const flowerColors = [0xff88aa, 0xffdd44, 0xaaaaff, 0xff7799, 0xffcc33];
    for (let i = 0; i < 5; i++) {
      const fx = 4 + i * 5 + Phaser.Math.Between(-2, 2);
      const fy = 8 + Phaser.Math.Between(-3, 3);
      // Stem
      flowers.fillStyle(0x44883a, 0.7);
      flowers.fillRect(fx, fy, 1, 5);
      // Petals
      flowers.fillStyle(flowerColors[i], 0.8);
      flowers.fillCircle(fx, fy, 2.5);
      flowers.fillStyle(0xffff88, 0.6);
      flowers.fillCircle(fx, fy, 1);
    }
    flowers.generateTexture('flower_patch', 30, 16);
    flowers.destroy();

    // Water tile
    const water = this.make.graphics({ add: false });
    const ws = TILE_SIZE;
    water.fillStyle(0x2a6aaa);
    water.fillRect(0, 0, ws, ws);
    for (let i = 0; i < 6; i++) {
      water.fillStyle(0x3a7abb, 0.3 + Math.random() * 0.2);
      water.fillEllipse(
        Phaser.Math.Between(4, ws - 4), Phaser.Math.Between(4, ws - 4),
        Phaser.Math.Between(8, 20), Phaser.Math.Between(4, 8),
      );
    }
    // Sparkle
    water.fillStyle(0xaaddff, 0.3);
    water.fillCircle(ws / 3, ws / 3, 3);
    water.fillCircle(ws * 2 / 3, ws * 2 / 3, 2);
    water.generateTexture('tile_water', ws, ws);
    water.destroy();
  }

  // ─── TOWERS — pixel art chibi sprites for in-game map ──
  generateTowerTextures() {
    const W = 48;
    const H = 56;

    const chars = {
      sophie: {
        skin: 0xf8dcc8, skinShade: 0xe8c8b0, hair: 0xd4aa58, hairDark: 0xb88a38, hairLight: 0xecc878,
        outfit1: 0x4a7acc, outfit2: 0x3a5aaa, outfitLight: 0x6a9aee, outfitDark: 0x2a4a88,
        accent: 0xffd740, eyes: 0x886633, hairStyle: 'long',
        weapon: 'orb', weaponColor: 0x5a9aff, isElf: true,
      },
      keefe: {
        skin: 0xf8dcc8, skinShade: 0xe8c8b0, hair: 0xece0a8, hairDark: 0xd4c888, hairLight: 0xfff0cc,
        outfit1: 0xcc6633, outfit2: 0x8a4422, outfitLight: 0xee8844, outfitDark: 0x6a3418,
        accent: 0xee7a4a, eyes: 0x4488cc, hairStyle: 'spiky',
        weapon: 'fire', weaponColor: 0xff8833, isElf: false,
      },
      fitz: {
        skin: 0xf0d8b8, skinShade: 0xdcc8a0, hair: 0x3a3040, hairDark: 0x2a2030, hairLight: 0x5a4a60,
        outfit1: 0x2a8aaa, outfit2: 0x1a6a8a, outfitLight: 0x4ac8e8, outfitDark: 0x0a4a6a,
        accent: 0x4ac8e8, eyes: 0x22aacc, hairStyle: 'short',
        weapon: 'crystal', weaponColor: 0x4ac8e8, isElf: true,
      },
      biana: {
        skin: 0xf0d8b8, skinShade: 0xdcc8a0, hair: 0x3a2a20, hairDark: 0x2a1a10, hairLight: 0x5a4a3a,
        outfit1: 0x9a58c8, outfit2: 0x6a2a8a, outfitLight: 0xcc88ee, outfitDark: 0x4a1a6a,
        accent: 0xd88aee, eyes: 0x22aacc, hairStyle: 'long',
        weapon: 'sparkle', weaponColor: 0xd88aee, isElf: true,
      },
      dex: {
        skin: 0xf8dcc8, skinShade: 0xe8c8b0, hair: 0xcc6633, hairDark: 0xaa4422, hairLight: 0xee8855,
        outfit1: 0x4a8a4a, outfit2: 0x2a6a2a, outfitLight: 0x6aaa6a, outfitDark: 0x1a4a1a,
        accent: 0x4aea6a, eyes: 0x886644, hairStyle: 'curly',
        weapon: 'gear', weaponColor: 0xccaa44, isElf: false,
      },
      tam: {
        skin: 0xe0c8a0, skinShade: 0xccb888, hair: 0x1a1a2a, hairDark: 0x0a0a1a, hairLight: 0x3a3a4a,
        outfit1: 0x3a2050, outfit2: 0x2a1040, outfitLight: 0x5a3a70, outfitDark: 0x1a0830,
        accent: 0x9a6aee, eyes: 0x4488cc, hairStyle: 'bangs',
        weapon: 'shadow', weaponColor: 0x6a3aaa, isElf: false,
      },
      linh: {
        skin: 0xe0c8a0, skinShade: 0xccb888, hair: 0x1a1a2a, hairDark: 0x0a0a1a, hairLight: 0x3a3a4a,
        outfit1: 0x5a9acc, outfit2: 0x3a7aaa, outfitLight: 0x8acaee, outfitDark: 0x2a5a88,
        accent: 0x4ac8ff, eyes: 0x4488cc, hairStyle: 'longStraight',
        weapon: 'water', weaponColor: 0x4ac8ff, isElf: false,
      },
      wylie: {
        skin: 0xc8a070, skinShade: 0xb08858, hair: 0x2a1a0a, hairDark: 0x1a0a00, hairLight: 0x4a3a2a,
        outfit1: 0xcc9a30, outfit2: 0xaa7a10, outfitLight: 0xeebb44, outfitDark: 0x886008,
        accent: 0xffd740, eyes: 0x886633, hairStyle: 'short',
        weapon: 'light', weaponColor: 0xffd740, isElf: false,
      },
    };

    Object.entries(chars).forEach(([key, c]) => {
      const g = this.make.graphics({ add: false });
      const cx = W / 2;

      // ── Shadow under feet ──
      g.fillStyle(0x000000, 0.18);
      g.fillEllipse(cx, H - 2, 22, 6);

      // ── Feet / boots (action pose — one forward, one back) ──
      // Back foot
      g.fillStyle(0x3a2a1a);
      g.fillRect(cx - 8, H - 7, 6, 5);
      g.fillStyle(0x4a3a2a);
      g.fillRect(cx - 7, H - 7, 4, 4);
      // Boot detail back
      g.fillStyle(0x5a4a3a, 0.5);
      g.fillRect(cx - 7, H - 5, 4, 1);
      // Front foot (slightly forward)
      g.fillStyle(0x3a2a1a);
      g.fillRect(cx + 3, H - 8, 6, 6);
      g.fillStyle(0x4a3a2a);
      g.fillRect(cx + 4, H - 8, 4, 5);
      // Boot detail front
      g.fillStyle(0x5a4a3a, 0.5);
      g.fillRect(cx + 4, H - 6, 4, 1);
      // Boot sole highlight
      g.fillStyle(0x2a1a0a);
      g.fillRect(cx - 8, H - 3, 6, 1);
      g.fillRect(cx + 3, H - 3, 6, 1);

      // ── Legs (dynamic pose) ──
      g.fillStyle(c.outfit2);
      g.fillRect(cx - 7, H - 16, 5, 10);
      g.fillRect(cx + 3, H - 17, 5, 10);
      // Leg seam detail
      g.fillStyle(c.outfitDark, 0.4);
      g.fillRect(cx - 5, H - 15, 1, 8);
      g.fillRect(cx + 5, H - 16, 1, 8);

      // ── Body / torso (slightly turned for action pose) ──
      g.fillStyle(c.outfit1);
      g.fillRect(cx - 9, H - 30, 19, 15);
      // Chest shading (left side darker for depth)
      g.fillStyle(c.outfitDark, 0.3);
      g.fillRect(cx - 9, H - 30, 4, 15);
      // Outfit highlight (right side lighter)
      g.fillStyle(c.outfitLight, 0.35);
      g.fillRect(cx + 4, H - 28, 4, 11);
      // Center fold line
      g.fillStyle(c.outfitDark, 0.2);
      g.fillRect(cx, H - 29, 1, 13);
      // Buttons
      g.fillStyle(c.accent, 0.8);
      g.fillRect(cx, H - 27, 2, 2);
      g.fillRect(cx, H - 23, 2, 2);
      // Collar V-shape
      g.fillStyle(c.outfitLight, 0.6);
      g.fillRect(cx - 3, H - 32, 2, 3);
      g.fillRect(cx + 2, H - 32, 2, 3);
      g.fillRect(cx - 1, H - 31, 3, 2);
      // Belt
      g.fillStyle(c.accent, 0.8);
      g.fillRect(cx - 9, H - 17, 19, 2);
      // Belt buckle
      g.fillStyle(0xffffff, 0.4);
      g.fillRect(cx - 1, H - 17, 3, 2);

      // ── Arms (action pose — one raised, one at side) ──
      // Left arm (at side)
      g.fillStyle(c.outfit1);
      g.fillRect(cx - 13, H - 28, 5, 11);
      g.fillStyle(c.outfitDark, 0.3);
      g.fillRect(cx - 13, H - 28, 2, 11);
      // Left hand
      g.fillStyle(c.skin);
      g.fillRect(cx - 13, H - 18, 5, 4);
      g.fillStyle(c.skinShade, 0.5);
      g.fillRect(cx - 13, H - 16, 5, 1);

      // Right arm (raised/extended for weapon)
      g.fillStyle(c.outfit1);
      g.fillRect(cx + 9, H - 30, 5, 8);
      g.fillRect(cx + 12, H - 24, 5, 5);
      // Right hand
      g.fillStyle(c.skin);
      g.fillRect(cx + 14, H - 20, 4, 4);
      g.fillStyle(c.skinShade, 0.5);
      g.fillRect(cx + 14, H - 18, 4, 1);

      // ── Head (larger for chibi 3:2 ratio) ──
      g.fillStyle(c.skin);
      g.fillRect(cx - 8, H - 44, 16, 14);
      // Face shading
      g.fillStyle(c.skinShade, 0.3);
      g.fillRect(cx - 8, H - 44, 3, 14);
      g.fillRect(cx + 5, H - 35, 3, 5);
      // Cheeks (blush)
      g.fillStyle(0xeebb99, 0.35);
      g.fillRect(cx - 7, H - 35, 3, 2);
      g.fillRect(cx + 5, H - 35, 3, 2);

      // ── Ears (elf ears for sophie, fitz, biana) ──
      if (c.isElf) {
        // Pointed elf ears
        g.fillStyle(c.skin);
        g.fillRect(cx - 11, H - 40, 3, 4);
        g.fillRect(cx + 9, H - 40, 3, 4);
        // Ear tips (pointed)
        g.fillRect(cx - 12, H - 42, 2, 3);
        g.fillRect(cx + 11, H - 42, 2, 3);
        // Inner ear
        g.fillStyle(c.skinShade, 0.5);
        g.fillRect(cx - 10, H - 39, 2, 2);
        g.fillRect(cx + 9, H - 39, 2, 2);
      }

      // ── Eyes (large expressive) ──
      // Whites
      g.fillStyle(0xffffff);
      g.fillRect(cx - 6, H - 40, 5, 4);
      g.fillRect(cx + 2, H - 40, 5, 4);
      // Iris
      g.fillStyle(c.eyes);
      g.fillRect(cx - 5, H - 40, 3, 4);
      g.fillRect(cx + 3, H - 40, 3, 4);
      // Pupil
      g.fillStyle(0x111111);
      g.fillRect(cx - 4, H - 39, 2, 3);
      g.fillRect(cx + 4, H - 39, 2, 3);
      // Eye shine (two highlights for depth)
      g.fillStyle(0xffffff, 0.9);
      g.fillRect(cx - 5, H - 40, 1, 1);
      g.fillRect(cx + 3, H - 40, 1, 1);
      g.fillStyle(0xffffff, 0.5);
      g.fillRect(cx - 3, H - 37, 1, 1);
      g.fillRect(cx + 5, H - 37, 1, 1);
      // Eyebrows
      g.fillStyle(c.hairDark, 0.7);
      g.fillRect(cx - 6, H - 42, 5, 1);
      g.fillRect(cx + 2, H - 42, 5, 1);

      // ── Nose ──
      g.fillStyle(c.skinShade, 0.4);
      g.fillRect(cx, H - 37, 1, 2);

      // ── Mouth (slight smile) ──
      g.fillStyle(0xcc8866, 0.6);
      g.fillRect(cx - 2, H - 34, 4, 1);
      g.fillStyle(0xbb7755, 0.3);
      g.fillRect(cx - 1, H - 33, 2, 1);

      // ── Hair ──
      g.fillStyle(c.hair);
      switch (c.hairStyle) {
        case 'long':
          // Top volume
          g.fillRect(cx - 9, H - 50, 18, 8);
          g.fillRect(cx - 10, H - 48, 20, 6);
          // Hair highlight
          g.fillStyle(c.hairLight, 0.5);
          g.fillRect(cx - 4, H - 50, 6, 3);
          g.fillRect(cx - 2, H - 49, 4, 2);
          // Sides hanging down
          g.fillStyle(c.hairDark);
          g.fillRect(cx - 11, H - 44, 4, 20);
          g.fillRect(cx + 8, H - 44, 4, 20);
          g.fillStyle(c.hair);
          g.fillRect(cx - 10, H - 44, 3, 18);
          g.fillRect(cx + 9, H - 44, 3, 18);
          // Hair highlight strands
          g.fillStyle(c.hairLight, 0.4);
          g.fillRect(cx - 9, H - 42, 1, 14);
          g.fillRect(cx + 10, H - 42, 1, 14);
          break;
        case 'longStraight':
          g.fillRect(cx - 9, H - 50, 18, 8);
          g.fillRect(cx - 10, H - 48, 20, 6);
          g.fillStyle(c.hairDark);
          g.fillRect(cx - 11, H - 44, 4, 22);
          g.fillRect(cx + 8, H - 44, 4, 22);
          // Hair highlight
          g.fillStyle(c.hairLight, 0.4);
          g.fillRect(cx - 4, H - 50, 5, 3);
          // Silver streak
          g.fillStyle(0xccccdd);
          g.fillRect(cx - 10, H - 48, 3, 20);
          // Streak highlight
          g.fillStyle(0xeeeeff, 0.4);
          g.fillRect(cx - 9, H - 47, 1, 16);
          break;
        case 'spiky':
          g.fillRect(cx - 9, H - 49, 18, 7);
          g.fillRect(cx - 10, H - 46, 20, 4);
          // Dramatic spikes
          g.fillRect(cx - 5, H - 54, 4, 5);
          g.fillRect(cx + 1, H - 53, 4, 4);
          g.fillRect(cx - 10, H - 52, 4, 4);
          g.fillRect(cx + 7, H - 51, 4, 3);
          g.fillRect(cx - 2, H - 56, 3, 4);
          // Hair highlight
          g.fillStyle(c.hairLight, 0.5);
          g.fillRect(cx - 4, H - 53, 2, 3);
          g.fillRect(cx + 2, H - 52, 2, 2);
          g.fillRect(cx - 1, H - 55, 2, 3);
          break;
        case 'short':
          g.fillRect(cx - 9, H - 49, 18, 7);
          g.fillRect(cx - 9, H - 44, 18, 3);
          // Hair texture/highlight
          g.fillStyle(c.hairLight, 0.4);
          g.fillRect(cx - 4, H - 49, 6, 3);
          g.fillRect(cx + 2, H - 47, 4, 2);
          break;
        case 'curly':
          g.fillRect(cx - 9, H - 50, 18, 7);
          g.fillRect(cx - 10, H - 48, 20, 5);
          // Curly bumps (more detail)
          g.fillRect(cx - 11, H - 50, 4, 4);
          g.fillRect(cx + 8, H - 50, 4, 4);
          g.fillRect(cx - 4, H - 53, 4, 4);
          g.fillRect(cx + 2, H - 53, 4, 4);
          g.fillRect(cx - 7, H - 52, 3, 3);
          g.fillRect(cx + 6, H - 51, 3, 3);
          // Hair highlight
          g.fillStyle(c.hairLight, 0.5);
          g.fillRect(cx - 3, H - 52, 2, 2);
          g.fillRect(cx + 3, H - 52, 2, 2);
          break;
        case 'bangs':
          g.fillRect(cx - 9, H - 50, 18, 7);
          g.fillRect(cx - 10, H - 48, 20, 5);
          // Silver-white bangs over one eye
          g.fillStyle(0xbbbbcc);
          g.fillRect(cx - 9, H - 47, 10, 6);
          g.fillStyle(0xddddee);
          g.fillRect(cx - 8, H - 46, 8, 4);
          // Bangs highlight
          g.fillStyle(0xeeeeff, 0.5);
          g.fillRect(cx - 6, H - 46, 4, 2);
          // Dark side accent
          g.fillStyle(c.hairDark);
          g.fillRect(cx + 5, H - 47, 4, 5);
          break;
      }

      // ── Weapon / special effect ──
      switch (c.weapon) {
        case 'orb':
          // Glow halo
          g.fillStyle(c.weaponColor, 0.15);
          g.fillCircle(cx + 17, H - 22, 10);
          g.fillStyle(c.weaponColor, 0.25);
          g.fillCircle(cx + 17, H - 22, 7);
          // Orb
          g.fillStyle(c.weaponColor, 0.9);
          g.fillCircle(cx + 17, H - 22, 5);
          // Inner glow
          g.fillStyle(0xffffff, 0.5);
          g.fillCircle(cx + 16, H - 23, 3);
          // Sparkle on orb
          g.fillStyle(0xffffff, 0.8);
          g.fillRect(cx + 15, H - 25, 1, 1);
          g.fillRect(cx + 19, H - 21, 1, 1);
          break;
        case 'fire':
          // Fire glow
          g.fillStyle(0xff4400, 0.15);
          g.fillCircle(cx + 16, H - 24, 10);
          // Flames (layered)
          g.fillStyle(0xff2200, 0.8);
          g.fillRect(cx + 13, H - 26, 6, 8);
          g.fillStyle(0xff6600, 0.9);
          g.fillRect(cx + 14, H - 29, 4, 7);
          g.fillStyle(0xff9900, 0.8);
          g.fillRect(cx + 15, H - 32, 3, 6);
          g.fillStyle(0xffcc00, 0.7);
          g.fillRect(cx + 15, H - 34, 2, 4);
          g.fillStyle(0xffee66, 0.6);
          g.fillRect(cx + 16, H - 35, 1, 3);
          // Sparks
          g.fillStyle(0xffff88, 0.7);
          g.fillRect(cx + 12, H - 32, 1, 1);
          g.fillRect(cx + 19, H - 30, 1, 1);
          g.fillRect(cx + 14, H - 36, 1, 1);
          g.fillStyle(0xff8844, 0.5);
          g.fillRect(cx + 11, H - 28, 1, 1);
          g.fillRect(cx + 20, H - 26, 1, 1);
          break;
        case 'crystal':
          // Crystal glow
          g.fillStyle(c.weaponColor, 0.15);
          g.fillCircle(cx + 17, H - 24, 9);
          // Crystal body
          g.fillStyle(c.weaponColor, 0.7);
          g.fillTriangle(cx + 17, H - 32, cx + 12, H - 18, cx + 22, H - 18);
          // Crystal facets
          g.fillStyle(0xffffff, 0.35);
          g.fillTriangle(cx + 17, H - 30, cx + 14, H - 20, cx + 17, H - 20);
          g.fillStyle(c.weaponColor, 0.4);
          g.fillTriangle(cx + 17, H - 30, cx + 17, H - 20, cx + 20, H - 20);
          // Beam line
          g.fillStyle(c.weaponColor, 0.5);
          g.fillRect(cx + 22, H - 24, 4, 2);
          g.fillStyle(c.weaponColor, 0.3);
          g.fillRect(cx + 22, H - 26, 3, 1);
          break;
        case 'sparkle':
          // Vanish particles (more and varied)
          g.fillStyle(c.weaponColor, 0.5);
          g.fillRect(cx - 16, H - 22, 2, 2);
          g.fillRect(cx + 18, H - 36, 2, 2);
          g.fillRect(cx - 12, H - 42, 2, 2);
          g.fillRect(cx + 20, H - 16, 2, 2);
          g.fillStyle(c.weaponColor, 0.7);
          g.fillRect(cx - 14, H - 32, 2, 2);
          g.fillRect(cx + 16, H - 26, 2, 2);
          // Star sparkles
          g.fillStyle(0xffffff, 0.6);
          g.fillRect(cx - 15, H - 22, 1, 3);
          g.fillRect(cx - 16, H - 21, 3, 1);
          g.fillRect(cx + 19, H - 36, 1, 3);
          g.fillRect(cx + 18, H - 35, 3, 1);
          break;
        case 'gear':
          // Gear glow
          g.fillStyle(0xccaa44, 0.12);
          g.fillCircle(cx + 17, H - 20, 10);
          // Mechanical gear (more teeth)
          g.fillStyle(0x997722);
          g.fillCircle(cx + 17, H - 20, 7);
          g.fillStyle(0xcc9944);
          g.fillCircle(cx + 17, H - 20, 5);
          g.fillStyle(0xeebb55, 0.6);
          g.fillCircle(cx + 17, H - 20, 3);
          g.fillStyle(0x886622);
          g.fillCircle(cx + 17, H - 20, 1.5);
          // Gear teeth
          g.fillStyle(0xaa8833);
          g.fillRect(cx + 10, H - 21, 2, 2);
          g.fillRect(cx + 22, H - 21, 2, 2);
          g.fillRect(cx + 16, H - 28, 2, 2);
          g.fillRect(cx + 16, H - 14, 2, 2);
          g.fillRect(cx + 11, H - 26, 2, 2);
          g.fillRect(cx + 21, H - 26, 2, 2);
          g.fillRect(cx + 11, H - 16, 2, 2);
          g.fillRect(cx + 21, H - 16, 2, 2);
          break;
        case 'shadow':
          // Dark aura glow
          g.fillStyle(0x2a0a3a, 0.12);
          g.fillCircle(cx, H - 24, 22);
          // Shadow tendrils (more dynamic)
          g.fillStyle(0x2a0a3a, 0.7);
          g.fillRect(cx - 18, H - 18, 3, 10);
          g.fillRect(cx + 17, H - 22, 3, 12);
          g.fillRect(cx - 16, H - 28, 2, 10);
          g.fillRect(cx + 15, H - 32, 2, 10);
          g.fillStyle(0x4a1a6a, 0.5);
          g.fillRect(cx - 20, H - 14, 2, 8);
          g.fillRect(cx + 19, H - 16, 2, 8);
          g.fillRect(cx - 14, H - 36, 2, 8);
          g.fillRect(cx + 13, H - 38, 2, 8);
          // Shadow wisps
          g.fillStyle(0x6a2aaa, 0.3);
          g.fillRect(cx - 18, H - 24, 1, 6);
          g.fillRect(cx + 20, H - 28, 1, 6);
          break;
        case 'water':
          // Water glow
          g.fillStyle(0x4ac8ff, 0.12);
          g.fillCircle(cx, H - 18, 18);
          // Water streams (flowing)
          g.fillStyle(0x3ab8ff, 0.6);
          g.fillRect(cx - 18, H - 16, 5, 4);
          g.fillRect(cx + 14, H - 16, 5, 4);
          g.fillStyle(0x6aeeff, 0.5);
          g.fillRect(cx - 16, H - 22, 4, 5);
          g.fillRect(cx + 14, H - 22, 4, 5);
          // Droplets
          g.fillStyle(0xaaeeff, 0.6);
          g.fillRect(cx - 14, H - 26, 2, 2);
          g.fillRect(cx + 16, H - 28, 2, 2);
          g.fillRect(cx - 12, H - 30, 2, 2);
          g.fillRect(cx + 18, H - 24, 2, 2);
          // Water sparkle
          g.fillStyle(0xffffff, 0.4);
          g.fillRect(cx - 17, H - 18, 1, 1);
          g.fillRect(cx + 16, H - 18, 1, 1);
          break;
        case 'light':
          // Golden glow halo
          g.fillStyle(0xffd740, 0.1);
          g.fillCircle(cx, H - 24, 22);
          g.fillStyle(0xffd740, 0.15);
          g.fillCircle(cx, H - 24, 16);
          // Light rays
          g.fillStyle(0xffd740, 0.5);
          g.fillRect(cx - 16, H - 26, 2, 10);
          g.fillRect(cx + 15, H - 26, 2, 10);
          g.fillStyle(0xffee66, 0.4);
          g.fillRect(cx - 18, H - 22, 2, 8);
          g.fillRect(cx + 17, H - 22, 2, 8);
          g.fillStyle(0xffffff, 0.3);
          g.fillRect(cx - 14, H - 32, 2, 6);
          g.fillRect(cx + 13, H - 32, 2, 6);
          // Light sparkles
          g.fillStyle(0xffffff, 0.5);
          g.fillRect(cx - 17, H - 28, 1, 1);
          g.fillRect(cx + 18, H - 20, 1, 1);
          g.fillRect(cx - 15, H - 18, 1, 1);
          break;
      }

      // ── 1px dark outline for definition ──
      // Head outline
      g.fillStyle(0x1a1a1a, 0.7);
      // Top of head
      g.fillRect(cx - 9, H - 45, 18, 1);
      // Left side of head
      g.fillRect(cx - 9, H - 44, 1, 14);
      // Right side of head
      g.fillRect(cx + 8, H - 44, 1, 14);
      // Body outline
      g.fillRect(cx - 10, H - 30, 1, 15);
      g.fillRect(cx + 10, H - 30, 1, 15);
      // Arm outlines
      g.fillRect(cx - 14, H - 28, 1, 14);
      g.fillRect(cx - 9, H - 28, 1, 10);
      // Leg outlines
      g.fillRect(cx - 8, H - 16, 1, 14);
      g.fillRect(cx + 8, H - 17, 1, 15);
      // Boot bottoms
      g.fillRect(cx - 8, H - 2, 6, 1);
      g.fillRect(cx + 3, H - 2, 6, 1);

      g.generateTexture(`sprite_${key}`, W, H);
      g.destroy();
    });
  }

  // ─── ENEMIES ─────────────────────────────────────────
  generateEnemyTextures() {
    // ── Grunt — Neverseen Agent (dark hooded figure, red eye emblem, dark sword, purple aura) ──
    const grunt = this.make.graphics({ add: false });
    const gw = 40, gh = 48;
    const gcx = gw / 2, gcy = gh / 2 + 2;

    // Purple aura splashes (behind character)
    grunt.fillStyle(0x7722aa, 0.2);
    grunt.fillCircle(gcx - 8, gcy + 4, 6);
    grunt.fillCircle(gcx + 10, gcy + 2, 5);
    grunt.fillCircle(gcx - 4, gcy - 8, 4);
    grunt.fillStyle(0x9933cc, 0.15);
    grunt.fillCircle(gcx + 6, gcy - 6, 5);
    grunt.fillCircle(gcx - 10, gcy - 2, 4);
    // Purple aura wisps
    grunt.fillStyle(0x8833bb, 0.25);
    grunt.fillRect(gcx - 14, gcy + 2, 3, 5);
    grunt.fillRect(gcx + 12, gcy, 3, 6);
    grunt.fillRect(gcx - 12, gcy - 8, 2, 4);
    grunt.fillRect(gcx + 11, gcy - 6, 2, 5);
    grunt.fillStyle(0xaa44dd, 0.15);
    grunt.fillRect(gcx - 16, gcy + 6, 2, 4);
    grunt.fillRect(gcx + 14, gcy + 4, 2, 3);

    // Shadow
    grunt.fillStyle(0x000000, 0.2);
    grunt.fillEllipse(gcx, gh - 3, 22, 6);

    // ── Cloak / robe body ──
    grunt.fillStyle(0x1a1a22);
    grunt.beginPath();
    grunt.moveTo(gcx - 10, gh - 5);
    grunt.lineTo(gcx + 10, gh - 5);
    grunt.lineTo(gcx + 8, gcy - 6);
    grunt.lineTo(gcx - 8, gcy - 6);
    grunt.closePath();
    grunt.fillPath();
    // Cloak highlight fold
    grunt.fillStyle(0x2a2a33, 0.6);
    grunt.fillRect(gcx - 2, gcy - 4, 3, 18);
    grunt.fillRect(gcx + 4, gcy - 2, 2, 14);
    // Cloak dark fold
    grunt.fillStyle(0x0a0a12, 0.4);
    grunt.fillRect(gcx - 6, gcy, 2, 14);

    // ── Feet (dark boots peeking out) ──
    grunt.fillStyle(0x1a1a20);
    grunt.fillRect(gcx - 7, gh - 7, 5, 4);
    grunt.fillRect(gcx + 2, gh - 7, 5, 4);

    // ── Red eye emblem on chest (Neverseen symbol) ──
    grunt.fillStyle(0x880000);
    grunt.fillCircle(gcx, gcy + 4, 5);
    grunt.fillStyle(0xcc1111);
    grunt.fillCircle(gcx, gcy + 4, 3.5);
    grunt.fillStyle(0x220000);
    grunt.fillCircle(gcx, gcy + 4, 1.5);
    grunt.fillStyle(0xff0000, 0.5);
    grunt.fillCircle(gcx, gcy + 4, 0.8);

    // ── Hood ──
    grunt.fillStyle(0x22222a);
    grunt.fillRect(gcx - 9, gcy - 16, 18, 12);
    // Hood sides
    grunt.fillStyle(0x2a2a34);
    grunt.fillRect(gcx - 10, gcy - 14, 20, 8);
    // Hood peak (pointed)
    grunt.fillStyle(0x1a1a22);
    grunt.fillTriangle(gcx - 8, gcy - 16, gcx + 8, gcy - 16, gcx, gcy - 24);
    // Hood fold highlights
    grunt.fillStyle(0x33333d, 0.5);
    grunt.fillRect(gcx - 3, gcy - 22, 2, 6);
    grunt.fillRect(gcx + 2, gcy - 20, 2, 4);

    // ── Face (pale gray in shadow) ──
    grunt.fillStyle(0x0a0a14);
    grunt.fillRect(gcx - 6, gcy - 12, 12, 8);
    grunt.fillStyle(0x888899);
    grunt.fillRect(gcx - 5, gcy - 11, 10, 6);
    grunt.fillStyle(0x999aaa, 0.5);
    grunt.fillRect(gcx - 4, gcy - 10, 8, 4);

    // ── Red glowing eyes ──
    grunt.fillStyle(0xcc0000, 0.5);
    grunt.fillCircle(gcx - 3, gcy - 9, 3);
    grunt.fillCircle(gcx + 3, gcy - 9, 3);
    grunt.fillStyle(0xff0000);
    grunt.fillCircle(gcx - 3, gcy - 9, 2);
    grunt.fillCircle(gcx + 3, gcy - 9, 2);
    grunt.fillStyle(0xff4444);
    grunt.fillCircle(gcx - 3, gcy - 9, 1);
    grunt.fillCircle(gcx + 3, gcy - 9, 1);
    grunt.fillStyle(0xffaaaa, 0.7);
    grunt.fillCircle(gcx - 3, gcy - 10, 0.5);
    grunt.fillCircle(gcx + 3, gcy - 10, 0.5);

    // ── Dark sword (right side, dark blade with red tint) ──
    // Blade
    grunt.fillStyle(0x3a3044);
    grunt.fillRect(gcx + 10, gcy - 18, 3, 22);
    grunt.fillStyle(0x4a4055, 0.7);
    grunt.fillRect(gcx + 11, gcy - 16, 1, 18);
    // Red edge glow
    grunt.fillStyle(0xaa2222, 0.4);
    grunt.fillRect(gcx + 9, gcy - 16, 1, 18);
    // Sword tip
    grunt.fillStyle(0x3a3044);
    grunt.fillTriangle(gcx + 10, gcy - 18, gcx + 13, gcy - 18, gcx + 11, gcy - 22);
    // Guard
    grunt.fillStyle(0x4a3a2a);
    grunt.fillRect(gcx + 8, gcy + 2, 7, 2);
    // Handle
    grunt.fillStyle(0x3a2a1a);
    grunt.fillRect(gcx + 10, gcy + 4, 3, 5);
    // Pommel
    grunt.fillStyle(0xaa2222);
    grunt.fillRect(gcx + 10, gcy + 9, 3, 2);

    // ── Hands (pale, gripping) ──
    grunt.fillStyle(0x888899);
    grunt.fillRect(gcx + 8, gcy - 2, 3, 4);
    // Left hand (hanging)
    grunt.fillStyle(0x888899);
    grunt.fillRect(gcx - 10, gcy + 2, 3, 3);

    // ── 1px dark outline ──
    grunt.fillStyle(0x050508, 0.7);
    // Body outline
    grunt.fillRect(gcx - 11, gcy - 6, 1, 20);
    grunt.fillRect(gcx + 10, gcy - 6, 1, 20);
    // Hood outline
    grunt.fillRect(gcx - 10, gcy - 16, 1, 11);
    grunt.fillRect(gcx + 9, gcy - 16, 1, 11);
    // Hood peak outline
    grunt.fillRect(gcx - 1, gcy - 24, 2, 1);
    // Bottom
    grunt.fillRect(gcx - 10, gh - 5, 20, 1);

    grunt.generateTexture('enemy_grunt', gw, gh);
    grunt.destroy();

    // ── Scout (thin fast runner with speed lines) ──
    const scout = this.make.graphics({ add: false });
    const sw = 32, sh = 36;
    const scx = sw / 2, scy = sh / 2;
    scout.fillStyle(0x000000, 0.14);
    scout.fillEllipse(scx, sh - 2, 18, 5);
    // Legs (running pose)
    scout.fillStyle(0x6a6a30);
    scout.fillRect(scx - 5, sh - 10, 3, 8);
    scout.fillRect(scx + 3, sh - 12, 3, 10);
    // Boots
    scout.fillStyle(0x5a5a28);
    scout.fillRect(scx - 6, sh - 4, 4, 2);
    scout.fillRect(scx + 3, sh - 4, 4, 2);
    // Body (lean)
    scout.fillStyle(0x7a7a3a);
    scout.fillRect(scx - 6, scy - 1, 12, 12);
    // Chest armor (light)
    scout.fillStyle(0x8a8a44, 0.5);
    scout.fillRect(scx - 5, scy, 10, 4);
    // Arm (extended back for running)
    scout.fillStyle(0x7a7a3a);
    scout.fillRect(scx - 9, scy + 1, 3, 8);
    scout.fillRect(scx + 7, scy - 2, 3, 8);
    // Head
    scout.fillStyle(0x8a8a44);
    scout.fillRect(scx - 5, scy - 9, 10, 9);
    scout.fillStyle(0x6a6a30);
    scout.fillRect(scx - 4, scy - 7, 8, 6);
    // Eyes (yellow/amber)
    scout.fillStyle(0xddaa00);
    scout.fillCircle(scx - 2, scy - 5, 1.5);
    scout.fillCircle(scx + 2, scy - 5, 1.5);
    scout.fillStyle(0xffcc22, 0.7);
    scout.fillCircle(scx - 2, scy - 5, 0.7);
    scout.fillCircle(scx + 2, scy - 5, 0.7);
    // Speed lines (behind the runner)
    scout.lineStyle(1, 0xaaaa44, 0.4);
    scout.lineBetween(1, scy - 2, 6, scy - 2);
    scout.lineBetween(0, scy + 3, 5, scy + 3);
    scout.lineBetween(2, scy + 8, 6, scy + 8);
    scout.lineStyle(1, 0xcccc66, 0.25);
    scout.lineBetween(0, scy + 1, 4, scy + 1);
    scout.lineBetween(1, scy + 6, 4, scy + 6);
    // Scarf/tail flowing behind
    scout.fillStyle(0x999944, 0.6);
    scout.fillRect(scx - 8, scy - 6, 4, 2);
    scout.fillRect(scx - 10, scy - 5, 3, 2);
    // 1px dark outline
    scout.fillStyle(0x0a0a0a, 0.5);
    scout.fillRect(scx - 7, scy - 2, 1, 14);
    scout.fillRect(scx + 6, scy - 2, 1, 14);
    scout.fillRect(scx - 6, scy - 10, 12, 1);
    scout.fillRect(scx - 6, scy - 1, 1, 6);
    scout.fillRect(scx + 6, scy - 1, 1, 6);
    scout.generateTexture('enemy_scout', sw, sh);
    scout.destroy();

    // ── Ogre (massive green brute with horns, tusks, armor, club) ──
    const ogre = this.make.graphics({ add: false });
    const ow = 52, oh = 56;
    const ocx = ow / 2, ocy = oh / 2;
    ogre.fillStyle(0x000000, 0.18);
    ogre.fillEllipse(ocx, oh - 2, 34, 8);
    // Legs (thick)
    ogre.fillStyle(0x2a5a2a);
    ogre.fillRect(ocx - 9, oh - 14, 8, 12);
    ogre.fillRect(ocx + 2, oh - 14, 8, 12);
    // Boots
    ogre.fillStyle(0x3a3020);
    ogre.fillRect(ocx - 10, oh - 5, 10, 3);
    ogre.fillRect(ocx + 1, oh - 5, 10, 3);
    // Body (massive)
    ogre.fillStyle(0x336633);
    ogre.fillRoundedRect(ocx - 16, ocy - 2, 32, 26, 6);
    // Armor plates on chest
    ogre.fillStyle(0x5a5a44);
    ogre.fillRect(ocx - 12, ocy, 24, 6);
    ogre.fillStyle(0x6a6a55, 0.6);
    ogre.fillRect(ocx - 10, ocy + 1, 20, 3);
    // Armor plate rivets
    ogre.fillStyle(0x888868);
    ogre.fillRect(ocx - 10, ocy + 1, 2, 2);
    ogre.fillRect(ocx + 8, ocy + 1, 2, 2);
    ogre.fillRect(ocx - 1, ocy + 1, 2, 2);
    // Belly
    ogre.fillStyle(0x2a5a2a);
    ogre.fillRoundedRect(ocx - 12, ocy + 6, 24, 14, 4);
    // Belt
    ogre.fillStyle(0x5a4a30);
    ogre.fillRect(ocx - 14, ocy + 18, 28, 3);
    ogre.fillStyle(0x8a7a50, 0.6);
    ogre.fillRect(ocx - 2, ocy + 18, 4, 3);
    // Shoulder armor
    ogre.fillStyle(0x5a5a44);
    ogre.fillRect(ocx - 18, ocy - 2, 6, 8);
    ogre.fillRect(ocx + 12, ocy - 2, 6, 8);
    ogre.fillStyle(0x6a6a55, 0.5);
    ogre.fillRect(ocx - 17, ocy - 1, 4, 5);
    ogre.fillRect(ocx + 13, ocy - 1, 4, 5);
    // Spikes on shoulders
    ogre.fillStyle(0x888868);
    ogre.fillRect(ocx - 18, ocy - 4, 2, 3);
    ogre.fillRect(ocx + 16, ocy - 4, 2, 3);
    // Arms (thick)
    ogre.fillStyle(0x3a7a3a);
    ogre.fillRect(ocx - 18, ocy + 4, 6, 14);
    ogre.fillRect(ocx + 12, ocy + 4, 6, 14);
    // Fists
    ogre.fillStyle(0x2a5a2a);
    ogre.fillRect(ocx - 18, ocy + 16, 6, 5);
    ogre.fillRect(ocx + 12, ocy + 16, 6, 5);
    // Head (large)
    ogre.fillStyle(0x3a7a3a);
    ogre.fillCircle(ocx, ocy - 8, 14);
    ogre.fillStyle(0x2a6a2a);
    ogre.fillCircle(ocx, ocy - 7, 12);
    // Face shading
    ogre.fillStyle(0x347034, 0.5);
    ogre.fillRect(ocx - 8, ocy - 14, 16, 10);
    // Brow ridge
    ogre.fillStyle(0x1a4a1a);
    ogre.fillRect(ocx - 10, ocy - 14, 20, 3);
    // Horns (larger)
    ogre.fillStyle(0x8a7a5a);
    ogre.fillTriangle(ocx - 14, ocy - 10, ocx - 10, ocy - 8, ocx - 12, ocy - 24);
    ogre.fillTriangle(ocx + 14, ocy - 10, ocx + 10, ocy - 8, ocx + 12, ocy - 24);
    // Horn ridges
    ogre.fillStyle(0x7a6a4a, 0.6);
    ogre.fillRect(ocx - 13, ocy - 16, 2, 2);
    ogre.fillRect(ocx + 11, ocy - 16, 2, 2);
    ogre.fillRect(ocx - 12, ocy - 20, 2, 2);
    ogre.fillRect(ocx + 10, ocy - 20, 2, 2);
    // Eyes (fiery)
    ogre.fillStyle(0xff4400);
    ogre.fillCircle(ocx - 5, ocy - 8, 3);
    ogre.fillCircle(ocx + 5, ocy - 8, 3);
    ogre.fillStyle(0xffaa00, 0.7);
    ogre.fillCircle(ocx - 5, ocy - 8, 1.5);
    ogre.fillCircle(ocx + 5, ocy - 8, 1.5);
    ogre.fillStyle(0xffee00, 0.5);
    ogre.fillCircle(ocx - 5, ocy - 8, 0.7);
    ogre.fillCircle(ocx + 5, ocy - 8, 0.7);
    // Mouth
    ogre.lineStyle(2, 0x1a3a1a);
    ogre.lineBetween(ocx - 7, ocy - 2, ocx + 7, ocy - 2);
    // Tusks (large)
    ogre.fillStyle(0xeeeecc);
    ogre.fillTriangle(ocx - 6, ocy - 2, ocx - 3, ocy - 2, ocx - 5, ocy + 5);
    ogre.fillTriangle(ocx + 6, ocy - 2, ocx + 3, ocy - 2, ocx + 5, ocy + 5);
    // Tusk highlight
    ogre.fillStyle(0xffffff, 0.3);
    ogre.fillRect(ocx - 5, ocy - 1, 1, 4);
    ogre.fillRect(ocx + 4, ocy - 1, 1, 4);
    // Club weapon (right side)
    ogre.fillStyle(0x4a3020);
    ogre.fillRect(ocx + 18, ocy - 12, 5, 26);
    ogre.fillStyle(0x5a4030, 0.6);
    ogre.fillRect(ocx + 19, ocy - 10, 3, 22);
    // Club head (spiked)
    ogre.fillStyle(0x5a4030);
    ogre.fillCircle(ocx + 20, ocy - 12, 7);
    ogre.fillStyle(0x6a5040, 0.6);
    ogre.fillCircle(ocx + 20, ocy - 12, 5);
    // Club spikes
    ogre.fillStyle(0x888868);
    ogre.fillRect(ocx + 17, ocy - 16, 2, 3);
    ogre.fillRect(ocx + 23, ocy - 16, 2, 3);
    ogre.fillRect(ocx + 15, ocy - 12, 2, 2);
    ogre.fillRect(ocx + 25, ocy - 12, 2, 2);
    // 1px dark outline
    ogre.fillStyle(0x0a0a0a, 0.6);
    ogre.fillRect(ocx - 17, ocy - 3, 1, 24);
    ogre.fillRect(ocx + 16, ocy - 3, 1, 24);
    ogre.fillRect(ocx - 10, oh - 14, 1, 12);
    ogre.fillRect(ocx + 10, oh - 14, 1, 12);
    ogre.generateTexture('enemy_ogre', ow, oh);
    ogre.destroy();

    // ── Shielder (armored soldier with large shield, dark blue/gray armor) ──
    const shielder = this.make.graphics({ add: false });
    const shW = 40, shH = 48;
    const shcx = shW / 2, shcy = shH / 2 + 2;
    // Shadow
    shielder.fillStyle(0x000000, 0.2);
    shielder.fillEllipse(shcx, shH - 3, 24, 6);
    // Legs (sturdy stance, wide)
    shielder.fillStyle(0x334466);
    shielder.fillRect(shcx - 7, shH - 10, 5, 8);
    shielder.fillRect(shcx + 2, shH - 10, 5, 8);
    // Boots (armored)
    shielder.fillStyle(0x445577);
    shielder.fillRect(shcx - 8, shH - 5, 6, 3);
    shielder.fillRect(shcx + 2, shH - 5, 6, 3);
    // Body (heavy armor)
    shielder.fillStyle(0x556688);
    shielder.fillRect(shcx - 9, shcy - 4, 18, 18);
    // Chest plate detail
    shielder.fillStyle(0x667799);
    shielder.fillRect(shcx - 7, shcy - 2, 14, 6);
    shielder.fillStyle(0x778899, 0.5);
    shielder.fillRect(shcx - 5, shcy - 1, 10, 3);
    // Armor ridges
    shielder.fillStyle(0x445566);
    shielder.fillRect(shcx - 7, shcy + 6, 14, 1);
    shielder.fillRect(shcx - 7, shcy + 10, 14, 1);
    // Belt
    shielder.fillStyle(0x5a4a30);
    shielder.fillRect(shcx - 9, shcy + 12, 18, 2);
    shielder.fillStyle(0x8a7a50, 0.5);
    shielder.fillRect(shcx - 1, shcy + 12, 3, 2);
    // Shoulder guards
    shielder.fillStyle(0x667799);
    shielder.fillRect(shcx - 12, shcy - 4, 4, 6);
    shielder.fillRect(shcx + 8, shcy - 4, 4, 6);
    // Head / helmet with visor
    shielder.fillStyle(0x556688);
    shielder.fillRect(shcx - 6, shcy - 14, 12, 12);
    shielder.fillStyle(0x667799);
    shielder.fillRect(shcx - 5, shcy - 12, 10, 8);
    // Visor slit (dark)
    shielder.fillStyle(0x1a1a22);
    shielder.fillRect(shcx - 4, shcy - 9, 8, 2);
    // Eyes behind visor (dim blue)
    shielder.fillStyle(0x6688cc, 0.7);
    shielder.fillRect(shcx - 3, shcy - 9, 2, 1);
    shielder.fillRect(shcx + 1, shcy - 9, 2, 1);
    // Helmet crest
    shielder.fillStyle(0x556688);
    shielder.fillRect(shcx - 1, shcy - 18, 2, 5);
    // ── Shield (large rectangle on left arm) ──
    shielder.fillStyle(0x3a4a66);
    shielder.fillRect(shcx - 18, shcy - 8, 10, 20);
    // Shield face
    shielder.fillStyle(0x4a5a77);
    shielder.fillRect(shcx - 17, shcy - 6, 8, 16);
    // Shield emblem (cross)
    shielder.fillStyle(0x6688aa);
    shielder.fillRect(shcx - 14, shcy - 2, 2, 8);
    shielder.fillRect(shcx - 16, shcy + 1, 6, 2);
    // Shield rivets
    shielder.fillStyle(0x8899aa);
    shielder.fillRect(shcx - 16, shcy - 5, 1, 1);
    shielder.fillRect(shcx - 10, shcy - 5, 1, 1);
    shielder.fillRect(shcx - 16, shcy + 8, 1, 1);
    shielder.fillRect(shcx - 10, shcy + 8, 1, 1);
    // Shield edge highlight
    shielder.fillStyle(0x5a6a88, 0.6);
    shielder.fillRect(shcx - 18, shcy - 8, 1, 20);
    // ── Small sword (right side) ──
    shielder.fillStyle(0x8899aa);
    shielder.fillRect(shcx + 10, shcy - 10, 2, 14);
    // Sword highlight
    shielder.fillStyle(0xaabbcc, 0.5);
    shielder.fillRect(shcx + 11, shcy - 8, 1, 10);
    // Sword tip
    shielder.fillStyle(0x8899aa);
    shielder.fillTriangle(shcx + 10, shcy - 10, shcx + 12, shcy - 10, shcx + 11, shcy - 14);
    // Guard
    shielder.fillStyle(0x5a4a30);
    shielder.fillRect(shcx + 8, shcy + 2, 6, 2);
    // Handle
    shielder.fillStyle(0x4a3a20);
    shielder.fillRect(shcx + 10, shcy + 4, 2, 4);
    // Right hand
    shielder.fillStyle(0x556688);
    shielder.fillRect(shcx + 8, shcy - 1, 3, 4);
    // 1px dark outline
    shielder.fillStyle(0x0a0a0a, 0.6);
    shielder.fillRect(shcx - 10, shcy - 5, 1, 20);
    shielder.fillRect(shcx + 9, shcy - 5, 1, 20);
    shielder.fillRect(shcx - 7, shcy - 15, 14, 1);
    shielder.fillRect(shcx - 19, shcy - 9, 1, 22);
    shielder.fillRect(shcx - 9, shH - 4, 18, 1);
    shielder.generateTexture('enemy_shielder', shW, shH);
    shielder.destroy();

    // ── Assassin (thin dark hooded figure, dual daggers, wispy shadows) ──
    const assassin = this.make.graphics({ add: false });
    const asW = 32, asH = 40;
    const ascx = asW / 2, ascy = asH / 2 + 2;
    // Shadow trail wisps (behind)
    assassin.fillStyle(0x442244, 0.2);
    assassin.fillRect(ascx - 14, ascy + 2, 3, 4);
    assassin.fillRect(ascx - 12, ascy - 4, 2, 3);
    assassin.fillStyle(0x331133, 0.15);
    assassin.fillRect(ascx - 16, ascy + 6, 2, 3);
    assassin.fillRect(ascx - 14, ascy - 6, 2, 2);
    assassin.fillStyle(0x553355, 0.12);
    assassin.fillRect(ascx - 15, ascy, 2, 5);
    // Shadow
    assassin.fillStyle(0x000000, 0.15);
    assassin.fillEllipse(ascx, asH - 3, 16, 5);
    // Legs (thin, dark)
    assassin.fillStyle(0x1a1020);
    assassin.fillRect(ascx - 4, asH - 10, 3, 8);
    assassin.fillRect(ascx + 1, asH - 10, 3, 8);
    // Boots (sleek)
    assassin.fillStyle(0x221828);
    assassin.fillRect(ascx - 5, asH - 4, 4, 2);
    assassin.fillRect(ascx + 1, asH - 4, 4, 2);
    // Body (sleek, narrow)
    assassin.fillStyle(0x1a1020);
    assassin.beginPath();
    assassin.moveTo(ascx - 6, asH - 8);
    assassin.lineTo(ascx + 6, asH - 8);
    assassin.lineTo(ascx + 5, ascy - 6);
    assassin.lineTo(ascx - 5, ascy - 6);
    assassin.closePath();
    assassin.fillPath();
    // Body highlight
    assassin.fillStyle(0x241630, 0.5);
    assassin.fillRect(ascx - 1, ascy - 4, 2, 12);
    // Hood (dark, pointed)
    assassin.fillStyle(0x1a1020);
    assassin.fillRect(ascx - 6, ascy - 14, 12, 10);
    assassin.fillStyle(0x221828);
    assassin.fillRect(ascx - 5, ascy - 12, 10, 7);
    // Hood peak
    assassin.fillStyle(0x1a1020);
    assassin.fillTriangle(ascx - 5, ascy - 14, ascx + 5, ascy - 14, ascx, ascy - 20);
    // Face (shadowed, only eyes visible)
    assassin.fillStyle(0x0a0810);
    assassin.fillRect(ascx - 4, ascy - 10, 8, 5);
    // Narrow red eyes
    assassin.fillStyle(0xcc0000, 0.6);
    assassin.fillRect(ascx - 3, ascy - 8, 2, 1);
    assassin.fillRect(ascx + 1, ascy - 8, 2, 1);
    assassin.fillStyle(0xff2222);
    assassin.fillRect(ascx - 2, ascy - 8, 1, 1);
    assassin.fillRect(ascx + 2, ascy - 8, 1, 1);
    // ── Dual daggers ──
    // Left dagger
    assassin.fillStyle(0x6a6a7a);
    assassin.fillRect(ascx - 10, ascy - 6, 2, 10);
    assassin.fillStyle(0x8a8a9a, 0.5);
    assassin.fillRect(ascx - 9, ascy - 4, 1, 7);
    assassin.fillTriangle(ascx - 10, ascy - 6, ascx - 8, ascy - 6, ascx - 9, ascy - 10);
    // Left guard
    assassin.fillStyle(0x442244);
    assassin.fillRect(ascx - 11, ascy + 3, 4, 1);
    // Right dagger
    assassin.fillStyle(0x6a6a7a);
    assassin.fillRect(ascx + 8, ascy - 6, 2, 10);
    assassin.fillStyle(0x8a8a9a, 0.5);
    assassin.fillRect(ascx + 9, ascy - 4, 1, 7);
    assassin.fillTriangle(ascx + 8, ascy - 6, ascx + 10, ascy - 6, ascx + 9, ascy - 10);
    // Right guard
    assassin.fillStyle(0x442244);
    assassin.fillRect(ascx + 7, ascy + 3, 4, 1);
    // Hands
    assassin.fillStyle(0x332240);
    assassin.fillRect(ascx - 8, ascy, 2, 3);
    assassin.fillRect(ascx + 7, ascy, 2, 3);
    // 1px dark outline
    assassin.fillStyle(0x050508, 0.6);
    assassin.fillRect(ascx - 7, ascy - 7, 1, 16);
    assassin.fillRect(ascx + 6, ascy - 7, 1, 16);
    assassin.fillRect(ascx - 1, ascy - 20, 2, 1);
    assassin.fillRect(ascx - 5, asH - 3, 10, 1);
    assassin.generateTexture('enemy_assassin', asW, asH);
    assassin.destroy();

    // ── Healer (green-robed caster with staff and healing aura) ──
    const healer = this.make.graphics({ add: false });
    const hlW = 36, hlH = 44;
    const hlcx = hlW / 2, hlcy = hlH / 2 + 2;
    // Healing aura particles (baked in, subtle green glow)
    healer.fillStyle(0x44cc66, 0.12);
    healer.fillCircle(hlcx - 8, hlcy + 6, 4);
    healer.fillCircle(hlcx + 10, hlcy + 4, 3);
    healer.fillCircle(hlcx - 4, hlcy - 8, 3);
    healer.fillCircle(hlcx + 6, hlcy - 6, 3);
    healer.fillStyle(0x66ee88, 0.08);
    healer.fillCircle(hlcx + 12, hlcy - 2, 3);
    healer.fillCircle(hlcx - 12, hlcy + 2, 3);
    // Small + particles
    healer.fillStyle(0x44ff66, 0.2);
    healer.fillRect(hlcx - 10, hlcy - 6, 2, 1);
    healer.fillRect(hlcx - 11, hlcy - 7, 1, 3);
    healer.fillRect(hlcx + 12, hlcy + 4, 2, 1);
    healer.fillRect(hlcx + 12, hlcy + 3, 1, 3);
    // Shadow
    healer.fillStyle(0x000000, 0.18);
    healer.fillEllipse(hlcx, hlH - 3, 20, 5);
    // Robe body (light green, flowing)
    healer.fillStyle(0x55aa66);
    healer.beginPath();
    healer.moveTo(hlcx - 10, hlH - 5);
    healer.lineTo(hlcx + 10, hlH - 5);
    healer.lineTo(hlcx + 7, hlcy - 4);
    healer.lineTo(hlcx - 7, hlcy - 4);
    healer.closePath();
    healer.fillPath();
    // Robe highlight folds
    healer.fillStyle(0x66bb77, 0.5);
    healer.fillRect(hlcx - 2, hlcy - 2, 3, 16);
    healer.fillRect(hlcx + 3, hlcy, 2, 12);
    // Robe dark fold
    healer.fillStyle(0x448855, 0.4);
    healer.fillRect(hlcx - 5, hlcy + 2, 2, 12);
    // Feet
    healer.fillStyle(0x449955);
    healer.fillRect(hlcx - 6, hlH - 6, 4, 3);
    healer.fillRect(hlcx + 2, hlH - 6, 4, 3);
    // Sash
    healer.fillStyle(0x88cc88);
    healer.fillRect(hlcx - 8, hlcy + 6, 16, 2);
    // Head (gentle face)
    healer.fillStyle(0xddccbb);
    healer.fillCircle(hlcx, hlcy - 8, 7);
    healer.fillStyle(0xccbbaa, 0.5);
    healer.fillRect(hlcx - 5, hlcy - 12, 10, 6);
    // Hair (light brown, short)
    healer.fillStyle(0x886644);
    healer.fillRect(hlcx - 6, hlcy - 15, 12, 5);
    healer.fillRect(hlcx - 7, hlcy - 13, 2, 4);
    healer.fillRect(hlcx + 5, hlcy - 13, 2, 4);
    // Eyes (kind, green)
    healer.fillStyle(0x22aa44);
    healer.fillCircle(hlcx - 3, hlcy - 8, 1.5);
    healer.fillCircle(hlcx + 3, hlcy - 8, 1.5);
    healer.fillStyle(0x44cc66, 0.6);
    healer.fillCircle(hlcx - 3, hlcy - 8, 0.7);
    healer.fillCircle(hlcx + 3, hlcy - 8, 0.7);
    // Mouth (gentle smile)
    healer.fillStyle(0xaa8877, 0.5);
    healer.fillRect(hlcx - 2, hlcy - 4, 4, 1);
    // ── Staff (right side, green crystal on top) ──
    healer.fillStyle(0x6a5a40);
    healer.fillRect(hlcx + 10, hlcy - 18, 2, 28);
    healer.fillStyle(0x7a6a50, 0.5);
    healer.fillRect(hlcx + 11, hlcy - 16, 1, 24);
    // Crystal on staff
    healer.fillStyle(0x22cc44);
    healer.fillCircle(hlcx + 11, hlcy - 18, 4);
    healer.fillStyle(0x44ff66, 0.6);
    healer.fillCircle(hlcx + 11, hlcy - 19, 2);
    healer.fillStyle(0xaaffcc, 0.4);
    healer.fillCircle(hlcx + 10, hlcy - 20, 1);
    // Glowing green hands
    healer.fillStyle(0x44cc66, 0.5);
    healer.fillCircle(hlcx - 8, hlcy + 2, 3);
    healer.fillStyle(0xddccbb);
    healer.fillRect(hlcx - 9, hlcy + 1, 3, 3);
    healer.fillStyle(0x44ff66, 0.3);
    healer.fillCircle(hlcx - 8, hlcy + 2, 4);
    // Right hand on staff
    healer.fillStyle(0xddccbb);
    healer.fillRect(hlcx + 8, hlcy, 3, 3);
    // 1px dark outline
    healer.fillStyle(0x0a0a0a, 0.5);
    healer.fillRect(hlcx - 8, hlcy - 5, 1, 18);
    healer.fillRect(hlcx + 7, hlcy - 5, 1, 18);
    healer.fillRect(hlcx - 10, hlH - 5, 20, 1);
    healer.fillRect(hlcx - 6, hlcy - 15, 12, 1);
    healer.generateTexture('enemy_healer', hlW, hlH);
    healer.destroy();

    // ── Mage (purple-robed mage with pointed hat, floating orb, arcane symbols) ──
    const mage = this.make.graphics({ add: false });
    const mgW = 38, mgH = 46;
    const mgcx = mgW / 2, mgcy = mgH / 2 + 2;
    // Magical aura (subtle purple glow)
    mage.fillStyle(0x8844aa, 0.1);
    mage.fillCircle(mgcx, mgcy + 4, 18);
    mage.fillStyle(0xaa66cc, 0.06);
    mage.fillCircle(mgcx, mgcy + 2, 14);
    // Arcane symbol particles
    mage.fillStyle(0xcc88ff, 0.15);
    mage.fillRect(mgcx - 14, mgcy - 4, 2, 2);
    mage.fillRect(mgcx + 12, mgcy - 2, 2, 2);
    mage.fillRect(mgcx - 10, mgcy + 12, 2, 2);
    mage.fillRect(mgcx + 10, mgcy + 10, 2, 2);
    // Shadow
    mage.fillStyle(0x000000, 0.18);
    mage.fillEllipse(mgcx, mgH - 3, 22, 6);
    // Robe body (dark purple with gold trim)
    mage.fillStyle(0x442266);
    mage.beginPath();
    mage.moveTo(mgcx - 10, mgH - 5);
    mage.lineTo(mgcx + 10, mgH - 5);
    mage.lineTo(mgcx + 8, mgcy - 4);
    mage.lineTo(mgcx - 8, mgcy - 4);
    mage.closePath();
    mage.fillPath();
    // Robe highlight
    mage.fillStyle(0x553377, 0.5);
    mage.fillRect(mgcx - 2, mgcy - 2, 3, 16);
    mage.fillRect(mgcx + 4, mgcy, 2, 12);
    // Gold trim at bottom
    mage.fillStyle(0xccaa44);
    mage.fillRect(mgcx - 10, mgH - 7, 20, 2);
    // Gold trim at waist
    mage.fillStyle(0xccaa44);
    mage.fillRect(mgcx - 8, mgcy + 6, 16, 1);
    // Arcane symbols on robe
    mage.fillStyle(0xaa88cc, 0.4);
    mage.fillRect(mgcx - 4, mgcy + 8, 1, 3);
    mage.fillRect(mgcx - 5, mgcy + 9, 3, 1);
    mage.fillRect(mgcx + 3, mgcy + 10, 1, 3);
    mage.fillRect(mgcx + 2, mgcy + 11, 3, 1);
    // Feet
    mage.fillStyle(0x332255);
    mage.fillRect(mgcx - 6, mgH - 6, 4, 3);
    mage.fillRect(mgcx + 2, mgH - 6, 4, 3);
    // Face
    mage.fillStyle(0xccbbaa);
    mage.fillCircle(mgcx, mgcy - 6, 6);
    mage.fillStyle(0xbbaa99, 0.5);
    mage.fillRect(mgcx - 4, mgcy - 10, 8, 5);
    // Eyes (glowing purple)
    mage.fillStyle(0x8844cc);
    mage.fillCircle(mgcx - 2, mgcy - 7, 1.5);
    mage.fillCircle(mgcx + 2, mgcy - 7, 1.5);
    mage.fillStyle(0xcc88ff, 0.7);
    mage.fillCircle(mgcx - 2, mgcy - 7, 0.7);
    mage.fillCircle(mgcx + 2, mgcy - 7, 0.7);
    // Beard (short, gray)
    mage.fillStyle(0x999999, 0.6);
    mage.fillRect(mgcx - 3, mgcy - 2, 6, 3);
    mage.fillTriangle(mgcx - 2, mgcy + 1, mgcx + 2, mgcy + 1, mgcx, mgcy + 4);
    // ── Pointed hat ──
    mage.fillStyle(0x442266);
    mage.fillRect(mgcx - 8, mgcy - 14, 16, 6);
    mage.fillTriangle(mgcx - 6, mgcy - 14, mgcx + 6, mgcy - 14, mgcx, mgcy - 28);
    // Hat band (gold)
    mage.fillStyle(0xccaa44);
    mage.fillRect(mgcx - 8, mgcy - 10, 16, 2);
    // Hat star
    mage.fillStyle(0xffdd66, 0.6);
    mage.fillRect(mgcx - 1, mgcy - 22, 2, 2);
    // Hat highlight
    mage.fillStyle(0x553377, 0.4);
    mage.fillRect(mgcx - 2, mgcy - 24, 2, 8);
    // ── Floating orb (left hand) ──
    mage.fillStyle(0x8844cc, 0.3);
    mage.fillCircle(mgcx - 10, mgcy, 5);
    mage.fillStyle(0xaa66ee, 0.6);
    mage.fillCircle(mgcx - 10, mgcy, 3.5);
    mage.fillStyle(0xcc88ff);
    mage.fillCircle(mgcx - 10, mgcy, 2);
    mage.fillStyle(0xeeccff, 0.7);
    mage.fillCircle(mgcx - 10, mgcy - 1, 1);
    // Left hand
    mage.fillStyle(0xccbbaa);
    mage.fillRect(mgcx - 10, mgcy + 2, 3, 2);
    // Right hand (raised)
    mage.fillStyle(0xccbbaa);
    mage.fillRect(mgcx + 7, mgcy - 1, 3, 3);
    // 1px dark outline
    mage.fillStyle(0x0a0a0a, 0.5);
    mage.fillRect(mgcx - 9, mgcy - 5, 1, 18);
    mage.fillRect(mgcx + 8, mgcy - 5, 1, 18);
    mage.fillRect(mgcx - 10, mgH - 5, 20, 1);
    mage.fillRect(mgcx - 1, mgcy - 28, 2, 1);
    mage.generateTexture('enemy_mage', mgW, mgH);
    mage.destroy();

    // ── Charger (beast-like brute, low to ground, tusks, charging pose) ──
    const charger = this.make.graphics({ add: false });
    const chW = 44, chH = 40;
    const chcx = chW / 2, chcy = chH / 2 + 2;
    // Dust cloud behind (baked in)
    charger.fillStyle(0xaa9966, 0.12);
    charger.fillCircle(chcx - 16, chcy + 8, 5);
    charger.fillCircle(chcx - 20, chcy + 4, 4);
    charger.fillCircle(chcx - 14, chcy + 12, 3);
    charger.fillStyle(0x998855, 0.08);
    charger.fillCircle(chcx - 22, chcy + 10, 3);
    charger.fillCircle(chcx - 18, chcy + 14, 3);
    // Shadow
    charger.fillStyle(0x000000, 0.2);
    charger.fillEllipse(chcx + 2, chH - 3, 28, 6);
    // Back legs (thick, bent)
    charger.fillStyle(0x885522);
    charger.fillRect(chcx - 8, chH - 10, 5, 8);
    charger.fillRect(chcx - 3, chH - 8, 4, 6);
    // Front legs (forward, charging)
    charger.fillStyle(0x996633);
    charger.fillRect(chcx + 8, chH - 10, 5, 8);
    charger.fillRect(chcx + 14, chH - 12, 4, 10);
    // Hooves
    charger.fillStyle(0x553311);
    charger.fillRect(chcx - 8, chH - 4, 5, 2);
    charger.fillRect(chcx + 8, chH - 4, 5, 2);
    charger.fillRect(chcx + 14, chH - 4, 4, 2);
    // Body (massive, leaning forward — wider at shoulders)
    charger.fillStyle(0x996633);
    charger.fillRoundedRect(chcx - 8, chcy - 4, 24, 16, 5);
    // Belly
    charger.fillStyle(0xaa7744);
    charger.fillRoundedRect(chcx - 6, chcy + 2, 20, 8, 3);
    // Fur texture
    charger.fillStyle(0x885522, 0.4);
    charger.fillRect(chcx - 4, chcy - 2, 2, 6);
    charger.fillRect(chcx + 4, chcy - 3, 2, 5);
    charger.fillRect(chcx + 10, chcy - 2, 2, 4);
    // Shoulder hump (muscular)
    charger.fillStyle(0x885522);
    charger.fillCircle(chcx + 2, chcy - 4, 8);
    charger.fillStyle(0x996633, 0.6);
    charger.fillCircle(chcx + 2, chcy - 5, 6);
    // Head (low, forward-facing)
    charger.fillStyle(0x996633);
    charger.fillCircle(chcx + 16, chcy - 2, 7);
    charger.fillStyle(0xaa7744, 0.6);
    charger.fillCircle(chcx + 16, chcy - 2, 5);
    // Snout
    charger.fillStyle(0x885522);
    charger.fillRect(chcx + 18, chcy - 2, 6, 4);
    charger.fillStyle(0x774411);
    charger.fillRect(chcx + 22, chcy - 1, 2, 2);
    // Eyes (fierce, orange)
    charger.fillStyle(0xff6600);
    charger.fillCircle(chcx + 14, chcy - 5, 2);
    charger.fillStyle(0xffaa00, 0.7);
    charger.fillCircle(chcx + 14, chcy - 5, 1);
    // Tusks (curving upward)
    charger.fillStyle(0xeeeecc);
    charger.fillTriangle(chcx + 20, chcy + 1, chcx + 22, chcy + 2, chcx + 24, chcy - 4);
    charger.fillTriangle(chcx + 18, chcy + 1, chcx + 20, chcy + 2, chcx + 22, chcy - 3);
    // Tusk highlight
    charger.fillStyle(0xffffff, 0.3);
    charger.fillRect(chcx + 22, chcy - 2, 1, 2);
    // Ears (small, flattened back)
    charger.fillStyle(0x885522);
    charger.fillTriangle(chcx + 12, chcy - 8, chcx + 10, chcy - 6, chcx + 8, chcy - 10);
    // Tail (short)
    charger.fillStyle(0x885522);
    charger.fillRect(chcx - 10, chcy - 2, 4, 2);
    charger.fillRect(chcx - 12, chcy - 4, 3, 3);
    // 1px dark outline
    charger.fillStyle(0x0a0a0a, 0.5);
    charger.fillRect(chcx - 9, chcy - 5, 1, 14);
    charger.fillRect(chcx + 16, chcy - 9, 1, 14);
    charger.fillRect(chcx - 8, chH - 3, 26, 1);
    charger.generateTexture('enemy_charger', chW, chH);
    charger.destroy();

    // ── Elite (Neverseen elite warrior, black armor, red eye emblem, cape, dual swords) ──
    const elite = this.make.graphics({ add: false });
    const elW = 44, elH = 52;
    const elcx = elW / 2, elcy = elH / 2 + 2;
    // Dark aura (layered)
    elite.fillStyle(0x220022, 0.08);
    elite.fillCircle(elcx, elcy + 4, 22);
    elite.fillStyle(0x440044, 0.06);
    elite.fillCircle(elcx, elcy + 2, 16);
    // Aura particles
    elite.fillStyle(0x8833cc, 0.15);
    elite.fillRect(elcx - 18, elcy - 6, 2, 2);
    elite.fillRect(elcx + 16, elcy - 4, 2, 2);
    elite.fillRect(elcx - 14, elcy + 14, 2, 2);
    elite.fillRect(elcx + 14, elcy + 12, 2, 2);
    // Shadow
    elite.fillStyle(0x000000, 0.2);
    elite.fillEllipse(elcx, elH - 3, 28, 7);
    // Cape (flowing, dark red-black)
    elite.fillStyle(0x220011);
    elite.beginPath();
    elite.moveTo(elcx - 16, elH - 4);
    elite.lineTo(elcx + 16, elH - 4);
    elite.lineTo(elcx + 12, elcy - 6);
    elite.lineTo(elcx - 12, elcy - 6);
    elite.closePath();
    elite.fillPath();
    // Cape inner
    elite.fillStyle(0x330022);
    elite.beginPath();
    elite.moveTo(elcx - 12, elH - 6);
    elite.lineTo(elcx + 12, elH - 6);
    elite.lineTo(elcx + 10, elcy - 4);
    elite.lineTo(elcx - 10, elcy - 4);
    elite.closePath();
    elite.fillPath();
    // Cape folds
    elite.fillStyle(0x440033, 0.4);
    elite.fillRect(elcx - 6, elcy + 2, 2, 16);
    elite.fillRect(elcx + 5, elcy + 4, 2, 14);
    // Tattered cape edge
    elite.fillStyle(0x220011, 0.5);
    elite.fillRect(elcx - 14, elH - 8, 2, 4);
    elite.fillRect(elcx + 12, elH - 7, 2, 4);
    // Legs (armored)
    elite.fillStyle(0x1a1a22);
    elite.fillRect(elcx - 7, elH - 12, 5, 10);
    elite.fillRect(elcx + 2, elH - 12, 5, 10);
    // Boots
    elite.fillStyle(0x222230);
    elite.fillRect(elcx - 8, elH - 5, 6, 3);
    elite.fillRect(elcx + 2, elH - 5, 6, 3);
    // Body (black armor, broader)
    elite.fillStyle(0x1a1a22);
    elite.fillRect(elcx - 12, elcy - 4, 24, 20);
    // Chest plate
    elite.fillStyle(0x2a2a33);
    elite.fillRect(elcx - 10, elcy - 2, 20, 8);
    elite.fillStyle(0x333340, 0.5);
    elite.fillRect(elcx - 8, elcy - 1, 16, 4);
    // ── Red eye emblem on chest (larger than grunt) ──
    elite.fillStyle(0x660000);
    elite.fillCircle(elcx, elcy + 2, 6);
    elite.fillStyle(0xaa0000);
    elite.fillCircle(elcx, elcy + 2, 4.5);
    elite.fillStyle(0x220000);
    elite.fillCircle(elcx, elcy + 2, 2);
    elite.fillStyle(0xff0000, 0.6);
    elite.fillCircle(elcx, elcy + 2, 1);
    // Armor ridges
    elite.fillStyle(0x222230);
    elite.fillRect(elcx - 10, elcy + 8, 20, 1);
    elite.fillRect(elcx - 10, elcy + 12, 20, 1);
    // Belt
    elite.fillStyle(0x3a2a1a);
    elite.fillRect(elcx - 12, elcy + 14, 24, 2);
    elite.fillStyle(0x8a6a30, 0.5);
    elite.fillRect(elcx - 1, elcy + 14, 3, 2);
    // Shoulder spaulders (larger, spiked)
    elite.fillStyle(0x2a2a33);
    elite.fillRect(elcx - 16, elcy - 6, 6, 8);
    elite.fillRect(elcx + 10, elcy - 6, 6, 8);
    elite.fillStyle(0x333340, 0.5);
    elite.fillRect(elcx - 15, elcy - 5, 4, 5);
    elite.fillRect(elcx + 11, elcy - 5, 4, 5);
    // Spikes
    elite.fillStyle(0x444455);
    elite.fillRect(elcx - 16, elcy - 8, 2, 3);
    elite.fillRect(elcx + 14, elcy - 8, 2, 3);
    // Hood/helmet
    elite.fillStyle(0x1a1a22);
    elite.fillRect(elcx - 8, elcy - 16, 16, 12);
    elite.fillStyle(0x22222a);
    elite.fillRect(elcx - 7, elcy - 14, 14, 8);
    // Hood peak
    elite.fillStyle(0x1a1a22);
    elite.fillTriangle(elcx - 6, elcy - 16, elcx + 6, elcy - 16, elcx, elcy - 22);
    // Face (shadowed)
    elite.fillStyle(0x0a0a12);
    elite.fillRect(elcx - 5, elcy - 12, 10, 6);
    elite.fillStyle(0x777788);
    elite.fillRect(elcx - 4, elcy - 11, 8, 4);
    // Red glowing eyes (intense)
    elite.fillStyle(0xcc0000, 0.5);
    elite.fillCircle(elcx - 2, elcy - 9, 2.5);
    elite.fillCircle(elcx + 2, elcy - 9, 2.5);
    elite.fillStyle(0xff0000);
    elite.fillCircle(elcx - 2, elcy - 9, 1.5);
    elite.fillCircle(elcx + 2, elcy - 9, 1.5);
    elite.fillStyle(0xff4444);
    elite.fillCircle(elcx - 2, elcy - 9, 0.8);
    elite.fillCircle(elcx + 2, elcy - 9, 0.8);
    // ── Dual swords (both sides) ──
    // Left sword
    elite.fillStyle(0x3a3044);
    elite.fillRect(elcx - 18, elcy - 16, 3, 24);
    elite.fillStyle(0x4a4055, 0.6);
    elite.fillRect(elcx - 17, elcy - 14, 1, 20);
    elite.fillStyle(0xaa2222, 0.3);
    elite.fillRect(elcx - 19, elcy - 14, 1, 20);
    elite.fillTriangle(elcx - 18, elcy - 16, elcx - 15, elcy - 16, elcx - 17, elcy - 20);
    elite.fillStyle(0x4a3a2a);
    elite.fillRect(elcx - 19, elcy + 6, 5, 2);
    elite.fillStyle(0x3a2a1a);
    elite.fillRect(elcx - 18, elcy + 8, 3, 4);
    // Right sword
    elite.fillStyle(0x3a3044);
    elite.fillRect(elcx + 15, elcy - 16, 3, 24);
    elite.fillStyle(0x4a4055, 0.6);
    elite.fillRect(elcx + 16, elcy - 14, 1, 20);
    elite.fillStyle(0xaa2222, 0.3);
    elite.fillRect(elcx + 14, elcy - 14, 1, 20);
    elite.fillTriangle(elcx + 15, elcy - 16, elcx + 18, elcy - 16, elcx + 16, elcy - 20);
    elite.fillStyle(0x4a3a2a);
    elite.fillRect(elcx + 14, elcy + 6, 5, 2);
    elite.fillStyle(0x3a2a1a);
    elite.fillRect(elcx + 15, elcy + 8, 3, 4);
    // Hands
    elite.fillStyle(0x777788);
    elite.fillRect(elcx - 16, elcy + 1, 3, 4);
    elite.fillRect(elcx + 13, elcy + 1, 3, 4);
    // 1px dark outline
    elite.fillStyle(0x050508, 0.7);
    elite.fillRect(elcx - 13, elcy - 7, 1, 22);
    elite.fillRect(elcx + 12, elcy - 7, 1, 22);
    elite.fillRect(elcx - 9, elcy - 17, 18, 1);
    elite.fillRect(elcx - 1, elcy - 22, 2, 1);
    elite.fillRect(elcx - 16, elH - 4, 32, 1);
    elite.generateTexture('enemy_elite', elW, elH);
    elite.destroy();

    // ── Boss (skull king with flowing cape, crown, dark aura) ──
    const boss = this.make.graphics({ add: false });
    const bw = 60, bh = 64;
    const bcx = bw / 2, bcy = bh / 2;
    // Dark aura (layered)
    boss.fillStyle(0x440000, 0.06);
    boss.fillCircle(bcx, bcy + 6, 30);
    boss.fillStyle(0x880000, 0.08);
    boss.fillCircle(bcx, bcy + 4, 24);
    boss.fillStyle(0xcc2222, 0.06);
    boss.fillCircle(bcx, bcy + 2, 18);
    // Aura particles
    boss.fillStyle(0xff2222, 0.15);
    boss.fillRect(bcx - 24, bcy - 10, 2, 2);
    boss.fillRect(bcx + 22, bcy - 8, 2, 2);
    boss.fillRect(bcx - 20, bcy + 16, 2, 2);
    boss.fillRect(bcx + 20, bcy + 14, 2, 2);
    boss.fillRect(bcx - 16, bcy - 18, 2, 2);
    boss.fillRect(bcx + 16, bcy - 16, 2, 2);
    // Shadow
    boss.fillStyle(0x000000, 0.2);
    boss.fillEllipse(bcx, bh - 2, 36, 8);
    // Cape (flowing, wider at bottom)
    boss.fillStyle(0x330000);
    boss.beginPath();
    boss.moveTo(bcx - 22, bh - 4);
    boss.lineTo(bcx + 22, bh - 4);
    boss.lineTo(bcx + 16, bcy - 4);
    boss.lineTo(bcx - 16, bcy - 4);
    boss.closePath();
    boss.fillPath();
    // Cape inner layer
    boss.fillStyle(0x550000);
    boss.beginPath();
    boss.moveTo(bcx - 18, bh - 6);
    boss.lineTo(bcx + 18, bh - 6);
    boss.lineTo(bcx + 14, bcy - 2);
    boss.lineTo(bcx - 14, bcy - 2);
    boss.closePath();
    boss.fillPath();
    // Cape highlights (folds)
    boss.fillStyle(0x770000, 0.4);
    boss.fillRect(bcx - 10, bcy + 4, 3, 18);
    boss.fillRect(bcx + 8, bcy + 6, 3, 16);
    // Cape tattered edge
    boss.fillStyle(0x440000, 0.5);
    boss.fillRect(bcx - 20, bh - 8, 2, 4);
    boss.fillRect(bcx - 14, bh - 6, 2, 3);
    boss.fillRect(bcx + 12, bh - 7, 2, 4);
    boss.fillRect(bcx + 18, bh - 6, 2, 3);
    // Body / armor (dark)
    boss.fillStyle(0x2a2a2a);
    boss.fillRect(bcx - 12, bcy - 2, 24, 18);
    // Chest armor detail
    boss.fillStyle(0x3a3a3a);
    boss.fillRect(bcx - 10, bcy, 20, 6);
    boss.fillStyle(0x444444, 0.5);
    boss.fillRect(bcx - 8, bcy + 1, 16, 3);
    // Rib-like armor ridges
    boss.fillStyle(0x333333);
    boss.fillRect(bcx - 9, bcy + 8, 18, 1);
    boss.fillRect(bcx - 9, bcy + 11, 18, 1);
    // Shoulder spaulders
    boss.fillStyle(0x3a3a3a);
    boss.fillRect(bcx - 16, bcy - 4, 6, 8);
    boss.fillRect(bcx + 10, bcy - 4, 6, 8);
    boss.fillStyle(0x444444, 0.5);
    boss.fillRect(bcx - 15, bcy - 3, 4, 5);
    boss.fillRect(bcx + 11, bcy - 3, 4, 5);
    // Skull face
    boss.fillStyle(0xeeeecc);
    boss.fillCircle(bcx, bcy - 6, 14);
    boss.fillRoundedRect(bcx - 10, bcy - 6, 20, 12, 4);
    // Skull shading
    boss.fillStyle(0xddddbb, 0.6);
    boss.fillRect(bcx - 8, bcy - 10, 16, 6);
    // Cheekbones
    boss.fillStyle(0xccccaa, 0.4);
    boss.fillRect(bcx - 10, bcy - 2, 4, 4);
    boss.fillRect(bcx + 6, bcy - 2, 4, 4);
    // Teeth
    boss.fillStyle(0xddddcc);
    boss.fillRect(bcx - 6, bcy + 3, 12, 3);
    boss.fillStyle(0x110000, 0.5);
    for (let i = 0; i < 5; i++) {
      boss.fillRect(bcx - 5 + i * 3, bcy + 3, 1, 3);
    }
    // Eye sockets (deeper)
    boss.fillStyle(0x110000);
    boss.fillCircle(bcx - 5, bcy - 6, 4);
    boss.fillCircle(bcx + 5, bcy - 6, 4);
    // Red glowing eyes (layered glow)
    boss.fillStyle(0xff0000, 0.3);
    boss.fillCircle(bcx - 5, bcy - 6, 3.5);
    boss.fillCircle(bcx + 5, bcy - 6, 3.5);
    boss.fillStyle(0xff0000, 0.7);
    boss.fillCircle(bcx - 5, bcy - 6, 2.5);
    boss.fillCircle(bcx + 5, bcy - 6, 2.5);
    boss.fillStyle(0xff4444);
    boss.fillCircle(bcx - 5, bcy - 6, 1.5);
    boss.fillCircle(bcx + 5, bcy - 6, 1.5);
    boss.fillStyle(0xffaaaa, 0.8);
    boss.fillCircle(bcx - 5, bcy - 6, 0.7);
    boss.fillCircle(bcx + 5, bcy - 6, 0.7);
    // Nose hole
    boss.fillStyle(0x110000);
    boss.fillTriangle(bcx, bcy - 1, bcx - 2, bcy + 2, bcx + 2, bcy + 2);
    // Crown (ornate)
    boss.fillStyle(0xddb830);
    boss.fillRect(bcx - 14, bcy - 22, 28, 8);
    // Crown points (5 points)
    boss.fillTriangle(bcx - 14, bcy - 22, bcx - 11, bcy - 22, bcx - 12, bcy - 30);
    boss.fillTriangle(bcx - 6, bcy - 22, bcx - 3, bcy - 22, bcx - 4, bcy - 28);
    boss.fillTriangle(bcx - 2, bcy - 22, bcx + 2, bcy - 22, bcx, bcy - 32);
    boss.fillTriangle(bcx + 3, bcy - 22, bcx + 6, bcy - 22, bcx + 4, bcy - 28);
    boss.fillTriangle(bcx + 11, bcy - 22, bcx + 14, bcy - 22, bcx + 12, bcy - 30);
    // Crown highlight
    boss.fillStyle(0xffdd55, 0.5);
    boss.fillRect(bcx - 12, bcy - 20, 24, 3);
    // Crown base trim
    boss.fillStyle(0xaa8820);
    boss.fillRect(bcx - 14, bcy - 15, 28, 2);
    // Crown gems
    boss.fillStyle(0xff0000);
    boss.fillCircle(bcx - 7, bcy - 18, 2.5);
    boss.fillCircle(bcx + 7, bcy - 18, 2.5);
    boss.fillStyle(0xff4444, 0.5);
    boss.fillCircle(bcx - 7, bcy - 18, 1);
    boss.fillCircle(bcx + 7, bcy - 18, 1);
    // Center gem (emerald)
    boss.fillStyle(0x00cc44);
    boss.fillCircle(bcx, bcy - 17, 3);
    boss.fillStyle(0x44ff88, 0.5);
    boss.fillCircle(bcx, bcy - 18, 1.5);
    // Side gems (sapphire)
    boss.fillStyle(0x2244ff);
    boss.fillCircle(bcx - 12, bcy - 19, 1.5);
    boss.fillCircle(bcx + 12, bcy - 19, 1.5);
    // 1px dark outline
    boss.fillStyle(0x0a0a0a, 0.7);
    boss.fillRect(bcx - 17, bcy - 5, 1, 22);
    boss.fillRect(bcx + 16, bcy - 5, 1, 22);
    boss.fillRect(bcx - 13, bcy - 7, 1, 6);
    boss.fillRect(bcx + 12, bcy - 7, 1, 6);
    boss.fillRect(bcx - 11, bcy - 16, 22, 1);
    // Cape outline
    boss.fillStyle(0x0a0a0a, 0.4);
    boss.fillRect(bcx - 23, bh - 5, 1, 4);
    boss.fillRect(bcx + 22, bh - 5, 1, 4);
    boss.generateTexture('enemy_boss', bw, bh);
    boss.destroy();

    // ── Troll (massive green regenerating brute, huge arms, crude club, regen glow) ──
    const troll = this.make.graphics({ add: false });
    const trW = 52, trH = 56;
    const trcx = trW / 2, trcy = trH / 2 + 2;
    // Regeneration glow particles (baked in, green shimmer)
    troll.fillStyle(0x44ff66, 0.12);
    troll.fillCircle(trcx - 12, trcy + 6, 5);
    troll.fillCircle(trcx + 14, trcy + 4, 4);
    troll.fillCircle(trcx - 6, trcy - 10, 4);
    troll.fillCircle(trcx + 8, trcy - 8, 3);
    troll.fillStyle(0x66ff88, 0.08);
    troll.fillCircle(trcx + 16, trcy - 2, 3);
    troll.fillCircle(trcx - 16, trcy + 2, 3);
    troll.fillCircle(trcx, trcy + 14, 4);
    // Green regen sparkle dots
    troll.fillStyle(0x88ffaa, 0.2);
    troll.fillRect(trcx - 18, trcy - 4, 2, 2);
    troll.fillRect(trcx + 18, trcy + 2, 2, 2);
    troll.fillRect(trcx - 14, trcy + 12, 2, 2);
    troll.fillRect(trcx + 12, trcy + 14, 2, 2);
    // Shadow
    troll.fillStyle(0x000000, 0.2);
    troll.fillEllipse(trcx, trH - 3, 34, 8);
    // Tattered loincloth
    troll.fillStyle(0x5a4a30);
    troll.fillRect(trcx - 10, trcy + 14, 20, 6);
    troll.fillStyle(0x4a3a22, 0.7);
    troll.fillRect(trcx - 8, trcy + 18, 4, 3);
    troll.fillRect(trcx + 4, trcy + 18, 4, 3);
    troll.fillStyle(0x6a5a40, 0.4);
    troll.fillRect(trcx - 6, trcy + 14, 2, 5);
    troll.fillRect(trcx + 5, trcy + 15, 2, 4);
    // Legs (thick, stumpy)
    troll.fillStyle(0x2a6a2a);
    troll.fillRect(trcx - 10, trH - 14, 8, 12);
    troll.fillRect(trcx + 2, trH - 14, 8, 12);
    // Feet (large, bare)
    troll.fillStyle(0x1a5a1a);
    troll.fillRect(trcx - 12, trH - 5, 10, 3);
    troll.fillRect(trcx + 2, trH - 5, 10, 3);
    // Toes
    troll.fillStyle(0x1a4a1a);
    troll.fillRect(trcx - 12, trH - 3, 3, 1);
    troll.fillRect(trcx - 8, trH - 3, 3, 1);
    troll.fillRect(trcx + 3, trH - 3, 3, 1);
    troll.fillRect(trcx + 7, trH - 3, 3, 1);
    // Body (massive, hunched)
    troll.fillStyle(0x336633);
    troll.fillRoundedRect(trcx - 14, trcy - 4, 28, 20, 5);
    // Belly
    troll.fillStyle(0x2a5a2a);
    troll.fillRoundedRect(trcx - 10, trcy + 2, 20, 12, 3);
    // Mossy patches
    troll.fillStyle(0x448844, 0.5);
    troll.fillRect(trcx - 12, trcy, 4, 3);
    troll.fillRect(trcx + 8, trcy + 4, 4, 3);
    troll.fillRect(trcx - 6, trcy + 10, 3, 2);
    troll.fillStyle(0x557755, 0.3);
    troll.fillRect(trcx + 4, trcy - 2, 3, 2);
    // Enormous arms (hanging low)
    troll.fillStyle(0x3a7a3a);
    troll.fillRect(trcx - 22, trcy - 2, 10, 18);
    troll.fillRect(trcx + 12, trcy - 2, 10, 18);
    // Arm muscle highlights
    troll.fillStyle(0x4a8a4a, 0.5);
    troll.fillRect(trcx - 20, trcy, 6, 4);
    troll.fillRect(trcx + 14, trcy, 6, 4);
    // Huge fists (hanging below knees)
    troll.fillStyle(0x2a6a2a);
    troll.fillRect(trcx - 24, trcy + 14, 12, 8);
    troll.fillRect(trcx + 12, trcy + 14, 12, 8);
    // Knuckle detail
    troll.fillStyle(0x1a5a1a, 0.6);
    troll.fillRect(trcx - 22, trcy + 14, 2, 2);
    troll.fillRect(trcx - 18, trcy + 14, 2, 2);
    troll.fillRect(trcx - 14, trcy + 14, 2, 2);
    troll.fillRect(trcx + 14, trcy + 14, 2, 2);
    troll.fillRect(trcx + 18, trcy + 14, 2, 2);
    troll.fillRect(trcx + 22, trcy + 14, 2, 2);
    // Small head
    troll.fillStyle(0x3a7a3a);
    troll.fillCircle(trcx, trcy - 10, 8);
    troll.fillStyle(0x2a6a2a);
    troll.fillCircle(trcx, trcy - 9, 6);
    // Brow ridge (heavy)
    troll.fillStyle(0x1a5a1a);
    troll.fillRect(trcx - 7, trcy - 14, 14, 3);
    // Beady eyes (small, yellow-green)
    troll.fillStyle(0x88aa00);
    troll.fillCircle(trcx - 3, trcy - 10, 1.5);
    troll.fillCircle(trcx + 3, trcy - 10, 1.5);
    troll.fillStyle(0xccdd22, 0.7);
    troll.fillCircle(trcx - 3, trcy - 10, 0.7);
    troll.fillCircle(trcx + 3, trcy - 10, 0.7);
    // Wide mouth with underbite
    troll.fillStyle(0x1a4a1a);
    troll.fillRect(trcx - 5, trcy - 5, 10, 3);
    // Teeth/tusks (small, jutting)
    troll.fillStyle(0xddddbb);
    troll.fillRect(trcx - 4, trcy - 6, 2, 3);
    troll.fillRect(trcx + 2, trcy - 6, 2, 3);
    // Club weapon (right side, crude wooden)
    troll.fillStyle(0x5a4030);
    troll.fillRect(trcx + 22, trcy - 14, 5, 24);
    troll.fillStyle(0x6a5040, 0.5);
    troll.fillRect(trcx + 23, trcy - 12, 3, 20);
    // Club head (knotted, large)
    troll.fillStyle(0x4a3420);
    troll.fillCircle(trcx + 24, trcy - 14, 7);
    troll.fillStyle(0x5a4430, 0.6);
    troll.fillCircle(trcx + 24, trcy - 14, 5);
    // Club knots
    troll.fillStyle(0x3a2a1a, 0.5);
    troll.fillCircle(trcx + 22, trcy - 12, 2);
    troll.fillCircle(trcx + 26, trcy - 16, 2);
    // 1px dark outline
    troll.fillStyle(0x0a0a0a, 0.6);
    troll.fillRect(trcx - 23, trcy - 3, 1, 20);
    troll.fillRect(trcx + 22, trcy - 3, 1, 20);
    troll.fillRect(trcx - 12, trH - 14, 1, 12);
    troll.fillRect(trcx + 10, trH - 14, 1, 12);
    troll.fillRect(trcx - 12, trH - 4, 24, 1);
    troll.generateTexture('enemy_troll', trW, trH);
    troll.destroy();

    // ── Necromancer (dark purple-robed skeleton mage, skull staff, soul wisps) ──
    const necro = this.make.graphics({ add: false });
    const ncW = 44, ncH = 52;
    const nccx = ncW / 2, nccy = ncH / 2 + 2;
    // Purple soul wisps (floating around)
    necro.fillStyle(0x9944cc, 0.15);
    necro.fillCircle(nccx - 16, nccy - 4, 4);
    necro.fillCircle(nccx + 16, nccy + 2, 3);
    necro.fillCircle(nccx - 10, nccy + 14, 3);
    necro.fillCircle(nccx + 12, nccy - 8, 3);
    necro.fillStyle(0xbb66ee, 0.1);
    necro.fillCircle(nccx - 14, nccy + 8, 3);
    necro.fillCircle(nccx + 14, nccy + 10, 3);
    // Wisp tails
    necro.fillStyle(0x7733aa, 0.12);
    necro.fillRect(nccx - 18, nccy - 2, 3, 5);
    necro.fillRect(nccx + 15, nccy + 4, 2, 4);
    necro.fillRect(nccx - 12, nccy + 16, 2, 3);
    // Shadow
    necro.fillStyle(0x000000, 0.2);
    necro.fillEllipse(nccx, ncH - 3, 26, 6);
    // Long dark robe body
    necro.fillStyle(0x221133);
    necro.beginPath();
    necro.moveTo(nccx - 12, ncH - 4);
    necro.lineTo(nccx + 12, ncH - 4);
    necro.lineTo(nccx + 8, nccy - 8);
    necro.lineTo(nccx - 8, nccy - 8);
    necro.closePath();
    necro.fillPath();
    // Robe highlight folds
    necro.fillStyle(0x331144, 0.5);
    necro.fillRect(nccx - 2, nccy - 6, 3, 22);
    necro.fillRect(nccx + 4, nccy - 4, 2, 18);
    // Robe dark fold
    necro.fillStyle(0x110022, 0.4);
    necro.fillRect(nccx - 6, nccy, 2, 16);
    // Robe hem tattered
    necro.fillStyle(0x331144, 0.3);
    necro.fillRect(nccx - 10, ncH - 6, 2, 3);
    necro.fillRect(nccx + 8, ncH - 7, 2, 4);
    // Bone hand (left, skeletal)
    necro.fillStyle(0xccccaa);
    necro.fillRect(nccx - 10, nccy + 2, 3, 2);
    necro.fillStyle(0xbbbbaa);
    necro.fillRect(nccx - 11, nccy + 4, 1, 3);
    necro.fillRect(nccx - 9, nccy + 4, 1, 3);
    necro.fillRect(nccx - 7, nccy + 4, 1, 2);
    // Skull face
    necro.fillStyle(0xddddbb);
    necro.fillCircle(nccx, nccy - 12, 7);
    necro.fillStyle(0xccccaa, 0.6);
    necro.fillRect(nccx - 5, nccy - 16, 10, 6);
    // Jaw
    necro.fillStyle(0xccccaa);
    necro.fillRect(nccx - 4, nccy - 7, 8, 3);
    // Teeth
    necro.fillStyle(0xbbbbaa);
    necro.fillRect(nccx - 3, nccy - 6, 6, 2);
    necro.fillStyle(0x110011, 0.5);
    necro.fillRect(nccx - 2, nccy - 6, 1, 2);
    necro.fillRect(nccx + 1, nccy - 6, 1, 2);
    // Eye sockets
    necro.fillStyle(0x110011);
    necro.fillCircle(nccx - 3, nccy - 12, 2.5);
    necro.fillCircle(nccx + 3, nccy - 12, 2.5);
    // Glowing purple eyes
    necro.fillStyle(0x8833cc, 0.6);
    necro.fillCircle(nccx - 3, nccy - 12, 2);
    necro.fillCircle(nccx + 3, nccy - 12, 2);
    necro.fillStyle(0xbb66ff);
    necro.fillCircle(nccx - 3, nccy - 12, 1);
    necro.fillCircle(nccx + 3, nccy - 12, 1);
    necro.fillStyle(0xddaaff, 0.7);
    necro.fillCircle(nccx - 3, nccy - 13, 0.5);
    necro.fillCircle(nccx + 3, nccy - 13, 0.5);
    // Hood (dark purple, pointed)
    necro.fillStyle(0x1a0a22);
    necro.fillRect(nccx - 8, nccy - 18, 16, 8);
    necro.fillStyle(0x221133);
    necro.fillRect(nccx - 7, nccy - 16, 14, 5);
    necro.fillTriangle(nccx - 6, nccy - 18, nccx + 6, nccy - 18, nccx, nccy - 26);
    // Hood fold highlight
    necro.fillStyle(0x331144, 0.4);
    necro.fillRect(nccx - 2, nccy - 24, 2, 6);
    // Skull staff (right side)
    necro.fillStyle(0x4a3a2a);
    necro.fillRect(nccx + 12, nccy - 20, 2, 30);
    necro.fillStyle(0x5a4a3a, 0.5);
    necro.fillRect(nccx + 13, nccy - 18, 1, 26);
    // Skull on staff top
    necro.fillStyle(0xccccaa);
    necro.fillCircle(nccx + 13, nccy - 20, 4);
    necro.fillStyle(0xbbbb99, 0.6);
    necro.fillCircle(nccx + 13, nccy - 20, 3);
    // Skull staff eyes
    necro.fillStyle(0x110011);
    necro.fillCircle(nccx + 11, nccy - 20, 1);
    necro.fillCircle(nccx + 15, nccy - 20, 1);
    necro.fillStyle(0x8833cc, 0.5);
    necro.fillCircle(nccx + 11, nccy - 20, 0.7);
    necro.fillCircle(nccx + 15, nccy - 20, 0.7);
    // Staff glow
    necro.fillStyle(0x8833cc, 0.15);
    necro.fillCircle(nccx + 13, nccy - 20, 7);
    // Right hand on staff
    necro.fillStyle(0xccccaa);
    necro.fillRect(nccx + 10, nccy, 3, 3);
    // 1px dark outline
    necro.fillStyle(0x050508, 0.6);
    necro.fillRect(nccx - 9, nccy - 9, 1, 20);
    necro.fillRect(nccx + 8, nccy - 9, 1, 20);
    necro.fillRect(nccx - 12, ncH - 4, 24, 1);
    necro.fillRect(nccx - 1, nccy - 26, 2, 1);
    necro.generateTexture('enemy_necromancer', ncW, ncH);
    necro.destroy();

    // ── Golem (massive stone construct, cracks with orange glow, blocky) ──
    const golem = this.make.graphics({ add: false });
    const glW = 60, glH = 64;
    const glcx = glW / 2, glcy = glH / 2 + 2;
    // Shadow
    golem.fillStyle(0x000000, 0.22);
    golem.fillEllipse(glcx, glH - 2, 40, 9);
    // Legs (massive stone pillars)
    golem.fillStyle(0x555544);
    golem.fillRect(glcx - 12, glH - 16, 10, 14);
    golem.fillRect(glcx + 2, glH - 16, 10, 14);
    // Leg crack glow
    golem.fillStyle(0xff6600, 0.3);
    golem.fillRect(glcx - 8, glH - 12, 1, 6);
    golem.fillRect(glcx + 6, glH - 10, 1, 5);
    // Feet (huge stone blocks)
    golem.fillStyle(0x4a4a3a);
    golem.fillRect(glcx - 14, glH - 5, 12, 3);
    golem.fillRect(glcx + 2, glH - 5, 12, 3);
    // Body (very blocky, angular stone)
    golem.fillStyle(0x666655);
    golem.fillRect(glcx - 18, glcy - 6, 36, 24);
    // Body stone texture
    golem.fillStyle(0x777766, 0.5);
    golem.fillRect(glcx - 16, glcy - 4, 14, 10);
    golem.fillRect(glcx + 4, glcy + 2, 12, 8);
    // Stone cracks
    golem.fillStyle(0x444433);
    golem.lineStyle(1, 0x333322, 0.6);
    golem.lineBetween(glcx - 14, glcy - 2, glcx - 6, glcy + 6);
    golem.lineBetween(glcx + 8, glcy - 4, glcx + 14, glcy + 4);
    golem.lineBetween(glcx - 4, glcy + 8, glcx + 6, glcy + 14);
    // Orange glow through cracks
    golem.fillStyle(0xff6600, 0.35);
    golem.fillRect(glcx - 12, glcy, 2, 4);
    golem.fillRect(glcx + 10, glcy - 2, 2, 4);
    golem.fillRect(glcx - 2, glcy + 10, 3, 3);
    golem.fillStyle(0xff8800, 0.2);
    golem.fillRect(glcx - 10, glcy + 2, 1, 3);
    golem.fillRect(glcx + 12, glcy, 1, 3);
    golem.fillRect(glcx, glcy + 12, 1, 2);
    // Moss patches
    golem.fillStyle(0x557744, 0.4);
    golem.fillRect(glcx - 16, glcy - 4, 4, 3);
    golem.fillRect(glcx + 12, glcy + 8, 3, 3);
    golem.fillRect(glcx - 8, glcy + 14, 4, 2);
    golem.fillStyle(0x668855, 0.3);
    golem.fillRect(glcx + 6, glcy - 6, 3, 2);
    // Shoulder boulders
    golem.fillStyle(0x5a5a4a);
    golem.fillRect(glcx - 22, glcy - 6, 8, 10);
    golem.fillRect(glcx + 14, glcy - 6, 8, 10);
    // Shoulder crack glow
    golem.fillStyle(0xff6600, 0.25);
    golem.fillRect(glcx - 18, glcy - 2, 1, 4);
    golem.fillRect(glcx + 18, glcy, 1, 3);
    // Enormous arms (stone pillars)
    golem.fillStyle(0x5a5a4a);
    golem.fillRect(glcx - 24, glcy + 2, 8, 16);
    golem.fillRect(glcx + 16, glcy + 2, 8, 16);
    // Arm stone texture
    golem.fillStyle(0x6a6a5a, 0.4);
    golem.fillRect(glcx - 22, glcy + 4, 4, 6);
    golem.fillRect(glcx + 18, glcy + 6, 4, 6);
    // Enormous fists (boulder-like)
    golem.fillStyle(0x4a4a3a);
    golem.fillRect(glcx - 26, glcy + 16, 12, 10);
    golem.fillRect(glcx + 14, glcy + 16, 12, 10);
    // Fist crack glow
    golem.fillStyle(0xff6600, 0.3);
    golem.fillRect(glcx - 22, glcy + 18, 1, 4);
    golem.fillRect(glcx + 20, glcy + 20, 1, 4);
    // Head (small, blocky stone)
    golem.fillStyle(0x5a5a4a);
    golem.fillRect(glcx - 8, glcy - 18, 16, 14);
    // Head stone texture
    golem.fillStyle(0x6a6a5a, 0.5);
    golem.fillRect(glcx - 6, glcy - 16, 12, 8);
    // Head crack
    golem.fillStyle(0x444433, 0.6);
    golem.fillRect(glcx + 2, glcy - 16, 1, 6);
    // Head crack glow
    golem.fillStyle(0xff6600, 0.3);
    golem.fillRect(glcx + 3, glcy - 14, 1, 4);
    // Tiny glowing eyes (orange embers)
    golem.fillStyle(0xff6600, 0.5);
    golem.fillCircle(glcx - 4, glcy - 10, 2.5);
    golem.fillCircle(glcx + 4, glcy - 10, 2.5);
    golem.fillStyle(0xff8800);
    golem.fillCircle(glcx - 4, glcy - 10, 1.5);
    golem.fillCircle(glcx + 4, glcy - 10, 1.5);
    golem.fillStyle(0xffcc44, 0.7);
    golem.fillCircle(glcx - 4, glcy - 10, 0.7);
    golem.fillCircle(glcx + 4, glcy - 10, 0.7);
    // Rune on chest (faint orange)
    golem.fillStyle(0xff6600, 0.2);
    golem.fillRect(glcx - 3, glcy + 2, 6, 1);
    golem.fillRect(glcx - 1, glcy, 2, 5);
    golem.fillRect(glcx - 4, glcy + 4, 2, 2);
    golem.fillRect(glcx + 2, glcy + 4, 2, 2);
    // 1px dark outline
    golem.fillStyle(0x0a0a0a, 0.6);
    golem.fillRect(glcx - 25, glcy + 1, 1, 26);
    golem.fillRect(glcx + 24, glcy + 1, 1, 26);
    golem.fillRect(glcx - 19, glcy - 7, 1, 10);
    golem.fillRect(glcx + 18, glcy - 7, 1, 10);
    golem.fillRect(glcx - 9, glcy - 19, 18, 1);
    golem.fillRect(glcx - 14, glH - 4, 28, 1);
    golem.generateTexture('enemy_golem', glW, glH);
    golem.destroy();

    // ── Dragon (dark winged serpent, wide wings, flying, fire/shadow particles) ──
    const dragon = this.make.graphics({ add: false });
    const drW = 56, drH = 48;
    const drcx = drW / 2, drcy = drH / 2 + 2;
    // Shadow/fire breath particles (baked in)
    drcy;
    dragon.fillStyle(0xff4400, 0.1);
    dragon.fillCircle(drcx + 20, drcy + 8, 3);
    dragon.fillCircle(drcx + 24, drcy + 6, 2);
    dragon.fillStyle(0x442244, 0.12);
    dragon.fillCircle(drcx + 22, drcy + 10, 3);
    dragon.fillCircle(drcx + 18, drcy + 12, 2);
    // NO ground shadow (dragon is flying)
    // Tail (trailing behind, curved)
    dragon.fillStyle(0x332244);
    dragon.fillRect(drcx - 24, drcy + 2, 10, 3);
    dragon.fillRect(drcx - 26, drcy + 1, 4, 2);
    dragon.fillStyle(0x443355, 0.7);
    dragon.fillRect(drcx - 22, drcy + 3, 8, 1);
    // Tail tip (pointed)
    dragon.fillStyle(0x442244);
    dragon.fillTriangle(drcx - 28, drcy + 2, drcx - 26, drcy + 4, drcx - 26, drcy);
    // Body (serpentine, central)
    dragon.fillStyle(0x332244);
    dragon.fillRoundedRect(drcx - 14, drcy - 4, 28, 12, 4);
    // Body scales
    dragon.fillStyle(0x443355, 0.5);
    dragon.fillRect(drcx - 10, drcy - 2, 4, 3);
    dragon.fillRect(drcx - 4, drcy - 2, 4, 3);
    dragon.fillRect(drcx + 2, drcy - 2, 4, 3);
    dragon.fillRect(drcx + 8, drcy - 2, 4, 3);
    // Underbelly
    dragon.fillStyle(0x553366, 0.4);
    dragon.fillRect(drcx - 10, drcy + 4, 20, 3);
    // Spine ridge
    dragon.fillStyle(0x221133);
    dragon.fillRect(drcx - 12, drcy - 5, 2, 2);
    dragon.fillRect(drcx - 6, drcy - 6, 2, 2);
    dragon.fillRect(drcx, drcy - 6, 2, 2);
    dragon.fillRect(drcx + 6, drcy - 5, 2, 2);
    // Left wing (large, spread)
    dragon.fillStyle(0x332244);
    dragon.fillTriangle(drcx - 6, drcy - 4, drcx - 26, drcy - 20, drcx - 14, drcy + 2);
    dragon.fillStyle(0x442255, 0.6);
    dragon.fillTriangle(drcx - 8, drcy - 2, drcx - 24, drcy - 18, drcx - 14, drcy);
    // Wing membrane lines
    dragon.lineStyle(1, 0x221133, 0.5);
    dragon.lineBetween(drcx - 8, drcy - 2, drcx - 22, drcy - 16);
    dragon.lineBetween(drcx - 10, drcy, drcx - 24, drcy - 10);
    // Wing claw
    dragon.fillStyle(0x221133);
    dragon.fillRect(drcx - 26, drcy - 22, 2, 3);
    // Right wing (large, spread)
    dragon.fillStyle(0x332244);
    dragon.fillTriangle(drcx + 6, drcy - 4, drcx + 26, drcy - 20, drcx + 14, drcy + 2);
    dragon.fillStyle(0x442255, 0.6);
    dragon.fillTriangle(drcx + 8, drcy - 2, drcx + 24, drcy - 18, drcx + 14, drcy);
    // Wing membrane lines
    dragon.lineStyle(1, 0x221133, 0.5);
    dragon.lineBetween(drcx + 8, drcy - 2, drcx + 22, drcy - 16);
    dragon.lineBetween(drcx + 10, drcy, drcx + 24, drcy - 10);
    // Wing claw
    dragon.fillStyle(0x221133);
    dragon.fillRect(drcx + 24, drcy - 22, 2, 3);
    // Head (angular, forward-facing)
    dragon.fillStyle(0x332244);
    dragon.fillRect(drcx + 10, drcy - 2, 10, 6);
    dragon.fillStyle(0x443355, 0.5);
    dragon.fillRect(drcx + 12, drcy - 1, 6, 4);
    // Snout
    dragon.fillStyle(0x332244);
    dragon.fillRect(drcx + 18, drcy, 4, 3);
    // Horns (small, swept back)
    dragon.fillStyle(0x221133);
    dragon.fillTriangle(drcx + 12, drcy - 2, drcx + 14, drcy - 2, drcx + 10, drcy - 6);
    dragon.fillTriangle(drcx + 16, drcy - 2, drcx + 18, drcy - 2, drcx + 14, drcy - 6);
    // Glowing red eyes
    dragon.fillStyle(0xcc0000, 0.5);
    dragon.fillCircle(drcx + 16, drcy, 2);
    dragon.fillStyle(0xff0000);
    dragon.fillCircle(drcx + 16, drcy, 1.2);
    dragon.fillStyle(0xff4444, 0.8);
    dragon.fillCircle(drcx + 16, drcy - 0.5, 0.5);
    // Claws (small, dangling)
    dragon.fillStyle(0x221133);
    dragon.fillRect(drcx - 6, drcy + 6, 2, 3);
    dragon.fillRect(drcx - 2, drcy + 6, 2, 3);
    dragon.fillRect(drcx + 4, drcy + 6, 2, 3);
    dragon.fillRect(drcx + 8, drcy + 6, 2, 3);
    // 1px dark outline
    dragon.fillStyle(0x050508, 0.6);
    dragon.fillRect(drcx - 15, drcy - 5, 1, 12);
    dragon.fillRect(drcx + 14, drcy - 5, 1, 12);
    dragon.fillRect(drcx - 14, drcy - 3, 28, 1);
    dragon.fillRect(drcx + 20, drcy - 1, 1, 5);
    dragon.generateTexture('enemy_dragon', drW, drH);
    dragon.destroy();

    // ── Commander (Neverseen commander, ornate dark armor, crown, dual blades, shield aura) ──
    const cmdr = this.make.graphics({ add: false });
    const cmW = 48, cmH = 56;
    const cmcx = cmW / 2, cmcy = cmH / 2 + 2;
    // Purple shield aura (around body)
    cmdr.fillStyle(0x8833cc, 0.08);
    cmdr.fillCircle(cmcx, cmcy + 2, 24);
    cmdr.fillStyle(0xaa55ee, 0.06);
    cmdr.fillCircle(cmcx, cmcy + 2, 20);
    // Aura ring
    cmdr.lineStyle(1, 0x8833cc, 0.2);
    cmdr.strokeCircle(cmcx, cmcy + 2, 22);
    cmdr.lineStyle(1, 0xaa55ee, 0.12);
    cmdr.strokeCircle(cmcx, cmcy + 2, 18);
    // Shadow
    cmdr.fillStyle(0x000000, 0.2);
    cmdr.fillEllipse(cmcx, cmH - 3, 30, 7);
    // Cape (dark with red inner lining, flowing)
    cmdr.fillStyle(0x1a0a0a);
    cmdr.beginPath();
    cmdr.moveTo(cmcx - 18, cmH - 4);
    cmdr.lineTo(cmcx + 18, cmH - 4);
    cmdr.lineTo(cmcx + 14, cmcy - 6);
    cmdr.lineTo(cmcx - 14, cmcy - 6);
    cmdr.closePath();
    cmdr.fillPath();
    // Cape inner (red lining)
    cmdr.fillStyle(0x660000);
    cmdr.beginPath();
    cmdr.moveTo(cmcx - 14, cmH - 6);
    cmdr.lineTo(cmcx + 14, cmH - 6);
    cmdr.lineTo(cmcx + 12, cmcy - 4);
    cmdr.lineTo(cmcx - 12, cmcy - 4);
    cmdr.closePath();
    cmdr.fillPath();
    // Cape folds
    cmdr.fillStyle(0x880000, 0.3);
    cmdr.fillRect(cmcx - 8, cmcy + 4, 2, 16);
    cmdr.fillRect(cmcx + 6, cmcy + 6, 2, 14);
    // Legs (armored)
    cmdr.fillStyle(0x1a1a22);
    cmdr.fillRect(cmcx - 7, cmH - 12, 5, 10);
    cmdr.fillRect(cmcx + 2, cmH - 12, 5, 10);
    // Boots (ornate)
    cmdr.fillStyle(0x222230);
    cmdr.fillRect(cmcx - 8, cmH - 5, 6, 3);
    cmdr.fillRect(cmcx + 2, cmH - 5, 6, 3);
    // Boot trim (gold)
    cmdr.fillStyle(0xccaa44, 0.5);
    cmdr.fillRect(cmcx - 8, cmH - 5, 6, 1);
    cmdr.fillRect(cmcx + 2, cmH - 5, 6, 1);
    // Body (ornate dark armor)
    cmdr.fillStyle(0x1a1a22);
    cmdr.fillRect(cmcx - 12, cmcy - 4, 24, 20);
    // Chest plate (darker, more ornate)
    cmdr.fillStyle(0x2a2a33);
    cmdr.fillRect(cmcx - 10, cmcy - 2, 20, 8);
    cmdr.fillStyle(0x333340, 0.5);
    cmdr.fillRect(cmcx - 8, cmcy - 1, 16, 4);
    // Gold trim on chest
    cmdr.fillStyle(0xccaa44, 0.6);
    cmdr.fillRect(cmcx - 10, cmcy - 3, 20, 1);
    cmdr.fillRect(cmcx - 10, cmcy + 6, 20, 1);
    // Larger red eye emblem on chest (commander rank)
    cmdr.fillStyle(0x660000);
    cmdr.fillCircle(cmcx, cmcy + 2, 6);
    cmdr.fillStyle(0xaa0000);
    cmdr.fillCircle(cmcx, cmcy + 2, 4.5);
    cmdr.fillStyle(0x220000);
    cmdr.fillCircle(cmcx, cmcy + 2, 2);
    cmdr.fillStyle(0xff0000, 0.6);
    cmdr.fillCircle(cmcx, cmcy + 2, 1);
    // Red eye emblem radiating lines
    cmdr.fillStyle(0xaa0000, 0.3);
    cmdr.fillRect(cmcx - 8, cmcy + 1, 3, 1);
    cmdr.fillRect(cmcx + 5, cmcy + 1, 3, 1);
    cmdr.fillRect(cmcx - 1, cmcy - 3, 1, 2);
    cmdr.fillRect(cmcx - 1, cmcy + 5, 1, 2);
    // Belt
    cmdr.fillStyle(0x3a2a1a);
    cmdr.fillRect(cmcx - 12, cmcy + 14, 24, 2);
    cmdr.fillStyle(0xccaa44, 0.5);
    cmdr.fillRect(cmcx - 2, cmcy + 14, 4, 2);
    // Ornate shoulder spaulders (gold-trimmed)
    cmdr.fillStyle(0x2a2a33);
    cmdr.fillRect(cmcx - 16, cmcy - 6, 6, 8);
    cmdr.fillRect(cmcx + 10, cmcy - 6, 6, 8);
    cmdr.fillStyle(0xccaa44, 0.5);
    cmdr.fillRect(cmcx - 16, cmcy - 6, 6, 1);
    cmdr.fillRect(cmcx + 10, cmcy - 6, 6, 1);
    // Shoulder spikes
    cmdr.fillStyle(0x444455);
    cmdr.fillRect(cmcx - 16, cmcy - 8, 2, 3);
    cmdr.fillRect(cmcx + 14, cmcy - 8, 2, 3);
    // Helmet (with golden crown/circlet)
    cmdr.fillStyle(0x1a1a22);
    cmdr.fillRect(cmcx - 8, cmcy - 16, 16, 12);
    cmdr.fillStyle(0x22222a);
    cmdr.fillRect(cmcx - 7, cmcy - 14, 14, 8);
    // Golden crown/circlet
    cmdr.fillStyle(0xddb830);
    cmdr.fillRect(cmcx - 8, cmcy - 17, 16, 3);
    // Crown points (3 small)
    cmdr.fillTriangle(cmcx - 6, cmcy - 17, cmcx - 3, cmcy - 17, cmcx - 4, cmcy - 21);
    cmdr.fillTriangle(cmcx - 1, cmcy - 17, cmcx + 1, cmcy - 17, cmcx, cmcy - 23);
    cmdr.fillTriangle(cmcx + 3, cmcy - 17, cmcx + 6, cmcy - 17, cmcx + 4, cmcy - 21);
    // Crown highlight
    cmdr.fillStyle(0xffdd55, 0.5);
    cmdr.fillRect(cmcx - 6, cmcy - 16, 12, 1);
    // Crown center gem (red)
    cmdr.fillStyle(0xff0000);
    cmdr.fillCircle(cmcx, cmcy - 16, 1.5);
    cmdr.fillStyle(0xff4444, 0.5);
    cmdr.fillCircle(cmcx, cmcy - 16, 0.7);
    // Face (shadowed, pale)
    cmdr.fillStyle(0x0a0a12);
    cmdr.fillRect(cmcx - 5, cmcy - 12, 10, 6);
    cmdr.fillStyle(0x888899);
    cmdr.fillRect(cmcx - 4, cmcy - 11, 8, 4);
    // Red glowing eyes (intense, commander)
    cmdr.fillStyle(0xcc0000, 0.5);
    cmdr.fillCircle(cmcx - 2, cmcy - 9, 2.5);
    cmdr.fillCircle(cmcx + 2, cmcy - 9, 2.5);
    cmdr.fillStyle(0xff0000);
    cmdr.fillCircle(cmcx - 2, cmcy - 9, 1.5);
    cmdr.fillCircle(cmcx + 2, cmcy - 9, 1.5);
    cmdr.fillStyle(0xff4444);
    cmdr.fillCircle(cmcx - 2, cmcy - 9, 0.8);
    cmdr.fillCircle(cmcx + 2, cmcy - 9, 0.8);
    // Dual dark blades
    // Left blade
    cmdr.fillStyle(0x3a3044);
    cmdr.fillRect(cmcx - 20, cmcy - 18, 3, 26);
    cmdr.fillStyle(0x4a4055, 0.6);
    cmdr.fillRect(cmcx - 19, cmcy - 16, 1, 22);
    cmdr.fillStyle(0xaa2222, 0.3);
    cmdr.fillRect(cmcx - 21, cmcy - 16, 1, 22);
    cmdr.fillTriangle(cmcx - 20, cmcy - 18, cmcx - 17, cmcy - 18, cmcx - 19, cmcy - 22);
    // Left guard
    cmdr.fillStyle(0xccaa44);
    cmdr.fillRect(cmcx - 21, cmcy + 6, 5, 2);
    // Left handle
    cmdr.fillStyle(0x3a2a1a);
    cmdr.fillRect(cmcx - 20, cmcy + 8, 3, 4);
    // Right blade
    cmdr.fillStyle(0x3a3044);
    cmdr.fillRect(cmcx + 17, cmcy - 18, 3, 26);
    cmdr.fillStyle(0x4a4055, 0.6);
    cmdr.fillRect(cmcx + 18, cmcy - 16, 1, 22);
    cmdr.fillStyle(0xaa2222, 0.3);
    cmdr.fillRect(cmcx + 16, cmcy - 16, 1, 22);
    cmdr.fillTriangle(cmcx + 17, cmcy - 18, cmcx + 20, cmcy - 18, cmcx + 18, cmcy - 22);
    // Right guard
    cmdr.fillStyle(0xccaa44);
    cmdr.fillRect(cmcx + 16, cmcy + 6, 5, 2);
    // Right handle
    cmdr.fillStyle(0x3a2a1a);
    cmdr.fillRect(cmcx + 17, cmcy + 8, 3, 4);
    // Hands (gauntleted)
    cmdr.fillStyle(0x333340);
    cmdr.fillRect(cmcx - 18, cmcy + 1, 3, 4);
    cmdr.fillRect(cmcx + 15, cmcy + 1, 3, 4);
    // 1px dark outline
    cmdr.fillStyle(0x050508, 0.7);
    cmdr.fillRect(cmcx - 13, cmcy - 7, 1, 22);
    cmdr.fillRect(cmcx + 12, cmcy - 7, 1, 22);
    cmdr.fillRect(cmcx - 9, cmcy - 17, 18, 1);
    cmdr.fillRect(cmcx - 1, cmcy - 23, 2, 1);
    cmdr.fillRect(cmcx - 18, cmH - 4, 36, 1);
    cmdr.generateTexture('enemy_commander', cmW, cmH);
    cmdr.destroy();
  }

  // ─── PROJECTILES & FX ────────────────────────────────
  generateProjectileTextures() {
    Object.entries(TOWERS).forEach(([key, data]) => {
      const g = this.make.graphics({ add: false });
      g.fillStyle(data.color, 0.2);
      g.fillCircle(10, 10, 10);
      g.fillStyle(data.color, 0.6);
      g.fillCircle(10, 10, 6);
      g.fillStyle(0xffffff, 0.7);
      g.fillCircle(8, 8, 3);
      g.generateTexture(`proj_${key}`, 20, 20);
      g.destroy();
    });

    // Hit effect
    const hit = this.make.graphics({ add: false });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      hit.fillStyle(0xffffff, 0.6);
      hit.fillCircle(16 + Math.cos(a) * 10, 16 + Math.sin(a) * 10, 2);
    }
    hit.fillStyle(0xffffff, 0.25);
    hit.fillCircle(16, 16, 12);
    hit.generateTexture('hit_effect', 32, 32);
    hit.destroy();

    // Particle
    const particle = this.make.graphics({ add: false });
    particle.fillStyle(0xffffff);
    particle.fillCircle(4, 4, 4);
    particle.generateTexture('particle', 8, 8);
    particle.destroy();
  }

  // ─── UI TEXTURES ─────────────────────────────────────
  generateUITextures() {
    const range = this.make.graphics({ add: false });
    range.lineStyle(2, 0xffffff, 0.25);
    range.strokeCircle(64, 64, 60);
    range.fillStyle(0xffffff, 0.04);
    range.fillCircle(64, 64, 60);
    // Dashed inner ring
    range.lineStyle(1, 0xffffff, 0.1);
    range.strokeCircle(64, 64, 40);
    range.generateTexture('range_indicator', 128, 128);
    range.destroy();
  }

  // ─── HELPERS ─────────────────────────────────────────
  drawStar(g, cx, cy, r, points, color, alpha) {
    g.fillStyle(color, alpha);
    const innerR = r * 0.4;
    g.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const radius = i % 2 === 0 ? r : innerR;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fillPath();
  }
}
