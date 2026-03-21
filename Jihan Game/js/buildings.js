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

    // Create building sprite (colored rectangle)
    const color = BUILDING_COLORS[buildingType.id] || 0xFFFFFF;
    const sprite = new PIXI.Graphics();
    const size = CONFIG.TILE_SIZE - 4; // slightly smaller than tile for visual clarity
    sprite.rect(2, 2, size, size).fill({ color, alpha: 0.7 });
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

    const color = BUILDING_COLORS[buildingType.id] || 0xFFFFFF;
    const sprite = new PIXI.Graphics();
    const size = CONFIG.TILE_SIZE - 4;
    sprite.rect(2, 2, size, size).fill({ color, alpha: 1.0 });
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
                // Redraw sprite brighter (full alpha)
                const color = BUILDING_COLORS[building.type.id] || 0xFFFFFF;
                const size = CONFIG.TILE_SIZE - 4;
                building.sprite.clear();
                building.sprite.rect(2, 2, size, size).fill({ color, alpha: 1.0 });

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
        const color = BUILDING_COLORS.wall;
        const T = CONFIG.TILE_SIZE;

        wall.sprite.clear();

        if (horizontal && vertical) {
            // Corner / T / Cross: fill most of the tile
            wall.sprite.rect(1, 1, T - 2, T - 2).fill({ color, alpha: 1.0 });
        } else if (horizontal) {
            // Wide rectangle
            wall.sprite.rect(0, T * 0.25, T, T * 0.5).fill({ color, alpha: 1.0 });
        } else if (vertical) {
            // Tall rectangle
            wall.sprite.rect(T * 0.25, 0, T * 0.5, T).fill({ color, alpha: 1.0 });
        } else {
            // Isolated: small square
            wall.sprite.rect(T * 0.2, T * 0.2, T * 0.6, T * 0.6).fill({ color, alpha: 1.0 });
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
