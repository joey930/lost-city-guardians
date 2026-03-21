import { CONFIG, TILE_TYPES, BUILDING_TYPES } from './config.js';
import { canAfford, spendResources, addResource } from './resources.js';
import { getTile, revealTiles } from './map.js';
import { screenToTile } from './camera.js';

// Building placeholder colors
const BUILDING_COLORS = {
    hut: 0x8B4513,
    lumber_camp: 0x654321,
    gathering_post: 0x6B8E23,
    farm: 0xDAA520,
    quarry: 0x696969,
    storage: 0xCD853F,
    hunter_hut: 0x556B2F,
    blacksmith: 0x2F4F4F,
    mine: 0x4A4A4A,
    archery_range: 0x8B0000,
    wall: 0xA0A0A0,
    watchtower: 0x708090,
    barracks: 0x800000,
    market: 0xFFD700,
    defense_tower: 0x505050,
    gate: 0xB8860B,
    stable: 0xD2691E,
    citadel: 0x1C1C1C,
    catapult: 0x8B6914,
};

/**
 * Draws a detailed building sprite using PIXI.Graphics.
 * buildingId: the building type id string
 * tileSize: CONFIG.TILE_SIZE
 * alpha: overall alpha (0.7 for under construction, 1.0 for built)
 */
export function drawBuildingSprite(buildingId, tileSize, alpha) {
    const g = new PIXI.Graphics();
    const S = tileSize;
    const m = 2; // margin
    const s = S - 4; // inner size

    g.alpha = alpha;

    if (buildingId === 'hut') {
        // Brown wooden walls
        g.rect(m, m + 8, s, s - 8).fill(0x8B4513);
        // Darker brown roof triangle
        g.moveTo(S / 2, m).lineTo(m, m + 10).lineTo(S - m, m + 10).closePath().fill(0x5C2E0E);
        // Yellow door/window
        g.rect(S / 2 - 3, S - 10, 6, 6).fill(0xFFD700);
    } else if (buildingId === 'lumber_camp') {
        // Open shed (3 walls)
        g.rect(m, m + 6, s, s - 6).fill(0x654321);
        // Open front (overwrite front wall with darker interior)
        g.rect(m + 4, S - 10, s - 8, 6).fill(0x3a2510);
        // Log stack on side (small brown circles)
        g.circle(S - 8, S - 8, 3).fill(0x8B6914);
        g.circle(S - 8, S - 14, 3).fill(0x7A5C12);
        g.circle(S - 14, S - 8, 3).fill(0x8B6914);
        // Axe symbol (two crossed lines)
        g.moveTo(m + 4, m + 8).lineTo(m + 10, m + 16).stroke({ width: 1.5, color: 0xAAAAAA });
        g.moveTo(m + 10, m + 8).lineTo(m + 4, m + 16).stroke({ width: 1.5, color: 0xAAAAAA });
    } else if (buildingId === 'gathering_post') {
        // Green lean-to tent
        g.moveTo(S / 2, m + 2).lineTo(m, S - m - 4).lineTo(S - m, S - m - 4).closePath().fill(0x6B8E23);
        // Tent pole
        g.moveTo(S / 2, m + 2).lineTo(S / 2, S - m - 4).stroke({ width: 1, color: 0x5C3A1E });
        // Basket arc
        g.arc(S / 2, S - m, 5, Math.PI, 0).fill(0xD2B48C);
    } else if (buildingId === 'farm') {
        // Tan base
        g.rect(m, m, s, s).fill(0xDAA520);
        // Crop rows (3x3 grid of green dots)
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
                const cx = m + 6 + col * 8;
                const cy = m + 6 + row * 8;
                g.circle(cx, cy, 2).fill(0x228B22);
            }
        }
        // Fence edges
        g.rect(m, m, s, 1).fill(0x8B6914);
        g.rect(m, S - m - 1, s, 1).fill(0x8B6914);
        g.rect(m, m, 1, s).fill(0x8B6914);
        g.rect(S - m - 1, m, 1, s).fill(0x8B6914);
    } else if (buildingId === 'quarry') {
        // Gray rocky terrain
        g.rect(m, m, s, s).fill(0x696969);
        // Rock pile
        g.circle(S / 2 + 4, S - 10, 4).fill(0x888888);
        g.circle(S / 2 - 3, S - 8, 3).fill(0x777777);
        g.circle(S / 2, S - 14, 3).fill(0x999999);
        // Pick-axe
        g.moveTo(m + 4, m + 6).lineTo(m + 14, m + 16).stroke({ width: 1.5, color: 0x8B6914 });
        g.moveTo(m + 10, m + 8).lineTo(m + 16, m + 8).stroke({ width: 2, color: 0xAAAAAA });
    } else if (buildingId === 'storage') {
        // Larger brown building
        g.rect(m, m + 4, s, s - 4).fill(0xCD853F);
        // Roof
        g.rect(m, m, s, 6).fill(0x8B5A2B);
        // Barrel shape (circles)
        g.circle(S / 2 - 5, S / 2 + 4, 4).fill(0x8B6914);
        g.circle(S / 2 + 5, S / 2 + 4, 4).fill(0x8B6914);
        // Barrel bands
        g.moveTo(S / 2 - 9, S / 2 + 4).lineTo(S / 2 - 1, S / 2 + 4).stroke({ width: 0.5, color: 0x555555 });
        g.moveTo(S / 2 + 1, S / 2 + 4).lineTo(S / 2 + 9, S / 2 + 4).stroke({ width: 0.5, color: 0x555555 });
    } else if (buildingId === 'hunter_hut') {
        // Small green-toned wooden hut
        g.rect(m, m + 8, s, s - 8).fill(0x556B2F);
        // Roof
        g.moveTo(S / 2, m).lineTo(m, m + 10).lineTo(S - m, m + 10).closePath().fill(0x3B4A1F);
        // Animal hide hanging (arc)
        g.arc(S - 8, S / 2 + 4, 4, -Math.PI / 2, Math.PI / 2).fill(0xD2B48C);
    } else if (buildingId === 'blacksmith') {
        // Dark gray building
        g.rect(m, m + 4, s, s - 4).fill(0x2F4F4F);
        g.rect(m, m, s, 6).fill(0x1C3333);
        // Orange forge glow
        g.circle(S / 2, S / 2 + 2, 4).fill({ color: 0xFF6600, alpha: 0.8 });
        g.circle(S / 2, S / 2 + 2, 6).fill({ color: 0xFF4400, alpha: 0.3 });
        // Anvil (small trapezoid)
        g.moveTo(S / 2 - 5, S - 8).lineTo(S / 2 + 5, S - 8)
            .lineTo(S / 2 + 3, S - 12).lineTo(S / 2 - 3, S - 12)
            .closePath().fill(0x444444);
    } else if (buildingId === 'mine') {
        // Dark entrance arch
        g.rect(m, m, s, s).fill(0x696969);
        g.arc(S / 2, m + 14, 8, Math.PI, 0).fill(0x222222);
        g.rect(S / 2 - 8, m + 14, 16, 12).fill(0x222222);
        // Wooden support beams
        g.moveTo(m + 4, m + 6).lineTo(m + 4, S - m).stroke({ width: 2, color: 0x8B6914 });
        g.moveTo(S - m - 4, m + 6).lineTo(S - m - 4, S - m).stroke({ width: 2, color: 0x8B6914 });
        g.moveTo(m + 3, m + 6).lineTo(S - m - 3, m + 6).stroke({ width: 2, color: 0x8B6914 });
        // Ore cart
        g.rect(S - 12, S - 8, 8, 4).fill(0x8B6914);
        g.circle(S - 10, S - 3, 2).fill(0x555555);
        g.circle(S - 6, S - 3, 2).fill(0x555555);
    } else if (buildingId === 'archery_range') {
        // Ground
        g.rect(m, m, s, s).fill(0x6B8E23);
        // Target (concentric circles)
        g.circle(S / 2, S / 2, 8).fill(0xFFFFFF);
        g.circle(S / 2, S / 2, 6).fill(0xCC0000);
        g.circle(S / 2, S / 2, 3).fill(0xFFFFFF);
        g.circle(S / 2, S / 2, 1).fill(0xCC0000);
        // Posts with strings
        g.moveTo(m + 4, m + 4).lineTo(m + 4, S - m - 4).stroke({ width: 1, color: 0x8B6914 });
        g.moveTo(m + 4, S / 2).lineTo(S / 2 - 9, S / 2).stroke({ width: 0.5, color: 0xCCCCCC });
    } else if (buildingId === 'wall') {
        // Stone brick wall - base
        g.rect(m, m, s, s).fill(0xA0A0A0);
        // Horizontal brick lines
        for (let row = 0; row < s; row += 4) {
            const brickColor = row % 8 === 0 ? 0x909090 : 0xB0B0B0;
            g.rect(m, m + row, s, 4).fill(brickColor);
            // Vertical mortar lines offset by row
            const offset = row % 8 === 0 ? 0 : s / 2;
            g.moveTo(m + offset, m + row).lineTo(m + offset, m + row + 4)
                .stroke({ width: 0.5, color: 0x808080 });
        }
    } else if (buildingId === 'watchtower') {
        // Narrow tower base
        g.rect(S / 2 - 6, m + 6, 12, s - 6).fill(0x708090);
        // Platform at top (wider)
        g.rect(m + 2, m, s - 4, 8).fill(0x607080);
        // Flag at top
        g.moveTo(S - m - 4, m).lineTo(S - m - 4, m - 2).stroke({ width: 1, color: 0x8B6914 });
        g.moveTo(S - m - 4, m).lineTo(S - m + 2, m + 3).lineTo(S - m - 4, m + 5).closePath().fill(0xCC0000);
    } else if (buildingId === 'barracks') {
        // Red-brown military building
        g.rect(m, m + 4, s, s - 4).fill(0x800000);
        g.rect(m, m, s, 6).fill(0x600000);
        // Shield symbol
        g.moveTo(S / 2, m + 10).lineTo(S / 2 - 5, m + 14).lineTo(S / 2, m + 20)
            .lineTo(S / 2 + 5, m + 14).closePath().fill(0xFFD700);
        // Two small windows
        g.rect(m + 4, S / 2 + 2, 4, 4).fill(0x333333);
        g.rect(S - m - 8, S / 2 + 2, 4, 4).fill(0x333333);
    } else if (buildingId === 'market') {
        // Counter base
        g.rect(m, S / 2, s, S / 2 - m).fill(0xCD853F);
        // Striped awning (yellow/red arcs)
        const awningW = s / 4;
        for (let i = 0; i < 4; i++) {
            const aColor = i % 2 === 0 ? 0xFFD700 : 0xCC3333;
            g.rect(m + i * awningW, m, awningW, S / 2 - m).fill(aColor);
        }
        // Front counter
        g.rect(m, S / 2 - 2, s, 3).fill(0x8B6914);
    } else if (buildingId === 'defense_tower') {
        // Thick dark tower
        g.rect(m, m + 4, s, s - 4).fill(0x505050);
        // Crenellations at top (zigzag)
        for (let i = 0; i < s; i += 6) {
            g.rect(m + i, m, 3, 6).fill(0x404040);
        }
        // Dark window
        g.rect(S / 2 - 2, S / 2, 4, 5).fill(0x222222);
    } else if (buildingId === 'gate') {
        // Stone base
        g.rect(m, m, s, s).fill(0xA0A0A0);
        // Arch shape
        g.arc(S / 2, m + 14, 8, Math.PI, 0).fill(0x888888);
        // Wooden door
        g.rect(S / 2 - 6, m + 14, 12, s - 14).fill(0x8B6914);
        // Metal studs
        g.circle(S / 2 - 3, S / 2 + 2, 1.5).fill(0x555555);
        g.circle(S / 2 + 3, S / 2 + 2, 1.5).fill(0x555555);
        g.circle(S / 2 - 3, S / 2 + 8, 1.5).fill(0x555555);
        g.circle(S / 2 + 3, S / 2 + 8, 1.5).fill(0x555555);
    } else if (buildingId === 'stable') {
        // Wide building
        g.rect(m, m + 6, s, s - 6).fill(0xD2691E);
        g.rect(m, m, s, 8).fill(0xA0522D);
        // Large door
        g.rect(S / 2 - 6, S / 2, 12, S / 2 - m).fill(0x5C3A1E);
        // Hay bale (yellow circle)
        g.circle(m + 6, S - 8, 4).fill(0xDAA520);
    } else if (buildingId === 'citadel') {
        // Large imposing structure
        g.rect(m, m + 4, s, s - 4).fill(0x1C1C1C);
        // Corner towers
        g.rect(m, m, 6, 8).fill(0x333333);
        g.rect(S - m - 6, m, 6, 8).fill(0x333333);
        g.rect(m, S - m - 6, 6, 6).fill(0x333333);
        g.rect(S - m - 6, S - m - 6, 6, 6).fill(0x333333);
        // Flag at top center
        g.moveTo(S / 2, m).lineTo(S / 2, m - 3).stroke({ width: 1, color: 0x8B6914 });
        g.moveTo(S / 2, m - 3).lineTo(S / 2 + 5, m).lineTo(S / 2, m + 3).closePath().fill(0xFFD700);
        // Thick walls visual
        g.rect(m + 6, m + 4, s - 12, 2).fill(0x444444);
    } else if (buildingId === 'catapult') {
        // Ground
        g.rect(m, m, s, s).fill(0x4a8c2a);
        // Wooden V-frame
        g.moveTo(S / 2, S - m - 4).lineTo(S / 2 - 8, S - m).stroke({ width: 2, color: 0x8B6914 });
        g.moveTo(S / 2, S - m - 4).lineTo(S / 2 + 8, S - m).stroke({ width: 2, color: 0x8B6914 });
        // Throwing arm (diagonal)
        g.moveTo(S / 2, S - m - 4).lineTo(S / 2 - 6, m + 4).stroke({ width: 2, color: 0x8B6914 });
        // Boulder
        g.circle(S / 2 - 6, m + 4, 4).fill(0x888888);
        // Base cross-bar
        g.moveTo(S / 2 - 10, S - m).lineTo(S / 2 + 10, S - m).stroke({ width: 2, color: 0x8B6914 });
    } else {
        // Fallback colored rectangle
        const color = BUILDING_COLORS[buildingId] || 0xFFFFFF;
        g.rect(m, m, s, s).fill(color);
    }

    return g;
}

