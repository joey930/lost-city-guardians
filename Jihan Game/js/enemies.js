import { CONFIG } from './config.js';
import { showNotification } from './ui.js';

// Module-level texture reference, set via setEnemyTextures()
let _textures = null;

/**
 * Sets the loaded textures for sprite-based enemy rendering.
 */
export function setEnemyTextures(textures) {
    _textures = textures;
}

// Mapping from enemy type keys to texture keys for sprite-based rendering
const ENEMY_TEXTURE_MAP = {
    BANDIT: 'militia',
    BANDIT_ARCHER: 'archer',
    SOLDIER: 'militia',
    ENEMY_CAVALRY: 'cavalry',
    ENEMY_MUSKETEER: 'archer',
    SIEGE: null, // no sprite match, use Graphics fallback
};

const ENEMY_TYPES = {
    BANDIT: { name: '도적', hp: 45, attack: 9, defense: 3, speed: 1.2, range: 1, color: 0xFF4444 },
    BANDIT_ARCHER: { name: '도적 궁수', hp: 30, attack: 14, defense: 2, speed: 0.9, range: 5, color: 0xFF6666 },
    SOLDIER: { name: '적 병사', hp: 90, attack: 15, defense: 7, speed: 1.3, range: 1, color: 0xCC0000 },
    ENEMY_CAVALRY: { name: '적 기마병', hp: 120, attack: 20, defense: 8, speed: 2.8, range: 1, color: 0xAA0000 },
    ENEMY_MUSKETEER: { name: '적 총병', hp: 35, attack: 24, defense: 3, speed: 0.9, range: 7, color: 0x664444 },
    SIEGE: { name: '공성병', hp: 200, attack: 30, defense: 12, speed: 0.4, range: 2, color: 0x880000 },
};

const MAP_CENTER_X = Math.floor(CONFIG.MAP_WIDTH / 2) * CONFIG.TILE_SIZE;
const MAP_CENTER_Y = Math.floor(CONFIG.MAP_HEIGHT / 2) * CONFIG.TILE_SIZE;
const MAP_PIXEL_W = CONFIG.MAP_WIDTH * CONFIG.TILE_SIZE;
const MAP_PIXEL_H = CONFIG.MAP_HEIGHT * CONFIG.TILE_SIZE;

function dist(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
}

