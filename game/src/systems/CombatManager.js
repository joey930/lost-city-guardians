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

      enemies.forEach((enemy) => {
        if (!enemy.alive) return;
        const dx = enemy.x - tower.x;
        const dy = enemy.y - tower.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= tower.data.range && enemy.pathIndex > bestProgress) {
          bestTarget = enemy;
          bestProgress = enemy.pathIndex;
        }
      });

      if (!bestTarget) return;

      tower.attack(time);
      const damage = tower.getDamage();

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
              // Small psychic ripple on hit
              const ripple = this.scene.add.circle(enemy.x, enemy.y, 4, tower.data.color, 0.3).setDepth(14);
              this.scene.tweens.add({
                targets: ripple, scaleX: 2, scaleY: 2, alpha: 0, duration: 200,
                onComplete: () => ripple.destroy(),
              });
            }
          });
          break;
        }

        case 'fitz': {
          sfx.playSfxLaser();
          new LaserBeam(
            this.scene, tower.x, tower.y - 6,
            bestTarget, damage, tower.data.color,
          );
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
          // Clone chance - double hit
          if (Math.random() < tower.data.cloneChance) {
            this.scene.time.delayedCall(200, () => {
              if (bestTarget.alive) {
                new TeleportSlash(
                  this.scene, tower.sprite, bestTarget, damage, tower.data.color,
                );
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
