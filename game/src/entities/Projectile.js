// ─── Base projectile (homing orb) ───
export class Projectile {
  constructor(scene, x, y, target, damage, color, towerKey) {
    this.scene = scene;
    this.target = target;
    this.damage = damage;
    this.speed = 350;
    this.alive = true;
    this.color = color;
    this.towerKey = towerKey;

    this.sprite = scene.add.image(x, y, `proj_${towerKey || 'sophie'}`)
      .setDisplaySize(14, 14).setDepth(15);

    this.trailTimer = 0;
  }

  update(delta) {
    if (!this.alive) return;
    if (!this.target.alive) { this.destroy(); return; }

    const dx = this.target.x - this.sprite.x;
    const dy = this.target.y - this.sprite.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Trail
    this.trailTimer += delta;
    if (this.trailTimer > 30) {
      this.trailTimer = 0;
      const t = this.scene.add.circle(this.sprite.x, this.sprite.y, 3, this.color, 0.4).setDepth(14);
      this.scene.tweens.add({
        targets: t, alpha: 0, scaleX: 0.1, scaleY: 0.1, duration: 200,
        onComplete: () => t.destroy(),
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
    this.sprite.setRotation(Math.atan2(dy, dx));
  }

  playHitEffect() {
    const hit = this.scene.add.image(this.sprite.x, this.sprite.y, 'hit_effect')
      .setDisplaySize(24, 24).setTint(this.color).setDepth(16).setAlpha(0.8);
    this.scene.tweens.add({
      targets: hit, scaleX: 1.5, scaleY: 1.5, alpha: 0, duration: 200,
      onComplete: () => hit.destroy(),
    });
  }

  destroy() {
    this.alive = false;
    if (this.sprite) this.sprite.destroy();
  }
}

// ─── Magic Orb (Sophie) — glowing sphere with pulsing rings ───
export class MagicOrb extends Projectile {
  constructor(scene, x, y, target, damage, color) {
    super(scene, x, y, target, damage, color, 'sophie');
    this.sprite.setDisplaySize(18, 18);
    this.speed = 280;
    this.ringTimer = 0;

    // Outer glow
    this.glow = scene.add.circle(x, y, 12, color, 0.2).setDepth(14);
    scene.tweens.add({
      targets: this.glow, scaleX: 1.3, scaleY: 1.3,
      duration: 300, yoyo: true, repeat: -1,
    });
  }

  update(delta) {
    if (!this.alive) return;
    if (!this.target.alive) { this.destroy(); return; }

    const dx = this.target.x - this.sprite.x;
    const dy = this.target.y - this.sprite.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Pulsing ring trail
    this.ringTimer += delta;
    if (this.ringTimer > 80) {
      this.ringTimer = 0;
      const ring = this.scene.add.circle(this.sprite.x, this.sprite.y, 4, 0x000000, 0)
        .setStrokeStyle(2, this.color, 0.5).setDepth(14);
      this.scene.tweens.add({
        targets: ring, scaleX: 2.5, scaleY: 2.5, alpha: 0, duration: 300,
        onComplete: () => ring.destroy(),
      });
    }

    if (dist < 12) {
      this.target.takeDamage(this.damage);
      this.playMagicHit();
      this.destroy();
      return;
    }

    const move = this.speed * (delta / 1000);
    this.sprite.x += (dx / dist) * move;
    this.sprite.y += (dy / dist) * move;
    this.glow.x = this.sprite.x;
    this.glow.y = this.sprite.y;
  }

  playMagicHit() {
    // Expanding magic rings
    for (let i = 0; i < 3; i++) {
      const ring = this.scene.add.circle(this.sprite.x, this.sprite.y, 6, 0x000000, 0)
        .setStrokeStyle(2, this.color, 0.6).setDepth(16);
      this.scene.tweens.add({
        targets: ring, scaleX: 3 + i, scaleY: 3 + i, alpha: 0,
        duration: 300 + i * 100, delay: i * 60,
        onComplete: () => ring.destroy(),
      });
    }
    // Center flash
    const flash = this.scene.add.circle(this.sprite.x, this.sprite.y, 8, 0xffffff, 0.8).setDepth(17);
    this.scene.tweens.add({
      targets: flash, scaleX: 2, scaleY: 2, alpha: 0, duration: 200,
      onComplete: () => flash.destroy(),
    });
  }

  destroy() {
    this.alive = false;
    if (this.glow) this.glow.destroy();
    if (this.sprite) this.sprite.destroy();
  }
}

// ─── Laser Beam (Fitz) — instant straight line ───
export class LaserBeam {
  constructor(scene, fromX, fromY, target, damage, color) {
    this.scene = scene;
    this.alive = true;

    const toX = target.x;
    const toY = target.y;

    target.takeDamage(damage);

    // Main beam line
    const beam = scene.add.graphics().setDepth(15);
    beam.lineStyle(6, color, 0.8);
    beam.lineBetween(fromX, fromY, toX, toY);
    beam.lineStyle(2, 0xffffff, 0.9);
    beam.lineBetween(fromX, fromY, toX, toY);

    scene.tweens.add({
      targets: beam, alpha: 0, duration: 250,
      onComplete: () => beam.destroy(),
    });

    // Beam particles along the line
    const dx = toX - fromX;
    const dy = toY - fromY;
    const len = Math.sqrt(dx * dx + dy * dy);
    const steps = Math.floor(len / 20);
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const px = fromX + dx * t;
      const py = fromY + dy * t;
      const spark = scene.add.circle(px, py, 2 + Math.random() * 2, color, 0.6)
        .setDepth(15);
      scene.tweens.add({
        targets: spark,
        y: py - 8 - Math.random() * 8,
        alpha: 0, scaleX: 0.2, scaleY: 0.2,
        duration: 200 + Math.random() * 150,
        delay: i * 15,
        onComplete: () => spark.destroy(),
      });
    }

    // Impact flash at target
    const impact = scene.add.circle(toX, toY, 10, 0xffffff, 0.9).setDepth(16);
    scene.tweens.add({
      targets: impact, scaleX: 2.5, scaleY: 2.5, alpha: 0, duration: 200,
      onComplete: () => impact.destroy(),
    });
    const impactRing = scene.add.circle(toX, toY, 5, 0x000000, 0)
      .setStrokeStyle(3, color, 0.7).setDepth(16);
    scene.tweens.add({
      targets: impactRing, scaleX: 3, scaleY: 3, alpha: 0, duration: 300,
      onComplete: () => impactRing.destroy(),
    });

    // Origin muzzle flash
    const muzzle = scene.add.circle(fromX, fromY, 6, 0xffffff, 0.7).setDepth(16);
    scene.tweens.add({
      targets: muzzle, scaleX: 2, scaleY: 2, alpha: 0, duration: 150,
      onComplete: () => muzzle.destroy(),
    });

    this.alive = false;
  }

  update() {}
  destroy() {}
}

// ─── Pulse Wave (Keefe) — expanding ring that slows ───
export class PulseWave {
  constructor(scene, x, y, range, color) {
    this.scene = scene;
    this.alive = true;

    // Multiple concentric rings
    for (let i = 0; i < 3; i++) {
      const ring = scene.add.circle(x, y, 8, 0x000000, 0)
        .setStrokeStyle(3 - i * 0.5, color, 0.6 - i * 0.15).setDepth(15);
      scene.tweens.add({
        targets: ring,
        scaleX: range / 8,
        scaleY: range / 8,
        alpha: 0,
        duration: 500 + i * 120,
        delay: i * 80,
        ease: 'Power2',
        onComplete: () => ring.destroy(),
      });
    }

    // Center pulse
    const center = scene.add.circle(x, y, 12, color, 0.4).setDepth(15);
    scene.tweens.add({
      targets: center, scaleX: 0.5, scaleY: 0.5, alpha: 0, duration: 400,
      onComplete: () => center.destroy(),
    });

    // Floating emotion particles
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const p = scene.add.circle(x, y, 3, color, 0.7).setDepth(15);
      scene.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * range * 0.6,
        y: y + Math.sin(angle) * range * 0.6,
        alpha: 0, scaleX: 0.3, scaleY: 0.3,
        duration: 500,
        onComplete: () => p.destroy(),
      });
    }

