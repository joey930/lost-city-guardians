import {
  Projectile, MagicOrb, LaserBeam, PulseWave,
  TeleportSlash, GearTrap, ShadowZone, WaterWave, LightAura,
} from '../entities/Projectile.js';

export class CombatManager {
  constructor(scene, soundMgr) {
    this.scene = scene;
    this.soundMgr = soundMgr;
    this.projectiles = [];
  }

  /** Show floating damage number that pops up and fades out */
  showDamageNumber(x, y, amount) {
    if (amount <= 15) return; // Only show for hits > 15 to avoid spam

    const color = amount >= 50 ? '#ff4444' : amount >= 30 ? '#ffaa44' : '#ffdd88';
    const fontSize = amount >= 50 ? '16px' : amount >= 30 ? '14px' : '12px';

    const dmgText = this.scene.add.text(x + (Math.random() - 0.5) * 10, y - 10, `${amount}`, {
      fontSize,
      fontFamily: 'monospace',
      color,
      stroke: '#000000',
      strokeThickness: 3,
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(25).setAlpha(0);

    // Pop in
    this.scene.tweens.add({
      targets: dmgText,
      alpha: 1,
      scaleX: 1.3, scaleY: 1.3,
      duration: 80,
      onComplete: () => {
        // Float up and fade out
        this.scene.tweens.add({
          targets: dmgText,
          y: y - 40 - Math.random() * 10,
          alpha: 0,
          scaleX: 0.8, scaleY: 0.8,
          duration: 600,
          ease: 'Power2',
          onComplete: () => dmgText.destroy(),
        });
      },
    });
  }

  /** Brief subtle screen flash for boss hits */
  showBossHitFlash() {
    const flash = this.scene.add.rectangle(
      this.scene.cameras.main.centerX,
      this.scene.cameras.main.centerY,
      this.scene.cameras.main.width,
      this.scene.cameras.main.height,
      0xffffff, 0.05,
    ).setDepth(50).setScrollFactor(0);

    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 150,
      onComplete: () => flash.destroy(),
    });
  }

