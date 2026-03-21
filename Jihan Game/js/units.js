import { CONFIG, UNIT_TYPES } from './config.js';

const UNIT_COLORS = {
    MILITIA: 0x800000,
    ARCHER: 0x8B0000,
    CAVALRY: 0xD2691E,
};

const MAP_CENTER_X = Math.floor(CONFIG.MAP_WIDTH / 2) * CONFIG.TILE_SIZE;
const MAP_CENTER_Y = Math.floor(CONFIG.MAP_HEIGHT / 2) * CONFIG.TILE_SIZE;

/**
 * Spawns a unit at the given pixel position.
 */
export function spawnUnit(gameState, unitTypeKey, x, y) {
    const type = UNIT_TYPES[unitTypeKey];
    if (!type) return null;

    // Create colored circle sprite
    const color = UNIT_COLORS[unitTypeKey] || 0xFFFFFF;
    const sprite = new PIXI.Graphics();
    sprite.circle(0, 0, 6).fill({ color });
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
            const enemy = findNearestEnemy(unit, gameState.enemies, detectionRange);

            if (enemy && enemy.hp > 0) {
                const attackRange = unit.type.range * CONFIG.TILE_SIZE;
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
                    unit.patrolTarget = randomPatrolPoint(3);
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
            if (unit.sprite && unit.sprite.parent) {
                unit.sprite.parent.removeChild(unit.sprite);
            }
            gameState.units.splice(i, 1);
            gameState.population.current = Math.max(0, gameState.population.current - 1);
        }
    }
}