function createEnemySprite(enemyType, enemyTypeKey) {
    // Try sprite-based rendering if textures are loaded
    const texKey = enemyTypeKey ? ENEMY_TEXTURE_MAP[enemyTypeKey] : null;
    if (_textures && texKey && _textures[texKey]) {
        const sprite = new PIXI.Sprite(_textures[texKey]);
        sprite.width = 24;
        sprite.height = 24;
        sprite.anchor.set(0.5);
        sprite.tint = 0xFF4444; // red tint to distinguish from player units
        return sprite;
    }

    // Fallback to Graphics-based rendering
    const g = new PIXI.Graphics();

    if (enemyType === ENEMY_TYPES.BANDIT) {
        // Dark hooded figure with desaturated/dirty colors
        // Shadow
        g.roundRect(-4, -2, 8, 10, 2).fill({ color: 0x000000, alpha: 0.3 });
        // Dirty dark body
        g.roundRect(-3, -1, 6, 8, 2).fill(0x4A4A3A);
        g.rect(-2, 2, 4, 2).fill(0x3A3A2A); // belt
        // Lighter face circle
        g.circle(0, -4, 3.5).fill(0xC8A878);
        // Hood (dark triangle over head)
        g.moveTo(0, -9).lineTo(-5, -2).lineTo(5, -2).closePath().fill(0x333328);
        // Dagger
        g.moveTo(4, -1).lineTo(8, 3).stroke({ width: 2, color: 0x999999 });
        g.moveTo(8, 3).lineTo(9, 2).stroke({ width: 1, color: 0xBBBBBB }); // tip
        // Legs
        g.moveTo(-1, 7).lineTo(-2, 10).stroke({ width: 1.5, color: 0x3A3A2A });
        g.moveTo(1, 7).lineTo(2, 10).stroke({ width: 1.5, color: 0x3A3A2A });
    } else if (enemyType === ENEMY_TYPES.BANDIT_ARCHER) {
        // Shadow
        g.roundRect(-4, -2, 8, 10, 2).fill({ color: 0x000000, alpha: 0.3 });
        // Dark red-brown body
        g.roundRect(-3, -1, 6, 8, 2).fill(0x5A3333);
        // Face
        g.circle(0, -4, 3.5).fill(0xC8A878);
        // Dark hood
        g.moveTo(0, -9).lineTo(-5, -2).lineTo(5, -2).closePath().fill(0x442222);
        // Bow (larger)
        g.arc(5, 0, 6, -Math.PI / 2, Math.PI / 2, false)
            .stroke({ width: 2, color: 0x6B3510 });
        g.moveTo(5, -6).lineTo(5, 6).stroke({ width: 0.7, color: 0xBBBBBB });
        // Legs
        g.moveTo(-1, 7).lineTo(-2, 10).stroke({ width: 1.5, color: 0x442222 });
        g.moveTo(1, 7).lineTo(2, 10).stroke({ width: 1.5, color: 0x442222 });
    } else if (enemyType === ENEMY_TYPES.SOLDIER) {
        // Noticeably larger than bandits — armored
        // Shadow
        g.roundRect(-5, -2, 10, 11, 2).fill({ color: 0x000000, alpha: 0.3 });
        // Steel gray armored body
        g.roundRect(-4, -1, 8, 9, 2).fill(0x777777);
        // Red under-tunic visible
        g.rect(-3, 4, 6, 3).fill(0xBB0000);
        // Armor plate highlight
        g.rect(-3, 0, 6, 3).fill(0x8A8A8A);
        g.rect(-2, 1, 4, 1).fill({ color: 0xFFFFFF, alpha: 0.15 });
        // Helmet shape on top
        g.circle(0, -4, 4).fill(0xC8A878); // face
        g.arc(0, -5, 5, Math.PI, 0).fill(0x666666); // helmet
        g.rect(-5, -5, 10, 2).fill(0x777777); // helmet brim
        // Sword
        g.moveTo(5, -2).lineTo(9, 5).stroke({ width: 2, color: 0xCCCCCC });
        g.moveTo(9, 5).lineTo(10, 4).stroke({ width: 1, color: 0xEEEEEE });
        // Legs
        g.moveTo(-2, 8).lineTo(-3, 11).stroke({ width: 1.5, color: 0x880000 });
        g.moveTo(2, 8).lineTo(3, 11).stroke({ width: 1.5, color: 0x880000 });
    } else if (enemyType === ENEMY_TYPES.ENEMY_MUSKETEER) {
        // Enemy musketeer — ranged with musket
        g.roundRect(-5, -3, 10, 12, 2).fill({ color: 0x000000, alpha: 0.3 });
        // Dark military coat
        g.roundRect(-4, -2, 8, 10, 2).fill(0x4A3333);
        // Belt
        g.rect(-3, 3, 6, 2).fill(0x2A1A1A);
        // Face
        g.circle(0, -5, 3.5).fill(0xC8A878);
        // Military hat
        g.rect(-4, -9, 8, 3).fill(0x3A2222);
        g.rect(-5, -7, 10, 1).fill(0x3A2222); // brim
        // Musket (long barrel)
        g.moveTo(4, -2).lineTo(13, -7).stroke({ width: 2.5, color: 0x444444 });
        g.moveTo(13, -7).lineTo(15, -8).stroke({ width: 2, color: 0x666666 });
        // Wooden stock
        g.moveTo(4, -2).lineTo(2, 2).stroke({ width: 3, color: 0x6B4510 });
        // Legs
        g.moveTo(-2, 8).lineTo(-3, 11).stroke({ width: 1.5, color: 0x3A2222 });
        g.moveTo(2, 8).lineTo(3, 11).stroke({ width: 1.5, color: 0x3A2222 });
    } else if (enemyType === ENEMY_TYPES.ENEMY_CAVALRY) {
        // Large mounted figure — intimidating
        // Horse shadow
        g.ellipse(0, 4, 9, 6).fill({ color: 0x000000, alpha: 0.2 });
        // Dark horse body (wider oval)
        g.ellipse(0, 2, 8, 5).fill(0x3A1A08);
        // Horse head
        g.ellipse(9, -1, 3.5, 2.5).fill(0x3A1A08);
        // Horse legs (4)
        g.moveTo(-5, 7).lineTo(-6, 11).stroke({ width: 1.5, color: 0x2A0A00 });
        g.moveTo(-2, 7).lineTo(-2, 11).stroke({ width: 1.5, color: 0x2A0A00 });
        g.moveTo(3, 7).lineTo(3, 11).stroke({ width: 1.5, color: 0x2A0A00 });
        g.moveTo(6, 7).lineTo(7, 11).stroke({ width: 1.5, color: 0x2A0A00 });
        // Rider body (red armor)
        g.roundRect(-2, -5, 4, 7, 1).fill(0xAA0000);
        // Rider head
        g.circle(0, -7, 3).fill(0xC8A878);
        g.arc(0, -8, 3.5, Math.PI, 0).fill(0x555555); // helmet
        // Red flag/pennant
        g.moveTo(4, -6).lineTo(4, -12).stroke({ width: 1.5, color: 0x8B6914 });
        g.moveTo(4, -12).lineTo(10, -10).lineTo(4, -8).closePath().fill(0xFF0000);
    } else if (enemyType === ENEMY_TYPES.SIEGE) {
        // Very large — nearly tile-sized, mechanical and threatening
        // Shadow
        g.rect(-10, -4, 20, 10).fill({ color: 0x000000, alpha: 0.25 });
        // Main wooden frame body
        g.roundRect(-9, -5, 18, 10, 2).fill(0x7A5A14);
        // Darker wooden planks
        g.rect(-8, -3, 16, 2).fill(0x6A4A0A);
        g.rect(-8, 1, 16, 2).fill(0x6A4A0A);
        // Metal reinforced head
        g.roundRect(7, -4, 5, 8, 1).fill(0x555555);
        g.rect(7, -3, 5, 2).fill(0x777777); // highlight
        // Metal spikes
        g.moveTo(12, -3).lineTo(14, -2).stroke({ width: 2, color: 0x666666 });
        g.moveTo(12, 1).lineTo(14, 2).stroke({ width: 2, color: 0x666666 });
        // Wheels (larger)
        g.circle(-6, 6, 3.5).fill(0x444444);
        g.circle(-6, 6, 1.5).fill(0x666666);
        g.circle(4, 6, 3.5).fill(0x444444);
        g.circle(4, 6, 1.5).fill(0x666666);
        // Wooden A-frame on top
        g.moveTo(-7, -5).lineTo(-7, -9).stroke({ width: 2, color: 0x8B6914 });
        g.moveTo(5, -5).lineTo(5, -9).stroke({ width: 2, color: 0x8B6914 });
        g.moveTo(-7, -9).lineTo(5, -9).stroke({ width: 2, color: 0x8B6914 });
        // Hanging chain/rope
        g.moveTo(-1, -9).lineTo(-1, -5).stroke({ width: 1, color: 0x888888 });
    } else {
        // Fallback triangle (larger)
        g.moveTo(8, 0).lineTo(-6, -6).lineTo(-6, 6).closePath().fill({ color: enemyType.color });
        g.moveTo(8, 0).lineTo(-6, -6).lineTo(-6, 6).closePath().stroke({ width: 1, color: 0x000000 });
    }

    return g;
}