    this.alive = false;
  }

  update() {}
  destroy() {}
}

// ─── Teleport Slash (Biana) — vanish + appear + slash ───
export class TeleportSlash {
  constructor(scene, towerSprite, target, damage, color) {
    this.scene = scene;
    this.alive = true;

    const tx = target.x;
    const ty = target.y;

    // Ghost trail from tower to target
    const ghost = scene.add.image(towerSprite.x, towerSprite.y, 'sprite_biana')
      .setDisplaySize(36, 36).setAlpha(0.6).setDepth(15);

    scene.tweens.add({
      targets: ghost,
      x: tx, y: ty, alpha: 0.3,
      duration: 150, ease: 'Power3',
      onComplete: () => {
        // Slash marks at target
        const slash1 = scene.add.graphics().setDepth(16);
        slash1.lineStyle(3, color, 0.8);
        slash1.lineBetween(tx - 14, ty - 14, tx + 14, ty + 14);
        slash1.lineStyle(3, color, 0.8);
        slash1.lineBetween(tx + 14, ty - 14, tx - 14, ty + 14);

        scene.tweens.add({
          targets: slash1, alpha: 0, duration: 300,
          onComplete: () => slash1.destroy(),
        });

        // Impact sparkles
        for (let i = 0; i < 5; i++) {
          const angle = (i / 5) * Math.PI * 2 + Math.random();
          const sp = scene.add.circle(
            tx + Math.cos(angle) * 6, ty + Math.sin(angle) * 6,
            2, color, 0.8,
          ).setDepth(16);
          scene.tweens.add({
            targets: sp,
            x: tx + Math.cos(angle) * 22,
            y: ty + Math.sin(angle) * 22,
            alpha: 0, duration: 250,
            onComplete: () => sp.destroy(),
          });
        }

        // Vanish poof
        const poof = scene.add.circle(tx, ty, 5, 0xffffff, 0.6).setDepth(16);
        scene.tweens.add({
          targets: poof, scaleX: 3, scaleY: 3, alpha: 0, duration: 200,
          onComplete: () => poof.destroy(),
        });

        target.takeDamage(damage);
        ghost.destroy();
      },
    });

    this.alive = false;
  }

