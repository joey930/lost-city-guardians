import { Projectile } from '../entities/Projectile.js';

export class CombatManager {
  constructor(scene) {
    this.scene = scene;
    this.projectiles = [];
  }

  update(time, delta, towers, enemies) {
    // 버프 계산 (와일리)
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

    // 타워 공격
    towers.forEach((tower) => {
      if (!tower.canAttack(time)) return;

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

      const projectile = new Projectile(
        this.scene, tower.x, tower.y,
        bestTarget, damage, tower.data.color, tower.towerKey,
      );
      this.projectiles.push(projectile);

      // 소피: AoE
      if (tower.data.special === 'aoe_weak') {
        enemies.forEach((enemy) => {
          if (!enemy.alive || enemy === bestTarget) return;
          const dx = enemy.x - tower.x;
          const dy = enemy.y - tower.y;
          if (Math.sqrt(dx * dx + dy * dy) <= tower.data.specialRange) {
            enemy.takeDamage(tower.data.specialDamage);
          }
        });
      }

      // 키프: 감속
      if (tower.data.special === 'slow') {
        enemies.forEach((enemy) => {
          if (!enemy.alive) return;
          const dx = enemy.x - tower.x;
          const dy = enemy.y - tower.y;
          if (Math.sqrt(dx * dx + dy * dy) <= tower.data.specialRange) {
            enemy.speed = enemy.baseSpeed * (1 - tower.data.slowPercent);
            this.scene.time.delayedCall(3000, () => {
              if (enemy.alive) enemy.speed = enemy.baseSpeed;
            });
          }
        });
      }

      // 린: 넉백
      if (tower.data.special === 'knockback' && bestTarget.data && !bestTarget.data.knockbackResist) {
        const dx = bestTarget.x - tower.x;
        const dy = bestTarget.y - tower.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        bestTarget.sprite.x += (dx / dist) * tower.data.knockbackForce;
        bestTarget.sprite.y += (dy / dist) * tower.data.knockbackForce;
      }

      // 비아나: 클론
      if (tower.data.special === 'clone' && Math.random() < tower.data.cloneChance) {
        bestTarget.takeDamage(damage);
        // Ghost visual
        const ghost = this.scene.add.image(tower.x + 15, tower.y, `tower_${tower.towerKey}`)
          .setDisplaySize(36, 36).setAlpha(0.5).setDepth(15);
        this.scene.tweens.add({
          targets: ghost,
          x: bestTarget.x, y: bestTarget.y, alpha: 0,
          duration: 300,
          onComplete: () => ghost.destroy(),
        });
      }
    });

    // 투사체 업데이트
    this.projectiles.forEach((p) => p.update(delta));
    this.projectiles = this.projectiles.filter((p) => p.alive);
  }
}