  update(time, delta, towers, enemies) {
    // ── 버프 계산 (와일리) ──
    towers.forEach((tower) => { tower.buffedDamage = 0; });
    towers.forEach((buff) => {
      if (buff.data.special !== 'buff') return;
      towers.forEach((tower) => {
        if (tower === buff) return;
        const dx = tower.x - buff.x;
        const dy = tower.y - buff.y;
        if (Math.sqrt(dx * dx + dy * dy) <= buff.data.buffRange) {
          tower.buffedDamage = Math.floor(tower.data.damage * buff.data.buffPercent);
        }
      });
    });

    // ── 타워 공격 ──
    towers.forEach((tower) => {
      if (!tower.canAttack(time)) return;

      // Find best target (furthest along path)
      let bestTarget = null;
      let bestProgress = -1;

      const towerRange = tower.getRange ? tower.getRange() : tower.data.range;

      enemies.forEach((enemy) => {
        if (!enemy.alive) return;
        const dx = enemy.x - tower.x;
        const dy = enemy.y - tower.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= towerRange && enemy.pathIndex > bestProgress) {
          bestTarget = enemy;
          bestProgress = enemy.pathIndex;
        }
      });

      if (!bestTarget) return;

      tower.attack(time);
      const damage = tower.getDamage();

      // Notify scene for beam gauge
      this.scene.events.emit('tower-attacked');

      // ── Create attack effect based on tower type ──
      const sfx = this.soundMgr;
      switch (tower.towerKey) {
        case 'sophie': {
          sfx.playSfxMagicOrb();
          const orb = new MagicOrb(
            this.scene, tower.x, tower.y - 6,
            bestTarget, damage, tower.data.color,
          );
          this.projectiles.push(orb);

          // AoE weak damage to nearby enemies
          enemies.forEach((enemy) => {
            if (!enemy.alive || enemy === bestTarget) return;
            const dx = enemy.x - tower.x;
            const dy = enemy.y - tower.y;
            if (Math.sqrt(dx * dx + dy * dy) <= tower.data.specialRange) {
              enemy.takeDamage(tower.data.specialDamage);
              this.showDamageNumber(enemy.x, enemy.y, tower.data.specialDamage);
              if (enemy.data.emoji === '\uD83D\uDC80') this.showBossHitFlash();
              // Small psychic ripple on hit
              const ripple = this.scene.add.circle(enemy.x, enemy.y, 4, tower.data.color, 0.3).setDepth(14);
              this.scene.tweens.add({
                targets: ripple, scaleX: 2, scaleY: 2, alpha: 0, duration: 200,
                onComplete: () => ripple.destroy(),
              });
            }
          });
          // Damage number for main target (shown when projectile hits, handled via projectile)
          // We show it here for the AoE; main hit damage number is approximate at launch
          this.showDamageNumber(bestTarget.x, bestTarget.y, damage);
          if (bestTarget.data.emoji === '\uD83D\uDC80') this.showBossHitFlash();
          break;
        }

        case 'fitz': {
          sfx.playSfxLaser();
          new LaserBeam(
            this.scene, tower.x, tower.y - 6,
            bestTarget, damage, tower.data.color,
          );
          this.showDamageNumber(bestTarget.x, bestTarget.y, damage);
          if (bestTarget.data.emoji === '\uD83D\uDC80') this.showBossHitFlash();
          break;
        }

        case 'keefe': {
          sfx.playSfxPulse();
          new PulseWave(
            this.scene, tower.x, tower.y,
            tower.data.specialRange, tower.data.color,
          );
          // Apply slow + damage to all in range
          enemies.forEach((enemy) => {
            if (!enemy.alive) return;
            const dx = enemy.x - tower.x;
            const dy = enemy.y - tower.y;
            if (Math.sqrt(dx * dx + dy * dy) <= tower.data.specialRange) {
              enemy.takeDamage(damage);
              this.showDamageNumber(enemy.x, enemy.y, damage);
              if (enemy.data.emoji === '\uD83D\uDC80') this.showBossHitFlash();
              enemy.speed = enemy.baseSpeed * (1 - tower.data.slowPercent);
              this.scene.time.delayedCall(3000, () => {
                if (enemy.alive) enemy.speed = enemy.baseSpeed;
              });
            }
          });
          break;
        }

        case 'biana': {
          sfx.playSfxSlash();
          new TeleportSlash(
            this.scene, tower.sprite, bestTarget, damage, tower.data.color,
          );
          this.showDamageNumber(bestTarget.x, bestTarget.y, damage);
          if (bestTarget.data.emoji === '\uD83D\uDC80') this.showBossHitFlash();
          // Clone chance - double hit
          if (Math.random() < tower.data.cloneChance) {
            this.scene.time.delayedCall(200, () => {
              if (bestTarget.alive) {
                new TeleportSlash(
                  this.scene, tower.sprite, bestTarget, damage, tower.data.color,
                );
                this.showDamageNumber(bestTarget.x, bestTarget.y, damage);
                if (bestTarget.data.emoji === '\uD83D\uDC80') this.showBossHitFlash();
              }
            });
          }
          break;
        }

        case 'dex': {
          sfx.playSfxGear();
          const gear = new GearTrap(
            this.scene, tower.x, tower.y - 6,
            bestTarget, damage, tower.data.color,
          );
          this.projectiles.push(gear);
          // Damage number shown when projectile hits
          this.showDamageNumber(bestTarget.x, bestTarget.y, damage);
          if (bestTarget.data.emoji === '\uD83D\uDC80') this.showBossHitFlash();
          break;
        }

        case 'tam': {
          sfx.playSfxShadow();
          new ShadowZone(
            this.scene, tower.x, tower.y,
            tower.data.range, tower.data.color,
          );
          // Apply DoT to all enemies in range
          enemies.forEach((enemy) => {
            if (!enemy.alive) return;
            const dx = enemy.x - tower.x;
            const dy = enemy.y - tower.y;
            if (Math.sqrt(dx * dx + dy * dy) <= tower.data.range) {
              enemy.takeDamage(damage);
              this.showDamageNumber(enemy.x, enemy.y, damage);
              if (enemy.data.emoji === '\uD83D\uDC80') this.showBossHitFlash();
              // Shadow tint on enemy
              if (enemy.sprite) {
                enemy.sprite.setTint(0x6a3aaa);
                this.scene.time.delayedCall(500, () => {
                  if (enemy.alive && enemy.sprite) enemy.sprite.clearTint();
                });
              }
            }
          });
          break;
        }

        case 'linh': {
          sfx.playSfxWater();
          new WaterWave(
            this.scene, tower.x, tower.y - 6,
            bestTarget, damage, tower.data.color,
          );
          this.showDamageNumber(bestTarget.x, bestTarget.y, damage);
          if (bestTarget.data.emoji === '\uD83D\uDC80') this.showBossHitFlash();
          // Knockback
          if (!bestTarget.data.knockbackResist) {
            const dx = bestTarget.x - tower.x;
            const dy = bestTarget.y - tower.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            bestTarget.sprite.x += (dx / dist) * tower.data.knockbackForce;
            bestTarget.sprite.y += (dy / dist) * tower.data.knockbackForce;
          }
          break;
        }

        case 'wylie': {
          sfx.playSfxLight();
          new LightAura(
            this.scene, tower.x, tower.y - 6,
            towers.filter((t) => t !== tower), tower.data.buffRange, tower.data.color,
          );
          // Also do small damage to target
          bestTarget.takeDamage(damage);
          this.showDamageNumber(bestTarget.x, bestTarget.y, damage);
          if (bestTarget.data.emoji === '\uD83D\uDC80') this.showBossHitFlash();
          // Small light projectile
          const lightOrb = this.scene.add.circle(tower.x, tower.y - 6, 4, 0xffd740, 0.7).setDepth(15);
          this.scene.tweens.add({
            targets: lightOrb,
            x: bestTarget.x, y: bestTarget.y,
            alpha: 0, scaleX: 0.3, scaleY: 0.3,
            duration: 200,
            onComplete: () => lightOrb.destroy(),
          });
          break;
        }

        default: {
          // Fallback: generic projectile
          const proj = new Projectile(
            this.scene, tower.x, tower.y - 6,
            bestTarget, damage, tower.data.color, tower.towerKey,
          );
          this.projectiles.push(proj);
          break;
        }
      }
    });

    // ── 투사체 업데이트 ──
    this.projectiles.forEach((p) => p.update(delta));
    this.projectiles = this.projectiles.filter((p) => p.alive);
  }
}