  update() {}
  destroy() {}
}

// ─── Gear Trap (Dex) — spinning gear projectile ───
export class GearTrap extends Projectile {
  constructor(scene, x, y, target, damage, color) {
    super(scene, x, y, target, damage, color, 'dex');
    this.speed = 250;
    this.rotSpeed = 0;

    // Replace sprite with gear shape
    this.sprite.destroy();
    this.sprite = scene.add.circle(x, y, 7, 0xaaaaaa)
      .setStrokeStyle(2, 0x888888).setDepth(15);

    // Gear teeth (small rectangles around)
    this.teeth = [];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const tooth = scene.add.rectangle(
        x + Math.cos(angle) * 9, y + Math.sin(angle) * 9,
        4, 4, 0xcccccc,
      ).setDepth(15).setRotation(angle);
      this.teeth.push(tooth);
    }
  }

  update(delta) {
    if (!this.alive) return;
    if (!this.target.alive) { this.destroy(); return; }

    const dx = this.target.x - this.sprite.x;
    const dy = this.target.y - this.sprite.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Spin
    this.rotSpeed += delta * 0.02;
    this.teeth.forEach((tooth, i) => {
      const angle = (i / 6) * Math.PI * 2 + this.rotSpeed;
      tooth.x = this.sprite.x + Math.cos(angle) * 9;
      tooth.y = this.sprite.y + Math.sin(angle) * 9;
      tooth.setRotation(angle);
    });

    // Sparks trail
    this.trailTimer += delta;
    if (this.trailTimer > 60) {
      this.trailTimer = 0;
      const spark = this.scene.add.rectangle(
        this.sprite.x + Phaser.Math.Between(-4, 4),
        this.sprite.y + Phaser.Math.Between(-4, 4),
        2, 2, 0xffaa44, 0.7,
      ).setDepth(14);
      this.scene.tweens.add({
        targets: spark, alpha: 0, duration: 200,
        onComplete: () => spark.destroy(),
      });
    }

    if (dist < 12) {
      this.target.takeDamage(this.damage);
      this.playGearHit();
      this.destroy();
      return;
    }

    const move = this.speed * (delta / 1000);
    this.sprite.x += (dx / dist) * move;
    this.sprite.y += (dy / dist) * move;
  }

  playGearHit() {
    // Mechanical sparks
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const spark = this.scene.add.rectangle(
        this.sprite.x, this.sprite.y, 3, 2, 0xffaa44, 0.9,
      ).setDepth(16);
      this.scene.tweens.add({
        targets: spark,
        x: this.sprite.x + Math.cos(angle) * 20,
        y: this.sprite.y + Math.sin(angle) * 20,
        alpha: 0, rotation: Math.random() * 4,
        duration: 300,
        onComplete: () => spark.destroy(),
      });
    }
    // Clank flash
    const clank = this.scene.add.circle(this.sprite.x, this.sprite.y, 6, 0xffdd88, 0.7).setDepth(16);
    this.scene.tweens.add({
      targets: clank, scaleX: 2, scaleY: 2, alpha: 0, duration: 150,
      onComplete: () => clank.destroy(),
    });
  }

  destroy() {
    this.alive = false;
    this.teeth.forEach((t) => t.destroy());
    if (this.sprite) this.sprite.destroy();
  }
}

