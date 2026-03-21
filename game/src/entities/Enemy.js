import { TILE_SIZE } from '../config.js';

export class Enemy {
  constructor(scene, data, path) {
    this.scene = scene;
    this.data = { ...data };
    this.hp = data.hp;
    this.maxHp = data.hp;
    this.speed = data.speed;
    this.baseSpeed = data.speed;
    this.damage = data.damage;
    this.reward = data.reward;
    this.path = path;
    this.pathIndex = 1;
    this.alive = true;
    this.reachedBase = false;

    const [startCol, startRow] = path[0];
    const x = startCol * TILE_SIZE + TILE_SIZE / 2;
    const y = startRow * TILE_SIZE + TILE_SIZE / 2;

    this.sprite = scene.add.text(x, y, data.emoji, {
      fontSize: '28px',
    }).setOrigin(0.5).setDepth(10);

    this.hpBarBg = scene.add.rectangle(x, y - 22, 40, 6, 0x333333).setDepth(11);
    this.hpBarFill = scene.add.rectangle(x, y - 22, 40, 6, 0x44cc44).setDepth(12);
  }

  update(delta) {
    if (!this.alive || this.reachedBase) return;

    if (this.pathIndex >= this.path.length) {
      this.reachedBase = true;
      return;
    }

    const [targetCol, targetRow] = this.path[this.pathIndex];
    const targetX = targetCol * TILE_SIZE + TILE_SIZE / 2;
    const targetY = targetRow * TILE_SIZE + TILE_SIZE / 2;

    const dx = targetX - this.sprite.x;
    const dy = targetY - this.sprite.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const moveDistance = this.speed * (delta / 1000);

    if (dist <= moveDistance) {
      this.sprite.x = targetX;
      this.sprite.y = targetY;
      this.pathIndex++;
    } else {
      this.sprite.x += (dx / dist) * moveDistance;
      this.sprite.y += (dy / dist) * moveDistance;
    }

    this.updateHpBar();
  }

  updateHpBar() {
    const ratio = this.hp / this.maxHp;
    this.hpBarBg.x = this.sprite.x;
    this.hpBarBg.y = this.sprite.y - 22;
    this.hpBarFill.width = ratio * 40;
    this.hpBarFill.x = this.sprite.x - (40 - ratio * 40) / 2;
    this.hpBarFill.y = this.sprite.y - 22;

    // 색상 변경
    if (ratio > 0.6) this.hpBarFill.fillColor = 0x44cc44;
    else if (ratio > 0.3) this.hpBarFill.fillColor = 0xcccc44;
    else this.hpBarFill.fillColor = 0xcc4444;
  }

  takeDamage(amount) {
    this.hp -= amount;
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
      this.destroy();
    }
  }

  destroy() {
    this.sprite.destroy();
    this.hpBarBg.destroy();
    this.hpBarFill.destroy();
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }
}
