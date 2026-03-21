import { CONFIG, UNIT_TYPES } from './config.js';

const UNIT_COLORS = {
    MILITIA: 0x800000,
    ARCHER: 0x8B0000,
    MUSKETEER: 0x4A5568,
    CAVALRY: 0xD2691E,
    TANK: 0x556B2F,
};

const MAP_CENTER_X = Math.floor(CONFIG.MAP_WIDTH / 2) * CONFIG.TILE_SIZE;
const MAP_CENTER_Y = Math.floor(CONFIG.MAP_HEIGHT / 2) * CONFIG.TILE_SIZE;

/**
 * Draw a detailed unit sprite based on unit type.
 * Units are 10-12px for better visibility.
 */
function drawUnitSprite(unitTypeKey) {
    const g = new PIXI.Graphics();

    if (unitTypeKey === 'MILITIA') {
        // 1px outline shadow
        g.roundRect(-5, -3, 10, 12, 2).fill({ color: 0x000000, alpha: 0.3 });
        // Body (filled rounded rect 8x10 in dark red)
        g.roundRect(-4, -2, 8, 10, 2).fill(0x8B1A1A);
        // Armor line
        g.rect(-3, 1, 6, 2).fill(0x6A0A0A);
        // Head (circle r=4 on top)
        g.circle(0, -5, 4).fill(0xDEB887);
        g.circle(0, -5, 4).stroke({ width: 1, color: 0xAA8855 });
        // Shield circle on left side
        g.circle(-5, 2, 4).fill(0x8B4513);
        g.circle(-5, 2, 3).fill(0xA0622D);
        g.circle(-5, 2, 1).fill(0xBB8844);
        // Sword line on right
        g.moveTo(5, -3).lineTo(8, 4).stroke({ width: 2, color: 0xCCCCCC });
        g.moveTo(5, -3).lineTo(8, 4).stroke({ width: 1, color: 0xEEEEEE });
        // Legs
        g.moveTo(-2, 8).lineTo(-3, 11).stroke({ width: 1.5, color: 0x600000 });
        g.moveTo(2, 8).lineTo(3, 11).stroke({ width: 1.5, color: 0x600000 });
    } else if (unitTypeKey === 'ARCHER') {
        // 1px outline shadow
        g.roundRect(-5, -3, 10, 12, 2).fill({ color: 0x000000, alpha: 0.3 });
        // Body in forest green
        g.roundRect(-4, -2, 8, 10, 2).fill(0x228B22);
        // Belt
        g.rect(-3, 3, 6, 2).fill(0x1A6E1A);
        // Head
        g.circle(0, -5, 4).fill(0xDEB887);
        g.circle(0, -5, 4).stroke({ width: 1, color: 0xAA8855 });
        // Bow (arc shape with string)
        g.arc(5, 0, 6, -Math.PI / 2, Math.PI / 2, false)
            .stroke({ width: 2, color: 0x8B6914 });
        g.moveTo(5, -6).lineTo(5, 6).stroke({ width: 0.7, color: 0xCCCCCC });
        // Quiver hint on back
        g.rect(-6, -3, 2, 8).fill(0x8B4513);
        g.moveTo(-6, -4).lineTo(-5, -7).stroke({ width: 1, color: 0x8B6914 });
        g.moveTo(-5, -4).lineTo(-4, -6).stroke({ width: 1, color: 0x8B6914 });
        // Legs
        g.moveTo(-2, 8).lineTo(-3, 11).stroke({ width: 1.5, color: 0x1A6E1A });
        g.moveTo(2, 8).lineTo(3, 11).stroke({ width: 1.5, color: 0x1A6E1A });
    } else if (unitTypeKey === 'MUSKETEER') {
        // 1px outline shadow
        g.roundRect(-5, -3, 10, 12, 2).fill({ color: 0x000000, alpha: 0.3 });
        // Body in steel blue-gray (military uniform)
        g.roundRect(-4, -2, 8, 10, 2).fill(0x4A5568);
        // Belt with ammo pouch
        g.rect(-3, 3, 6, 2).fill(0x2D3748);
        g.rect(3, 2, 2, 3).fill(0x744210); // ammo pouch
        // Head
        g.circle(0, -5, 4).fill(0xDEB887);
        g.circle(0, -5, 4).stroke({ width: 1, color: 0xAA8855 });
        // Hat (wide brim)
        g.rect(-5, -9, 10, 2).fill(0x2D3748);
        g.rect(-3, -11, 6, 3).fill(0x2D3748);
        // Musket (long barrel extending right)
        g.moveTo(4, -2).lineTo(12, -6).stroke({ width: 2.5, color: 0x555555 });
        // Barrel tip (lighter)
        g.moveTo(12, -6).lineTo(14, -7).stroke({ width: 2, color: 0x888888 });
        // Wooden stock
        g.moveTo(4, -2).lineTo(2, 2).stroke({ width: 3, color: 0x8B6914 });
        // Legs
        g.moveTo(-2, 8).lineTo(-3, 11).stroke({ width: 1.5, color: 0x2D3748 });
        g.moveTo(2, 8).lineTo(3, 11).stroke({ width: 1.5, color: 0x2D3748 });
    } else if (unitTypeKey === 'CAVALRY') {
        // Noticeably bigger than infantry
        // Horse body (wider oval 14x8)
        g.ellipse(0, 3, 8, 5).fill({ color: 0x000000, alpha: 0.2 }); // shadow
        g.ellipse(0, 2, 7, 4.5).fill(0x8B5520);
        // Horse head
        g.ellipse(8, -1, 3, 2.5).fill(0x8B5520);
        // Horse legs (4)
        g.moveTo(-5, 6).lineTo(-6, 10).stroke({ width: 1.5, color: 0x6B3410 });
        g.moveTo(-2, 7).lineTo(-2, 10).stroke({ width: 1.5, color: 0x6B3410 });
        g.moveTo(3, 7).lineTo(3, 10).stroke({ width: 1.5, color: 0x6B3410 });
        g.moveTo(5, 6).lineTo(6, 10).stroke({ width: 1.5, color: 0x6B3410 });
        // Rider body
        g.roundRect(-2, -5, 4, 7, 1).fill(0xD2691E);
        // Rider head
        g.circle(0, -7, 3).fill(0xDEB887);
        g.circle(0, -7, 3).stroke({ width: 1, color: 0xAA8855 });
        // Lance extending forward
        g.moveTo(4, -6).lineTo(12, -10).stroke({ width: 2, color: 0x8B6914 });
        // Lance tip
        g.moveTo(12, -10).lineTo(13, -11).stroke({ width: 1.5, color: 0xCCCCCC });
    } else if (unitTypeKey === 'TANK') {
        // Large armored vehicle — nearly tile-sized
        // Track shadow
        g.roundRect(-10, -4, 20, 14, 2).fill({ color: 0x000000, alpha: 0.3 });
        // Tank body (olive green, wide rectangle)
        g.roundRect(-9, -3, 18, 12, 2).fill(0x556B2F);
        // Track treads (dark stripes on sides)
        g.rect(-9, -3, 18, 3).fill(0x3A4A1F);
        g.rect(-9, 6, 18, 3).fill(0x3A4A1F);
        // Track detail lines
        for (let i = -8; i < 9; i += 3) {
            g.rect(i, -3, 1, 3).fill(0x2A3A10);
            g.rect(i, 6, 1, 3).fill(0x2A3A10);
        }
        // Turret (rotated rectangle on top)
        g.roundRect(-5, -1, 10, 8, 2).fill(0x4A5F25);
        // Turret top highlight
        g.rect(-4, 0, 8, 2).fill({ color: 0xFFFFFF, alpha: 0.1 });
        // Main cannon (long barrel extending right)
        g.moveTo(5, 3).lineTo(14, 1).stroke({ width: 3, color: 0x444444 });
        g.moveTo(14, 1).lineTo(16, 0.5).stroke({ width: 2.5, color: 0x555555 });
        // Hatch on turret
        g.circle(0, 3, 2).fill(0x3A4F1A);
        g.circle(0, 3, 2).stroke({ width: 0.5, color: 0x2A3F0A });
        // Star emblem
        g.moveTo(-3, 3).lineTo(-1, 3).stroke({ width: 1, color: 0xCCCC44 });
        g.moveTo(-2, 2).lineTo(-2, 4).stroke({ width: 1, color: 0xCCCC44 });
    } else {
        // Fallback circle (bigger)
        const color = UNIT_COLORS[unitTypeKey] || 0xFFFFFF;
        g.circle(0, 0, 6).fill({ color: 0x000000, alpha: 0.3 });
        g.circle(0, 0, 5).fill(color);
    }

    return g;
}

