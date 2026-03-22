import { CONFIG, UNIT_TYPES } from './config.js';
import { screenToWorld } from './camera.js';
import { getSelectedBuilding } from './buildings.js';

// Module-level texture reference, set via setUnitTextures()
let _textures = null;

/**
 * Sets the loaded textures for sprite-based unit rendering.
 */
export function setUnitTextures(textures) {
    _textures = textures;
}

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
    // Try sprite-based rendering if textures are loaded
    const texKey = unitTypeKey.toLowerCase();
    if (_textures && _textures[texKey]) {
        const sprite = new PIXI.Sprite(_textures[texKey]);
        sprite.width = 24;
        sprite.height = 24;
        sprite.anchor.set(0.5);
        return sprite;
    }

    // Fallback to Graphics-based rendering
    const g = new PIXI.Graphics();

    if (unitTypeKey === 'MILITIA') {
        g.roundRect(-5, -3, 10, 12, 2).fill({ color: 0x000000, alpha: 0.3 });
        g.roundRect(-4, -2, 8, 10, 2).fill(0x8B1A1A);
        g.rect(-3, 1, 6, 2).fill(0x6A0A0A);
        g.circle(0, -5, 4).fill(0xDEB887);
        g.circle(0, -5, 4).stroke({ width: 1, color: 0xAA8855 });
        g.circle(-5, 2, 4).fill(0x8B4513);
        g.circle(-5, 2, 3).fill(0xA0622D);
        g.circle(-5, 2, 1).fill(0xBB8844);
        g.moveTo(5, -3).lineTo(8, 4).stroke({ width: 2, color: 0xCCCCCC });
        g.moveTo(5, -3).lineTo(8, 4).stroke({ width: 1, color: 0xEEEEEE });
        g.moveTo(-2, 8).lineTo(-3, 11).stroke({ width: 1.5, color: 0x600000 });
        g.moveTo(2, 8).lineTo(3, 11).stroke({ width: 1.5, color: 0x600000 });
    } else if (unitTypeKey === 'ARCHER') {
        g.roundRect(-5, -3, 10, 12, 2).fill({ color: 0x000000, alpha: 0.3 });
        g.roundRect(-4, -2, 8, 10, 2).fill(0x228B22);
        g.rect(-3, 3, 6, 2).fill(0x1A6E1A);
        g.circle(0, -5, 4).fill(0xDEB887);
        g.circle(0, -5, 4).stroke({ width: 1, color: 0xAA8855 });
        g.arc(5, 0, 6, -Math.PI / 2, Math.PI / 2, false)
            .stroke({ width: 2, color: 0x8B6914 });
        g.moveTo(5, -6).lineTo(5, 6).stroke({ width: 0.7, color: 0xCCCCCC });
        g.rect(-6, -3, 2, 8).fill(0x8B4513);
        g.moveTo(-6, -4).lineTo(-5, -7).stroke({ width: 1, color: 0x8B6914 });
        g.moveTo(-5, -4).lineTo(-4, -6).stroke({ width: 1, color: 0x8B6914 });
        g.moveTo(-2, 8).lineTo(-3, 11).stroke({ width: 1.5, color: 0x1A6E1A });
        g.moveTo(2, 8).lineTo(3, 11).stroke({ width: 1.5, color: 0x1A6E1A });
    } else if (unitTypeKey === 'MUSKETEER') {
        g.roundRect(-5, -3, 10, 12, 2).fill({ color: 0x000000, alpha: 0.3 });
        g.roundRect(-4, -2, 8, 10, 2).fill(0x4A5568);
        g.rect(-3, 3, 6, 2).fill(0x2D3748);
        g.rect(3, 2, 2, 3).fill(0x744210);
        g.circle(0, -5, 4).fill(0xDEB887);
        g.circle(0, -5, 4).stroke({ width: 1, color: 0xAA8855 });
        g.rect(-5, -9, 10, 2).fill(0x2D3748);
        g.rect(-3, -11, 6, 3).fill(0x2D3748);
        g.moveTo(4, -2).lineTo(12, -6).stroke({ width: 2.5, color: 0x555555 });
        g.moveTo(12, -6).lineTo(14, -7).stroke({ width: 2, color: 0x888888 });
        g.moveTo(4, -2).lineTo(2, 2).stroke({ width: 3, color: 0x8B6914 });
        g.moveTo(-2, 8).lineTo(-3, 11).stroke({ width: 1.5, color: 0x2D3748 });
        g.moveTo(2, 8).lineTo(3, 11).stroke({ width: 1.5, color: 0x2D3748 });
    } else if (unitTypeKey === 'CAVALRY') {
        g.ellipse(0, 3, 8, 5).fill({ color: 0x000000, alpha: 0.2 });
        g.ellipse(0, 2, 7, 4.5).fill(0x8B5520);
        g.ellipse(8, -1, 3, 2.5).fill(0x8B5520);
        g.moveTo(-5, 6).lineTo(-6, 10).stroke({ width: 1.5, color: 0x6B3410 });
        g.moveTo(-2, 7).lineTo(-2, 10).stroke({ width: 1.5, color: 0x6B3410 });
        g.moveTo(3, 7).lineTo(3, 10).stroke({ width: 1.5, color: 0x6B3410 });
        g.moveTo(5, 6).lineTo(6, 10).stroke({ width: 1.5, color: 0x6B3410 });
        g.roundRect(-2, -5, 4, 7, 1).fill(0xD2691E);
        g.circle(0, -7, 3).fill(0xDEB887);
        g.circle(0, -7, 3).stroke({ width: 1, color: 0xAA8855 });
        g.moveTo(4, -6).lineTo(12, -10).stroke({ width: 2, color: 0x8B6914 });
        g.moveTo(12, -10).lineTo(13, -11).stroke({ width: 1.5, color: 0xCCCCCC });
    } else if (unitTypeKey === 'TANK') {
        g.roundRect(-10, -4, 20, 14, 2).fill({ color: 0x000000, alpha: 0.3 });
        g.roundRect(-9, -3, 18, 12, 2).fill(0x556B2F);
        g.rect(-9, -3, 18, 3).fill(0x3A4A1F);
        g.rect(-9, 6, 18, 3).fill(0x3A4A1F);
        for (let i = -8; i < 9; i += 3) {
            g.rect(i, -3, 1, 3).fill(0x2A3A10);
            g.rect(i, 6, 1, 3).fill(0x2A3A10);
        }
        g.roundRect(-5, -1, 10, 8, 2).fill(0x4A5F25);
        g.rect(-4, 0, 8, 2).fill({ color: 0xFFFFFF, alpha: 0.1 });
        g.moveTo(5, 3).lineTo(14, 1).stroke({ width: 3, color: 0x444444 });
        g.moveTo(14, 1).lineTo(16, 0.5).stroke({ width: 2.5, color: 0x555555 });
        g.circle(0, 3, 2).fill(0x3A4F1A);
        g.circle(0, 3, 2).stroke({ width: 0.5, color: 0x2A3F0A });
        g.moveTo(-3, 3).lineTo(-1, 3).stroke({ width: 1, color: 0xCCCC44 });
        g.moveTo(-2, 2).lineTo(-2, 4).stroke({ width: 1, color: 0xCCCC44 });
    } else {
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
        commandTarget: null,
        attackCooldown: 0,
        sprite,
        producingBuilding: null,
        _waitTimer: 0,
        _selected: false,
        _selectionRing: null,
    };

    gameState.units.push(unit);
    gameState.population.current += 1;

    return unit;
}