// ─── Shadow Zone (Tam) — expanding dark area DoT ───
export class ShadowZone {
  constructor(scene, x, y, range, color) {
    this.scene = scene;
    this.alive = true;

    // Dark expanding shadow
    const shadow = scene.add.circle(x, y, 10, 0x1a0a2a, 0.5).setDepth(14);
    scene.tweens.add({
      targets: shadow,
      scaleX: range / 10, scaleY: range / 10,
      duration: 400, ease: 'Power2',
    });
    scene.tweens.add({
      targets: shadow, alpha: 0, duration: 800, delay: 400,
      onComplete: () => shadow.destroy(),
    });

    // Dark wisps
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const dist = range * 0.4 + Math.random() * range * 0.3;
      const wisp = scene.add.circle(x, y, 4, color, 0.5).setDepth(15);
      scene.tweens.add({
        targets: wisp,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 8,
        alpha: 0, scaleX: 2, scaleY: 2,
        duration: 600 + Math.random() * 300,
        delay: Math.random() * 200,
        onComplete: () => wisp.destroy(),
      });
    }

    // Dark tendrils (lines radiating outward)
    const tendrils = scene.add.graphics().setDepth(14).setAlpha(0.5);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 + Math.random() * 0.5;
      const endX = x + Math.cos(angle) * range * 0.7;
      const endY = y + Math.sin(angle) * range * 0.7;
      tendrils.lineStyle(2, color, 0.4);
      tendrils.beginPath();
      tendrils.moveTo(x, y);
      // Wavy line
      const midX = (x + endX) / 2 + Math.cos(angle + Math.PI / 2) * 10;
      const midY = (y + endY) / 2 + Math.sin(angle + Math.PI / 2) * 10;
      tendrils.lineTo(midX, midY);
      tendrils.lineTo(endX, endY);
      tendrils.strokePath();
    }
    scene.tweens.add({
      targets: tendrils, alpha: 0, duration: 800,
      onComplete: () => tendrils.destroy(),
    });

    this.alive = false;
  }

  update() {}
  destroy() {}
}

