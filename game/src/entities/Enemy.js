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

    // Shadow
    this.shadow = scene.add.ellipse(x, y + 10, 20, 6, 0x000000, 0.3).setDepth(9);

    // Sprite
    const textureKey = `enemy_${data.emoji === '👤' ? 'grunt' : data.emoji === '🏃' ? 'scout' : data.emoji === '👹' ? 'ogre' : 'boss'}`;
    let spriteW, spriteH;
    if (data.emoji === '👤') { spriteW = 40; spriteH = 48; }
    else if (data.emoji === '🏃') { spriteW = 32; spriteH = 36; }
    else if (data.emoji === '👹') { spriteW = 52; spriteH = 56; }
    else { spriteW = 60; spriteH = 64; }
    this.sprite = scene.add.image(x, y, textureKey)
      .setDisplaySize(spriteW, spriteH).setDepth(10);
    this.sprite.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);

    // Purple aura particles (for grunts — Neverseen agents)
    this.auraParticles = [];
    if (data.emoji === '👤' || data.emoji === '💀') {
      for (let i = 0; i < 3; i++) {
        const p = scene.add.circle(x, y, 3, 0x8833cc, 0).setDepth(9);
        this.auraParticles.push(p);
      }
      this.auraTimer = 0;
    }

    // Spawn animation
    this.sprite.setAlpha(0).setScale(0.3);
    scene.tweens.add({
      targets: this.sprite,
      alpha: 1, scaleX: 1, scaleY: 1,
      duration: 300, ease: 'Back.easeOut',
    });

    // HP bar
    this.hpBarBg = scene.add.rectangle(x, y - 18, 32, 5, 0x111111)
      .setStrokeStyle(1, 0x333333).setDepth(11);
    this.hpBarFill = scene.add.rectangle(x, y - 18, 30, 3, 0x44cc44).setDepth(12);

    // Movement bob
    this.bobOffset = 0;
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

      // Flip sprite based on direction
      if (dx < 0) this.sprite.setFlipX(true);
      else if (dx > 0) this.sprite.setFlipX(false);
    }

    // Walking bob
    this.bobOffset += delta * 0.008;
    this.shadow.x = this.sprite.x;
    this.shadow.y = this.sprite.y + 10;

    // Animated purple aura (Neverseen agents)
    if (this.auraParticles && this.auraParticles.length > 0) {
      this.auraTimer += delta;
      if (this.auraTimer > 400) {
        this.auraTimer = 0;
        const p = this.auraParticles[Math.floor(Math.random() * this.auraParticles.length)];
        const offsetX = (Math.random() - 0.5) * 20;
        const offsetY = Math.random() * 10;
        p.x = this.sprite.x + offsetX;
        p.y = this.sprite.y + offsetY;
        p.setAlpha(0.5);
        p.setScale(0.5 + Math.random() * 0.8);
        this.scene.tweens.add({
          targets: p,
          y: p.y - 15 - Math.random() * 10,
          alpha: 0,
          scaleX: 0.2, scaleY: 0.2,
          duration: 500 + Math.random() * 300,
        });
      }
    }

    this.updateHpBar();
  }

  updateHpBar() {
    const ratio = this.hp / this.maxHp;
    this.hpBarBg.x = this.sprite.x;
    this.hpBarBg.y = this.sprite.y - 18;
    this.hpBarFill.width = ratio * 30;
    this.hpBarFill.x = this.sprite.x - (30 - ratio * 30) / 2;
    this.hpBarFill.y = this.sprite.y - 18;

    if (ratio > 0.6) this.hpBarFill.fillColor = 0x44cc44;
    else if (ratio > 0.3) this.hpBarFill.fillColor = 0xcccc44;
    else this.hpBarFill.fillColor = 0xcc4444;
  }

  takeDamage(amount) {
    this.hp -= amount;

    // Hit flash
    this.scene.tweens.add({
      targets: this.sprite,
      alpha: 0.4, duration: 60, yoyo: true,
    });

    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
      this.playDeathEffect();
    }
  }

  playDeathEffect() {
    // Death particles
    for (let i = 0; i < 6; i++) {
      const p = this.scene.add.image(this.sprite.x, this.sprite.y, 'particle')
        .setDisplaySize(4, 4).setTint(this.data.color).setDepth(15);
      const angle = (i / 6) * Math.PI * 2;
      this.scene.tweens.add({
        targets: p,
        x: p.x + Math.cos(angle) * 20,
        y: p.y + Math.sin(angle) * 20 - 10,
        alpha: 0, scaleX: 0.2, scaleY: 0.2,
        duration: 400, ease: 'Power2',
        onComplete: () => p.destroy(),
      });
    }

    // Gold popup
    const goldText = this.scene.add.text(this.sprite.x, this.sprite.y - 20, `+${this.reward}💎`, {
      fontSize: '12px', color: '#ffd740', fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(20);

    this.scene.tweens.add({
      targets: goldText,
      y: goldText.y - 30, alpha: 0,
      duration: 800, ease: 'Power2',
      onComplete: () => goldText.destroy(),
    });

    this.destroy();
  }

  destroy() {
    this.sprite.destroy();
    this.shadow.destroy();
    this.hpBarBg.destroy();
    this.hpBarFill.destroy();
    if (this.auraParticles) {
      this.auraParticles.forEach((p) => p.destroy());
    }
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }
}
