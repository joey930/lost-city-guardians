import { CONFIG, TILE_TYPES } from './config.js';

// Module-level texture reference, set via setTextures()
let _textures = null;

/**
 * Sets the loaded textures for sprite-based tile rendering.
 */
export function setMapTextures(textures) {
    _textures = textures;
}

const TILE_COLORS = {
    [TILE_TYPES.GRASS]: 0x7ACC5A,
    [TILE_TYPES.FOREST]: 0x3D8A28,
    [TILE_TYPES.ROCK]: 0x9E8E7E,
    [TILE_TYPES.WATER]: 0x3498DB,
    [TILE_TYPES.MOUNTAIN]: 0x6E6E60,
};

const FOG_COLOR = 0x1a2a10;
const FOG_ALPHA = 0.92;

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

            // Check if in center 16x16 starting area
            const inStartArea =
                x >= centerX - 8 && x < centerX + 8 &&
                y >= centerY - 8 && y < centerY + 8;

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
 * Creates a sprite-based tile if textures are available.
 * Returns a PIXI.Sprite or null if no texture matches.
 */
function createTileSprite(tileType, tx, ty, size) {
    if (!_textures) return null;
    const rand = seededRandom(tx * 1000 + ty);

    let texture = null;
    let tint = 0xFFFFFF; // no tint by default

    if (tileType === TILE_TYPES.GRASS) {
        texture = rand() < 0.5 ? _textures.grass1 : _textures.grass2;
        // Brighten grass with a warm green tint for variety
        const tints = [0xAAFFAA, 0xBBFFBB, 0xCCFFCC, 0xAAFFAA];
        tint = tints[Math.floor(rand() * tints.length)];
    } else if (tileType === TILE_TYPES.FOREST) {
        const trees = [_textures.tree1, _textures.tree2, _textures.tree3].filter(Boolean);
        if (trees.length > 0) {
            texture = trees[Math.floor(rand() * trees.length)];
        }
        // Slight green brighten
        tint = 0x99DD99;
    } else if (tileType === TILE_TYPES.ROCK) {
        texture = _textures.rock;
        tint = 0xDDDDCC;
    } else if (tileType === TILE_TYPES.WATER) {
        texture = _textures.water;
        tint = 0xAADDFF;
    } else if (tileType === TILE_TYPES.MOUNTAIN) {
        texture = _textures.mountain;
        tint = 0xCCCCCC;
    }

    if (!texture) return null;

    const sprite = new PIXI.Sprite(texture);
    sprite.width = size;
    sprite.height = size;
    sprite.tint = tint;
    // Crisp pixel art scaling
    sprite.texture.source.scaleMode = 'nearest';
    return sprite;
}

/**
 * Draw a detailed tile graphic based on tile type, with seeded variation.
 * Tries sprite-based rendering first, falls back to PIXI.Graphics.
 */
