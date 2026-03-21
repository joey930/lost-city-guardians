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

    // ── Castle (base) ──
    const castle = this.make.graphics({ add: false });
    const cs = 80;
    // Castle base
    castle.fillStyle(0x7a6a4a);
    castle.fillRect(10, 30, cs - 20, cs - 38);
    // Front wall
    castle.fillStyle(0x8a7a5a);
    castle.fillRect(12, 32, cs - 24, cs - 42);
    // Towers
    castle.fillStyle(0x9a8a6a);
    castle.fillRect(6, 16, 18, cs - 24);
    castle.fillRect(cs - 24, 16, 18, cs - 24);
    // Battlements
    for (let i = 0; i < 5; i++) {
      castle.fillStyle(0xaa9a7a);
      castle.fillRect(6 + i * 8, 12, 6, 8);
      castle.fillRect(cs - 24 + i * 4, 12, 3, 6);
    }
    // Central tower
    castle.fillStyle(0x9a8a6a);
    castle.fillRect(cs / 2 - 10, 6, 20, 50);
    castle.fillStyle(0xaa9a7a);
    castle.fillRect(cs / 2 - 12, 2, 24, 8);
    // Flag
    castle.fillStyle(0xffd740);
    castle.fillTriangle(cs / 2 + 8, 2, cs / 2 + 8, 14, cs / 2 + 20, 8);
    // Door
    castle.fillStyle(0x4a3a2a);
    castle.fillRoundedRect(cs / 2 - 8, cs - 24, 16, 18, { tl: 8, tr: 8, bl: 0, br: 0 });
    // Windows
    castle.fillStyle(0xffd740, 0.7);
    castle.fillRect(20, 36, 6, 8);
    castle.fillRect(cs - 26, 36, 6, 8);
    castle.fillCircle(cs / 2, 20, 4);
    // Glow
    castle.fillStyle(0xffd740, 0.08);
    castle.fillCircle(cs / 2, cs / 2, 36);
    castle.generateTexture('base_castle', cs, cs);
    castle.destroy();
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

  // ─── TOWERS (game-quality chibi sprites matching AI art) ──
  generateTowerTextures() {
    // No longer needed — using loaded char images for tower_${key}
    // Kept as fallback textures in case images fail to load
    const size = 4;
    Object.entries(TOWERS).forEach(([key, data]) => {
      if (this.textures.exists(`tower_${key}`)) return;
      const g = this.make.graphics({ add: false });
      g.fillStyle(data.color);
      g.fillRect(0, 0, size, size);
      g.generateTexture(`tower_${key}`, size, size);
      g.destroy();
    });
  }

  // ─── ENEMIES ─────────────────────────────────────────
  generateEnemyTextures() {
    // ── Grunt (hooded dark figure) ──
    const grunt = this.make.graphics({ add: false });
    const gs = 32;
    // Shadow
    grunt.fillStyle(0x000000, 0.15);
    grunt.fillEllipse(gs / 2, gs - 2, 20, 6);
    // Body
    grunt.fillStyle(0x3a3a44);
    grunt.beginPath();
    grunt.moveTo(gs / 2 - 8, gs - 4);
    grunt.lineTo(gs / 2 + 8, gs - 4);
    grunt.lineTo(gs / 2 + 6, gs / 2 - 2);
    grunt.lineTo(gs / 2 - 6, gs / 2 - 2);
    grunt.closePath();
    grunt.fillPath();
    // Hood
    grunt.fillStyle(0x4a4a55);
    grunt.fillCircle(gs / 2, gs / 2 - 2, 8);
    grunt.fillStyle(0x3a3a44);
    grunt.fillCircle(gs / 2, gs / 2 - 1, 6);
    // Eyes
    grunt.fillStyle(0xcc2222);
    grunt.fillCircle(gs / 2 - 3, gs / 2 - 1, 1.5);
    grunt.fillCircle(gs / 2 + 3, gs / 2 - 1, 1.5);
    grunt.fillStyle(0xff4444, 0.5);
    grunt.fillCircle(gs / 2 - 3, gs / 2 - 1, 0.8);
    grunt.fillCircle(gs / 2 + 3, gs / 2 - 1, 0.8);
    // Weapon (small sword)
    grunt.fillStyle(0x888888);
    grunt.fillRect(gs / 2 + 7, gs / 2 - 4, 2, 10);
    grunt.fillStyle(0x666655);
    grunt.fillRect(gs / 2 + 5, gs / 2 + 2, 6, 2);
    grunt.generateTexture('enemy_grunt', gs, gs);
    grunt.destroy();

    // ── Scout (fast thin figure) ──
    const scout = this.make.graphics({ add: false });
    const ss = 28;
    scout.fillStyle(0x000000, 0.12);
    scout.fillEllipse(ss / 2, ss - 2, 16, 4);
    // Thin body
    scout.fillStyle(0x888844);
    scout.beginPath();
    scout.moveTo(ss / 2 - 5, ss - 4);
    scout.lineTo(ss / 2 + 5, ss - 4);
    scout.lineTo(ss / 2 + 4, ss / 2);
    scout.lineTo(ss / 2 - 4, ss / 2);
    scout.closePath();
    scout.fillPath();
    // Head
    scout.fillStyle(0x999955);
    scout.fillCircle(ss / 2, ss / 2 - 1, 5);
    // Eyes
    scout.fillStyle(0xcc8800);
    scout.fillCircle(ss / 2 - 2, ss / 2 - 1, 1);
    scout.fillCircle(ss / 2 + 2, ss / 2 - 1, 1);
    // Speed lines
    scout.lineStyle(1, 0xaaaa44, 0.3);
    scout.lineBetween(2, ss / 2, 6, ss / 2);
    scout.lineBetween(1, ss / 2 + 4, 5, ss / 2 + 4);
    scout.lineBetween(3, ss / 2 + 8, 6, ss / 2 + 8);
    scout.generateTexture('enemy_scout', ss, ss);
    scout.destroy();

    // ── Ogre (large brute) ──
    const ogre = this.make.graphics({ add: false });
    const os = 44;
    ogre.fillStyle(0x000000, 0.15);
    ogre.fillEllipse(os / 2, os - 2, 28, 8);
    // Large body
    ogre.fillStyle(0x336633);
    ogre.fillRoundedRect(os / 2 - 14, os / 2 - 4, 28, 24, 6);
    ogre.fillStyle(0x2a5a2a);
    ogre.fillRoundedRect(os / 2 - 12, os / 2 - 2, 24, 20, 4);
    // Head
    ogre.fillStyle(0x3a7a3a);
    ogre.fillCircle(os / 2, os / 2 - 6, 12);
    ogre.fillStyle(0x2a5a2a);
    ogre.fillCircle(os / 2, os / 2 - 5, 10);
    // Horns
    ogre.fillStyle(0x8a7a5a);
    ogre.fillTriangle(os / 2 - 12, os / 2 - 8, os / 2 - 8, os / 2 - 6, os / 2 - 10, os / 2 - 18);
    ogre.fillTriangle(os / 2 + 12, os / 2 - 8, os / 2 + 8, os / 2 - 6, os / 2 + 10, os / 2 - 18);
    // Eyes
    ogre.fillStyle(0xff4400);
    ogre.fillCircle(os / 2 - 5, os / 2 - 5, 2.5);
    ogre.fillCircle(os / 2 + 5, os / 2 - 5, 2.5);
    ogre.fillStyle(0xffaa00, 0.6);
    ogre.fillCircle(os / 2 - 5, os / 2 - 5, 1.2);
    ogre.fillCircle(os / 2 + 5, os / 2 - 5, 1.2);
    // Mouth
    ogre.lineStyle(2, 0x1a3a1a);
    ogre.lineBetween(os / 2 - 6, os / 2, os / 2 + 6, os / 2);
    // Tusks
    ogre.fillStyle(0xddddbb);
    ogre.fillTriangle(os / 2 - 5, os / 2, os / 2 - 3, os / 2, os / 2 - 4, os / 2 + 4);
    ogre.fillTriangle(os / 2 + 5, os / 2, os / 2 + 3, os / 2, os / 2 + 4, os / 2 + 4);
    // Club
    ogre.fillStyle(0x5a4030);
    ogre.fillRect(os / 2 + 12, os / 2 - 10, 4, 20);
    ogre.fillStyle(0x6a5040);
    ogre.fillCircle(os / 2 + 14, os / 2 - 10, 5);
    ogre.generateTexture('enemy_ogre', os, os);
    ogre.destroy();

    // ── Boss (skull king) ──
    const boss = this.make.graphics({ add: false });
    const bs = 52;
    // Dark aura
    boss.fillStyle(0xcc2222, 0.1);
    boss.fillCircle(bs / 2, bs / 2 + 4, 24);
    // Shadow
    boss.fillStyle(0x000000, 0.15);
    boss.fillEllipse(bs / 2, bs - 2, 30, 8);
    // Cape
    boss.fillStyle(0x440000);
    boss.beginPath();
    boss.moveTo(bs / 2 - 16, bs - 4);
    boss.lineTo(bs / 2 + 16, bs - 4);
    boss.lineTo(bs / 2 + 12, bs / 2 - 4);
    boss.lineTo(bs / 2 - 12, bs / 2 - 4);
    boss.closePath();
    boss.fillPath();
    boss.fillStyle(0x660000);
    boss.beginPath();
    boss.moveTo(bs / 2 - 14, bs - 6);
    boss.lineTo(bs / 2 + 14, bs - 6);
    boss.lineTo(bs / 2 + 10, bs / 2 - 2);
    boss.lineTo(bs / 2 - 10, bs / 2 - 2);
    boss.closePath();
    boss.fillPath();
    // Skull
    boss.fillStyle(0xddddcc);
    boss.fillCircle(bs / 2, bs / 2 - 4, 12);
    boss.fillRoundedRect(bs / 2 - 8, bs / 2 - 4, 16, 10, 3);
    // Eye sockets
    boss.fillStyle(0x220000);
    boss.fillCircle(bs / 2 - 5, bs / 2 - 4, 3.5);
    boss.fillCircle(bs / 2 + 5, bs / 2 - 4, 3.5);
    // Red glowing eyes
    boss.fillStyle(0xff0000, 0.6);
    boss.fillCircle(bs / 2 - 5, bs / 2 - 4, 2);
    boss.fillCircle(bs / 2 + 5, bs / 2 - 4, 2);
    boss.fillStyle(0xff4444);
    boss.fillCircle(bs / 2 - 5, bs / 2 - 4, 1);
    boss.fillCircle(bs / 2 + 5, bs / 2 - 4, 1);
    // Nose
    boss.fillStyle(0x110000);
    boss.fillTriangle(bs / 2, bs / 2, bs / 2 - 2, bs / 2 + 3, bs / 2 + 2, bs / 2 + 3);
    // Crown
    boss.fillStyle(0xffd740);
    boss.fillRect(bs / 2 - 12, bs / 2 - 18, 24, 7);
    boss.fillTriangle(bs / 2 - 12, bs / 2 - 18, bs / 2 - 9, bs / 2 - 18, bs / 2 - 10, bs / 2 - 24);
    boss.fillTriangle(bs / 2 - 2, bs / 2 - 18, bs / 2 + 2, bs / 2 - 18, bs / 2, bs / 2 - 26);
    boss.fillTriangle(bs / 2 + 12, bs / 2 - 18, bs / 2 + 9, bs / 2 - 18, bs / 2 + 10, bs / 2 - 24);
    // Crown gems
    boss.fillStyle(0xff0000);
    boss.fillCircle(bs / 2 - 5, bs / 2 - 15, 2);
    boss.fillCircle(bs / 2 + 5, bs / 2 - 15, 2);
    boss.fillStyle(0x00ff00);
    boss.fillCircle(bs / 2, bs / 2 - 14, 2.5);
    boss.generateTexture('enemy_boss', bs, bs);
    boss.destroy();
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