function createEnemy(type, x, y, typeKey) {
    const sprite = createEnemySprite(type, typeKey);
    sprite.x = x;
    sprite.y = y;
    return {
        type,
        x, y,
        hp: type.hp,
        maxHp: type.hp,
        attack: type.attack,
        defense: type.defense,
        speed: type.speed,
        range: type.range,
        state: 'advance',
        target: null,
        attackCooldown: 0,
        sprite,
    };
}

/**
 * Returns true if a raid should happen tonight.
 */
export function shouldRaid(gameState) {
    if (gameState.villageStage < 3) return false;

    const daysSinceRaid = gameState.day - (gameState.lastRaidDay || 0);
    if (daysSinceRaid < 3) return false;

    if (daysSinceRaid >= 5) return true;
    if (daysSinceRaid === 4) return Math.random() < 0.8;
    // daysSinceRaid === 3
    return Math.random() < 0.5;
}

/**
 * Pick spawn positions along a random map edge.
 */
function edgeSpawnPositions(count) {
    const edge = Math.floor(Math.random() * 4); // 0=top,1=bottom,2=left,3=right
    const positions = [];
    for (let i = 0; i < count; i++) {
        let x, y;
        const offset = (Math.random() - 0.5) * 0.4; // cluster around center of edge
        if (edge === 0) { // top
            x = MAP_PIXEL_W * (0.3 + offset);
            y = CONFIG.TILE_SIZE;
        } else if (edge === 1) { // bottom
            x = MAP_PIXEL_W * (0.3 + offset);
            y = MAP_PIXEL_H - CONFIG.TILE_SIZE;
        } else if (edge === 2) { // left
            x = CONFIG.TILE_SIZE;
            y = MAP_PIXEL_H * (0.3 + offset);
        } else { // right
            x = MAP_PIXEL_W - CONFIG.TILE_SIZE;
            y = MAP_PIXEL_H * (0.3 + offset);
        }
        // Add small random jitter
        x += (Math.random() - 0.5) * CONFIG.TILE_SIZE * 2;
        y += (Math.random() - 0.5) * CONFIG.TILE_SIZE * 2;
        positions.push({ x, y });
    }
    return positions;
}

