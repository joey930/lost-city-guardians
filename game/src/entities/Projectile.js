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
    this.sparkleTimer = 0;
    this.orbitAngle = 0;

    // Outer glow (bigger, more dramatic)
    this.glow = scene.add.circle(x, y, 16, color, 0.25).setDepth(14);
    scene.tweens.add({
      targets: this.glow, scaleX: 1.5, scaleY: 1.5,
      duration: 250, yoyo: true, repeat: -1,
    });

    // Inner bright core
    this.core = scene.add.circle(x, y, 5, 0xffffff, 0.6).setDepth(15);
    scene.tweens.add({
      targets: this.core, scaleX: 1.3, scaleY: 1.3,
      duration: 200, yoyo: true, repeat: -1,
    });

    // Orbiting particle ring (4 particles rotating around the orb)
    this.orbitParticles = [];
    for (let i = 0; i < 4; i++) {
      const p = scene.add.circle(x, y, 2.5, 0xaaddff, 0.7).setDepth(15);
      this.orbitParticles.push(p);
    }
  }

  update(delta) {
    if (!this.alive) return;
    if (!this.target.alive) { this.destroy(); return; }

    const dx = this.target.x - this.sprite.x;
    const dy = this.target.y - this.sprite.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Rotating particle ring around orb
    this.orbitAngle += delta * 0.008;
    this.orbitParticles.forEach((p, i) => {
      const a = this.orbitAngle + (i / 4) * Math.PI * 2;
      p.x = this.sprite.x + Math.cos(a) * 14;
      p.y = this.sprite.y + Math.sin(a) * 14;
    });

    // Pulsing ring trail
    this.ringTimer += delta;
    if (this.ringTimer > 70) {
      this.ringTimer = 0;
      const ring = this.scene.add.circle(this.sprite.x, this.sprite.y, 4, 0x000000, 0)
        .setStrokeStyle(2, this.color, 0.5).setDepth(14);
      this.scene.tweens.add({
        targets: ring, scaleX: 2.5, scaleY: 2.5, alpha: 0, duration: 300,
        onComplete: () => ring.destroy(),
      });
    }

    // Blue sparkle trail particles
    this.sparkleTimer += delta;
    if (this.sparkleTimer > 40) {
      this.sparkleTimer = 0;
      const sx = this.sprite.x + (Math.random() - 0.5) * 8;
      const sy = this.sprite.y + (Math.random() - 0.5) * 8;
      const sparkle = this.scene.add.star(sx, sy, 4, 1, 3, 0x88ccff, 0.8).setDepth(14);
      this.scene.tweens.add({
        targets: sparkle, alpha: 0, y: sy - 6 - Math.random() * 6,
        scaleX: 0.1, scaleY: 0.1, duration: 250 + Math.random() * 100,
        onComplete: () => sparkle.destroy(),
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
    this.core.x = this.sprite.x;
    this.core.y = this.sprite.y;
  }

  playMagicHit() {
    const hx = this.sprite.x;
    const hy = this.sprite.y;

    // Expanding shockwave ring
    const shockwave = this.scene.add.circle(hx, hy, 6, 0x000000, 0)
      .setStrokeStyle(4, 0xffffff, 0.7).setDepth(17);
    this.scene.tweens.add({
      targets: shockwave, scaleX: 5, scaleY: 5, alpha: 0, duration: 400, ease: 'Power2',
      onComplete: () => shockwave.destroy(),
    });

    // Multiple expanding magic rings (bigger, more dramatic)
    for (let i = 0; i < 5; i++) {
      const ring = this.scene.add.circle(hx, hy, 6, 0x000000, 0)
        .setStrokeStyle(3 - i * 0.4, this.color, 0.7 - i * 0.1).setDepth(16);
      this.scene.tweens.add({
        targets: ring, scaleX: 4 + i * 1.5, scaleY: 4 + i * 1.5, alpha: 0,
        duration: 350 + i * 100, delay: i * 50,
        onComplete: () => ring.destroy(),
      });
    }

    // Big center flash
    const flash = this.scene.add.circle(hx, hy, 14, 0xffffff, 0.9).setDepth(17);
    this.scene.tweens.add({
      targets: flash, scaleX: 3, scaleY: 3, alpha: 0, duration: 250,
      onComplete: () => flash.destroy(),
    });

    // Colored explosion fill
    const explosion = this.scene.add.circle(hx, hy, 12, this.color, 0.5).setDepth(16);
    this.scene.tweens.add({
      targets: explosion, scaleX: 3.5, scaleY: 3.5, alpha: 0, duration: 350,
      onComplete: () => explosion.destroy(),
    });

    // Sparkle debris flying outward
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + Math.random() * 0.3;
      const sp = this.scene.add.star(hx, hy, 4, 1, 3, 0x88ccff, 0.9).setDepth(17);
      this.scene.tweens.add({
        targets: sp,
        x: hx + Math.cos(angle) * (25 + Math.random() * 15),
        y: hy + Math.sin(angle) * (25 + Math.random() * 15),
        alpha: 0, rotation: Math.random() * Math.PI * 2,
        scaleX: 0.2, scaleY: 0.2,
        duration: 300 + Math.random() * 150,
        onComplete: () => sp.destroy(),
      });
    }
  }

  destroy() {
    this.alive = false;
    if (this.glow) this.glow.destroy();
    if (this.core) this.core.destroy();
    if (this.orbitParticles) this.orbitParticles.forEach((p) => p.destroy());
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

    const dx = toX - fromX;
    const dy = toY - fromY;
    const len = Math.sqrt(dx * dx + dy * dy);

    // 3-layer beam: outer glow, mid color, inner white core
    const beam = scene.add.graphics().setDepth(15);
    // Outer glow layer
    beam.lineStyle(12, color, 0.3);
    beam.lineBetween(fromX, fromY, toX, toY);
    // Mid color layer
    beam.lineStyle(6, color, 0.8);
    beam.lineBetween(fromX, fromY, toX, toY);
    // Inner white core
    beam.lineStyle(2, 0xffffff, 1.0);
    beam.lineBetween(fromX, fromY, toX, toY);

    scene.tweens.add({
      targets: beam, alpha: 0, duration: 300,
      onComplete: () => beam.destroy(),
    });

    // Electric crackling particles along beam path
    const steps = Math.floor(len / 12);
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const px = fromX + dx * t;
      const py = fromY + dy * t;
      // Perpendicular offset for electric crackling
      const perpX = -dy / len;
      const perpY = dx / len;
      const offset = (Math.random() - 0.5) * 16;
      const spark = scene.add.circle(
        px + perpX * offset, py + perpY * offset,
        1.5 + Math.random() * 2, 0xffffff, 0.8,
      ).setDepth(16);
      scene.tweens.add({
        targets: spark,
        x: spark.x + perpX * (Math.random() - 0.5) * 20,
        y: spark.y + perpY * (Math.random() - 0.5) * 20 - 6,
        alpha: 0, scaleX: 0.2, scaleY: 0.2,
        duration: 150 + Math.random() * 200,
        delay: i * 10,
        onComplete: () => spark.destroy(),
      });
    }

    // Electric arc segments along beam (zig-zag lines)
    const arcGfx = scene.add.graphics().setDepth(15);
    arcGfx.lineStyle(1, 0xffffff, 0.7);
    for (let j = 0; j < 3; j++) {
      arcGfx.beginPath();
      arcGfx.moveTo(fromX, fromY);
      const segments = 8 + Math.floor(Math.random() * 4);
      for (let s = 1; s <= segments; s++) {
        const st = s / segments;
        const perpX = -dy / len;
        const perpY = dx / len;
        const jitter = (Math.random() - 0.5) * 14;
        arcGfx.lineTo(
          fromX + dx * st + perpX * jitter,
          fromY + dy * st + perpY * jitter,
        );
      }
      arcGfx.strokePath();
    }
    scene.tweens.add({
      targets: arcGfx, alpha: 0, duration: 200,
      onComplete: () => arcGfx.destroy(),
    });

    // Camera shake-like effect on impact (shake the whole game scene slightly)
    if (scene.cameras && scene.cameras.main) {
      scene.cameras.main.shake(80, 0.004);
    }

    // Big impact explosion at target
    const impact = scene.add.circle(toX, toY, 14, 0xffffff, 1.0).setDepth(16);
    scene.tweens.add({
      targets: impact, scaleX: 3, scaleY: 3, alpha: 0, duration: 250,
      onComplete: () => impact.destroy(),
    });
    // Colored impact glow
    const impactGlow = scene.add.circle(toX, toY, 10, color, 0.6).setDepth(16);
    scene.tweens.add({
      targets: impactGlow, scaleX: 4, scaleY: 4, alpha: 0, duration: 350,
      onComplete: () => impactGlow.destroy(),
    });
    // Impact shockwave ring
    const impactRing = scene.add.circle(toX, toY, 5, 0x000000, 0)
      .setStrokeStyle(4, color, 0.8).setDepth(16);
    scene.tweens.add({
      targets: impactRing, scaleX: 5, scaleY: 5, alpha: 0, duration: 350,
      onComplete: () => impactRing.destroy(),
    });
    // Second ring
    const impactRing2 = scene.add.circle(toX, toY, 5, 0x000000, 0)
      .setStrokeStyle(2, 0xffffff, 0.6).setDepth(16);
    scene.tweens.add({
      targets: impactRing2, scaleX: 3.5, scaleY: 3.5, alpha: 0, duration: 250, delay: 50,
      onComplete: () => impactRing2.destroy(),
    });

    // Debris particles flying out from impact
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + Math.random() * 0.3;
      const debris = scene.add.rectangle(
        toX, toY,
        2 + Math.random() * 3, 1 + Math.random() * 2,
        color, 0.9,
      ).setDepth(16).setRotation(Math.random() * Math.PI);
      scene.tweens.add({
        targets: debris,
        x: toX + Math.cos(angle) * (20 + Math.random() * 20),
        y: toY + Math.sin(angle) * (20 + Math.random() * 20),
        alpha: 0, rotation: Math.random() * Math.PI * 4,
        duration: 300 + Math.random() * 200,
        onComplete: () => debris.destroy(),
      });
    }

    // Origin muzzle flash (bigger)
    const muzzle = scene.add.circle(fromX, fromY, 8, 0xffffff, 0.9).setDepth(16);
    scene.tweens.add({
      targets: muzzle, scaleX: 2.5, scaleY: 2.5, alpha: 0, duration: 150,
      onComplete: () => muzzle.destroy(),
    });
    // Muzzle glow
    const muzzleGlow = scene.add.circle(fromX, fromY, 12, color, 0.3).setDepth(15);
    scene.tweens.add({
      targets: muzzleGlow, scaleX: 2, scaleY: 2, alpha: 0, duration: 200,
      onComplete: () => muzzleGlow.destroy(),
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

    // 5 concentric rings with color gradient from center outward
    const ringColors = [0xffaacc, 0xff77aa, color, 0xff5588, 0xff3366];
    for (let i = 0; i < 5; i++) {
      const ring = scene.add.circle(x, y, 8, 0x000000, 0)
        .setStrokeStyle(4 - i * 0.6, ringColors[i] || color, 0.7 - i * 0.1).setDepth(15);
      scene.tweens.add({
        targets: ring,
        scaleX: range / 8,
        scaleY: range / 8,
        alpha: 0,
        duration: 500 + i * 100,
        delay: i * 60,
        ease: 'Power2',
        onComplete: () => ring.destroy(),
      });
    }

    // Distortion-like visual: semi-transparent expanding fill
    const distortion = scene.add.circle(x, y, 10, color, 0.15).setDepth(14);
    scene.tweens.add({
      targets: distortion,
      scaleX: range / 10,
      scaleY: range / 10,
      alpha: 0,
      duration: 600,
      ease: 'Power2',
      onComplete: () => distortion.destroy(),
    });

    // Second distortion layer (slightly delayed)
    const distortion2 = scene.add.circle(x, y, 8, 0xffffff, 0.08).setDepth(14);
    scene.tweens.add({
      targets: distortion2,
      scaleX: range / 8 * 0.8,
      scaleY: range / 8 * 0.8,
      alpha: 0,
      duration: 500,
      delay: 80,
      ease: 'Power2',
      onComplete: () => distortion2.destroy(),
    });

    // Center pulse (bigger, brighter)
    const center = scene.add.circle(x, y, 16, color, 0.5).setDepth(15);
    scene.tweens.add({
      targets: center, scaleX: 0.5, scaleY: 0.5, alpha: 0, duration: 400,
      onComplete: () => center.destroy(),
    });

    // Center flash
    const centerFlash = scene.add.circle(x, y, 8, 0xffffff, 0.7).setDepth(16);
    scene.tweens.add({
      targets: centerFlash, scaleX: 2, scaleY: 2, alpha: 0, duration: 200,
      onComplete: () => centerFlash.destroy(),
    });

    // Floating emotion particles outward
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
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

    // Floating heart/emotion symbol particles
    const emotionSymbols = ['\u2764', '\u2728', '\u2665', '\u2606'];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + Math.random() * 0.5;
      const dist = range * 0.3 + Math.random() * range * 0.3;
      const sym = emotionSymbols[Math.floor(Math.random() * emotionSymbols.length)];
      const emotionText = scene.add.text(
        x + Math.cos(angle) * 10, y + Math.sin(angle) * 10,
        sym, {
          fontSize: '12px', color: '#ffaacc',
          stroke: '#ff5588', strokeThickness: 1,
        },
      ).setOrigin(0.5).setDepth(16).setAlpha(0.9);
      scene.tweens.add({
        targets: emotionText,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 15,
        alpha: 0,
        duration: 600 + Math.random() * 300,
        delay: Math.random() * 150,
        onComplete: () => emotionText.destroy(),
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

    // After-image trail: 3 ghost copies that fade along the path
    for (let g = 0; g < 3; g++) {
      const t = (g + 1) / 4;
      const gx = towerSprite.x + (tx - towerSprite.x) * t;
      const gy = towerSprite.y + (ty - towerSprite.y) * t;
      const afterImage = scene.add.image(gx, gy, 'sprite_biana')
        .setDisplaySize(36, 36).setAlpha(0.4 - g * 0.1).setTint(color).setDepth(14);
      scene.tweens.add({
        targets: afterImage,
        alpha: 0, scaleX: 1.2, scaleY: 1.2,
        duration: 300 + g * 80,
        delay: g * 40,
        onComplete: () => afterImage.destroy(),
      });
    }

    // Ghost trail from tower to target
    const ghost = scene.add.image(towerSprite.x, towerSprite.y, 'sprite_biana')
      .setDisplaySize(36, 36).setAlpha(0.7).setDepth(15);

    scene.tweens.add({
      targets: ghost,
      x: tx, y: ty, alpha: 0.4,
      duration: 120, ease: 'Power3',
      onComplete: () => {
        // Dramatic thick X-slash marks at target
        const slashGfx = scene.add.graphics().setDepth(16);
        // Outer colored slash (thick)
        slashGfx.lineStyle(6, color, 0.7);
        slashGfx.lineBetween(tx - 20, ty - 20, tx + 20, ty + 20);
        slashGfx.lineBetween(tx + 20, ty - 20, tx - 20, ty + 20);
        // Inner white slash (thin, bright)
        slashGfx.lineStyle(2, 0xffffff, 0.9);
        slashGfx.lineBetween(tx - 18, ty - 18, tx + 18, ty + 18);
        slashGfx.lineBetween(tx + 18, ty - 18, tx - 18, ty + 18);

        scene.tweens.add({
          targets: slashGfx, alpha: 0, duration: 350,
          onComplete: () => slashGfx.destroy(),
        });

        // Purple/violet particle explosion at impact
        for (let i = 0; i < 12; i++) {
          const angle = (i / 12) * Math.PI * 2 + Math.random() * 0.3;
          const pColor = Math.random() > 0.5 ? 0xaa55ff : 0xdd88ff;
          const sp = scene.add.circle(
            tx + Math.cos(angle) * 4, ty + Math.sin(angle) * 4,
            2 + Math.random() * 2, pColor, 0.9,
          ).setDepth(16);
          scene.tweens.add({
            targets: sp,
            x: tx + Math.cos(angle) * (25 + Math.random() * 15),
            y: ty + Math.sin(angle) * (25 + Math.random() * 15),
            alpha: 0, scaleX: 0.2, scaleY: 0.2,
            duration: 300 + Math.random() * 150,
            onComplete: () => sp.destroy(),
          });
        }

        // Vanish flash (bigger, more dramatic)
        const flash = scene.add.circle(tx, ty, 8, 0xffffff, 0.8).setDepth(17);
        scene.tweens.add({
          targets: flash, scaleX: 3.5, scaleY: 3.5, alpha: 0, duration: 200,
          onComplete: () => flash.destroy(),
        });

        // Purple shockwave ring
        const ring = scene.add.circle(tx, ty, 6, 0x000000, 0)
          .setStrokeStyle(3, 0xaa55ff, 0.6).setDepth(16);
        scene.tweens.add({
          targets: ring, scaleX: 4, scaleY: 4, alpha: 0, duration: 350,
          onComplete: () => ring.destroy(),
        });

        // Violet glow at impact
        const glow = scene.add.circle(tx, ty, 14, 0x8833cc, 0.3).setDepth(15);
        scene.tweens.add({
          targets: glow, scaleX: 2.5, scaleY: 2.5, alpha: 0, duration: 400,
          onComplete: () => glow.destroy(),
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
    this.sparkTrailTimer = 0;

    // Replace sprite with gear shape (bigger, more visible)
    this.sprite.destroy();
    this.gearGfx = scene.add.graphics().setDepth(15);
    this.sprite = scene.add.circle(x, y, 9, 0xbbbbbb)
      .setStrokeStyle(2, 0x999999).setDepth(15);

    // Inner hub
    this.hub = scene.add.circle(x, y, 3, 0x666666).setDepth(15);

    // Gear teeth (8 proper teeth around the gear)
    this.teeth = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const tooth = scene.add.rectangle(
        x + Math.cos(angle) * 11, y + Math.sin(angle) * 11,
        5, 5, 0xcccccc,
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

    // Spin (faster)
    this.rotSpeed += delta * 0.025;
    this.teeth.forEach((tooth, i) => {
      const angle = (i / 8) * Math.PI * 2 + this.rotSpeed;
      tooth.x = this.sprite.x + Math.cos(angle) * 11;
      tooth.y = this.sprite.y + Math.sin(angle) * 11;
      tooth.setRotation(angle);
    });

    // Update hub position
    this.hub.x = this.sprite.x;
    this.hub.y = this.sprite.y;

    // Spark trail behind gear
    this.sparkTrailTimer += delta;
    if (this.sparkTrailTimer > 35) {
      this.sparkTrailTimer = 0;
      // Multiple sparks per tick for a denser trail
      for (let s = 0; s < 2; s++) {
        const spark = this.scene.add.rectangle(
          this.sprite.x + Phaser.Math.Between(-6, 6),
          this.sprite.y + Phaser.Math.Between(-6, 6),
          2 + Math.random() * 2, 1.5, 0xffaa44, 0.9,
        ).setDepth(14).setRotation(Math.random() * Math.PI);
        this.scene.tweens.add({
          targets: spark,
          alpha: 0,
          y: spark.y + Phaser.Math.Between(-4, 4),
          scaleX: 0.2, scaleY: 0.2,
          duration: 200 + Math.random() * 100,
          onComplete: () => spark.destroy(),
        });
      }
    }

    // Occasional orange glow pulse
    this.trailTimer += delta;
    if (this.trailTimer > 100) {
      this.trailTimer = 0;
      const glow = this.scene.add.circle(this.sprite.x, this.sprite.y, 6, 0xffaa44, 0.2).setDepth(14);
      this.scene.tweens.add({
        targets: glow, scaleX: 2, scaleY: 2, alpha: 0, duration: 200,
        onComplete: () => glow.destroy(),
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
    const hx = this.sprite.x;
    const hy = this.sprite.y;

    // Mechanical explosion: mini gears flying outward
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + Math.random() * 0.3;
      const miniGear = this.scene.add.circle(hx, hy, 3 + Math.random() * 2, 0xaaaaaa, 0.9)
        .setStrokeStyle(1, 0x888888).setDepth(16);
      this.scene.tweens.add({
        targets: miniGear,
        x: hx + Math.cos(angle) * (25 + Math.random() * 15),
        y: hy + Math.sin(angle) * (25 + Math.random() * 15),
        alpha: 0, rotation: Math.random() * Math.PI * 4,
        scaleX: 0.3, scaleY: 0.3,
        duration: 400 + Math.random() * 200,
        onComplete: () => miniGear.destroy(),
      });
    }

    // Mechanical sparks flying out
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + Math.random() * 0.3;
      const spark = this.scene.add.rectangle(
        hx, hy, 3, 2, 0xffaa44, 0.9,
      ).setDepth(16);
      this.scene.tweens.add({
        targets: spark,
        x: hx + Math.cos(angle) * (22 + Math.random() * 12),
        y: hy + Math.sin(angle) * (22 + Math.random() * 12),
        alpha: 0, rotation: Math.random() * Math.PI * 4,
        duration: 250 + Math.random() * 150,
        onComplete: () => spark.destroy(),
      });
    }

    // Big clank flash
    const clank = this.scene.add.circle(hx, hy, 10, 0xffdd88, 0.8).setDepth(16);
    this.scene.tweens.add({
      targets: clank, scaleX: 2.5, scaleY: 2.5, alpha: 0, duration: 200,
      onComplete: () => clank.destroy(),
    });

    // Impact ring
    const ring = this.scene.add.circle(hx, hy, 6, 0x000000, 0)
      .setStrokeStyle(3, 0xffaa44, 0.6).setDepth(16);
    this.scene.tweens.add({
      targets: ring, scaleX: 3.5, scaleY: 3.5, alpha: 0, duration: 300,
      onComplete: () => ring.destroy(),
    });
  }

  destroy() {
    this.alive = false;
    this.teeth.forEach((t) => t.destroy());
    if (this.hub) this.hub.destroy();
    if (this.sprite) this.sprite.destroy();
  }
}

// ─── Shadow Zone (Tam) — expanding dark area DoT ───
export class ShadowZone {
  constructor(scene, x, y, range, color) {
    this.scene = scene;
    this.alive = true;

    // Larger dark expanding shadow with creeping edges
    const shadow = scene.add.circle(x, y, 12, 0x0a0018, 0.6).setDepth(14);
    scene.tweens.add({
      targets: shadow,
      scaleX: range / 10, scaleY: range / 10,
      duration: 500, ease: 'Power2',
    });
    scene.tweens.add({
      targets: shadow, alpha: 0, duration: 1000, delay: 500,
      onComplete: () => shadow.destroy(),
    });

    // Second shadow layer (slightly bigger, more transparent for "creeping" edge)
    const shadowEdge = scene.add.circle(x, y, 14, 0x1a0a2a, 0.3).setDepth(13);
    scene.tweens.add({
      targets: shadowEdge,
      scaleX: range / 9, scaleY: range / 9,
      duration: 600, ease: 'Power2',
    });
    scene.tweens.add({
      targets: shadowEdge, alpha: 0, duration: 900, delay: 500,
      onComplete: () => shadowEdge.destroy(),
    });

    // Eerie pulsing glow at center
    const eerieGlow = scene.add.circle(x, y, 8, 0x6a3aaa, 0.4).setDepth(15);
    scene.tweens.add({
      targets: eerieGlow,
      scaleX: 2, scaleY: 2, alpha: 0.6,
      duration: 300, yoyo: true, repeat: 2,
      onComplete: () => eerieGlow.destroy(),
    });

    // Animated tentacle-like shadow lines reaching out from center (8 tendrils)
    const tendrils = scene.add.graphics().setDepth(14).setAlpha(0.6);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const endDist = range * 0.8 + Math.random() * range * 0.2;
      tendrils.lineStyle(2.5, color, 0.5);
      tendrils.beginPath();
      tendrils.moveTo(x, y);
      // Wavy tentacle line with 3 control points
      const cp1Angle = angle + (Math.random() - 0.5) * 0.8;
      const cp1Dist = endDist * 0.33;
      const cp2Angle = angle + (Math.random() - 0.5) * 0.6;
      const cp2Dist = endDist * 0.66;
      tendrils.lineTo(x + Math.cos(cp1Angle) * cp1Dist, y + Math.sin(cp1Angle) * cp1Dist);
      tendrils.lineTo(x + Math.cos(cp2Angle) * cp2Dist, y + Math.sin(cp2Angle) * cp2Dist);
      tendrils.lineTo(x + Math.cos(angle) * endDist, y + Math.sin(angle) * endDist);
      tendrils.strokePath();
    }
    // Animate tendrils: scale up then fade
    tendrils.setScale(0.2);
    scene.tweens.add({
      targets: tendrils, scaleX: 1, scaleY: 1, duration: 400, ease: 'Power2',
    });
    scene.tweens.add({
      targets: tendrils, alpha: 0, duration: 800, delay: 400,
      onComplete: () => tendrils.destroy(),
    });

    // Dark wisps (more of them)
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const dist = range * 0.3 + Math.random() * range * 0.4;
      const wisp = scene.add.circle(x, y, 4 + Math.random() * 2, color, 0.5).setDepth(15);
      scene.tweens.add({
        targets: wisp,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 8,
        alpha: 0, scaleX: 2, scaleY: 2,
        duration: 600 + Math.random() * 400,
        delay: Math.random() * 200,
        onComplete: () => wisp.destroy(),
      });
    }

    // Dark purple particles rising from the ground
    for (let i = 0; i < 10; i++) {
      const px = x + (Math.random() - 0.5) * range * 1.2;
      const py = y + (Math.random() - 0.5) * range * 0.6;
      const particle = scene.add.circle(px, py + 5, 2 + Math.random() * 2, 0x6a2aaa, 0.6).setDepth(15);
      scene.tweens.add({
        targets: particle,
        y: py - 15 - Math.random() * 15,
        alpha: 0,
        scaleX: 0.3, scaleY: 0.3,
        duration: 500 + Math.random() * 400,
        delay: Math.random() * 300,
        onComplete: () => particle.destroy(),
      });
    }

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
    const dist = Math.sqrt((toX - fromX) ** 2 + (toY - fromY) ** 2);

    target.takeDamage(damage);

    // Main water arc (wider, more visible crescent)
    const wave = scene.add.graphics().setDepth(15);
    const arcRadius = 28;

    // Outer translucent fill (blue-white)
    wave.fillStyle(0x6ad8ff, 0.35);
    wave.beginPath();
    for (let a = -1.0; a <= 1.0; a += 0.08) {
      const wx = fromX + Math.cos(angle) * 20 + Math.cos(angle + a) * (arcRadius + 6);
      const wy = fromY + Math.sin(angle) * 20 + Math.sin(angle + a) * (arcRadius + 6);
      if (a === -1.0) wave.moveTo(wx, wy);
      else wave.lineTo(wx, wy);
    }
    wave.closePath();
    wave.fillPath();

    // Inner crescent wave shape (brighter)
    wave.fillStyle(0x88ddff, 0.5);
    wave.beginPath();
    for (let a = -0.9; a <= 0.9; a += 0.08) {
      const wx = fromX + Math.cos(angle) * 20 + Math.cos(angle + a) * arcRadius;
      const wy = fromY + Math.sin(angle) * 20 + Math.sin(angle + a) * arcRadius;
      if (a === -0.9) wave.moveTo(wx, wy);
      else wave.lineTo(wx, wy);
    }
    wave.closePath();
    wave.fillPath();

    // White foam line (brighter, thicker)
    wave.lineStyle(3, 0xddeeff, 0.9);
    wave.beginPath();
    for (let a = -0.8; a <= 0.8; a += 0.08) {
      const wx = fromX + Math.cos(angle) * 22 + Math.cos(angle + a) * arcRadius;
      const wy = fromY + Math.sin(angle) * 22 + Math.sin(angle + a) * arcRadius;
      if (a === -0.8) wave.moveTo(wx, wy);
      else wave.lineTo(wx, wy);
    }
    wave.strokePath();

    // Animate wave forward
    scene.tweens.add({
      targets: wave,
      x: Math.cos(angle) * dist * 0.6,
      y: Math.sin(angle) * dist * 0.6,
      scaleX: 2, scaleY: 2, alpha: 0,
      duration: 400, ease: 'Power2',
      onComplete: () => wave.destroy(),
    });

    // Foam particles spraying along wave
    for (let i = 0; i < 8; i++) {
      const spread = (Math.random() - 0.5) * 1.5;
      const foam = scene.add.circle(
        fromX + Math.cos(angle + spread) * 18,
        fromY + Math.sin(angle + spread) * 18,
        1.5 + Math.random(), 0xeeffff, 0.8,
      ).setDepth(16);
      scene.tweens.add({
        targets: foam,
        x: foam.x + Math.cos(angle + spread) * (20 + Math.random() * 20),
        y: foam.y + Math.sin(angle + spread) * (20 + Math.random() * 20) - 3,
        alpha: 0, scaleX: 0.3, scaleY: 0.3,
        duration: 250 + Math.random() * 150,
        onComplete: () => foam.destroy(),
      });
    }

    // Water droplets (more, wider spread)
    for (let i = 0; i < 14; i++) {
      const spread = (Math.random() - 0.5) * 1.4;
      const spd = 0.4 + Math.random() * 0.8;
      const droplet = scene.add.circle(
        fromX + Math.cos(angle) * 15,
        fromY + Math.sin(angle) * 15,
        1.5 + Math.random() * 2.5, 0x6adaff, 0.7,
      ).setDepth(15);
      scene.tweens.add({
        targets: droplet,
        x: fromX + Math.cos(angle + spread) * dist * spd,
        y: fromY + Math.sin(angle + spread) * dist * spd - 5 - Math.random() * 5,
        alpha: 0, scaleX: 0.3, scaleY: 0.3,
        duration: 300 + Math.random() * 200,
        onComplete: () => droplet.destroy(),
      });
    }

    // Splash ring at impact point
    const splashRing = scene.add.circle(toX, toY, 6, 0x000000, 0)
      .setStrokeStyle(3, 0x88ddff, 0.7).setDepth(16);
    scene.tweens.add({
      targets: splashRing, scaleX: 4, scaleY: 4, alpha: 0, duration: 350,
      onComplete: () => splashRing.destroy(),
    });

    // Second splash ring (delayed)
    const splashRing2 = scene.add.circle(toX, toY, 4, 0x000000, 0)
      .setStrokeStyle(2, 0xaaeeff, 0.5).setDepth(16);
    scene.tweens.add({
      targets: splashRing2, scaleX: 3, scaleY: 3, alpha: 0, duration: 300, delay: 60,
      onComplete: () => splashRing2.destroy(),
    });

    // Splash fill at target
    const splash = scene.add.circle(toX, toY, 8, 0x4ac8ff, 0.5).setDepth(16);
    scene.tweens.add({
      targets: splash, scaleX: 3.5, scaleY: 3.5, alpha: 0, duration: 350,
      onComplete: () => splash.destroy(),
    });

    // White splash center
    const splashCenter = scene.add.circle(toX, toY, 4, 0xffffff, 0.6).setDepth(17);
    scene.tweens.add({
      targets: splashCenter, scaleX: 2, scaleY: 2, alpha: 0, duration: 200,
      onComplete: () => splashCenter.destroy(),
    });

    // Splash droplets flying up from impact
    for (let i = 0; i < 8; i++) {
      const sAngle = (i / 8) * Math.PI * 2;
      const drop = scene.add.circle(toX, toY, 1.5 + Math.random(), 0x88ddff, 0.8).setDepth(16);
      scene.tweens.add({
        targets: drop,
        x: toX + Math.cos(sAngle) * (12 + Math.random() * 10),
        y: toY + Math.sin(sAngle) * (12 + Math.random() * 10) - 8,
        alpha: 0,
        duration: 300 + Math.random() * 100,
        onComplete: () => drop.destroy(),
      });
    }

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

    // Star burst at center
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const star = scene.add.star(x, y, 5, 2, 6, 0xffd740, 0.9).setDepth(16);
      scene.tweens.add({
        targets: star,
        x: x + Math.cos(angle) * 25,
        y: y + Math.sin(angle) * 25 - 5,
        alpha: 0, rotation: Math.PI * 1.5,
        scaleX: 0.3, scaleY: 0.3,
        duration: 500,
        onComplete: () => star.destroy(),
      });
    }

    // Center golden flash
    const centerFlash = scene.add.circle(x, y, 10, 0xffd740, 0.7).setDepth(16);
    scene.tweens.add({
      targets: centerFlash, scaleX: 3, scaleY: 3, alpha: 0, duration: 300,
      onComplete: () => centerFlash.destroy(),
    });

    // White core flash
    const coreFlash = scene.add.circle(x, y, 5, 0xffffff, 0.9).setDepth(17);
    scene.tweens.add({
      targets: coreFlash, scaleX: 2, scaleY: 2, alpha: 0, duration: 200,
      onComplete: () => coreFlash.destroy(),
    });

    // Warm golden pulse emanating outward
    const pulse = scene.add.circle(x, y, 8, 0xffd740, 0.2).setDepth(14);
    scene.tweens.add({
      targets: pulse,
      scaleX: buffRange / 8, scaleY: buffRange / 8,
      alpha: 0, duration: 600, ease: 'Power2',
      onComplete: () => pulse.destroy(),
    });

    // Golden pulse ring
    const pulseRing = scene.add.circle(x, y, 6, 0x000000, 0)
      .setStrokeStyle(3, 0xffd740, 0.5).setDepth(14);
    scene.tweens.add({
      targets: pulseRing,
      scaleX: buffRange / 6, scaleY: buffRange / 6,
      alpha: 0, duration: 700, ease: 'Power2',
      onComplete: () => pulseRing.destroy(),
    });

    // Light beams to buffed towers
    towers.forEach((tower) => {
      const dx = tower.x - x;
      const dy = tower.y - y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > buffRange || dist === 0) return;

      // Beam line (brighter, 3 layers)
      const beam = scene.add.graphics().setDepth(14);
      // Outer glow
      beam.lineStyle(7, color, 0.25);
      beam.lineBetween(x, y, tower.x, tower.y);
      // Mid color
      beam.lineStyle(3, color, 0.5);
      beam.lineBetween(x, y, tower.x, tower.y);
      // Inner white
      beam.lineStyle(1, 0xffffff, 0.7);
      beam.lineBetween(x, y, tower.x, tower.y);

      scene.tweens.add({
        targets: beam, alpha: 0, duration: 700,
        onComplete: () => beam.destroy(),
      });

      // Sparkles along beam (more of them, golden)
      for (let i = 0; i < 6; i++) {
        const t = (i + 1) / 7;
        const bx = x + dx * t;
        const by = y + dy * t;
        const sparkle = scene.add.star(bx, by, 4, 1.5, 4, 0xffd740, 0.8).setDepth(15);
        scene.tweens.add({
          targets: sparkle, alpha: 0, scaleX: 1.8, scaleY: 1.8, rotation: Math.PI / 2,
          duration: 400, delay: i * 60,
          onComplete: () => sparkle.destroy(),
        });
      }

      // Rising golden sparkle particles from buffed tower
      for (let i = 0; i < 5; i++) {
        const px = tower.x + (Math.random() - 0.5) * 20;
        const py = tower.y;
        const riseParticle = scene.add.star(px, py, 4, 1, 3, 0xffd740, 0.7).setDepth(16);
        scene.tweens.add({
          targets: riseParticle,
          y: py - 20 - Math.random() * 15,
          alpha: 0,
          scaleX: 0.3, scaleY: 0.3,
          rotation: Math.random() * Math.PI,
          duration: 500 + Math.random() * 300,
          delay: Math.random() * 200,
          onComplete: () => riseParticle.destroy(),
        });
      }

      // Buff indicator on target tower
      const buffIcon = scene.add.text(tower.x, tower.y - 28, '\u2B06', {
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
