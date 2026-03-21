export class Projectile {
  constructor(scene, x, y, target, damage, color, towerKey) {
    this.scene = scene;
    this.target = target;
    this.damage = damage;
    this.speed = 350;
    this.alive = true;
    this.color = color;

    this.sprite = scene.add.image(x, y, `proj_${towerKey || 'sophie'}`)
      .setDisplaySize(14, 14).setDepth(15);

    // Trail particles
    this.trailTimer = 0;
  }

  update(delta) {
    if (!this.alive) return;
    if (!this.target.alive) {
      this.destroy();
      return;
    }

    const dx = this.target.x - this.sprite.x;
    const dy = this.target.y - this.sprite.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Trail effect
    this.trailTimer += delta;
    if (this.trailTimer > 30) {
      this.trailTimer = 0;
      const trail = this.scene.add.circle(this.sprite.x, this.sprite.y, 3, this.color, 0.4)
        .setDepth(14);
      this.scene.tweens.add({
        targets: trail,
        alpha: 0, scaleX: 0.2, scaleY: 0.2,
        duration: 200,
        onComplete: () => trail.destroy(),
      });
    }

    if (dist < 10) {
      this.target.takeDamage(this.damage);
      this.playHitEffect();
      this.destroy();
      return;
    }

    const move = this.speed * (delta / 1000);
    this.sprite.x += (dx / dist) * move;
    this.sprite.y += (dy / dist) * move;

    // Rotate toward target
    this.sprite.setRotation(Math.atan2(dy, dx));
  }

  playHitEffect() {
    const hit = this.scene.add.image(this.sprite.x, this.sprite.y, 'hit_effect')
      .setDisplaySize(24, 24).setTint(this.color).setDepth(16).setAlpha(0.8);
    this.scene.tweens.add({
      targets: hit,
      scaleX: 1.5, scaleY: 1.5, alpha: 0,
      duration: 200,
      onComplete: () => hit.destroy(),
    });
  }

  destroy() {
    this.alive = false;
    this.sprite.destroy();
  }
}
