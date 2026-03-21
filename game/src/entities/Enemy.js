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
      '🧌': 'troll', '☠️': 'necromancer', '🗿': 'golem', '🐉': 'dragon', '👑': 'commander',
    };
    const enemyType = typeMap[data.emoji] || 'grunt';
    this.enemyType = enemyType;
    const textureKey = `enemy_${enemyType}`;
    const sizeMap = {
      grunt: [40, 48], scout: [32, 36], shielder: [40, 48], assassin: [32, 40],
      healer: [36, 44], ogre: [52, 56], mage: [38, 46], charger: [44, 40],
      elite: [44, 52], boss: [60, 64],
      troll: [52, 56], necromancer: [44, 52], golem: [60, 64], dragon: [56, 48], commander: [48, 56],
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

    // Troll regeneration
    this.isRegen = !!data.regenerate;
    this.regenAmount = data.regenAmount || 0;
    this.regenInterval = data.regenInterval || 500;
    this.regenTimer = 0;

    // Necromancer summon on death
    this.summonOnDeath = !!data.summonOnDeath;
    this.summonType = data.summonType || 'grunt';
    this.summonCount = data.summonCount || 0;

    // Golem damage reduction
    this.damageReduction = data.damageReduction || 0;

    // Dragon flying (straight line to base)
    this.isFlying = !!data.flying;
    this.basePosition = null; // set externally by WaveManager

    // Commander shield
    this.hasShield = !!data.shield;
    this.shieldHp = data.shieldHp || 0;
    this.maxShieldHp = this.shieldHp;
    this.shieldBubble = null;
    if (this.hasShield && this.shieldHp > 0) {
      this.shieldBubble = scene.add.circle(startX, startY, spriteW * 0.7, 0x8833cc, 0.15)
        .setStrokeStyle(1, 0xaa55ee, 0.4).setDepth(9);
    }

    // Dragon has no shadow
    if (this.isFlying) {
      this.shadow.setAlpha(0);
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

    // ── Flying enemies (dragon): straight line to base ──
    if (this.isFlying && this.basePosition) {
      const bx = this.basePosition.x;
      const by = this.basePosition.y;
      const fdx = bx - this.sprite.x;
      const fdy = by - this.sprite.y;
      const fdist = Math.sqrt(fdx * fdx + fdy * fdy);
      const fmove = this.speed * (delta / 1000);

      if (fdist <= fmove) {
        this.sprite.x = bx;
        this.sprite.y = by;
        this.reachedBase = true;
        return;
      } else {
        this.sprite.x += (fdx / fdist) * fmove;
        this.sprite.y += (fdy / fdist) * fmove;
        if (fdx < 0) this.sprite.setFlipX(true);
        else if (fdx > 0) this.sprite.setFlipX(false);
      }
    } else {
      // ── Normal path-following movement ──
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

    // ── Troll regeneration ──
    if (this.isRegen && this.hp < this.maxHp) {
      this.regenTimer += delta;
      if (this.regenTimer >= this.regenInterval) {
        this.regenTimer = 0;
        this.hp = Math.min(this.maxHp, this.hp + this.regenAmount);
        // Green flash
        this.sprite.setTint(0x44ff66);
        this.scene.time.delayedCall(100, () => {
          if (this.alive) this.sprite.clearTint();
        });
      }
    }

    // ── Commander shield bubble follows ──
    if (this.shieldBubble) {
      this.shieldBubble.x = this.sprite.x;
      this.shieldBubble.y = this.sprite.y;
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
    let dmg = amount;

    // Commander shield absorbs damage first
    if (this.hasShield && this.shieldHp > 0) {
      if (dmg <= this.shieldHp) {
        this.shieldHp -= dmg;
        dmg = 0;
      } else {
        dmg -= this.shieldHp;
        this.shieldHp = 0;
      }

      if (this.shieldHp <= 0 && this.shieldBubble) {
        // Shield break effect
        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * Math.PI * 2;
          const shard = this.scene.add.circle(
            this.sprite.x + Math.cos(angle) * 12,
            this.sprite.y + Math.sin(angle) * 12,
            3, 0x8833cc, 0.6
          ).setDepth(15);
          this.scene.tweens.add({
            targets: shard,
            x: shard.x + Math.cos(angle) * 20,
            y: shard.y + Math.sin(angle) * 20,
            alpha: 0, scaleX: 0.2, scaleY: 0.2,
            duration: 400, ease: 'Power2',
            onComplete: () => shard.destroy(),
          });
        }
        this.shieldBubble.destroy();
        this.shieldBubble = null;
      } else if (this.shieldBubble) {
        // Update shield bubble alpha based on remaining HP
        const shieldRatio = this.shieldHp / this.maxShieldHp;
        this.shieldBubble.setAlpha(0.08 + shieldRatio * 0.12);
      }

      if (dmg === 0) return;
    }

    // Golem damage reduction
    if (this.damageReduction > 0) {
      const reduced = Math.round(dmg * this.damageReduction);
      dmg -= reduced;
      if (dmg < 1) dmg = 1;
      // Show RESIST text
      const resistText = this.scene.add.text(this.sprite.x + 10, this.sprite.y - 10, 'RESIST', {
        fontSize: '9px', color: '#aaaaaa', fontFamily: 'sans-serif',
        stroke: '#333333', strokeThickness: 2,
      }).setOrigin(0.5).setDepth(20);
      this.scene.tweens.add({
        targets: resistText,
        y: resistText.y - 15, alpha: 0,
        duration: 500, ease: 'Power2',
        onComplete: () => resistText.destroy(),
      });
    }

    this.hp -= dmg;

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
    // Necromancer: emit summon event on death
    if (this.summonOnDeath && this.summonCount > 0) {
      this.scene.events.emit('enemy-summon', {
        type: this.summonType,
        count: this.summonCount,
        x: this.sprite.x,
        y: this.sprite.y,
        path: this.path,
        pathIndex: this.pathIndex,
      });
    }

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
    if (this.shieldBubble) {
      this.shieldBubble.destroy();
      this.shieldBubble = null;
    }
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }
}