function spawnEnemiesOfType(gameState, typeKey, count, positions, startIdx) {
    const type = ENEMY_TYPES[typeKey];
    const container = gameState.unitLayer || gameState.mapContainer;
    for (let i = 0; i < count; i++) {
        const pos = positions[(startIdx + i) % positions.length];
        const enemy = createEnemy(type, pos.x, pos.y, typeKey);
        container.addChild(enemy.sprite);
        gameState.enemies.push(enemy);
    }
    return count;
}

/**
 * Spawn a raid wave based on village stage and day.
 */
export function spawnRaid(gameState) {
    const stage = gameState.villageStage;
    const day = gameState.day;

    let composition = []; // [{type, count}]

    // First raid ever is easier
    const isFirstRaid = !gameState.lastRaidDay || gameState.lastRaidDay === 0;

    if (isFirstRaid) {
        const count = 4 + Math.floor(Math.random() * 3); // 4-6
        composition.push({ type: 'BANDIT', count });
    } else if (stage === 3 && day < 15) {
        const count = 6 + Math.floor(Math.random() * 4); // 6-9
        composition.push({ type: 'BANDIT', count });
        composition.push({ type: 'BANDIT_ARCHER', count: 2 });
    } else if (stage === 3) {
        const bandits = 8 + Math.floor(Math.random() * 5); // 8-12
        composition.push({ type: 'BANDIT', count: bandits });
        composition.push({ type: 'BANDIT_ARCHER', count: 4 });
    } else if (stage === 4) {
        const soldiers = 10 + Math.floor(Math.random() * 6); // 10-15
        composition.push({ type: 'SOLDIER', count: soldiers });
        composition.push({ type: 'ENEMY_MUSKETEER', count: 3 });
        composition.push({ type: 'BANDIT_ARCHER', count: 4 });
        composition.push({ type: 'ENEMY_CAVALRY', count: 4 });
    } else if (stage >= 5) {
        const mixed = 25 + Math.floor(Math.random() * 10); // 25-34
        const soldiers = Math.floor(mixed * 0.25);
        const musketeers = Math.floor(mixed * 0.15);
        const bandits = Math.floor(mixed * 0.1);
        const archers = Math.floor(mixed * 0.1);
        const cavalry = Math.floor(mixed * 0.15);
        const siege = mixed - soldiers - musketeers - bandits - archers - cavalry;
        composition.push({ type: 'SOLDIER', count: soldiers });
        composition.push({ type: 'ENEMY_MUSKETEER', count: musketeers });
        composition.push({ type: 'BANDIT', count: bandits });
        composition.push({ type: 'BANDIT_ARCHER', count: archers });
        composition.push({ type: 'ENEMY_CAVALRY', count: cavalry });
        composition.push({ type: 'SIEGE', count: siege });
    }

    const totalCount = composition.reduce((sum, c) => sum + c.count, 0);
    const positions = edgeSpawnPositions(totalCount);

    let idx = 0;
    for (const entry of composition) {
        idx += spawnEnemiesOfType(gameState, entry.type, entry.count, positions, idx);
    }

    gameState.lastRaidDay = gameState.day;
    gameState.raidWarning = false;

    // Initialize night stats
    gameState._nightStats = { enemiesKilled: 0, buildingsDamaged: 0, unitsLost: 0 };

    showNotification(gameState, '적이 침공합니다!', 5000);
}

