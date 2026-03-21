import { TILE_SIZE } from '../config.js';

export class Tower {
  constructor(scene, data, col, row) {
    this.scene = scene;
    this.data = data;
    this.col = col;
    this.row = row;
    this.x = col * TILE_SIZE + TILE_SIZE / 2;
    this.y = row * TILE_SIZE + TILE_SIZE / 2;
    this.lastAttackTime = 0;
    this.buffedDamage = 0;

    this.bg = scene.add.circle(this.x, this.y, 24, data.color, 0.3)
      .setStrokeStyle(2, data.color).setDepth(8);

    this.sprite = scene.add.text(this.x, this.y, data.emoji, {
      fontSize: '24px',
    }).setOrigin(0.5).setDepth(9);

    this.rangeCircle = scene.add.circle(this.x, this.y, data.range, 0xffffff, 0.05)
      .setStrokeStyle(1, 0xffffff, 0.2).setVisible(false).setDepth(7);
  }

  showRange() { this.rangeCircle.setVisible(true); }
  hideRange() { this.rangeCircle.setVisible(false); }

  canAttack(time) {
    return time - this.lastAttackTime >= this.data.attackSpeed;
  }

  getDamage() {
    return this.data.damage + this.buffedDamage;
  }

  attack(time) {
    this.lastAttackTime = time;
  }

  destroy() {
    this.bg.destroy();
    this.sprite.destroy();
    this.rangeCircle.destroy();
  }
}
