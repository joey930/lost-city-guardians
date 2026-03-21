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

  destroy() {
    this.hidePopup();
    this.shadow.destroy();
    this.sprite.destroy();
    this.rangeCircle.destroy();
    this.label.destroy();
    this.levelStars.destroy();
  }
}