/**
 * Spawns a unit at the given pixel position.
 */
export function spawnUnit(gameState, unitTypeKey, x, y) {
    const type = UNIT_TYPES[unitTypeKey];
    if (!type) return null;

    // Create detailed unit sprite
    const sprite = drawUnitSprite(unitTypeKey);
    sprite.x = x;
    sprite.y = y;

    // Add to the unit layer (falls back to mapContainer)
    const container = gameState.unitLayer || gameState.mapContainer;
    container.addChild(sprite);

    const unit = {
        type,
        typeKey: unitTypeKey,
        x,
        y,
        hp: type.hp,
        maxHp: type.hp,
        state: 'idle',
        target: null,
        patrolTarget: null,
        attackCooldown: 0,
        sprite,
        producingBuilding: null,
        _waitTimer: 0,
    };

    gameState.units.push(unit);
    gameState.population.current += 1;

    return unit;
}

/**
 * Pick a random patrol point within `radius` tiles of map center.
 */
function randomPatrolPoint(radiusTiles) {
    const range = radiusTiles * CONFIG.TILE_SIZE;
    return {
        x: MAP_CENTER_X + (Math.random() - 0.5) * 2 * range,
        y: MAP_CENTER_Y + (Math.random() - 0.5) * 2 * range,
    };
}