// ── Selection helpers ──

function selectUnit(gameState, unit) {
    if (unit._selected) return;
    unit._selected = true;
    if (!gameState.selectedUnits) gameState.selectedUnits = [];
    gameState.selectedUnits.push(unit);

    // Create selection ring
    const ring = new PIXI.Graphics();
    ring.circle(0, 0, 12).stroke({ width: 1.5, color: 0x00FF00, alpha: 0.8 });
    unit.sprite.addChild(ring);
    unit._selectionRing = ring;
}

function deselectUnit(unit) {
    unit._selected = false;
    if (unit._selectionRing) {
        if (unit._selectionRing.parent) unit._selectionRing.parent.removeChild(unit._selectionRing);
        unit._selectionRing.destroy();
        unit._selectionRing = null;
    }
}

function deselectAll(gameState) {
    if (!gameState.selectedUnits) return;
    for (const unit of gameState.selectedUnits) {
        deselectUnit(unit);
    }
    gameState.selectedUnits = [];
}

// ── Move indicator ──

function showMoveIndicator(gameState, wx, wy) {
    const container = gameState.unitLayer || gameState.mapContainer;
    const indicator = new PIXI.Graphics();
    indicator.circle(0, 0, 8).stroke({ width: 1.5, color: 0x00FF00, alpha: 0.8 });
    indicator.x = wx;
    indicator.y = wy;
    container.addChild(indicator);

    // Fade and remove after 0.5s
    let elapsed = 0;
    const fade = () => {
        elapsed += 16;
        indicator.alpha = Math.max(0, 1 - elapsed / 500);
        if (elapsed >= 500) {
            if (indicator.parent) indicator.parent.removeChild(indicator);
            indicator.destroy();
        } else {
            requestAnimationFrame(fade);
        }
    };
    requestAnimationFrame(fade);
}

