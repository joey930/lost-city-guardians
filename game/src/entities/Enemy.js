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
    this.path = path;       // array of { x, y } pixel coords
    this.pathIndex = 1;
    this.alive = true;
    this.reachedBase = false;

    // Start position — first waypoint (already in pixels)
    const startX = path[0].x;
    const startY = path[0].y;

    // Shadow
    this.shadow = scene.add.ellipse(startX, startY + 10, 20, 6, 0x000000, 0.3).setDepth(9);

    // Sprite
    const typeMap = {
      '👤': 'grunt', '🏃': 'scout', '🛡️': 'shielder', '🗡️': 'assassin',
      '💚': 'healer', '👹': 'ogre', '🔮': 'mage', '🐗': 'charger',
      '⚔️': 'elite', '💀': 'boss',
    };
    const enemyType = typeMap[data.emoji] || 'grunt';
    const textureKey = `enemy_${enemyType}`;
    const sizeMap = {
      grunt: [40, 48], scout: [32, 36], shielder: [40, 48], assassin: [32, 40],
      healer: [36, 44], ogre: [52, 56], mage: [38, 46], charger: [44, 40],
      elite: [44, 52], boss: [60, 64],
    };
    const [spriteW, spriteH] = sizeMap[enemyType] || [40, 48];
    this.sprite = scene.add.image(startX, startY, textureKey)
      .setDisplaySize(spriteW, spriteH).setDepth(10);
    this.sprite.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);

    // Purple aura particles (for grunts — Neverseen agents)
    this.auraParticles = [];
    if (data.emoji === '👤' || data.emoji === '💀' || data.emoji === '⚔️') {
      for (let i = 0; i < 3; i++) {
        const p = scene.add.circle(startX, startY, 3, 0x8833cc, 0).setDepth(9);
        this.auraParticles.push(p);
      }
      this.auraTimer = 0;
    }

    // Stealth (assassin/elite visual)
    this.isStealth = !!data.stealth;
    this.stealthAlpha = this.isStealth ? 0.4 : 1;

    // Healer ability
    this.isHealer = !!data.healNearby;
    this.healAmount = data.healAmount || 0;
    this.healRange = data.healRange || 0;
    this.healTimer = 0;

    // Charger speed boost
    this.isCharger = (enemyType === 'charger');
    this.chargerBoostTimer = this.isCharger ? 3000 : 0;
    if (this.isCharger) {
      this.speed = this.baseSpeed * 1.5;
    }

    // Spawn animation
    this.sprite.setAlpha(0).setScale(0.3);
    scene.tweens.add({
      targets: this.sprite,
      alpha: this.stealthAlpha, scaleX: 1, scaleY: 1,
      duration: 300, ease: 'Back.easeOut',
    });

    // HP bar
    this.hpBarBg = scene.add.rectangle(startX, startY - 18, 32, 5, 0x111111)
      .setStrokeStyle(1, 0x333333).setDepth(11);
    this.hpBarFill = scene.add.rectangle(startX, startY - 18, 30, 3, 0x44cc44).setDepth(12);

    // Movement bob
    this.bobOffset = 0;
  }

  update(delta) {
    if (!this.alive || this.reachedBase) return;

    if (this.pathIndex >= this.path.length) {
      this.reachedBase = true;
      return;
    }

    // Target is already in pixel coordinates
    const target = this.path[this.pathIndex];
    const targetX = target.x;
    const targetY = target.y;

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

    // ── Charger speed decay ──
    if (this.isCharger && this.chargerBoostTimer > 0) {
      this.chargerBoostTimer -= delta;
      if (this.chargerBoostTimer <= 0) {
        this.chargerBoostTimer = 0;
        this.speed = this.baseSpeed;
      } else {
        const t = this.chargerBoostTimer / 3000;
        this.speed = this.baseSpeed * (1 + 0.5 * t);
      }
    }

    // ── Stealth visual ──
    if (this.isStealth) {
      this.sprite.setAlpha(this.stealthAlpha);
    }

    // ── Healer: heal nearby allies every 2 seconds ──
    if (this.isHealer && this.scene && this.scene.enemies) {
      this.healTimer += delta;
      if (this.healTimer >= 2000) {
        this.healTimer = 0;
        let healed = false;
        for (const ally of this.scene.enemies) {
          if (ally === this || !ally.alive || ally.reachedBase) continue;
          const adx = ally.x - this.x;
          const ady = ally.y - this.y;
          const adist = Math.sqrt(adx * adx + ady * ady);
          if (adist <= this.healRange && ally.hp < ally.maxHp) {
            ally.hp = Math.min(ally.maxHp, ally.hp + this.healAmount);
            healed = true;
            // Green + popup on healed ally
            const healText = this.scene.add.text(ally.x, ally.y - 20, `+${this.healAmount}`, {
              fontSize: '10px', color: '#44ff66', fontFamily: 'sans-serif',
              stroke: '#003300', strokeThickness: 2,
            }).setOrigin(0.5).setDepth(20);
            this.scene.tweens.add({
              targets: healText,
              y: healText.y - 20, alpha: 0,
              duration: 600, ease: 'Power2',
              onComplete: () => healText.destroy(),
            });
            // Green particle on ally
            const gp = this.scene.add.circle(ally.x + (Math.random() - 0.5) * 10, ally.y, 3, 0x44ff66, 0.6).setDepth(15);
            this.scene.tweens.add({
              targets: gp,
              y: gp.y - 15, alpha: 0, scaleX: 0.2, scaleY: 0.2,
              duration: 500,
              onComplete: () => gp.destroy(),
            });
          }
        }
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
    const restoreAlpha = this.isStealth ? this.stealthAlpha : 1;
    this.scene.tweens.add({
      targets: this.sprite,
      alpha: 0.2, duration: 60, yoyo: true,
      onComplete: () => { if (this.alive) this.sprite.setAlpha(restoreAlpha); },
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
