import { TILE_SIZE, COLORS, GAME_WIDTH, MAP_HEIGHT } from '../config.js';

export class MapRenderer {
  constructor(scene, stageData) {
    this.scene = scene;
    this.stageData = stageData;
  }

  render() {
    const { map } = this.stageData;

    // ── Background fill ──
    const bg = this.scene.add.graphics().setDepth(0);
    bg.fillStyle(0x3a7a30);
    bg.fillRect(0, 0, GAME_WIDTH, MAP_HEIGHT);

    // ── Tiles ──
    for (let row = 0; row < map.length; row++) {
      for (let col = 0; col < map[row].length; col++) {
        const x = col * TILE_SIZE + TILE_SIZE / 2;
        const y = row * TILE_SIZE + TILE_SIZE / 2;
        const tile = map[row][col];

        if (tile === 1 || tile === 2) {
          // Path tile with edge detection
          const edgeTexture = this.getPathEdgeTexture(map, row, col);
          if (edgeTexture) {
            this.scene.add.image(x, y, edgeTexture).setDisplaySize(TILE_SIZE, TILE_SIZE).setDepth(1);
          } else {
            const variant = (row * 7 + col * 3) % 3;
            this.scene.add.image(x, y, `tile_path_${variant}`).setDisplaySize(TILE_SIZE, TILE_SIZE).setDepth(1);
          }
        } else if (tile === 0) {
          const variant = (row * 5 + col * 11) % 4;
          this.scene.add.image(x, y, `tile_grass_${variant}`).setDisplaySize(TILE_SIZE, TILE_SIZE).setDepth(1);
        } else {
          this.scene.add.image(x, y, 'tile_blocked').setDisplaySize(TILE_SIZE, TILE_SIZE).setDepth(1);
        }
      }
    }

    // ── Path border darkening ──
    this.drawPathBorders(map);

    // ── Environment decorations ──
    this.addEdgeTrees(map);
    this.addScatteredDecorations(map);

    // ── Base (castle) ──
    const [bCol, bRow] = this.stageData.base;
    const baseX = bCol * TILE_SIZE + TILE_SIZE / 2;
    const baseY = bRow * TILE_SIZE + TILE_SIZE / 2;

    // Castle glow
    const glow = this.scene.add.circle(baseX, baseY, 50, 0xffd740, 0.08).setDepth(4);
    this.scene.tweens.add({
      targets: glow, alpha: { from: 0.04, to: 0.12 },
      duration: 2000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });

    this.scene.add.image(baseX, baseY, 'base_castle')
      .setDisplaySize(TILE_SIZE * 1.2, TILE_SIZE * 1.2).setDepth(5);

    this.scene.add.text(baseX, baseY + 34, '폭스파이어', {
      fontSize: '9px', color: '#ffd740', fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(6);
  }

  getPathEdgeTexture(map, row, col) {
    const isPath = (r, c) => {
      if (r < 0 || r >= map.length || c < 0 || c >= map[0].length) return false;
      return map[r][c] === 1 || map[r][c] === 2;
    };

    const top = !isPath(row - 1, col) && (row > 0 && map[row - 1]?.[col] === 0);
    const bottom = !isPath(row + 1, col) && (row < map.length - 1 && map[row + 1]?.[col] === 0);
    const left = !isPath(row, col - 1) && (col > 0 && map[row][col - 1] === 0);
    const right = !isPath(row, col + 1) && (col < map[0].length - 1 && map[row][col + 1] === 0);

    // Only return edge texture if exactly one side has grass
    if (top && !bottom && !left && !right) return 'tile_path_edge_top';
    if (bottom && !top && !left && !right) return 'tile_path_edge_bottom';
    if (left && !top && !bottom && !right) return 'tile_path_edge_left';
    if (right && !top && !bottom && !left) return 'tile_path_edge_right';
    return null;
  }

  drawPathBorders(map) {
    const g = this.scene.add.graphics().setDepth(2);
    g.lineStyle(2, 0x6a5a3a, 0.4);

    for (let row = 0; row < map.length; row++) {
      for (let col = 0; col < map[row].length; col++) {
        if (map[row][col] !== 1 && map[row][col] !== 2) continue;

        const x = col * TILE_SIZE;
        const y = row * TILE_SIZE;

        // Check neighbors - draw border where path meets grass
        const isPath = (r, c) => {
          if (r < 0 || r >= map.length || c < 0 || c >= map[0].length) return true;
          return map[r][c] === 1 || map[r][c] === 2 || map[r][c] === 3;
        };

        if (!isPath(row - 1, col)) g.lineBetween(x, y, x + TILE_SIZE, y);
        if (!isPath(row + 1, col)) g.lineBetween(x, y + TILE_SIZE, x + TILE_SIZE, y + TILE_SIZE);
        if (!isPath(row, col - 1)) g.lineBetween(x, y, x, y + TILE_SIZE);
        if (!isPath(row, col + 1)) g.lineBetween(x + TILE_SIZE, y, x + TILE_SIZE, y + TILE_SIZE);
      }
    }
  }

  addEdgeTrees(map) {
    const rng = new Phaser.Math.RandomDataGenerator(['trees42']);

    // Dense trees around map edges and behind non-path tiles
    for (let row = -1; row <= map.length; row++) {
      for (let col = -1; col <= map[0].length; col++) {
        const inBounds = row >= 0 && row < map.length && col >= 0 && col < map[0].length;
        const isEdge = row === -1 || row === map.length || col === -1 || col === map[0].length;
        const isGrass = inBounds && map[row][col] === 0;

        // Place trees at edges and randomly on grass tiles
        if (isEdge || (isGrass && rng.frac() < 0.12)) {
          const treeCount = isEdge ? 2 : 1;
          for (let t = 0; t < treeCount; t++) {
            const x = col * TILE_SIZE + TILE_SIZE / 2 + rng.between(-20, 20);
            const y = row * TILE_SIZE + TILE_SIZE / 2 + rng.between(-20, 20);
            const variant = rng.between(0, 2);
            const scale = 0.8 + rng.frac() * 0.6;

            // Don't place trees on path tiles or too close to paths
            if (inBounds && (map[row][col] === 1 || map[row][col] === 2)) continue;

            const tree = this.scene.add.image(x, y, `tree_large_${variant}`)
              .setScale(scale).setDepth(isEdge ? 3 : 30) // Edge trees behind, field trees in front
              .setAlpha(isEdge ? 0.9 : 0.85);

            // Gentle sway
            this.scene.tweens.add({
              targets: tree,
              angle: { from: -1.5, to: 1.5 },
              duration: 3000 + rng.between(0, 2000),
              yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
              delay: rng.between(0, 1000),
            });
          }
        }
      }
    }
  }

  addScatteredDecorations(map) {
    const rng = new Phaser.Math.RandomDataGenerator(['deco99']);

    for (let row = 0; row < map.length; row++) {
      for (let col = 0; col < map[row].length; col++) {
        if (map[row][col] !== 0) continue;

        // Bushes (8% chance)
        if (rng.frac() < 0.08) {
          const x = col * TILE_SIZE + rng.between(10, TILE_SIZE - 10);
          const y = row * TILE_SIZE + rng.between(10, TILE_SIZE - 10);
          this.scene.add.image(x, y, 'bush')
            .setScale(0.6 + rng.frac() * 0.5)
            .setAlpha(0.7 + rng.frac() * 0.2)
            .setDepth(2);
        }

        // Rocks (5% chance)
        if (rng.frac() < 0.05) {
          const x = col * TILE_SIZE + rng.between(10, TILE_SIZE - 10);
          const y = row * TILE_SIZE + rng.between(10, TILE_SIZE - 10);
          this.scene.add.image(x, y, 'rock_cluster')
            .setScale(0.5 + rng.frac() * 0.4)
            .setAlpha(0.6 + rng.frac() * 0.2)
            .setDepth(2);
        }

        // Flower patches (6% chance)
        if (rng.frac() < 0.06) {
          const x = col * TILE_SIZE + rng.between(8, TILE_SIZE - 8);
          const y = row * TILE_SIZE + rng.between(8, TILE_SIZE - 8);
          this.scene.add.image(x, y, 'flower_patch')
            .setScale(0.7 + rng.frac() * 0.4)
            .setAlpha(0.6)
            .setDepth(2);
        }
      }
    }

    // Path-side decorations (small rocks along path edges)
    for (let row = 0; row < map.length; row++) {
      for (let col = 0; col < map[row].length; col++) {
        if (map[row][col] !== 1 && map[row][col] !== 2) continue;
        if (rng.frac() > 0.15) continue;

        const x = col * TILE_SIZE + rng.between(5, TILE_SIZE - 5);
        const y = row * TILE_SIZE + rng.between(5, TILE_SIZE - 5);
        this.scene.add.image(x, y, 'rock_cluster')
          .setScale(0.25 + rng.frac() * 0.2)
          .setAlpha(0.35)
          .setDepth(2);
      }
    }
  }

  getTileAt(worldX, worldY) {
    const col = Math.floor(worldX / TILE_SIZE);
    const row = Math.floor(worldY / TILE_SIZE);
    if (row < 0 || row >= this.stageData.map.length) return null;
    if (col < 0 || col >= this.stageData.map[0].length) return null;
    return { col, row, type: this.stageData.map[row][col] };
  }

  isPlaceable(col, row) {
    const map = this.stageData.map;
    if (row < 0 || row >= map.length) return false;
    if (col < 0 || col >= map[0].length) return false;
    return map[row][col] === 0;
  }
}