// ─── Water Wave (Linh) — crescent wave that pushes ───
export class WaterWave {
  constructor(scene, fromX, fromY, target, damage, color) {
    this.scene = scene;
    this.alive = true;

    const toX = target.x;
    const toY = target.y;
    const angle = Math.atan2(toY - fromY, toX - fromX);

    target.takeDamage(damage);

    // Main water arc
    const wave = scene.add.graphics().setDepth(15);
    const arcRadius = 20;

    // Draw crescent wave shape
    wave.fillStyle(0x4ac8ff, 0.6);
    wave.beginPath();
    for (let a = -0.8; a <= 0.8; a += 0.1) {
      const wx = fromX + Math.cos(angle) * 20 + Math.cos(angle + a) * arcRadius;
      const wy = fromY + Math.sin(angle) * 20 + Math.sin(angle + a) * arcRadius;
      if (a === -0.8) wave.moveTo(wx, wy);
      else wave.lineTo(wx, wy);
    }
    wave.closePath();
    wave.fillPath();

    // White foam line
    wave.lineStyle(2, 0xaaeeff, 0.8);
    wave.beginPath();
    for (let a = -0.7; a <= 0.7; a += 0.1) {
      const wx = fromX + Math.cos(angle) * 22 + Math.cos(angle + a) * arcRadius;
      const wy = fromY + Math.sin(angle) * 22 + Math.sin(angle + a) * arcRadius;
      if (a === -0.7) wave.moveTo(wx, wy);
      else wave.lineTo(wx, wy);
    }
    wave.strokePath();

    // Animate wave forward
    const dist = Math.sqrt((toX - fromX) ** 2 + (toY - fromY) ** 2);
    scene.tweens.add({
      targets: wave,
      x: Math.cos(angle) * dist * 0.6,
      y: Math.sin(angle) * dist * 0.6,
      scaleX: 1.8, scaleY: 1.8, alpha: 0,
      duration: 400, ease: 'Power2',
      onComplete: () => wave.destroy(),
    });

    // Water droplets
    for (let i = 0; i < 10; i++) {
      const spread = (Math.random() - 0.5) * 1.2;
      const spd = 0.5 + Math.random() * 0.8;
      const droplet = scene.add.circle(
        fromX + Math.cos(angle) * 15,
        fromY + Math.sin(angle) * 15,
        1.5 + Math.random() * 2, 0x6adaff, 0.7,
      ).setDepth(15);
      scene.tweens.add({
        targets: droplet,
        x: fromX + Math.cos(angle + spread) * dist * spd,
        y: fromY + Math.sin(angle + spread) * dist * spd - 5,
        alpha: 0, scaleX: 0.3, scaleY: 0.3,
        duration: 300 + Math.random() * 200,
        onComplete: () => droplet.destroy(),
      });
    }

    // Splash at target
    const splash = scene.add.circle(toX, toY, 6, 0x4ac8ff, 0.5).setDepth(16);
    scene.tweens.add({
      targets: splash, scaleX: 3, scaleY: 3, alpha: 0, duration: 300,
      onComplete: () => splash.destroy(),
    });

    this.alive = false;
  }

  update() {}
  destroy() {}
}

// ─── Light Buff Aura (Wylie) — beams connecting to nearby allies ───
export class LightAura {
  constructor(scene, x, y, towers, buffRange, color) {
    this.scene = scene;
    this.alive = true;

    // Central sparkle burst
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const star = scene.add.star(x, y, 4, 2, 5, color, 0.8).setDepth(15);
      scene.tweens.add({
        targets: star,
        x: x + Math.cos(angle) * 20,
        y: y + Math.sin(angle) * 20 - 5,
        alpha: 0, rotation: Math.PI,
        duration: 500,
        onComplete: () => star.destroy(),
      });
    }

    // Light beams to buffed towers
    towers.forEach((tower) => {
      const dx = tower.x - x;
      const dy = tower.y - y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > buffRange || dist === 0) return;

      // Beam line
      const beam = scene.add.graphics().setDepth(14);
      beam.lineStyle(3, color, 0.4);
      beam.lineBetween(x, y, tower.x, tower.y);
      beam.lineStyle(1, 0xffffff, 0.6);
      beam.lineBetween(x, y, tower.x, tower.y);

      scene.tweens.add({
        targets: beam, alpha: 0, duration: 600,
        onComplete: () => beam.destroy(),
      });

      // Sparkles along beam
      for (let i = 0; i < 4; i++) {
        const t = (i + 1) / 5;
        const bx = x + dx * t;
        const by = y + dy * t;
        const sparkle = scene.add.star(bx, by, 4, 1.5, 4, 0xffd740, 0.7).setDepth(15);
        scene.tweens.add({
          targets: sparkle, alpha: 0, scaleX: 1.5, scaleY: 1.5, rotation: Math.PI / 2,
          duration: 400, delay: i * 80,
          onComplete: () => sparkle.destroy(),
        });
      }

      // Buff indicator on target tower
      const buffIcon = scene.add.text(tower.x, tower.y - 28, '⬆', {
        fontSize: '14px', color: '#ffd740',
        stroke: '#000000', strokeThickness: 2,
      }).setOrigin(0.5).setDepth(20).setAlpha(0);
      scene.tweens.add({
        targets: buffIcon, alpha: 1, y: tower.y - 36, duration: 300,
      });
      scene.tweens.add({
        targets: buffIcon, alpha: 0, delay: 600, duration: 300,
        onComplete: () => buffIcon.destroy(),
      });
    });

    this.alive = false;
  }

  update() {}
  destroy() {}
}
