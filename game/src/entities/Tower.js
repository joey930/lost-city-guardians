import { TILE_SIZE } from '../config.js';

export class Tower {
  constructor(scene, data, col, row, towerKey) {
    this.scene = scene;
    this.data = data;
    this.towerKey = towerKey;
    this.col = col;
    this.row = row;
    this.x = col * TILE_SIZE + TILE_SIZE / 2;
    this.y = row * TILE_SIZE + TILE_SIZE / 2;
    this.lastAttackTime = 0;
    this.buffedDamage = 0;

    // Shadow
    this.shadow = scene.add.ellipse(this.x, this.y + 14, 32, 10, 0x000000, 0.3)
      .setDepth(7);

    // Sprite
    this.sprite = scene.add.image(this.x, this.y, `tower_${towerKey}`)
      .setDisplaySize(52, 52).setDepth(9);

    // Idle animation - gentle bob
    scene.tweens.add({
      targets: [this.sprite],
      y: this.y - 3,
      duration: 1500 + Phaser.Math.Between(0, 500),
      yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Range circle (hidden by default)
    this.rangeCircle = scene.add.image(this.x, this.y, 'range_indicator')
      .setDisplaySize(data.range * 2, data.range * 2)
      .setVisible(false).setDepth(7).setAlpha(0.5);

    // Name label
    this.label = scene.add.text(this.x, this.y + 24, data.name, {
      fontSize: '9px', color: '#cccccc', fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(10).setAlpha(0.7);

    // Placement burst effect
    this.playPlaceEffect();
  }

  playPlaceEffect() {
    const burst = this.scene.add.circle(this.x, this.y, 5, this.data.color, 0.6)
      .setDepth(20);
    this.scene.tweens.add({
      targets: burst,
      scaleX: 3, scaleY: 3, alpha: 0,
      duration: 400, ease: 'Power2',
      onComplete: () => burst.destroy(),
    });
  }

  playAttackEffect() {
    // Flash
    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: 1.15, scaleY: 1.15,
      duration: 80, yoyo: true,
    });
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
    this.playAttackEffect();
  }

  destroy() {
    this.shadow.destroy();
    this.sprite.destroy();
    this.rangeCircle.destroy();
    this.label.destroy();
  }
}