function drawTileGraphic(tileType, tx, ty, size) {
    // Try sprite-based rendering
    const sprite = createTileSprite(tileType, tx, ty, size);
    if (sprite) return sprite;

    const gfx = new PIXI.Graphics();
    const rand = seededRandom(tx * 1000 + ty);

    if (tileType === TILE_TYPES.GRASS) {
        // Pick from warm lush green palette — bright and vibrant
        const greens = [0x7ACC5A, 0x8BDD6B, 0x6CBF4A, 0x75C854, 0x82D462];
        const baseColor = greens[Math.floor(rand() * greens.length)];
        gfx.rect(0, 0, size, size).fill(baseColor);

        // Slight shadow on bottom-right edge for depth
        gfx.rect(size - 2, 0, 2, size).fill({ color: 0x000000, alpha: 0.08 });
        gfx.rect(0, size - 2, size, 2).fill({ color: 0x000000, alpha: 0.08 });

        // Subtle grass texture: 5-8 short vertical strokes in varying greens
        const bladeCount = 5 + Math.floor(rand() * 4);
        for (let i = 0; i < bladeCount; i++) {
            const bx = 2 + rand() * (size - 4);
            const by = 4 + rand() * (size - 8);
            const bladeH = 2 + rand() * 3;
            const bladeColor = rand() < 0.5 ? 0x4A9228 : 0x72C850;
            gfx.moveTo(bx, by + bladeH).lineTo(bx + (rand() - 0.5) * 2, by)
                .stroke({ width: 1, color: bladeColor, alpha: 0.6 });
        }

        // Occasional tiny flowers (10% chance)
        if (rand() < 0.10) {
            const flowerColors = [0xFFE066, 0xFFFFFF, 0xFF99AA, 0xFFCC44];
            const fc = flowerColors[Math.floor(rand() * flowerColors.length)];
            const fx = 4 + rand() * (size - 8);
            const fy = 4 + rand() * (size - 8);
            gfx.circle(fx, fy, 1.5).fill(fc);
            // Second flower sometimes
            if (rand() < 0.4) {
                const fc2 = flowerColors[Math.floor(rand() * flowerColors.length)];
                gfx.circle(fx + 4 + rand() * 5, fy + 2 + rand() * 4, 1.2).fill(fc2);
            }
        }
    } else if (tileType === TILE_TYPES.FOREST) {
        // Rich green base
        gfx.rect(0, 0, size, size).fill(0x3D8A28);

        // 2-3 overlapping canopy circles for dense canopy look
        const canopyCount = 2 + Math.floor(rand() * 2);
        const canopyGreens = [0x2E7A1C, 0x3B8E2A, 0x4A9E38, 0x2A7018, 0x50A840];
        for (let i = 0; i < canopyCount; i++) {
            const cx = size / 2 + (rand() - 0.5) * 10;
            const cy = size / 2 + (rand() - 0.5) * 8;
            const cr = 10 + rand() * 4; // radius 10-14, nearly filling tile
            const cc = canopyGreens[Math.floor(rand() * canopyGreens.length)];
            gfx.circle(cx, cy, cr).fill(cc);
        }

        // Darker shadow at edges of canopies
        gfx.rect(0, 0, size, 3).fill({ color: 0x0A3008, alpha: 0.35 });
        gfx.rect(0, size - 3, size, 3).fill({ color: 0x0A3008, alpha: 0.35 });
        gfx.rect(0, 0, 3, size).fill({ color: 0x0A3008, alpha: 0.25 });
        gfx.rect(size - 3, 0, 3, size).fill({ color: 0x0A3008, alpha: 0.25 });

        // Occasional lighter highlight spots
        if (rand() < 0.5) {
            const hx = 4 + rand() * (size - 8);
            const hy = 4 + rand() * (size - 8);
            gfx.circle(hx, hy, 2 + rand() * 2).fill({ color: 0x60CC40, alpha: 0.35 });
        }
    } else if (tileType === TILE_TYPES.ROCK) {
        // Sandy/earthy gray-brown base
        gfx.rect(0, 0, size, size).fill(0x9E8E7E);

        // 2-3 large rounded stone shapes filling the tile
        const stoneCount = 2 + Math.floor(rand() * 2);
        for (let i = 0; i < stoneCount; i++) {
            const sx = 2 + rand() * (size * 0.3);
            const sy = 2 + rand() * (size * 0.3);
            const sw = size * 0.35 + rand() * (size * 0.3);
            const sh = size * 0.3 + rand() * (size * 0.25);
            const stoneColors = [0x8A7B6B, 0xA89888, 0xB5A595, 0x7A6B5B];
            const sc = stoneColors[Math.floor(rand() * stoneColors.length)];
            gfx.roundRect(sx, sy, sw, sh, 4).fill(sc);
            // Highlight on top
            gfx.rect(sx + 2, sy + 1, sw - 4, 2).fill({ color: 0xFFFFFF, alpha: 0.15 });
            // Shadow on bottom
            gfx.rect(sx + 2, sy + sh - 2, sw - 4, 2).fill({ color: 0x000000, alpha: 0.2 });
        }
    } else if (tileType === TILE_TYPES.WATER) {
        // Gradient-like effect: darker at edges, lighter center
        gfx.rect(0, 0, size, size).fill(0x1E6FA0);
        // Lighter center area
        gfx.roundRect(3, 3, size - 6, size - 6, 2).fill(0x2980B9);
        gfx.roundRect(6, 6, size - 12, size - 12, 2).fill(0x3498DB);

        // 3-4 wave lines
        const waveCount = 3 + Math.floor(rand() * 2);
        for (let i = 0; i < waveCount; i++) {
            const ry = 4 + (i * (size - 8)) / waveCount + rand() * 3;
            gfx.moveTo(2, ry);
            gfx.quadraticCurveTo(size * 0.25, ry - 2.5, size * 0.5, ry);
            gfx.quadraticCurveTo(size * 0.75, ry + 2.5, size - 2, ry);
            gfx.stroke({ width: 1, color: 0x5DADE2, alpha: 0.55 });
        }

        // Light sparkle dots
        const sparkleCount = 2 + Math.floor(rand() * 3);
        for (let i = 0; i < sparkleCount; i++) {
            const spx = 4 + rand() * (size - 8);
            const spy = 4 + rand() * (size - 8);
            gfx.circle(spx, spy, 0.8 + rand() * 0.6).fill({ color: 0xB0DFFF, alpha: 0.5 + rand() * 0.3 });
        }
    } else if (tileType === TILE_TYPES.MOUNTAIN) {
        // Dark gray-brown base
        gfx.rect(0, 0, size, size).fill(0x4A4A42);

        // Large main mountain taking most of the tile
        const peakX = size / 2 + (rand() - 0.5) * 4;
        gfx.moveTo(peakX, 2)
            .lineTo(size - 2, size - 2)
            .lineTo(2, size - 2)
            .closePath().fill(0x6E6E60);

        // Shadow on left side
        gfx.moveTo(peakX, 2)
            .lineTo(2, size - 2)
            .lineTo(peakX, size - 2)
            .closePath().fill({ color: 0x000000, alpha: 0.15 });

        // Secondary smaller peak
        const peak2X = peakX + (rand() < 0.5 ? 6 : -6);
        gfx.moveTo(peak2X, 6 + rand() * 4)
            .lineTo(peak2X + 6, size - 2)
            .lineTo(peak2X - 6, size - 2)
            .closePath().fill(0x7A7A6C);

        // Snow on top portions (always)
        const snowH = 5 + rand() * 4;
        gfx.moveTo(peakX, 2)
            .lineTo(peakX + snowH, 2 + snowH)
            .lineTo(peakX - snowH, 2 + snowH)
            .closePath().fill(0xEEEEEE);
        // Snow highlight
        gfx.moveTo(peakX, 2)
            .lineTo(peakX + 3, 2 + 4)
            .lineTo(peakX - 2, 2 + 4)
            .closePath().fill({ color: 0xFFFFFF, alpha: 0.6 });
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
 * Also sets partial fog on adjacent unrevealed tiles for soft edge transition.
 */
export function revealTiles(mapData, centerX, centerY, radius, mapContainer) {
    const { MAP_WIDTH, MAP_HEIGHT, TILE_SIZE } = CONFIG;
    const r2 = radius * radius;

    // Fully reveal tiles within radius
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

    // Set partial fog on adjacent unrevealed tiles for soft edge
    if (mapContainer && mapContainer._fogGraphics) {
        const edgeRadius = radius + 2;
        const edgeR2 = edgeRadius * edgeRadius;
        for (let dy = -edgeRadius; dy <= edgeRadius; dy++) {
            for (let dx = -edgeRadius; dx <= edgeRadius; dx++) {
                const dist2 = dx * dx + dy * dy;
                if (dist2 <= r2 || dist2 > edgeR2) continue;
                const x = centerX + dx;
                const y = centerY + dy;
                if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
                    if (mapData[y][x].revealed) continue;
                    const fogGfx = mapContainer._fogGraphics[y][x];
                    // Gradient: closer to revealed = less fog
                    const edgeDist = Math.sqrt(dist2) - radius;
                    const t = Math.min(edgeDist / 2, 1); // 0 at edge, 1 at far
                    const partialAlpha = 0.3 + t * 0.62; // 0.3 to 0.92
                    // Only soften if current fog is darker
                    if (!fogGfx._partialFog || fogGfx._partialAlpha > partialAlpha) {
                        fogGfx.clear();
                        fogGfx.rect(0, 0, TILE_SIZE, TILE_SIZE).fill({ color: FOG_COLOR, alpha: partialAlpha });
                        fogGfx._partialFog = true;
                        fogGfx._partialAlpha = partialAlpha;
                        fogGfx.visible = true;
                        fogGfx._fogActive = true;
                    }
                }
            }
        }
    }
}
