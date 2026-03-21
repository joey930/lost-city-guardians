export class Tower {
  constructor(scene, data, x, y, towerKey, spotId) {
    this.scene = scene;
    this.data = { ...data }; // copy so upgrades don't affect base data
    this.towerKey = towerKey;
    this.spotId = spotId;    // placement spot ID for sell/free
    this.x = x;
    this.y = y;
    this.lastAttackTime = 0;
    this.buffedDamage = 0;
    this.level = 1;
    this.maxLevel = 5;
    this.sellValue = Math.floor(data.cost * 0.6);

    // Ground shadow
    this.shadow = scene.add.ellipse(this.x, this.y + 16, 28, 8, 0x000000, 0.3)
      .setDepth(7);

    // Pixel art sprite
    this.sprite = scene.add.image(this.x, this.y - 8, `sprite_${towerKey}`)
      .setDisplaySize(58, 68).setDepth(9);
    this.sprite.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);

    // Idle animation
    this.baseY = this.y - 8;
    scene.tweens.add({
      targets: this.sprite,
      y: this.baseY - 3,
      duration: 1000 + Phaser.Math.Between(0, 400),
      yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Range circle
    this.rangeCircle = scene.add.image(this.x, this.y, 'range_indicator')
      .setDisplaySize(data.range * 2, data.range * 2)
      .setVisible(false).setDepth(6).setAlpha(0.5);

    // Name + level label
    this.label = scene.add.text(this.x, this.y + 22, data.name, {
      fontSize: '9px', color: '#ffffff', fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(10).setAlpha(0.8);

    // Level stars (hidden initially, shown on upgrade)
    this.levelStars = scene.add.text(this.x, this.y + 30, '', {
      fontSize: '7px', color: '#ffd740', fontFamily: 'sans-serif',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(10).setAlpha(0);

    // Click interaction for upgrade/sell popup
    this.sprite.setInteractive({ useHandCursor: true });
    this.sprite.on('pointerdown', (pointer) => {
      pointer.event.stopPropagation();
      if (this.popup) {
        this.hidePopup();
      } else {
        this.showPopup();
      }
    });

    this.popup = null;
    this.popupElements = [];

    // ── Ultimate skill system ──
    this.ultimateData = data.ultimate || null;
    this.ultimateReady = false;
    this.ultimateCooldownLeft = 0;
    this.ultimateCooldownTotal = this.ultimateData ? this.ultimateData.cooldown : 0;
    this.ultimateTimer = 0;

    // Ultimate gauge bar (under character)
    if (this.ultimateData) {
      this.ultBarBg = scene.add.rectangle(this.x, this.y + 28, 36, 4, 0x222222, 0.7)
        .setDepth(10).setStrokeStyle(1, 0x444444, 0.5);
      this.ultBarFill = scene.add.rectangle(this.x - 17, this.y + 28, 0, 3, data.color, 0.9)
        .setDepth(11).setOrigin(0, 0.5);
      this.ultReadyIcon = scene.add.text(this.x, this.y - 32, '⚡', {
        fontSize: '14px',
      }).setOrigin(0.5).setDepth(15).setAlpha(0);
    }

    this.playPlaceEffect();
  }

  // ── Upgrade system ──
  getUpgradeCost() {
    if (this.level >= this.maxLevel) return null;
    return Math.floor(this.data.upgradeCost * (1 + (this.level - 1) * 0.5));
  }

  upgrade() {
    this.level++;
    // Stat boosts per level
    this.data.damage = Math.floor(this.data.damage * 1.3);
    this.data.range = Math.floor(this.data.range * 1.08);
    this.data.attackSpeed = Math.max(200, Math.floor(this.data.attackSpeed * 0.92));
    if (this.data.specialDamage) {
      this.data.specialDamage = Math.floor(this.data.specialDamage * 1.25);
    }
    if (this.data.slowPercent) {
      this.data.slowPercent = Math.min(0.7, this.data.slowPercent + 0.05);
    }
    if (this.data.buffPercent) {
      this.data.buffPercent = Math.min(0.6, this.data.buffPercent + 0.05);
    }
    this.sellValue += Math.floor(this.getUpgradeCost() * 0.4 || 30);

    // Update range circle
    this.rangeCircle.setDisplaySize(this.data.range * 2, this.data.range * 2);

    // Update label
    this.updateLabel();

    // Visual upgrade effect
    this.playUpgradeEffect();
  }

  updateLabel() {
    const stars = '★'.repeat(this.level - 1);
    if (this.level > 1) {
      this.levelStars.setText(stars);
      this.levelStars.setAlpha(0.9);
    }
  }

  playUpgradeEffect() {
    // Golden burst
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      const p = this.scene.add.circle(this.x, this.y, 3, 0xffd740, 0.9).setDepth(25);
      this.scene.tweens.add({
        targets: p,
        x: this.x + Math.cos(angle) * 35,
        y: this.y + Math.sin(angle) * 35 - 10,
        alpha: 0, scaleX: 0.2, scaleY: 0.2,
        duration: 500,
        onComplete: () => p.destroy(),
      });
    }
    // Level up text
    const lvlText = this.scene.add.text(this.x, this.y - 30, `LV ${this.level}!`, {
      fontSize: '14px', color: '#ffd740', fontFamily: 'sans-serif',
      fontStyle: 'bold', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(25);
    this.scene.tweens.add({
      targets: lvlText, y: lvlText.y - 25, alpha: 0,
      duration: 800, delay: 300,
      onComplete: () => lvlText.destroy(),
    });
    // Flash sprite
    this.sprite.setTint(0xffffff);
    this.scene.time.delayedCall(200, () => {
      if (this.sprite) this.sprite.clearTint();
    });
    // Scale bump
    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: 1.3, scaleY: 1.3,
      duration: 150, yoyo: true,
    });
  }

  // ── Popup (upgrade/sell) ──
  showPopup() {
    this.hidePopup(); // clear any existing
    this.showRange();

    const px = this.x;
    const py = this.y - 50;

    // Background panel
    const bg = this.scene.add.graphics().setDepth(30);
    bg.fillStyle(0x0a1520, 0.9);
    bg.fillRoundedRect(px - 70, py - 28, 140, 56, 8);
    bg.lineStyle(1, this.data.color, 0.5);
    bg.strokeRoundedRect(px - 70, py - 28, 140, 56, 8);
    this.popupElements.push(bg);

    // Stats text
    const statsText = this.scene.add.text(px, py - 16, `${this.data.name} LV${this.level}  ATK:${this.data.damage}  RNG:${this.data.range}`, {
      fontSize: '8px', color: '#cccccc', fontFamily: 'sans-serif',
    }).setOrigin(0.5).setDepth(31);
    this.popupElements.push(statsText);

    // Upgrade button
    const upgradeCost = this.getUpgradeCost();
    if (upgradeCost !== null) {
      const upgBg = this.scene.add.graphics().setDepth(31);
      upgBg.fillStyle(0x2a6a2a, 0.9);
      upgBg.fillRoundedRect(px - 65, py - 2, 62, 22, 4);
      this.popupElements.push(upgBg);

      const upgText = this.scene.add.text(px - 34, py + 9, `⬆ 강화 💎${upgradeCost}`, {
        fontSize: '9px', color: '#ffffff', fontFamily: 'sans-serif', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(32);
      this.popupElements.push(upgText);

      const upgHit = this.scene.add.rectangle(px - 34, py + 9, 62, 22, 0x000000, 0)
        .setInteractive({ useHandCursor: true }).setDepth(33);
      upgHit.on('pointerdown', (pointer) => {
        pointer.event.stopPropagation();
        this.scene.events.emit('tower-upgrade', this);
      });
      this.popupElements.push(upgHit);
    } else {
      const maxText = this.scene.add.text(px - 34, py + 9, 'MAX', {
        fontSize: '10px', color: '#ffd740', fontFamily: 'sans-serif', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(32);
      this.popupElements.push(maxText);
    }

    // Sell button
    const sellBg = this.scene.add.graphics().setDepth(31);
    sellBg.fillStyle(0x8a2a2a, 0.9);
    sellBg.fillRoundedRect(px + 3, py - 2, 62, 22, 4);
    this.popupElements.push(sellBg);

    const sellText = this.scene.add.text(px + 34, py + 9, `🗑 판매 💎${this.sellValue}`, {
      fontSize: '9px', color: '#ffffff', fontFamily: 'sans-serif', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(32);
    this.popupElements.push(sellText);

    const sellHit = this.scene.add.rectangle(px + 34, py + 9, 62, 22, 0x000000, 0)
      .setInteractive({ useHandCursor: true }).setDepth(33);
    sellHit.on('pointerdown', (pointer) => {
      pointer.event.stopPropagation();
      this.scene.events.emit('tower-sell', this);
    });
    this.popupElements.push(sellHit);

    this.popup = true;

    // Close popup when clicking elsewhere (delayed to avoid immediate close)
    this.scene.time.delayedCall(100, () => {
      this.closeListener = () => this.hidePopup();
      this.scene.input.once('pointerdown', this.closeListener);
    });
  }

  hidePopup() {
    if (!this.popup) return;
    this.popupElements.forEach((el) => el.destroy());
    this.popupElements = [];
    this.popup = null;
    this.hideRange();
  }

  playPlaceEffect() {
    const ring = this.scene.add.circle(this.x, this.y, 8, this.data.color, 0)
      .setStrokeStyle(3, this.data.color, 0.7).setDepth(20);
    this.scene.tweens.add({
      targets: ring,
      scaleX: 4, scaleY: 4, alpha: 0,
      duration: 500, ease: 'Power2',
      onComplete: () => ring.destroy(),
    });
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
    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: 1.2, scaleY: 1.2,
      duration: 60, yoyo: true, ease: 'Power2',
    });
    this.sprite.setTint(0xffffff);
    this.scene.time.delayedCall(80, () => {
      if (this.sprite) this.sprite.clearTint();
    });
  }

  showRange() { this.rangeCircle.setVisible(true); }
  hideRange() { this.rangeCircle.setVisible(false); }

  canAttack(time) {
    let attackSpeed = this.data.attackSpeed;
    // Synergy: attack speed multiplier (higher = faster, so divide cooldown)
    if (this._synergyAttackSpeedMultiplier && this._synergyAttackSpeedMultiplier !== 1) {
      attackSpeed = Math.floor(attackSpeed / this._synergyAttackSpeedMultiplier);
    }
    // Synergy: cooldown multiplier (lower = faster)
    if (this._synergyCooldownMultiplier && this._synergyCooldownMultiplier !== 1) {
      attackSpeed = Math.floor(attackSpeed * this._synergyCooldownMultiplier);
    }
    return time - this.lastAttackTime >= attackSpeed;
  }

  getRange() {
    let range = this.data.range;
    if (this._synergyRangeMultiplier && this._synergyRangeMultiplier !== 1) {
      range = Math.floor(range * this._synergyRangeMultiplier);
    }
    return range;
  }

  getDamage() {
    let dmg = this.data.damage + this.buffedDamage;
    // Synergy: damage multiplier
    if (this._synergyDamageMultiplier && this._synergyDamageMultiplier !== 1) {
      dmg = Math.floor(dmg * this._synergyDamageMultiplier);
    }
    return dmg;
  }

  attack(time) {
    this.lastAttackTime = time;
    this.playAttackEffect();
  }

  // ── Ultimate skill ──
  updateUltimate(delta) {
    if (!this.ultimateData) return;

    if (!this.ultimateReady) {
      this.ultimateTimer += delta;
      const progress = Math.min(1, this.ultimateTimer / this.ultimateCooldownTotal);

      // Update gauge bar
      this.ultBarFill.width = progress * 34;

      if (progress >= 1) {
        this.ultimateReady = true;
        this.ultBarFill.fillColor = 0xffd740;
        // Pulsing ready icon
        this.ultReadyIcon.setAlpha(1);
        this.scene.tweens.add({
          targets: this.ultReadyIcon,
          alpha: { from: 0.6, to: 1 }, scaleX: { from: 0.9, to: 1.2 }, scaleY: { from: 0.9, to: 1.2 },
          duration: 500, yoyo: true, repeat: -1,
        });
      }
    }
  }

  fireUltimate(enemies, allTowers) {
    if (!this.ultimateReady || !this.ultimateData) return false;

    this.ultimateReady = false;
    this.ultimateTimer = 0;
    this.ultBarFill.width = 0;
    this.ultBarFill.fillColor = this.data.color;
    this.ultReadyIcon.setAlpha(0);
    this.scene.tweens.killTweensOf(this.ultReadyIcon);

    // Skill name announcement
    const skillName = this.scene.add.text(this.x, this.y - 50, this.ultimateData.name, {
      fontSize: '13px', color: '#ffd740', fontFamily: 'sans-serif',
      fontStyle: 'bold', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(25);
    this.scene.tweens.add({
      targets: skillName, y: skillName.y - 25, alpha: 0,
      duration: 1200, delay: 400,
      onComplete: () => skillName.destroy(),
    });

    // Flash the tower
    this.sprite.setTint(0xffffff);
    this.scene.tweens.add({
      targets: this.sprite, scaleX: 1.5, scaleY: 1.5,
      duration: 200, yoyo: true, ease: 'Power2',
      onComplete: () => { if (this.sprite) this.sprite.clearTint(); },
    });

    // Execute based on type
    switch (this.ultimateData.type) {
      case 'mind_storm':
        this._ultMindStorm(enemies);
        break;
      case 'emotion_burst':
        this._ultEmotionBurst(enemies);
        break;
      case 'cognate_barrage':
        this._ultCognateBarrage(enemies);
        break;
      case 'mirror_army':
        this._ultMirrorArmy(enemies);
        break;
      case 'overdrive':
        this._ultOverdrive(allTowers);
        break;
      case 'shadow_veil':
        this._ultShadowVeil(enemies);
        break;
      case 'tsunami':
        this._ultTsunami(enemies);
        break;
      case 'sun_blessing':
        this._ultSunBlessing(allTowers);
        break;
    }

    return true;
  }

  // Sophie: mind storm — damage nearby + stun 1.2s
  _ultMindStorm(enemies) {
    const ring = this.scene.add.circle(this.x, this.y, 10, 0x5a9aff, 0.3)
      .setStrokeStyle(4, 0x5a9aff, 0.8).setDepth(20);
    this.scene.tweens.add({
      targets: ring, scaleX: 15, scaleY: 15, alpha: 0,
      duration: 800, onComplete: () => ring.destroy(),
    });
    this.scene.cameras.main.shake(200, 0.005);

    const ultRange = 250;
    enemies.forEach((e) => {
      if (!e.alive) return;
      const dist = Math.sqrt((e.x - this.x) ** 2 + (e.y - this.y) ** 2);
      if (dist > ultRange) return;
      e.takeDamage(this.getDamage() * 1.5);
      const origSpeed = e.speed;
      e.speed = 0;
      this.scene.time.delayedCall(1200, () => { if (e.alive) e.speed = origSpeed; });
      const stun = this.scene.add.text(e.x, e.y - 20, '💫', { fontSize: '14px' })
        .setOrigin(0.5).setDepth(20);
      this.scene.time.delayedCall(1200, () => stun.destroy());
    });
  }

  // Keefe: emotion burst — fear nearby (reverse 2.5s)
  _ultEmotionBurst(enemies) {
    const wave = this.scene.add.circle(this.x, this.y, 10, 0xee7a4a, 0.4)
      .setStrokeStyle(3, 0xee7a4a, 0.7).setDepth(20);
    this.scene.tweens.add({
      targets: wave, scaleX: 12, scaleY: 12, alpha: 0,
      duration: 600, onComplete: () => wave.destroy(),
    });

    const ultRange = 180;
    enemies.forEach((e) => {
      if (!e.alive) return;
      const dist = Math.sqrt((e.x - this.x) ** 2 + (e.y - this.y) ** 2);
      if (dist > ultRange) return;
      e.takeDamage(this.getDamage());
      e.speed = -Math.abs(e.baseSpeed) * 0.3;
      const fear = this.scene.add.text(e.x, e.y - 20, '😱', { fontSize: '12px' })
        .setOrigin(0.5).setDepth(20);
      this.scene.time.delayedCall(2500, () => {
        if (e.alive) e.speed = e.baseSpeed;
        fear.destroy();
      });
    });
  }

  // Fitz: cognate barrage — rapid fire 6 shots
  _ultCognateBarrage(enemies) {
    let shots = 0;
    const maxShots = 6;
    const interval = this.scene.time.addEvent({
      delay: 300,
      callback: () => {
        const alive = enemies.filter((e) => e.alive);
        if (alive.length === 0 || shots >= maxShots) { interval.destroy(); return; }
        const target = alive[Math.floor(Math.random() * alive.length)];
        const beam = this.scene.add.graphics().setDepth(15);
        beam.lineStyle(4, 0x4ac8e8, 0.8);
        beam.lineBetween(this.x, this.y, target.x, target.y);
        beam.lineStyle(2, 0xffffff, 0.9);
        beam.lineBetween(this.x, this.y, target.x, target.y);
        this.scene.tweens.add({ targets: beam, alpha: 0, duration: 150, onComplete: () => beam.destroy() });
        target.takeDamage(this.getDamage() * 1.5);
        shots++;
      },
      repeat: maxShots - 1,
    });
  }

  // Biana: mirror army — 2 clones attack for 4s
  _ultMirrorArmy(enemies) {
    for (let i = 0; i < 2; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const cx = this.x + Math.cos(angle) * 60;
      const cy = this.y + Math.sin(angle) * 60;
      const clone = this.scene.add.image(cx, cy, `sprite_${this.towerKey}`)
        .setDisplaySize(46, 54).setDepth(9).setAlpha(0.6).setTint(0xd88aee);
      // Clone attacks
      let cloneShots = 0;
      const cloneInterval = this.scene.time.addEvent({
        delay: 600,
        callback: () => {
          const alive = enemies.filter((e) => e.alive);
          if (alive.length === 0 || cloneShots >= 5) { cloneInterval.destroy(); clone.destroy(); return; }
          const target = alive.reduce((best, e) => {
            const d = Math.sqrt((e.x - cx) ** 2 + (e.y - cy) ** 2);
            return d < (best.d || Infinity) ? { e, d } : best;
          }, {}).e;
          if (target && Math.sqrt((target.x - cx) ** 2 + (target.y - cy) ** 2) < 150) {
            target.takeDamage(Math.floor(this.getDamage() * 0.7));
            // Slash effect
            const slash = this.scene.add.graphics().setDepth(16);
            slash.lineStyle(2, 0xd88aee, 0.7);
            slash.lineBetween(cx, cy, target.x, target.y);
            this.scene.tweens.add({ targets: slash, alpha: 0, duration: 100, onComplete: () => slash.destroy() });
          }
          cloneShots++;
        },
        repeat: 4,
      });
      // Fade out clone after 3.5s
      this.scene.tweens.add({ targets: clone, alpha: 0, delay: 3000, duration: 500, onComplete: () => clone.destroy() });
    }
  }

  // Dex: overdrive — nearby towers +40% attack speed for 5s
  _ultOverdrive(allTowers) {
    const gearBurst = this.scene.add.circle(this.x, this.y, 10, 0x4aea6a, 0.3).setDepth(20);
    this.scene.tweens.add({
      targets: gearBurst, scaleX: 10, scaleY: 10, alpha: 0,
      duration: 500, onComplete: () => gearBurst.destroy(),
    });

    const boostRange = 200;
    allTowers.forEach((t) => {
      const dist = Math.sqrt((t.x - this.x) ** 2 + (t.y - this.y) ** 2);
      if (dist > boostRange && t !== this) return;
      t._ultBoostSpeed = true;
      t.data.attackSpeed = Math.floor(t.data.attackSpeed * 0.7);
      const glow = this.scene.add.circle(t.x, t.y, 30, 0x4aea6a, 0.15).setDepth(8);
      this.scene.tweens.add({
        targets: glow, alpha: { from: 0.1, to: 0.2 },
        duration: 400, yoyo: true, repeat: 5,
        onComplete: () => {
          glow.destroy();
          if (t._ultBoostSpeed) {
            t.data.attackSpeed = Math.round(t.data.attackSpeed / 0.7);
            t._ultBoostSpeed = false;
          }
        },
      });
    });
  }

  // Tam: shadow veil — slow zone near tower for 4s
  _ultShadowVeil(enemies) {
    const shadow = this.scene.add.circle(this.x, this.y, 20, 0x2a0a3a, 0.4).setDepth(14);
    this.scene.tweens.add({
      targets: shadow, scaleX: 8, scaleY: 8, duration: 400,
    });
    this.scene.tweens.add({
      targets: shadow, alpha: 0, delay: 3500, duration: 500,
      onComplete: () => shadow.destroy(),
    });

    const ultRange = 180;
    const affected = [];
    enemies.forEach((e) => {
      if (!e.alive) return;
      const dist = Math.sqrt((e.x - this.x) ** 2 + (e.y - this.y) ** 2);
      if (dist > ultRange) return;
      e.speed = e.baseSpeed * 0.4;
      e.takeDamage(this.getDamage());
      if (e.sprite) e.sprite.setTint(0x6a3aaa);
      affected.push(e);
    });
    this.scene.time.delayedCall(4000, () => {
      affected.forEach((e) => {
        if (e.alive) {
          e.speed = e.baseSpeed;
          if (e.sprite) e.sprite.clearTint();
        }
      });
    });
  }

  // Linh: tsunami — wave hits nearby enemies
  _ultTsunami(enemies) {
    const wave = this.scene.add.circle(this.x, this.y, 10, 0x4ac8ff, 0.4)
      .setStrokeStyle(4, 0x4ac8ff, 0.7).setDepth(20);
    this.scene.tweens.add({
      targets: wave, scaleX: 15, scaleY: 15, alpha: 0,
      duration: 800, onComplete: () => wave.destroy(),
    });
    this.scene.cameras.main.shake(200, 0.004);

    const ultRange = 220;
    enemies.forEach((e) => {
      if (!e.alive) return;
      const dist = Math.sqrt((e.x - this.x) ** 2 + (e.y - this.y) ** 2);
      if (dist > ultRange) return;
      e.takeDamage(this.getDamage() * 2);
      if (!e.data.knockbackResist) {
        const dx = e.x - this.x;
        const dy = e.y - this.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        e.sprite.x += (dx / d) * 30;
        e.sprite.y += (dy / d) * 30;
      }
    });
  }

  // Wylie: sun blessing — nearby towers +80% damage for 4s
  _ultSunBlessing(allTowers) {
    const flash = this.scene.add.rectangle(
      this.scene.cameras.main.scrollX + 720, this.scene.cameras.main.scrollY + 385,
      1440, 770, 0xffd740, 0.08,
    ).setDepth(50).setScrollFactor(0);
    this.scene.tweens.add({
      targets: flash, alpha: 0, duration: 600, onComplete: () => flash.destroy(),
    });

    const boostRange = 200;
    allTowers.forEach((t) => {
      const dist = Math.sqrt((t.x - this.x) ** 2 + (t.y - this.y) ** 2);
      if (dist > boostRange && t !== this) return;
      t._ultBoostDmg = true;
      t._origDamage = t.data.damage;
      t.data.damage = Math.floor(t.data.damage * 1.8);
      const glow = this.scene.add.circle(t.x, t.y, 30, 0xffd740, 0.15).setDepth(8);
      this.scene.tweens.add({
        targets: glow, alpha: { from: 0.1, to: 0.25 },
        duration: 300, yoyo: true, repeat: 5,
        onComplete: () => {
          glow.destroy();
          if (t._ultBoostDmg) {
            t.data.damage = t._origDamage;
            t._ultBoostDmg = false;
          }
        },
      });
    });
  }

  destroy() {
    this.hidePopup();
    this.shadow.destroy();
    this.sprite.destroy();
    this.rangeCircle.destroy();
    this.label.destroy();
    this.levelStars.destroy();
    if (this.ultBarBg) this.ultBarBg.destroy();
    if (this.ultBarFill) this.ultBarFill.destroy();
    if (this.ultReadyIcon) this.ultReadyIcon.destroy();
  }
}