/**
 * Update all enemy AI and movement each frame.
 */
export function updateEnemies(gameState, dt) {
    const tileRange2 = 2 * CONFIG.TILE_SIZE;
    const tileRange3 = 3 * CONFIG.TILE_SIZE;

    for (const enemy of gameState.enemies) {
        if (enemy.hp <= 0) continue;

        // Cooldown
        if (enemy.attackCooldown > 0) {
            enemy.attackCooldown -= dt * gameState.gameSpeed;
        }

        // --- State transitions & target scanning ---
        if (enemy.state === 'advance' || enemy.state === 'attack_building' || enemy.state === 'attack_unit') {
            // Priority: attack nearby units first, then buildings
            let nearestUnit = null;
            let nearestUnitDist = Infinity;
            for (const unit of gameState.units) {
                if (unit.hp <= 0) continue;
                const d = dist(enemy.x, enemy.y, unit.x, unit.y);
                if (d < nearestUnitDist && d <= tileRange3) {
                    nearestUnit = unit;
                    nearestUnitDist = d;
                }
            }

            if (nearestUnit) {
                enemy.state = 'attack_unit';
                enemy.target = nearestUnit;
            } else if (enemy.state === 'attack_unit') {
                // Target lost, go back to advance
                enemy.state = 'advance';
                enemy.target = null;
            }

            // If not chasing a unit, look for buildings
            if (enemy.state === 'advance') {
                let nearestBuilding = null;
                let nearestBuildingDist = Infinity;
                for (const building of gameState.buildings) {
                    if (!building.built || building.hp <= 0) continue;
                    const bx = building.tileX * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2;
                    const by = building.tileY * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2;
                    const d = dist(enemy.x, enemy.y, bx, by);
                    if (d < nearestBuildingDist && d <= tileRange2) {
                        nearestBuilding = building;
                        nearestBuildingDist = d;
                    }
                }
                if (nearestBuilding) {
                    enemy.state = 'attack_building';
                    enemy.target = nearestBuilding;
                }
            }
        }

        // --- Execute state behavior ---
        if (enemy.state === 'advance') {
            // Check for wall/gate in the path before moving
            const wallTarget = findWallInPath(enemy, gameState);
            if (wallTarget) {
                enemy.state = 'attack_building';
                enemy.target = wallTarget;
            } else {
                moveEnemyToward(enemy, MAP_CENTER_X, MAP_CENTER_Y, dt, gameState.gameSpeed);
            }
        } else if (enemy.state === 'attack_building') {
            const building = enemy.target;
            if (!building || building.hp <= 0) {
                enemy.state = 'advance';
                enemy.target = null;
                continue;
            }
            // Stand still, attack every 1 second
            if (enemy.attackCooldown <= 0) {
                building.hp -= enemy.attack;
                enemy.attackCooldown = 1;

                if (gameState._nightStats) {
                    gameState._nightStats.buildingsDamaged++;
                }

                if (building.hp <= 0) {
                    destroyBuilding(gameState, building);
                    enemy.state = 'advance';
                    enemy.target = null;
                }
            }
        } else if (enemy.state === 'attack_unit') {
            const target = enemy.target;
            if (!target || target.hp <= 0) {
                enemy.state = 'advance';
                enemy.target = null;
                continue;
            }
            const attackRange = enemy.range * CONFIG.TILE_SIZE;
            const d = dist(enemy.x, enemy.y, target.x, target.y);
            if (d <= attackRange) {
                // In range, attack
                if (enemy.attackCooldown <= 0) {
                    const damage = Math.max(1, enemy.attack - (target.type?.defense || 0));
                    target.hp -= damage;
                    enemy.attackCooldown = 1;

                    if (target.hp <= 0 && gameState._nightStats) {
                        gameState._nightStats.unitsLost++;
                    }
                }
            } else if (d > tileRange3 * 1.5) {
                // Target moved too far away
                enemy.state = 'advance';
                enemy.target = null;
            } else {
                // Chase the unit
                moveEnemyToward(enemy, target.x, target.y, dt, gameState.gameSpeed);
            }
        }

        // Update sprite position and rotation
        enemy.sprite.x = enemy.x;
        enemy.sprite.y = enemy.y;

        // HP bar above damaged enemies
        if (enemy.hp < enemy.maxHp && enemy.hp > 0) {
            const container = gameState.unitLayer || gameState.mapContainer;
            if (!enemy._hpBar) {
                enemy._hpBar = new PIXI.Graphics();
                container.addChild(enemy._hpBar);
            }
            enemy._hpBar.clear();
            const barW = 14;
            const barH = 2;
            const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);
            enemy._hpBar.rect(-barW / 2, 0, barW, barH).fill({ color: 0x333333, alpha: 0.7 });
            enemy._hpBar.rect(-barW / 2, 0, barW * hpRatio, barH).fill(0xFF0000);
            enemy._hpBar.x = enemy.x;
            enemy._hpBar.y = enemy.y - 12;
        } else if (enemy._hpBar) {
            if (enemy._hpBar.parent) enemy._hpBar.parent.removeChild(enemy._hpBar);
            enemy._hpBar.destroy();
            enemy._hpBar = null;
        }
    }

    // Remove dead enemies
    removeDeadEnemies(gameState);
}

