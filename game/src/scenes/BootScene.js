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
