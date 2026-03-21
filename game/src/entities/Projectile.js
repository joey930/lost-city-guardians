export class Projectile {
  constructor(scene, x, y, target, damage, color) {
    this.scene = scene;
    this.target = target;
    this.damage = damage;
    this.speed = 300;
    this.alive = true;

    this.sprite = scene.add.circle(x, y, 4, color)
      .setStrokeStyle(1, 0xffffff, 0.5).setDepth(15);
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

    if (dist < 8) {
      this.target.takeDamage(this.damage);
      this.destroy();
      return;
    }

    const move = this.speed * (delta / 1000);
    this.sprite.x += (dx / dist) * move;
    this.sprite.y += (dy / dist) * move;
  }

  destroy() {
    this.alive = false;
    this.sprite.destroy();
  }
}