/**
 * Check if there is a wall or gate building on the tile the enemy is about to enter.
 * Returns the building if found, null otherwise.
 */
function findWallInPath(enemy, gameState) {
    // Determine direction toward map center
    const dx = MAP_CENTER_X - enemy.x;
    const dy = MAP_CENTER_Y - enemy.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1) return null;

    // Check the tile 1 step ahead
    const stepX = (dx / d) * CONFIG.TILE_SIZE * 0.5;
    const stepY = (dy / d) * CONFIG.TILE_SIZE * 0.5;
    const nextTileX = Math.floor((enemy.x + stepX) / CONFIG.TILE_SIZE);
    const nextTileY = Math.floor((enemy.y + stepY) / CONFIG.TILE_SIZE);

    for (const building of gameState.buildings) {
        if (!building.built || building.hp <= 0) continue;
        if (building.tileX !== nextTileX || building.tileY !== nextTileY) continue;
        if (building.type.id === 'wall' || building.type.id === 'gate') {
            return building;
        }
    }
    return null;
}

/**
 * Destroy a building: remove sprite, remove from array, adjust population if hut.
 */
function destroyBuilding(gameState, building) {
    if (building.sprite && building.sprite.parent) {
        building.sprite.parent.removeChild(building.sprite);
    }
    const idx = gameState.buildings.indexOf(building);
    if (idx !== -1) {
        gameState.buildings.splice(idx, 1);
    }
    // If it was a hut, reduce population max
    if (building.type.populationAdd) {
        gameState.population.max = Math.max(0, gameState.population.max - building.type.populationAdd);
    }
}