/**
 * Distance between two points.
 */
function dist(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Find the nearest unoccupied watchtower or defense_tower for an archer.
 * Returns { x, y } pixel center of the tower tile, or null if none found.
 */
function findUnoccupiedTower(gameState, unit) {
    let bestBuilding = null;
    let bestDist = Infinity;

    for (const building of gameState.buildings) {
        if (!building.built || building.hp <= 0) continue;
        if (building.type.id !== 'watchtower' && building.type.id !== 'defense_tower') continue;

        const tx = building.tileX * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2;
        const ty = building.tileY * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2;

        // Check if another archer is already on this tower
        const occupied = gameState.units.some(u =>
            u !== unit && u.typeKey === 'ARCHER' && u.hp > 0 &&
            Math.floor(u.x / CONFIG.TILE_SIZE) === building.tileX &&
            Math.floor(u.y / CONFIG.TILE_SIZE) === building.tileY
        );
        if (occupied) continue;

        const d = dist(unit.x, unit.y, tx, ty);
        // Only consider towers within 10 tiles
        if (d < bestDist && d <= 10 * CONFIG.TILE_SIZE) {
            bestDist = d;
            bestBuilding = building;
        }
    }

    if (!bestBuilding) return null;
    return {
        x: bestBuilding.tileX * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
        y: bestBuilding.tileY * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
    };
}

/**
 * Move a unit toward a target point. Returns true if arrived.
 */
function moveToward(unit, tx, ty, dt, gameSpeed) {
    const speed = unit.type.speed * CONFIG.TILE_SIZE * dt * gameSpeed;
    const d = dist(unit.x, unit.y, tx, ty);
    if (d <= speed) {
        unit.x = tx;
        unit.y = ty;
        return true;
    }
    const ratio = speed / d;
    unit.x += (tx - unit.x) * ratio;
    unit.y += (ty - unit.y) * ratio;
    return false;
}

/**
 * Deal damage from unit to target.
 */
function unitAttack(unit, target) {
    const damage = Math.max(1, unit.type.attack - (target.defense || target.type?.defense || 0));
    target.hp -= damage;
}

/**
 * Find nearest enemy within detection range (in pixels).
 */
function findNearestEnemy(unit, enemies, detectionRange) {
    let nearest = null;
    let nearestDist = Infinity;
    for (const enemy of enemies) {
        if (enemy.hp <= 0) continue;
        const d = dist(unit.x, unit.y, enemy.x, enemy.y);
        if (d < nearestDist && d <= detectionRange) {
            nearest = enemy;
            nearestDist = d;
        }
    }
    return nearest;
}

/**
 * Handles auto-production from military buildings.
 */
function updateAutoProduction(gameState, dt) {
    for (const building of gameState.buildings) {
        if (!building.built) continue;
        if (!building.type.produces) continue;

        // Resolve unit type key from produces field (e.g. 'militia' -> 'MILITIA')
        const unitTypeKey = building.type.produces.toUpperCase();
        const unitType = UNIT_TYPES[unitTypeKey];
        if (!unitType) continue;

        // Check population cap
        if (gameState.population.current >= gameState.population.max) continue;

        // Initialize production timer
        if (building._unitProdTimer == null) {
            building._unitProdTimer = 0;
            building._unitProdProgress = 0;
        }

        building._unitProdTimer += dt * gameState.gameSpeed;
        building._unitProdProgress = building._unitProdTimer / unitType.prodTime;

        if (building._unitProdTimer >= unitType.prodTime) {
            building._unitProdTimer = 0;
            building._unitProdProgress = 0;

            // Spawn unit near the building
            const spawnX = building.tileX * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2 + (Math.random() - 0.5) * CONFIG.TILE_SIZE;
            const spawnY = (building.tileY + 1) * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2;
            const unit = spawnUnit(gameState, unitTypeKey, spawnX, spawnY);
            if (unit) {
                unit.producingBuilding = building;
            }
        }
    }
}

/**
 * Update unit AI and movement each frame.
 */
export function updateUnits(gameState, dt) {
    // Auto-production
    updateAutoProduction(gameState, dt);

    const isNight = gameState.timeOfDay === 'night';
    const detectionRange = 6 * CONFIG.TILE_SIZE;

    for (const unit of gameState.units) {
        if (unit.hp <= 0) continue;

        // Decrease attack cooldown
        if (unit.attackCooldown > 0) {
            unit.attackCooldown -= dt * gameState.gameSpeed;
        }

        if (isNight) {
            // NIGHT behavior
            // Archer tower bonus: archers on watchtower/defense_tower get +2 range
            let effectiveDetection = detectionRange;
            let effectiveRange = unit.type.range;
            if (unit.typeKey === 'ARCHER') {
                const unitTileX = Math.floor(unit.x / CONFIG.TILE_SIZE);
                const unitTileY = Math.floor(unit.y / CONFIG.TILE_SIZE);
                const onTower = gameState.buildings.some(b =>
                    b.built && b.hp > 0 &&
                    b.tileX === unitTileX && b.tileY === unitTileY &&
                    (b.type.id === 'watchtower' || b.type.id === 'defense_tower')
                );
                if (onTower) {
                    effectiveRange += 2;
                    effectiveDetection += 2 * CONFIG.TILE_SIZE;
                }
            }
            const enemy = findNearestEnemy(unit, gameState.enemies, effectiveDetection);

            if (enemy && enemy.hp > 0) {
                const attackRange = effectiveRange * CONFIG.TILE_SIZE;
                const d = dist(unit.x, unit.y, enemy.x, enemy.y);

                if (d <= attackRange) {
                    // Attack
                    unit.state = 'attack';
                    unit.target = enemy;
                    if (unit.attackCooldown <= 0) {
                        unitAttack(unit, enemy);
                        unit.attackCooldown = 1; // 1 second between attacks

                        // Flash white briefly
                        flashUnit(unit);

                        // Remove dead enemy
                        if (enemy.hp <= 0) {
                            // Gold flash on unit when it kills an enemy
                            flashUnitGold(unit);
                            removeEnemy(gameState, enemy);
                            unit.target = null;
                            unit.state = 'idle';
                        }
                    }
                } else {
                    // Chase
                    unit.state = 'chase';
                    unit.target = enemy;
                    moveToward(unit, enemy.x, enemy.y, dt, gameState.gameSpeed);
                }
            } else {
                // No enemies — defensive patrol
                unit.target = null;
                if (unit.state === 'chase' || unit.state === 'attack') {
                    unit.state = 'return';
                    unit.patrolTarget = { x: MAP_CENTER_X, y: MAP_CENTER_Y };
                }

                if (unit.state === 'return') {
                    const arrived = moveToward(unit, unit.patrolTarget.x, unit.patrolTarget.y, dt, gameState.gameSpeed);
                    if (arrived) {
                        unit.state = 'idle';
                    }
                } else if (unit.state === 'idle') {
                    // Archers prefer to move to unoccupied towers
                    const towerTarget = unit.typeKey === 'ARCHER'
                        ? findUnoccupiedTower(gameState, unit)
                        : null;
                    if (towerTarget) {
                        unit.patrolTarget = towerTarget;
                    } else {
                        unit.patrolTarget = randomPatrolPoint(3);
                    }
                    unit.state = 'patrol';
                } else if (unit.state === 'patrol') {
                    const arrived = moveToward(unit, unit.patrolTarget.x, unit.patrolTarget.y, dt, gameState.gameSpeed);
                    if (arrived) {
                        unit._waitTimer = 2 + Math.random();
                        unit.state = 'idle';
                    }
                }
            }
        } else {
            // DAY behavior
            if (unit.state === 'chase' || unit.state === 'attack') {
                // Was in combat, return to center
                unit.state = 'return';
                unit.target = null;
                unit.patrolTarget = {
                    x: MAP_CENTER_X + (Math.random() - 0.5) * 2 * CONFIG.TILE_SIZE,
                    y: MAP_CENTER_Y + (Math.random() - 0.5) * 2 * CONFIG.TILE_SIZE,
                };
            }

            if (unit.state === 'return') {
                const arrived = moveToward(unit, unit.patrolTarget.x, unit.patrolTarget.y, dt, gameState.gameSpeed);
                if (arrived) {
                    unit.state = 'idle';
                    unit._waitTimer = 2 + Math.random();
                }
            } else if (unit.state === 'idle') {
                if (unit._waitTimer > 0) {
                    unit._waitTimer -= dt * gameState.gameSpeed;
                } else {
                    unit.patrolTarget = randomPatrolPoint(5);
                    unit.state = 'patrol';
                }
            } else if (unit.state === 'patrol') {
                const arrived = moveToward(unit, unit.patrolTarget.x, unit.patrolTarget.y, dt, gameState.gameSpeed);
                if (arrived) {
                    unit._waitTimer = 2 + Math.random();
                    unit.state = 'idle';
                }
            }
        }

        // Update sprite position
        unit.sprite.x = unit.x;
        unit.sprite.y = unit.y;

        // HP bar above damaged units
        if (unit.hp < unit.maxHp && unit.hp > 0) {
            const container = gameState.unitLayer || gameState.mapContainer;
            if (!unit._hpBar) {
                unit._hpBar = new PIXI.Graphics();
                container.addChild(unit._hpBar);
            }
            unit._hpBar.clear();
            const barW = 14;
            const barH = 2;
            const hpRatio = Math.max(0, unit.hp / unit.maxHp);
            unit._hpBar.rect(-barW / 2, 0, barW, barH).fill({ color: 0x333333, alpha: 0.7 });
            unit._hpBar.rect(-barW / 2, 0, barW * hpRatio, barH).fill(0x00CC00);
            unit._hpBar.x = unit.x;
            unit._hpBar.y = unit.y - 10;
        } else if (unit._hpBar) {
            if (unit._hpBar.parent) unit._hpBar.parent.removeChild(unit._hpBar);
            unit._hpBar.destroy();
            unit._hpBar = null;
        }
    }

    // Clean up dead units
    removeDeadUnits(gameState);
}

/**
 * Brief white flash on attack.
 */
function flashUnit(unit) {
    const originalTint = unit.sprite.tint;
    unit.sprite.tint = 0xFFFFFF;
    setTimeout(() => {
        if (unit.sprite) {
            unit.sprite.tint = originalTint;
        }
    }, 100);
}

/**
 * Brief gold flash when a unit kills an enemy.
 */
function flashUnitGold(unit) {
    const originalTint = unit.sprite.tint;
    unit.sprite.tint = 0xFFD700;
    setTimeout(() => {
        if (unit.sprite) {
            unit.sprite.tint = originalTint;
        }
    }, 250);
}

/**
 * Remove a dead enemy from the game.
 */
function removeEnemy(gameState, enemy) {
    if (enemy.sprite && enemy.sprite.parent) {
        enemy.sprite.parent.removeChild(enemy.sprite);
    }
    const idx = gameState.enemies.indexOf(enemy);
    if (idx !== -1) {
        gameState.enemies.splice(idx, 1);
    }
}

/**
 * Remove dead units from the units array and clean up sprites.
 */
export function removeDeadUnits(gameState) {
    for (let i = gameState.units.length - 1; i >= 0; i--) {
        const unit = gameState.units[i];
        if (unit.hp <= 0) {
            if (unit._hpBar && unit._hpBar.parent) {
                unit._hpBar.parent.removeChild(unit._hpBar);
                unit._hpBar.destroy();
            }
            if (unit.sprite && unit.sprite.parent) {
                unit.sprite.parent.removeChild(unit.sprite);
            }
            gameState.units.splice(i, 1);
            gameState.population.current = Math.max(0, gameState.population.current - 1);
        }
    }
}
