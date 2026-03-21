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

    // Platform (wooden/stone base)
    this.platform = scene.add.image(this.x, this.y + 6, 'tower_platform')
      .setDisplaySize(52, 36).setDepth(7);

    // Shadow on platform
    this.shadow = scene.add.ellipse(this.x, this.y + 4, 28, 8, 0x000000, 0.2)
      .setDepth(7);

    // Character sprite (use AI-generated art)
    this.sprite = scene.add.image(this.x, this.y - 10, `char_${towerKey}`)
      .setDisplaySize(52, 52).setDepth(9);

    // Idle bob animation
    scene.tweens.add({
      targets: this.sprite,
      y: this.y - 9,
      duration: 1200 + Phaser.Math.Between(0, 500),
      yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Range circle
    this.rangeCircle = scene.add.image(this.x, this.y, 'range_indicator')
      .setDisplaySize(data.range * 2, data.range * 2)
      .setVisible(false).setDepth(6).setAlpha(0.5);

    // Name label
    this.label = scene.add.text(this.x, this.y + 22, data.name, {
      fontSize: '9px', color: '#ffffff', fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(10).setAlpha(0.8);

    // Placement burst
    this.playPlaceEffect();
  }

  playPlaceEffect() {
    // Ring expand
    const ring = this.scene.add.circle(this.x, this.y, 8, this.data.color, 0)
      .setStrokeStyle(3, this.data.color, 0.7).setDepth(20);
    this.scene.tweens.add({
      targets: ring,
      scaleX: 4, scaleY: 4, alpha: 0,
      duration: 500, ease: 'Power2',
      onComplete: () => ring.destroy(),
    });

    // Sparkle particles
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const p = this.scene.add.circle(this.x, this.y, 3, this.data.color, 0.8).setDepth(20);
      this.scene.tweens.add({
        targets: p,
        x: this.x + Math.cos(angle) * 30,
        y: this.y + Math.sin(angle) * 30 - 10,
        alpha: 0, scaleX: 0.2, scaleY: 0.2,
        duration: 400 + Math.random() * 200,
        onComplete: () => p.destroy(),
      });
    }
  }

  playAttackEffect() {
    // Quick scale pulse
    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: 1.2, scaleY: 1.2,
      duration: 60, yoyo: true, ease: 'Power2',
    });
    // Flash tint
    this.sprite.setTint(0xffffff);
    this.scene.time.delayedCall(80, () => {
      if (this.sprite) this.sprite.clearTint();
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
    this.platform.destroy();
    this.shadow.destroy();
    this.sprite.destroy();
    this.rangeCircle.destroy();
    this.label.destroy();
  }
}