// ── Unit command handler (called each frame) ──

export function handleUnitCommands(gameState, app) {
    const input = gameState.input;
    const camera = gameState.camera;

    if (!gameState.selectedUnits) gameState.selectedUnits = [];

    // Skip if in building placement mode
    if (getSelectedBuilding()) return;

    // Left click: select unit
    if (input.mouse.justClicked) {
        const worldPos = screenToWorld(camera, input.mouse.x, input.mouse.y, window.innerWidth, window.innerHeight);

        // Check if clicked on a unit
        let clickedUnit = null;
        for (const unit of gameState.units) {
            if (unit.hp <= 0) continue;
            if (dist(worldPos.x, worldPos.y, unit.x, unit.y) < 16) {
                clickedUnit = unit;
                break;
            }
        }

        if (clickedUnit) {
            if (!input.keys['shift']) {
                deselectAll(gameState);
            }
            selectUnit(gameState, clickedUnit);
            input.mouse.justClicked = false; // consume click
        } else {
            deselectAll(gameState);
        }
    }

    // Right click: command selected units
    if (input.mouse.justRightClicked && gameState.selectedUnits.length > 0) {
        const worldPos = screenToWorld(camera, input.mouse.x, input.mouse.y, window.innerWidth, window.innerHeight);

        // Check if right-clicked on enemy
        let targetEnemy = null;
        for (const enemy of gameState.enemies) {
            if (enemy.hp > 0 && dist(worldPos.x, worldPos.y, enemy.x, enemy.y) < 20) {
                targetEnemy = enemy;
                break;
            }
        }

        if (targetEnemy) {
            for (const unit of gameState.selectedUnits) {
                unit.state = 'command_attack';
                unit.target = targetEnemy;
                unit.commandTarget = null;
            }
        } else {
            const count = gameState.selectedUnits.length;
            for (let i = 0; i < count; i++) {
                const unit = gameState.selectedUnits[i];
                const angle = (i / count) * Math.PI * 2;
                const spread = Math.min(count * 4, 30);
                unit.state = 'command_move';
                unit.commandTarget = {
                    x: worldPos.x + Math.cos(angle) * spread,
                    y: worldPos.y + Math.sin(angle) * spread,
                };
                unit.target = null;
            }
        }

        showMoveIndicator(gameState, worldPos.x, worldPos.y);
        input.mouse.justRightClicked = false;
    }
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
 */
function findUnoccupiedTower(gameState, unit) {
    let bestBuilding = null;
    let bestDist = Infinity;

    for (const building of gameState.buildings) {
        if (!building.built || building.hp <= 0) continue;
        if (building.type.id !== 'watchtower' && building.type.id !== 'defense_tower') continue;

        const tx = building.tileX * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2;
        const ty = building.tileY * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2;

        const occupied = gameState.units.some(u =>
            u !== unit && u.typeKey === 'ARCHER' && u.hp > 0 &&
            Math.floor(u.x / CONFIG.TILE_SIZE) === building.tileX &&
            Math.floor(u.y / CONFIG.TILE_SIZE) === building.tileY
        );
        if (occupied) continue;

        const d = dist(unit.x, unit.y, tx, ty);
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
 * Push unit off buildings (except towers) after movement.
 */
function avoidBuildings(unit, gameState) {
    const tileX = Math.floor(unit.x / CONFIG.TILE_SIZE);
    const tileY = Math.floor(unit.y / CONFIG.TILE_SIZE);

    const onBuilding = gameState.buildings.some(b =>
        b.tileX === tileX && b.tileY === tileY && b.built &&
        b.type.id !== 'watchtower' && b.type.id !== 'defense_tower'
    );

    if (onBuilding) {
        const dirs = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }];
        for (const d of dirs) {
            const nx = tileX + d.dx;
            const ny = tileY + d.dy;
            const blocked = gameState.buildings.some(b => b.tileX === nx && b.tileY === ny && b.built);
            if (!blocked) {
                unit.x = nx * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2;
                unit.y = ny * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2;
                break;
            }
        }
    }
}

/**
 * Handles auto-production from military buildings.
 */
function updateAutoProduction(gameState, dt) {
    for (const building of gameState.buildings) {
        if (!building.built) continue;
        if (!building.type.produces) continue;

        const unitTypeKey = building.type.produces.toUpperCase();
        const unitType = UNIT_TYPES[unitTypeKey];
        if (!unitType) continue;

        if (gameState.population.current >= gameState.population.max) continue;

        if (building._unitProdTimer == null) {
            building._unitProdTimer = 0;
            building._unitProdProgress = 0;
        }

        building._unitProdTimer += dt * gameState.gameSpeed;
        building._unitProdProgress = building._unitProdTimer / unitType.prodTime;

        if (building._unitProdTimer >= unitType.prodTime) {
            building._unitProdTimer = 0;
            building._unitProdProgress = 0;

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

    const hasEnemies = gameState.enemies.length > 0;
    const baseDetectionRange = 10 * CONFIG.TILE_SIZE;

    for (const unit of gameState.units) {
        if (unit.hp <= 0) continue;

        // Decrease attack cooldown
        if (unit.attackCooldown > 0) {
            unit.attackCooldown -= dt * gameState.gameSpeed;
        }

        // ── PLAYER COMMANDS — highest priority ──
        if (unit.state === 'command_move') {
            const arrived = moveToward(unit, unit.commandTarget.x, unit.commandTarget.y, dt, gameState.gameSpeed);
            if (arrived) {
                unit.state = 'idle';
                unit.commandTarget = null;
            }
            avoidBuildings(unit, gameState);
            unit.sprite.x = unit.x;
            unit.sprite.y = unit.y;
            continue; // skip auto-AI
        }

        if (unit.state === 'command_attack') {
            if (!unit.target || unit.target.hp <= 0) {
                unit.state = 'idle';
                unit.target = null;
                // Don't continue — let normal AI take over this frame
            } else {
                const attackRange = unit.type.range * CONFIG.TILE_SIZE;
                const d = dist(unit.x, unit.y, unit.target.x, unit.target.y);
                if (d <= attackRange) {
                    if (unit.attackCooldown <= 0) {
                        unitAttack(unit, unit.target);
                        unit.attackCooldown = 1;
                        flashUnit(unit);
                        if (unit.target.hp <= 0) {
                            flashUnitGold(unit);
                            removeEnemy(gameState, unit.target);
                            unit.target = null;
                            unit.state = 'idle';
                        }
                    }
                } else {
                    moveToward(unit, unit.target.x, unit.target.y, dt, gameState.gameSpeed);
                }
                avoidBuildings(unit, gameState);
                unit.sprite.x = unit.x;
                unit.sprite.y = unit.y;
                continue;
            }
        }

        // ── COMBAT — always react to enemies, day or night ──
        let effectiveDetection = baseDetectionRange;
        let effectiveRange = unit.type.range;

        // Archer/Musketeer tower bonus
        if (unit.typeKey === 'ARCHER' || unit.typeKey === 'MUSKETEER') {
            const unitTileX = Math.floor(unit.x / CONFIG.TILE_SIZE);
            const unitTileY = Math.floor(unit.y / CONFIG.TILE_SIZE);
            const onTower = gameState.buildings.some(b =>
                b.built && b.hp > 0 &&
                b.tileX === unitTileX && b.tileY === unitTileY &&
                (b.type.id === 'watchtower' || b.type.id === 'defense_tower')
            );
            if (onTower) {
                effectiveRange += 2;
                effectiveDetection += 3 * CONFIG.TILE_SIZE;
            }
        }

        if (hasEnemies && (unit.state === 'idle' || unit.state === 'patrol' || unit.state === 'return')) {
            effectiveDetection = CONFIG.MAP_WIDTH * CONFIG.TILE_SIZE;
        }

        const enemy = findNearestEnemy(unit, gameState.enemies, effectiveDetection);

        if (enemy && enemy.hp > 0) {
            const attackRange = effectiveRange * CONFIG.TILE_SIZE;
            const d = dist(unit.x, unit.y, enemy.x, enemy.y);

            if (d <= attackRange) {
                unit.state = 'attack';
                unit.target = enemy;
                if (unit.attackCooldown <= 0) {
                    unitAttack(unit, enemy);
                    unit.attackCooldown = 1;

                    flashUnit(unit);

                    if (enemy.hp <= 0) {
                        flashUnitGold(unit);
                        removeEnemy(gameState, enemy);
                        unit.target = null;
                        unit.state = 'idle';
                    }
                }
            } else {
                unit.state = 'chase';
                unit.target = enemy;
                moveToward(unit, enemy.x, enemy.y, dt, gameState.gameSpeed);
            }
        } else {
            // ── NO ENEMIES — peaceful patrol behavior ──
            unit.target = null;
            if (unit.state === 'chase' || unit.state === 'attack') {
                unit.state = 'return';
                unit.patrolTarget = {
                    x: MAP_CENTER_X + (Math.random() - 0.5) * 4 * CONFIG.TILE_SIZE,
                    y: MAP_CENTER_Y + (Math.random() - 0.5) * 4 * CONFIG.TILE_SIZE,
                };
            }

            if (unit.state === 'return') {
                const arrived = moveToward(unit, unit.patrolTarget.x, unit.patrolTarget.y, dt, gameState.gameSpeed);
                if (arrived) {
                    unit.state = 'idle';
                    unit._waitTimer = 1 + Math.random() * 2;
                }
            } else if (unit.state === 'idle') {
                if (unit._waitTimer > 0) {
                    unit._waitTimer -= dt * gameState.gameSpeed;
                } else {
                    const towerTarget = (unit.typeKey === 'ARCHER' || unit.typeKey === 'MUSKETEER')
                        ? findUnoccupiedTower(gameState, unit)
                        : null;
                    if (towerTarget) {
                        unit.patrolTarget = towerTarget;
                    } else {
                        unit.patrolTarget = randomPatrolPoint(5);
                    }
                    unit.state = 'patrol';
                }
            } else if (unit.state === 'patrol') {
                const arrived = moveToward(unit, unit.patrolTarget.x, unit.patrolTarget.y, dt, gameState.gameSpeed);
                if (arrived) {
                    unit._waitTimer = 1 + Math.random() * 2;
                    unit.state = 'idle';
                }
            }
        }

        // Building collision avoidance
        avoidBuildings(unit, gameState);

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

    // Sort unit layer by Y for proper depth
    if (gameState.unitLayer) {
        gameState.unitLayer.sortableChildren = true;
        for (const unit of gameState.units) {
            if (unit.sprite) unit.sprite.zIndex = unit.y;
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
            // Remove from selection if selected
            if (unit._selected && gameState.selectedUnits) {
                const selIdx = gameState.selectedUnits.indexOf(unit);
                if (selIdx !== -1) gameState.selectedUnits.splice(selIdx, 1);
            }
            // Clean up selection ring
            if (unit._selectionRing) {
                if (unit._selectionRing.parent) unit._selectionRing.parent.removeChild(unit._selectionRing);
                unit._selectionRing.destroy();
            }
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