function moveEnemyToward(enemy, tx, ty, dt, gameSpeed) {
    const speed = enemy.speed * CONFIG.TILE_SIZE * dt * gameSpeed;
    const d = dist(enemy.x, enemy.y, tx, ty);
    if (d <= speed) {
        enemy.x = tx;
        enemy.y = ty;
        return;
    }
    const dx = tx - enemy.x;
    const dy = ty - enemy.y;
    const ratio = speed / d;
    enemy.x += dx * ratio;
    enemy.y += dy * ratio;

    // Rotate sprite to face movement direction
    enemy.sprite.rotation = Math.atan2(dy, dx);
}

/**
 * Remove dead enemies from the array, clean up sprites, track kills.
 */
export function removeDeadEnemies(gameState) {
    for (let i = gameState.enemies.length - 1; i >= 0; i--) {
        const enemy = gameState.enemies[i];
        if (enemy.hp <= 0) {
            // Red death flash effect
            const container = gameState.unitLayer || gameState.mapContainer;
            const fx = new PIXI.Graphics();
            fx.circle(0, 0, 8).fill({ color: 0xFF0000, alpha: 0.7 });
            fx.x = enemy.x;
            fx.y = enemy.y;
            container.addChild(fx);
            setTimeout(() => {
                if (fx.parent) fx.parent.removeChild(fx);
                fx.destroy();
            }, 200);

            // Remove HP bar if exists
            if (enemy._hpBar && enemy._hpBar.parent) {
                enemy._hpBar.parent.removeChild(enemy._hpBar);
                enemy._hpBar.destroy();
            }

            if (enemy.sprite && enemy.sprite.parent) {
                enemy.sprite.parent.removeChild(enemy.sprite);
            }
            gameState.enemies.splice(i, 1);

            if (gameState._nightStats) {
                gameState._nightStats.enemiesKilled++;
            }
        }
    }
}

/**
 * Check if a raid warning should be shown during daytime.
 */
export function checkRaidWarning(gameState) {
    if (gameState.raidWarning) return; // already warned
    if (gameState.villageStage < 3) return;
    if (!gameState.dayNightState || gameState.dayNightState.phase !== 'day') return;
    if (gameState.dayNightState.timer > 30) return;

    // Check if raid conditions are met (without consuming randomness for the actual raid)
    const daysSinceRaid = gameState.day - (gameState.lastRaidDay || 0);
    if (daysSinceRaid < 4) return;

    gameState.raidWarning = true;
    showNotification(gameState, '정찰병이 발견되었습니다!', 4000);
}

/**
 * Get a dawn summary string for the night's raid results.
 */
export function getDawnSummary(gameState) {
    const stats = gameState._nightStats;
    if (!stats) return null;

    const parts = [];
    if (stats.enemiesKilled > 0) {
        parts.push(`적 처치: ${stats.enemiesKilled}`);
    }
    if (stats.buildingsDamaged > 0) {
        parts.push(`건물 피해: ${stats.buildingsDamaged}회`);
    }
    if (stats.unitsLost > 0) {
        parts.push(`아군 손실: ${stats.unitsLost}`);
    }

    gameState._nightStats = null;

    if (parts.length === 0) return null;
    return '밤 결과: ' + parts.join(', ');
}
