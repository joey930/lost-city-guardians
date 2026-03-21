import Phaser from 'phaser';
import { TILE_SIZE } from '../config.js';
import { TOWERS } from '../data/towers.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    this.generateTileTextures();
    this.generateTowerTextures();
    this.generateEnemyTextures();
    this.generateProjectileTextures();
    this.generateUITextures();
    this.scene.start('Menu');
  }

  generateTileTextures() {
    const s = TILE_SIZE;

    // Placeable tile (grass)
    const grass = this.make.graphics({ add: false });
    grass.fillStyle(0x1a3a1a);
    grass.fillRect(0, 0, s, s);
    // Grass blades
    for (let i = 0; i < 12; i++) {
      const gx = Phaser.Math.Between(4, s - 4);
      const gy = Phaser.Math.Between(4, s - 4);
      grass.fillStyle(Phaser.Math.Between(0, 1) ? 0x1e4420 : 0x163318);
      grass.fillRect(gx, gy, 2, 4);
    }
    grass.lineStyle(1, 0x2a4a2a, 0.3);
    grass.strokeRect(0, 0, s, s);
    grass.generateTexture('tile_grass', s, s);
    grass.destroy();

    // Path tile (dirt)
    const path = this.make.graphics({ add: false });
    path.fillStyle(0x3a2a1a);
    path.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) {
      const px = Phaser.Math.Between(2, s - 6);
      const py = Phaser.Math.Between(2, s - 6);
      grass.destroy;
      path.fillStyle(Phaser.Math.Between(0, 1) ? 0x4a3a2a : 0x332210);
      path.fillCircle(px + 2, py + 2, Phaser.Math.Between(1, 3));
    }
    path.lineStyle(1, 0x4a3a2a, 0.4);
    path.strokeRect(0, 0, s, s);
    path.generateTexture('tile_path', s, s);
    path.destroy();

    // Blocked tile
    const blocked = this.make.graphics({ add: false });
    blocked.fillStyle(0x1a1520);
    blocked.fillRect(0, 0, s, s);
    for (let i = 0; i < 5; i++) {
      const bx = Phaser.Math.Between(4, s - 8);
      const by = Phaser.Math.Between(4, s - 8);
      blocked.fillStyle(0x221a2a);
      blocked.fillRect(bx, by, Phaser.Math.Between(4, 10), Phaser.Math.Between(4, 8));
    }
    blocked.lineStyle(1, 0x2a1a2a, 0.3);
    blocked.strokeRect(0, 0, s, s);
    blocked.generateTexture('tile_blocked', s, s);
    blocked.destroy();

    // Base (castle)
    const base = this.make.graphics({ add: false });
    const bs = s * 1.2;
    // Castle body
    base.fillStyle(0x8a7a5a);
    base.fillRect(8, 20, bs - 16, bs - 28);
    // Towers
    base.fillStyle(0x9a8a6a);
    base.fillRect(4, 8, 14, bs - 16);
    base.fillRect(bs - 18, 8, 14, bs - 16);
    // Battlements
    base.fillStyle(0xaa9a7a);
    base.fillRect(2, 4, 8, 8);
    base.fillRect(12, 4, 8, 8);
    base.fillRect(bs - 20, 4, 8, 8);
    base.fillRect(bs - 10, 4, 8, 8);
    // Door
    base.fillStyle(0x4a3a2a);
    base.fillRoundedRect(bs / 2 - 8, bs - 24, 16, 18, 8);
    // Window
    base.fillStyle(0xffd740);
    base.fillCircle(bs / 2, 28, 4);
    // Glow
    base.fillStyle(0xffd740, 0.15);
    base.fillCircle(bs / 2, bs / 2, bs / 2.5);
    base.generateTexture('base_castle', Math.ceil(bs), Math.ceil(bs));
    base.destroy();

    // Decoration: tree
    const tree = this.make.graphics({ add: false });
    tree.fillStyle(0x3a2a1a);
    tree.fillRect(10, 20, 4, 12);
    tree.fillStyle(0x2a5a2a);
    tree.fillCircle(12, 14, 10);
    tree.fillStyle(0x1e4e1e);
    tree.fillCircle(10, 16, 7);
    tree.generateTexture('deco_tree', 24, 32);
    tree.destroy();

    // Decoration: rock
    const rock = this.make.graphics({ add: false });
    rock.fillStyle(0x555555);
    rock.fillEllipse(10, 10, 16, 12);
    rock.fillStyle(0x666666);
    rock.fillEllipse(8, 9, 10, 8);
    rock.generateTexture('deco_rock', 20, 20);
    rock.destroy();
  }

  generateTowerTextures() {
    const size = 52;

    Object.entries(TOWERS).forEach(([key, data]) => {
      const g = this.make.graphics({ add: false });
      const cx = size / 2;
      const cy = size / 2;

      // Outer glow
      g.fillStyle(data.color, 0.15);
      g.fillCircle(cx, cy, 24);

      // Base platform
      g.fillStyle(0x222233);
      g.fillEllipse(cx, cy + 8, 36, 12);

      // Body
      const bodyColors = {
        sophie: [0x3a6aee, 0x2a4aaa],
        keefe: [0xee6a3a, 0xaa4a2a],
        fitz: [0x2a8aaa, 0x1a5a7a],
        biana: [0xb868d8, 0x6a2a8a],
        dex: [0x2aaa6a, 0x1a6a3a],
        tam: [0x6a3aaa, 0x2a1a4a],
        linh: [0x2a8aee, 0x1a4a8a],
        wylie: [0xaa8a20, 0x5a4a10],
      };

      const [c1, c2] = bodyColors[key] || [data.color, 0x333333];

      // Character body (robed figure silhouette)
      g.fillStyle(c2);
      g.fillTriangle(cx - 12, cy + 8, cx + 12, cy + 8, cx, cy - 14);
      g.fillStyle(c1);
      g.fillTriangle(cx - 10, cy + 6, cx + 10, cy + 6, cx, cy - 12);

      // Head
      g.fillStyle(0xf0c8a8);
      g.fillCircle(cx, cy - 14, 7);

      // Role-specific detail
      switch (data.role) {
        case 'ranged':
          // Glowing orb
          g.fillStyle(data.color, 0.6);
          g.fillCircle(cx + 10, cy - 6, 4);
          g.fillStyle(0xffffff, 0.5);
          g.fillCircle(cx + 10, cy - 7, 2);
          break;
        case 'support':
          // Aura rings
          g.lineStyle(1, data.color, 0.4);
          g.strokeCircle(cx, cy, 18);
          g.lineStyle(1, data.color, 0.2);
          g.strokeCircle(cx, cy, 22);
          break;
        case 'assassin':
          // Dagger
          g.fillStyle(0xcccccc);
          g.fillTriangle(cx + 8, cy, cx + 14, cy - 6, cx + 10, cy - 2);
          break;
        case 'tech':
          // Wrench
          g.lineStyle(2, 0xaaaaaa);
          g.lineBetween(cx + 6, cy - 2, cx + 14, cy - 10);
          g.fillStyle(0xaaaaaa);
          g.fillCircle(cx + 14, cy - 10, 3);
          break;
        case 'aoe':
          // Swirl effect
          g.lineStyle(1, data.color, 0.5);
          g.beginPath();
          for (let a = 0; a < Math.PI * 2; a += 0.3) {
            const r = 8 + a * 2;
            g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r - 4);
          }
          g.strokePath();
          break;
        case 'buffer':
          // Star sparkle
          g.fillStyle(0xffd740, 0.8);
          this.drawStar(g, cx, cy - 18, 4, 5);
          g.fillStyle(0xffd740, 0.4);
          this.drawStar(g, cx - 10, cy - 8, 2, 5);
          this.drawStar(g, cx + 12, cy - 4, 2, 5);
          break;
      }

      // Border ring
      g.lineStyle(2, data.color, 0.6);
      g.strokeCircle(cx, cy, 24);

      g.generateTexture(`tower_${key}`, size, size);
      g.destroy();
    });
  }

  generateEnemyTextures() {
    const size = 36;

    // Grunt - hooded figure
    const grunt = this.make.graphics({ add: false });
    grunt.fillStyle(0x666666);
    grunt.fillTriangle(size / 2 - 10, size - 4, size / 2 + 10, size - 4, size / 2, 6);
    grunt.fillStyle(0x555555);
    grunt.fillCircle(size / 2, 10, 7);
    grunt.fillStyle(0x444444);
    grunt.fillCircle(size / 2, 10, 5);
    // Eyes
    grunt.fillStyle(0xcc0000);
    grunt.fillCircle(size / 2 - 3, 10, 1.5);
    grunt.fillCircle(size / 2 + 3, 10, 1.5);
    grunt.generateTexture('enemy_grunt', size, size);
    grunt.destroy();

    // Scout - thin fast figure
    const scout = this.make.graphics({ add: false });
    scout.fillStyle(0x999944);
    scout.fillTriangle(size / 2 - 6, size - 4, size / 2 + 6, size - 4, size / 2, 8);
    scout.fillStyle(0x888833);
    scout.fillCircle(size / 2, 10, 5);
    scout.fillStyle(0xcc4400);
    scout.fillCircle(size / 2 - 2, 10, 1);
    scout.fillCircle(size / 2 + 2, 10, 1);
    // Speed lines
    scout.lineStyle(1, 0xaaaa44, 0.4);
    scout.lineBetween(2, 14, 8, 14);
    scout.lineBetween(2, 18, 6, 18);
    scout.generateTexture('enemy_scout', size, size);
    scout.destroy();

    // Ogre - big bulky
    const ogre = this.make.graphics({ add: false });
    const os = 44;
    ogre.fillStyle(0x336633);
    ogre.fillRoundedRect(os / 2 - 14, 10, 28, 28, 4);
    ogre.fillStyle(0x2a5a2a);
    ogre.fillCircle(os / 2, 10, 10);
    // Horns
    ogre.fillStyle(0x8a7a5a);
    ogre.fillTriangle(os / 2 - 10, 10, os / 2 - 6, 10, os / 2 - 8, 0);
    ogre.fillTriangle(os / 2 + 10, 10, os / 2 + 6, 10, os / 2 + 8, 0);
    // Eyes
    ogre.fillStyle(0xff4400);
    ogre.fillCircle(os / 2 - 4, 11, 2);
    ogre.fillCircle(os / 2 + 4, 11, 2);
    // Mouth
    ogre.lineStyle(2, 0x1a3a1a);
    ogre.lineBetween(os / 2 - 5, 16, os / 2 + 5, 16);
    ogre.generateTexture('enemy_ogre', os, os);
    ogre.destroy();

    // Boss - skull with crown
    const boss = this.make.graphics({ add: false });
    const bs = 48;
    // Dark aura
    boss.fillStyle(0xcc2222, 0.2);
    boss.fillCircle(bs / 2, bs / 2, 22);
    // Skull
    boss.fillStyle(0xddddcc);
    boss.fillCircle(bs / 2, bs / 2 + 2, 12);
    boss.fillRoundedRect(bs / 2 - 8, bs / 2, 16, 10, 3);
    // Eye sockets
    boss.fillStyle(0x220000);
    boss.fillCircle(bs / 2 - 5, bs / 2, 3);
    boss.fillCircle(bs / 2 + 5, bs / 2, 3);
    // Red eyes
    boss.fillStyle(0xff0000);
    boss.fillCircle(bs / 2 - 5, bs / 2, 1.5);
    boss.fillCircle(bs / 2 + 5, bs / 2, 1.5);
    // Nose
    boss.fillStyle(0x110000);
    boss.fillTriangle(bs / 2, bs / 2 + 4, bs / 2 - 2, bs / 2 + 7, bs / 2 + 2, bs / 2 + 7);
    // Crown
    boss.fillStyle(0xffd740);
    boss.fillRect(bs / 2 - 10, bs / 2 - 14, 20, 6);
    boss.fillTriangle(bs / 2 - 10, bs / 2 - 14, bs / 2 - 8, bs / 2 - 14, bs / 2 - 9, bs / 2 - 20);
    boss.fillTriangle(bs / 2, bs / 2 - 14, bs / 2 - 2, bs / 2 - 14, bs / 2, bs / 2 - 22);
    boss.fillTriangle(bs / 2 + 10, bs / 2 - 14, bs / 2 + 8, bs / 2 - 14, bs / 2 + 9, bs / 2 - 20);
    // Crown gems
    boss.fillStyle(0xff0000);
    boss.fillCircle(bs / 2, bs / 2 - 11, 2);
    boss.generateTexture('enemy_boss', bs, bs);
    boss.destroy();
  }

  generateProjectileTextures() {
    // Generic projectile glow
    Object.entries(TOWERS).forEach(([key, data]) => {
      const g = this.make.graphics({ add: false });
      g.fillStyle(data.color, 0.3);
      g.fillCircle(8, 8, 8);
      g.fillStyle(data.color, 0.7);
      g.fillCircle(8, 8, 5);
      g.fillStyle(0xffffff, 0.8);
      g.fillCircle(7, 7, 2);
      g.generateTexture(`proj_${key}`, 16, 16);
      g.destroy();
    });

    // Hit effect
    const hit = this.make.graphics({ add: false });
    hit.fillStyle(0xffffff, 0.6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      hit.fillCircle(16 + Math.cos(a) * 8, 16 + Math.sin(a) * 8, 2);
    }
    hit.fillStyle(0xffffff, 0.3);
    hit.fillCircle(16, 16, 10);
    hit.generateTexture('hit_effect', 32, 32);
    hit.destroy();

    // Particle
    const particle = this.make.graphics({ add: false });
    particle.fillStyle(0xffffff);
    particle.fillCircle(4, 4, 4);
    particle.generateTexture('particle', 8, 8);
    particle.destroy();

    // Gold coin
    const coin = this.make.graphics({ add: false });
    coin.fillStyle(0xffd740);
    coin.fillCircle(6, 6, 6);
    coin.fillStyle(0xeec830);
    coin.fillCircle(6, 6, 4);
    coin.fillStyle(0xffd740);
    coin.fillCircle(5, 5, 2);
    coin.generateTexture('gold_coin', 12, 12);
    coin.destroy();
  }

  generateUITextures() {
    // Range circle
    const range = this.make.graphics({ add: false });
    range.lineStyle(2, 0xffffff, 0.3);
    range.strokeCircle(64, 64, 60);
    range.fillStyle(0xffffff, 0.05);
    range.fillCircle(64, 64, 60);
    range.generateTexture('range_indicator', 128, 128);
    range.destroy();
  }

  drawStar(g, cx, cy, r, points) {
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