// Module state
let selectedBuildingType = null;
let ghostGraphics = null;

/**
 * Returns array of BUILDING_TYPES entries available at the given village stage.
 */
export function getAvailableBuildings(villageStage) {
    return Object.entries(BUILDING_TYPES)
        .filter(([key, bt]) => bt.stage <= villageStage)
        .map(([key, bt]) => ({ key, ...bt }));
}

/**
 * Sets the selected building type for placement. Pass null to deselect.
 */
export function selectBuilding(typeKey) {
    selectedBuildingType = typeKey;
}

/**
 * Returns the currently selected building type key, or null.
 */
export function getSelectedBuilding() {
    return selectedBuildingType;
}

/**
 * Returns true if a building can be placed at the given tile coordinates.
 */
export function canPlaceBuilding(mapData, buildings, tileX, tileY) {
    const tile = getTile(mapData, tileX, tileY);
    if (!tile) return false;
    if (tile.type !== TILE_TYPES.GRASS) return false;
    if (!tile.revealed) return false;
    // Check no existing building on that tile
    const occupied = buildings.some(b => b.tileX === tileX && b.tileY === tileY);
    if (occupied) return false;
    return true;
}

/**
 * Places a building at the given tile position.
 * Returns the building object or null if placement failed.
 */
export function placeBuilding(gameState, tileX, tileY, typeKey, mapContainer) {
    const buildingType = BUILDING_TYPES[typeKey];
    if (!buildingType) return null;

    // Check affordability and spend resources
    if (!canAfford(gameState.resources, buildingType.cost)) return null;
    if (!spendResources(gameState.resources, buildingType.cost)) return null;

    // Create detailed building sprite
    const sprite = drawBuildingSprite(buildingType.id, CONFIG.TILE_SIZE, 0.7);
    sprite.x = tileX * CONFIG.TILE_SIZE;
    sprite.y = tileY * CONFIG.TILE_SIZE;
    mapContainer.addChild(sprite);

    // Create building instance
    const building = {
        type: buildingType,
        typeKey,
        tileX,
        tileY,
        built: false,
        buildProgress: 0,
        buildTime: buildingType.buildTime,
        level: 1,
        hp: buildingType.defense ? buildingType.defense.hp : 100,
        maxHp: buildingType.defense ? buildingType.defense.hp : 100,
        sprite,
    };

    gameState.buildings.push(building);

    // Puff particle effect when placing a building
    spawnPlacePuff(mapContainer, tileX * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2, tileY * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2);

    // Reveal fog around the building
    revealTiles(gameState.mapData, tileX, tileY, 5, mapContainer);

    // Increase population cap if applicable
    if (buildingType.populationAdd) {
        gameState.population.max += buildingType.populationAdd;
    }

    // Update wall connections when placing a wall
    if (buildingType.id === 'wall' && building.built) {
        updateWallConnections(gameState, tileX, tileY);
    }

    return building;
}

