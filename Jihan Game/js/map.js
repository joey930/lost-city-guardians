import { CONFIG, TILE_TYPES } from './config.js';

const TILE_COLORS = {
    [TILE_TYPES.GRASS]: 0x4a8c2a,
    [TILE_TYPES.FOREST]: 0x2d5a1b,
    [TILE_TYPES.ROCK]: 0x808080,
    [TILE_TYPES.WATER]: 0x2980b9,
    [TILE_TYPES.MOUNTAIN]: 0x5a5a5a,
};

const FOG_COLOR = 0x000000;
const FOG_ALPHA = 0.7;

// Simple seeded random number generator
function seededRandom(seed) {
    let s = seed;
    return function () {
        s = (s * 1664525 + 1013904223) & 0xffffffff;
        return (s >>> 0) / 0xffffffff;
    };
}

// Simple 2D value noise for natural terrain generation
function createNoise(seed) {
    const rand = seededRandom(seed);
    const size = 256;
    const perm = [];
    for (let i = 0; i < size; i++) perm[i] = i;
    for (let i = size - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    // Double the permutation table
    for (let i = 0; i < size; i++) perm[size + i] = perm[i];

    // Hash function to get a value from grid coordinates
    function hash(x, y) {
        return perm[(perm[x & 255] + y) & 255] / 255;
    }

    // Smoothstep interpolation
    function smoothstep(t) {
        return t * t * (3 - 2 * t);
    }

    return function noise(x, y) {
        const ix = Math.floor(x);
        const iy = Math.floor(y);
        const fx = x - ix;
        const fy = y - iy;

        const sx = smoothstep(fx);
        const sy = smoothstep(fy);

        const n00 = hash(ix, iy);
        const n10 = hash(ix + 1, iy);
        const n01 = hash(ix, iy + 1);
        const n11 = hash(ix + 1, iy + 1);

        const nx0 = n00 + sx * (n10 - n00);
        const nx1 = n01 + sx * (n11 - n01);

        return nx0 + sy * (nx1 - nx0);
    };
}

// Multi-octave noise for richer terrain
function fractalNoise(noiseFn, x, y, octaves, lacunarity, gain) {
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let max = 0;
    for (let i = 0; i < octaves; i++) {
        value += noiseFn(x * frequency, y * frequency) * amplitude;
        max += amplitude;
        amplitude *= gain;
        frequency *= lacunarity;
    }
    return value / max;
}

/**
 * Generates a 2D array (MAP_WIDTH x MAP_HEIGHT) of tile objects.
 * Each tile: { type, revealed }
 */
export function generateMap(seed) {
    const mapSeed = seed || Math.floor(Math.random() * 100000);
    const rand = seededRandom(mapSeed);
    const terrainNoise = createNoise(mapSeed);
    const forestNoise = createNoise(mapSeed + 1);
    const moistureNoise = createNoise(mapSeed + 2);

    const { MAP_WIDTH, MAP_HEIGHT } = CONFIG;
    const centerX = Math.floor(MAP_WIDTH / 2);
    const centerY = Math.floor(MAP_HEIGHT / 2);

    const mapData = [];

    for (let y = 0; y < MAP_HEIGHT; y++) {
        const row = [];
        for (let x = 0; x < MAP_WIDTH; x++) {
            // Distance from center (normalized 0-1)
            const dx = (x - centerX) / (MAP_WIDTH / 2);
            const dy = (y - centerY) / (MAP_HEIGHT / 2);
            const distFromCenter = Math.sqrt(dx * dx + dy * dy);

            // Distance from edges (0 at edge, 1 at center)
            const edgeDistX = Math.min(x, MAP_WIDTH - 1 - x) / (MAP_WIDTH / 2);
            const edgeDistY = Math.min(y, MAP_HEIGHT - 1 - y) / (MAP_HEIGHT / 2);
            const edgeDist = Math.min(edgeDistX, edgeDistY);

            // Check if in center 10x10 starting area
            const inStartArea =
                x >= centerX - 5 && x < centerX + 5 &&
                y >= centerY - 5 && y < centerY + 5;

            let type = TILE_TYPES.GRASS;

            if (inStartArea) {
                // Starting area is always grass
                type = TILE_TYPES.GRASS;
            } else {
                // Terrain noise values
                const scale = 0.08;
                const elevation = fractalNoise(terrainNoise, x * scale, y * scale, 3, 2.0, 0.5);
                const forest = fractalNoise(forestNoise, x * scale * 1.5, y * scale * 1.5, 2, 2.0, 0.5);
                const moisture = fractalNoise(moistureNoise, x * scale * 0.7, y * scale * 0.7, 2, 2.0, 0.5);

                // Mountains near edges
                if (edgeDist < 0.15 && elevation > 0.5) {
                    type = TILE_TYPES.MOUNTAIN;
                }
                // Water ponds — low elevation + high moisture
                else if (elevation < 0.3 && moisture > 0.65) {
                    type = TILE_TYPES.WATER;
                }
                // Forest clusters
                else if (forest > 0.55) {
                    type = TILE_TYPES.FOREST;
                }
                // Scattered rocks
                else if (elevation > 0.65 && rand() < 0.15) {
                    type = TILE_TYPES.ROCK;
                }
                // else stays GRASS
            }

            const revealed = inStartArea;
            row.push({ type, revealed });
        }
        mapData.push(row);
    }

    // Post-process: ensure water forms small connected ponds (2-4 tiles)
    // Remove isolated single water tiles
    for (let y = 1; y < MAP_HEIGHT - 1; y++) {
        for (let x = 1; x < MAP_WIDTH - 1; x++) {
            if (mapData[y][x].type === TILE_TYPES.WATER) {
                const neighbors = [
                    mapData[y - 1][x].type,
                    mapData[y + 1][x].type,
                    mapData[y][x - 1].type,
                    mapData[y][x + 1].type,
                ];
                const waterNeighbors = neighbors.filter(t => t === TILE_TYPES.WATER).length;
                if (waterNeighbors === 0) {
                    // Isolated water — convert to grass or add a neighbor
                    if (rand() < 0.5) {
                        mapData[y][x].type = TILE_TYPES.GRASS;
                    } else {
                        // Expand into a small pond by adding 1-3 adjacent water tiles
                        const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
                        const count = 1 + Math.floor(rand() * 3);
                        for (let i = 0; i < count && i < dirs.length; i++) {
                            const ny = y + dirs[i][1];
                            const nx = x + dirs[i][0];
                            if (ny > 0 && ny < MAP_HEIGHT - 1 && nx > 0 && nx < MAP_WIDTH - 1) {
                                const target = mapData[ny][nx];
                                if (target.type === TILE_TYPES.GRASS) {
                                    target.type = TILE_TYPES.WATER;
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    return mapData;
}

/**
 * Draw a detailed tile graphic based on tile type, with seeded variation.
 */
function drawTileGraphic(tileType, tx, ty, size) {
    const gfx = new PIXI.Graphics();
    const rand = seededRandom(tx * 1000 + ty);

    if (tileType === TILE_TYPES.GRASS) {
        // Base green with slight color variation
        const variation = Math.floor(rand() * 0x20) - 0x10;
        const r = Math.max(0, Math.min(255, 0x4a + variation));
        const g = Math.max(0, Math.min(255, 0x8c + variation));
        const b = Math.max(0, Math.min(255, 0x2a + variation));
        const baseColor = (r << 16) | (g << 8) | b;
        gfx.rect(0, 0, size, size).fill(baseColor);

        // Grass blade dots (3-5 darker green dots)
        const dotCount = 3 + Math.floor(rand() * 3);
        for (let i = 0; i < dotCount; i++) {
            const dx = 3 + rand() * (size - 6);
            const dy = 3 + rand() * (size - 6);
            const dotSize = 1 + rand() * 1.5;
            gfx.circle(dx, dy, dotSize).fill(0x3a7c1a);
        }
    } else if (tileType === TILE_TYPES.FOREST) {
        // Dark green base
        gfx.rect(0, 0, size, size).fill(0x2d5a1b);

        // Tree trunk (brown line from bottom-center, slight offset)
        const offsetX = (rand() - 0.5) * 6;
        const offsetY = (rand() - 0.5) * 4;
        const cx = size / 2 + offsetX;
        const trunkBottom = size - 4 + offsetY;
        const trunkTop = trunkBottom - 8;
        gfx.moveTo(cx, trunkBottom).lineTo(cx, trunkTop)
            .stroke({ width: 2, color: 0x5C3A1E });

        // Canopy — pick between circle and triangle randomly
        const isDarkVariant = rand() < 0.3;
        const canopyColor = isDarkVariant ? 0x1a4a0e : 0x2e7d18;
        if (rand() < 0.5) {
            // Circle canopy
            gfx.circle(cx, trunkTop - 3, 8).fill(canopyColor);
        } else {
            // Triangle canopy
            gfx.moveTo(cx, trunkTop - 10)
                .lineTo(cx - 7, trunkTop + 2)
                .lineTo(cx + 7, trunkTop + 2)
                .closePath().fill(canopyColor);
        }
    } else if (tileType === TILE_TYPES.ROCK) {
        // Gray base
        gfx.rect(0, 0, size, size).fill(0x808080);

        // 2-3 small stone shapes
        const stoneCount = 2 + Math.floor(rand() * 2);
        for (let i = 0; i < stoneCount; i++) {
            const sx = 6 + rand() * (size - 14);
            const sy = 6 + rand() * (size - 14);
            const sw = 4 + rand() * 6;
            const sh = 3 + rand() * 5;
            const stoneGray = 0x606060 + Math.floor(rand() * 0x40);
            // Irregular stone — use rounded rect approximation
            gfx.roundRect(sx, sy, sw, sh, 2).fill(stoneGray);
            // Small shadow beneath
            gfx.rect(sx + 1, sy + sh, sw - 2, 1).fill(0x505050);
        }
    } else if (tileType === TILE_TYPES.WATER) {
        // Blue base
        gfx.rect(0, 0, size, size).fill(0x2980b9);

        // 2-3 wavy ripple lines in lighter blue
        const rippleCount = 2 + Math.floor(rand() * 2);
        for (let i = 0; i < rippleCount; i++) {
            const ry = 6 + (i * size) / (rippleCount + 1) + rand() * 4;
            gfx.moveTo(3, ry);
            gfx.quadraticCurveTo(size * 0.25, ry - 2, size * 0.5, ry);
            gfx.quadraticCurveTo(size * 0.75, ry + 2, size - 3, ry);
            gfx.stroke({ width: 1, color: 0x3498db, alpha: 0.7 });
        }
        // Shimmer streak
        const shimmerY = 4 + rand() * (size - 8);
        gfx.moveTo(size * 0.3, shimmerY).lineTo(size * 0.6, shimmerY)
            .stroke({ width: 1, color: 0x5DADE2, alpha: 0.5 });
    } else if (tileType === TILE_TYPES.MOUNTAIN) {
        // Dark gray base
        gfx.rect(0, 0, size, size).fill(0x5a5a5a);

        // Mountain triangle peak
        const peakX = size / 2 + (rand() - 0.5) * 4;
        gfx.moveTo(peakX, 4)
            .lineTo(size - 4, size - 4)
            .lineTo(4, size - 4)
            .closePath().fill(0x7a7a7a);

        // Snow cap on some mountains
        if (rand() < 0.5) {
            gfx.moveTo(peakX, 4)
                .lineTo(peakX + 5, 12)
                .lineTo(peakX - 5, 12)
                .closePath().fill(0xEEEEEE);
        }
    }

    return gfx;
}

/**
 * Creates a PIXI.Container with colored rectangles for each tile.
 * Adds a fog overlay on unrevealed tiles.
 */
export function createMapContainer(app, mapData) {
    const { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } = CONFIG;
    const mapContainer = new PIXI.Container();
    mapContainer.label = 'mapContainer';

    // Store tile graphics and fog graphics for later access
    mapContainer._tileGraphics = [];
    mapContainer._fogGraphics = [];

    for (let y = 0; y < MAP_HEIGHT; y++) {
        mapContainer._tileGraphics[y] = [];
        mapContainer._fogGraphics[y] = [];
        for (let x = 0; x < MAP_WIDTH; x++) {
            const tile = mapData[y][x];

            // Tile graphic
            const tileGfx = drawTileGraphic(tile.type, x, y, TILE_SIZE);
            tileGfx.x = x * TILE_SIZE;
            tileGfx.y = y * TILE_SIZE;
            mapContainer.addChild(tileGfx);
            mapContainer._tileGraphics[y][x] = tileGfx;

            // Fog overlay
            const fogGfx = new PIXI.Graphics();
            fogGfx.rect(0, 0, TILE_SIZE, TILE_SIZE).fill({ color: FOG_COLOR, alpha: FOG_ALPHA });
            fogGfx.x = x * TILE_SIZE;
            fogGfx.y = y * TILE_SIZE;
            fogGfx.visible = !tile.revealed;
            mapContainer.addChild(fogGfx);
            mapContainer._fogGraphics[y][x] = fogGfx;
        }
    }

    return mapContainer;
}

/**
 * Viewport culling — only show tiles visible in the camera viewport.
 * camera: { x, y, width, height, zoom }
 */
export function updateVisibleTiles(mapContainer, camera) {
    const { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } = CONFIG;
    const zoom = camera.zoom || 1;

    // Calculate visible tile range from camera position
    const startX = Math.max(0, Math.floor(camera.x / TILE_SIZE) - 1);
    const startY = Math.max(0, Math.floor(camera.y / TILE_SIZE) - 1);
    const endX = Math.min(MAP_WIDTH - 1, Math.ceil((camera.x + camera.width / zoom) / TILE_SIZE) + 1);
    const endY = Math.min(MAP_HEIGHT - 1, Math.ceil((camera.y + camera.height / zoom) / TILE_SIZE) + 1);

    const tileGraphics = mapContainer._tileGraphics;
    const fogGraphics = mapContainer._fogGraphics;

    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            const visible = x >= startX && x <= endX && y >= startY && y <= endY;
            tileGraphics[y][x].visible = visible;
            fogGraphics[y][x].visible = visible && fogGraphics[y][x]._fogActive !== false;
        }
    }
}

/**
 * Returns tile data at grid coordinates, or null if out of bounds.
 */
export function getTile(mapData, x, y) {
    if (x < 0 || x >= CONFIG.MAP_WIDTH || y < 0 || y >= CONFIG.MAP_HEIGHT) {
        return null;
    }
    return mapData[y][x];
}

/**
 * Reveals fog of war in a radius around a center point (grid coords).
 */
export function revealTiles(mapData, centerX, centerY, radius, mapContainer) {
    const { MAP_WIDTH, MAP_HEIGHT } = CONFIG;
    const r2 = radius * radius;

    for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
            if (dx * dx + dy * dy > r2) continue;
            const x = centerX + dx;
            const y = centerY + dy;
            if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
                mapData[y][x].revealed = true;
                if (mapContainer && mapContainer._fogGraphics) {
                    mapContainer._fogGraphics[y][x].visible = false;
                    mapContainer._fogGraphics[y][x]._fogActive = false;
                }
            }
        }
    }
}