/**
 * Places a building without cost (for the starting hut).
 */
export function placeStartingBuilding(gameState, tileX, tileY, typeKey, mapContainer) {
    const buildingType = BUILDING_TYPES[typeKey];
    if (!buildingType) return null;

    const sprite = drawBuildingSprite(buildingType.id, CONFIG.TILE_SIZE, 1.0);
    sprite.x = tileX * CONFIG.TILE_SIZE;
    sprite.y = tileY * CONFIG.TILE_SIZE;
    mapContainer.addChild(sprite);

    const building = {
        type: buildingType,
        typeKey,
        tileX,
        tileY,
        built: true,
        buildProgress: buildingType.buildTime,
        buildTime: buildingType.buildTime,
        level: 1,
        hp: buildingType.defense ? buildingType.defense.hp : 100,
        maxHp: buildingType.defense ? buildingType.defense.hp : 100,
        sprite,
    };

    gameState.buildings.push(building);

    // Reveal fog around the building
    revealTiles(gameState.mapData, tileX, tileY, 5, mapContainer);

    if (buildingType.populationAdd) {
        gameState.population.max += buildingType.populationAdd;
    }

    return building;
}

/**
 * Distance helper.
 */
function dist(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Updates build progress on all buildings.
 */
export function updateBuildings(gameState, dt) {
    for (const building of gameState.buildings) {
        if (!building.built) {
            building.buildProgress += dt;
            if (building.buildProgress >= building.buildTime) {
                building.buildProgress = building.buildTime;
                building.built = true;
                // Redraw sprite at full alpha
                const parent = building.sprite.parent;
                const sx = building.sprite.x;
                const sy = building.sprite.y;
                parent.removeChild(building.sprite);
                building.sprite.destroy();
                building.sprite = drawBuildingSprite(building.type.id, CONFIG.TILE_SIZE, 1.0);
                building.sprite.x = sx;
                building.sprite.y = sy;
                parent.addChild(building.sprite);

                // Flash white briefly when construction finishes
                building.sprite.tint = 0xFFFFFF;
                setTimeout(() => {
                    if (building.sprite) building.sprite.tint = 0xFFFFFF; // already white by default
                }, 50);
                // Make it flash bright by temporarily boosting alpha
                const origAlpha = building.sprite.alpha;
                building.sprite.alpha = 1.5;
                setTimeout(() => {
                    if (building.sprite) building.sprite.alpha = origAlpha;
                }, 200);

                // Apply storage cap increase when building completes
                if (building.type.capsIncrease && !building._capsApplied) {
                    building._capsApplied = true;
                    for (const key of Object.keys(gameState.resources.caps)) {
                        gameState.resources.caps[key] += building.type.capsIncrease;
                    }
                }

                // Update wall connections when a wall finishes building
                if (building.type.id === 'wall') {
                    updateWallConnections(gameState, building.tileX, building.tileY);
                }
            }
        }

        // Resource production for built buildings
        if (building.built && building.type.production) {
            building.productionTimer = (building.productionTimer || 0) + dt * gameState.gameSpeed;
            const interval = building.type.productionInterval || 10;
            if (building.productionTimer >= interval) {
                building.productionTimer -= interval;
                for (const [resource, amount] of Object.entries(building.type.production)) {
                    addResource(gameState.resources, resource, amount);
                }
            }
        }
    }

    // Update defense building combat
    updateDefenseBuildings(gameState, dt);
}

/**
 * Updates defense building combat logic (towers, catapults).
 */
function updateDefenseBuildings(gameState, dt) {
    for (const building of gameState.buildings) {
        if (!building.built) continue;
        if (!building.type.combat) continue;

        const combat = building.type.combat;

        // Initialize cooldown tracker
        if (building._combatCooldown == null) building._combatCooldown = 0;
        building._combatCooldown -= dt * gameState.gameSpeed;

        if (building._combatCooldown > 0) continue;

        // Determine cooldown interval: catapult 3s, towers 1s
        const cooldown = combat.aoe ? 3 : 1;

        // Building center in pixel coords
        const bx = building.tileX * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2;
        const by = building.tileY * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2;
        const rangePixels = combat.range * CONFIG.TILE_SIZE;

        // Find nearest enemy in range
        let nearestEnemy = null;
        let nearestDist = Infinity;
        for (const enemy of gameState.enemies) {
            if (enemy.hp <= 0) continue;
            const d = dist(bx, by, enemy.x, enemy.y);
            if (d <= rangePixels && d < nearestDist) {
                nearestEnemy = enemy;
                nearestDist = d;
            }
        }

        if (!nearestEnemy) continue;

        building._combatCooldown = cooldown;

        if (combat.aoe) {
            // Catapult: AoE damage at target location
            const impactX = nearestEnemy.x;
            const impactY = nearestEnemy.y;
            const aoeRadius = 1.5 * CONFIG.TILE_SIZE;

            for (const enemy of gameState.enemies) {
                if (enemy.hp <= 0) continue;
                const d = dist(impactX, impactY, enemy.x, enemy.y);
                if (d <= aoeRadius) {
                    enemy.hp -= combat.damage;
                }
            }

            // Visual: impact circle that fades
            const container = gameState.unitLayer || gameState.mapContainer;
            const fx = new PIXI.Graphics();
            fx.circle(0, 0, aoeRadius).fill({ color: 0xFF6600, alpha: 0.5 });
            fx.x = impactX;
            fx.y = impactY;
            container.addChild(fx);
            setTimeout(() => {
                if (fx.parent) fx.parent.removeChild(fx);
                fx.destroy();
            }, 200);
        } else {
            // Tower: single target damage
            nearestEnemy.hp -= combat.damage;

            // Visual: line from tower to target that disappears quickly
            const container = gameState.unitLayer || gameState.mapContainer;
            const line = new PIXI.Graphics();
            line.moveTo(bx, by).lineTo(nearestEnemy.x, nearestEnemy.y)
                .stroke({ width: 2, color: 0xFFFF00, alpha: 0.8 });
            container.addChild(line);
            setTimeout(() => {
                if (line.parent) line.parent.removeChild(line);
                line.destroy();
            }, 100);
        }
    }
}

/**
 * Updates wall sprite appearance based on adjacent wall connections.
 * Also updates neighboring walls.
 */
function updateWallConnections(gameState, tileX, tileY) {
    // Update the wall at tileX,tileY and its 4 neighbors
    const offsets = [
        { dx: 0, dy: 0 },
        { dx: -1, dy: 0 },
        { dx: 1, dy: 0 },
        { dx: 0, dy: -1 },
        { dx: 0, dy: 1 },
    ];

    for (const off of offsets) {
        const tx = tileX + off.dx;
        const ty = tileY + off.dy;
        const wall = gameState.buildings.find(
            b => b.tileX === tx && b.tileY === ty && b.type.id === 'wall'
        );
        if (!wall) continue;

        // Check 4 neighbors for walls
        const hasLeft = gameState.buildings.some(b => b.tileX === tx - 1 && b.tileY === ty && b.type.id === 'wall');
        const hasRight = gameState.buildings.some(b => b.tileX === tx + 1 && b.tileY === ty && b.type.id === 'wall');
        const hasUp = gameState.buildings.some(b => b.tileX === tx && b.tileY === ty - 1 && b.type.id === 'wall');
        const hasDown = gameState.buildings.some(b => b.tileX === tx && b.tileY === ty + 1 && b.type.id === 'wall');

        const horizontal = hasLeft || hasRight;
        const vertical = hasUp || hasDown;
        const T = CONFIG.TILE_SIZE;

        wall.sprite.clear();
        wall.sprite.alpha = wall.built ? 1.0 : 0.7;

        // Determine wall shape based on connections
        let wx, wy, ww, wh;
        if (horizontal && vertical) {
            wx = 1; wy = 1; ww = T - 2; wh = T - 2;
        } else if (horizontal) {
            wx = 0; wy = T * 0.25; ww = T; wh = T * 0.5;
        } else if (vertical) {
            wx = T * 0.25; wy = 0; ww = T * 0.5; wh = T;
        } else {
            wx = T * 0.2; wy = T * 0.2; ww = T * 0.6; wh = T * 0.6;
        }

        // Stone brick pattern
        wall.sprite.rect(wx, wy, ww, wh).fill(0xA0A0A0);
        for (let row = 0; row < wh; row += 4) {
            const brickColor = row % 8 === 0 ? 0x909090 : 0xB0B0B0;
            wall.sprite.rect(wx, wy + row, ww, Math.min(4, wh - row)).fill(brickColor);
            const offset = row % 8 === 0 ? 0 : ww / 2;
            if (offset > 0 && offset < ww) {
                wall.sprite.moveTo(wx + offset, wy + row).lineTo(wx + offset, wy + row + Math.min(4, wh - row))
                    .stroke({ width: 0.5, color: 0x808080 });
            }
        }
    }
}

/**
 * Updates the ghost preview graphic that follows the mouse.
 */
function updateGhostPreview(gameState, mapContainer) {
    if (!selectedBuildingType) {
        // Hide ghost if no building selected
        if (ghostGraphics) {
            ghostGraphics.visible = false;
        }
        return;
    }

    // Create ghost graphics if it doesn't exist
    if (!ghostGraphics) {
        ghostGraphics = new PIXI.Graphics();
        ghostGraphics.label = 'buildingGhost';
        mapContainer.addChild(ghostGraphics);
    }

    ghostGraphics.visible = true;

    // Get tile under mouse
    const tile = screenToTile(
        gameState.camera,
        gameState.input.mouse.x,
        gameState.input.mouse.y,
        window.innerWidth,
        window.innerHeight
    );

    const valid = canPlaceBuilding(gameState.mapData, gameState.buildings, tile.x, tile.y);
    const color = valid ? 0x00FF00 : 0xFF0000;

    ghostGraphics.clear();
    const size = CONFIG.TILE_SIZE - 4;
    ghostGraphics.rect(2, 2, size, size).fill({ color, alpha: 0.4 });
    ghostGraphics.x = tile.x * CONFIG.TILE_SIZE;
    ghostGraphics.y = tile.y * CONFIG.TILE_SIZE;
}

/**
 * Spawns a small "puff" particle effect at (px, py).
 */
function spawnPlacePuff(container, px, py) {
    for (let i = 0; i < 4; i++) {
        const p = new PIXI.Graphics();
        const size = 3 + Math.random() * 3;
        p.rect(-size / 2, -size / 2, size, size).fill({ color: 0xCCBB99, alpha: 0.8 });
        p.x = px;
        p.y = py;
        container.addChild(p);

        const vx = (Math.random() - 0.5) * 40;
        const vy = (Math.random() - 0.5) * 40;
        const duration = 300 + Math.random() * 200;
        const start = performance.now();

        function animate() {
            const elapsed = performance.now() - start;
            const t = Math.min(elapsed / duration, 1);
            p.x = px + vx * t;
            p.y = py + vy * t;
            p.alpha = 0.8 * (1 - t);
            if (t < 1) {
                requestAnimationFrame(animate);
            } else {
                if (p.parent) p.parent.removeChild(p);
                p.destroy();
            }
        }
        requestAnimationFrame(animate);
    }
}

/**
 * Renders HP bars above damaged buildings. Call each frame.
 */
export function updateBuildingHPBars(gameState) {
    for (const building of gameState.buildings) {
        if (!building.built) continue;
        if (building.hp < building.maxHp && building.hp > 0) {
            const container = building.sprite.parent || gameState.mapContainer;
            if (!building._hpBar) {
                building._hpBar = new PIXI.Graphics();
                container.addChild(building._hpBar);
            }
            building._hpBar.clear();
            const barW = CONFIG.TILE_SIZE - 4;
            const barH = 3;
            const bx = building.tileX * CONFIG.TILE_SIZE + 2;
            const by = building.tileY * CONFIG.TILE_SIZE - 5;
            const hpRatio = Math.max(0, building.hp / building.maxHp);
            building._hpBar.rect(bx, by, barW, barH).fill({ color: 0x333333, alpha: 0.7 });
            building._hpBar.rect(bx, by, barW * hpRatio, barH).fill(0xFF0000);
        } else if (building._hpBar) {
            if (building._hpBar.parent) building._hpBar.parent.removeChild(building._hpBar);
            building._hpBar.destroy();
            building._hpBar = null;
        }
    }
}

/**
 * Handles building-related input each frame.
 */
export function handleBuildingInput(gameState, app) {
    const input = gameState.input;
    const mapContainer = gameState.mapContainer;

    // Number keys 1-9 select from available buildings
    const available = getAvailableBuildings(gameState.villageStage);
    for (let i = 1; i <= 9 && i <= available.length; i++) {
        if (input.keys[String(i)]) {
            selectBuilding(available[i - 1].key);
            input.keys[String(i)] = false; // consume the key press
        }
    }

    // Right click or Escape cancels selection
    if (input.mouse.rightClicked || input.keys['escape']) {
        selectBuilding(null);
        if (input.keys['escape']) input.keys['escape'] = false;
    }

    // Left click places building
    if (selectedBuildingType && input.mouse.clicked) {
        const tile = screenToTile(
            gameState.camera,
            input.mouse.x,
            input.mouse.y,
            window.innerWidth,
            window.innerHeight
        );

        if (canPlaceBuilding(gameState.mapData, gameState.buildings, tile.x, tile.y)) {
            placeBuilding(gameState, tile.x, tile.y, selectedBuildingType, mapContainer);
            input.mouse.clicked = false; // consume the click
        }
    }

    // Update ghost preview
    updateGhostPreview(gameState, mapContainer);
}
