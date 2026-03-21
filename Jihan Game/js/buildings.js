import { CONFIG, TILE_TYPES, BUILDING_TYPES } from './config.js';
import { canAfford, spendResources, addResource } from './resources.js';
import { getTile, revealTiles } from './map.js';
import { screenToTile } from './camera.js';

// Module-level texture reference, set via setBuildingTextures()
let _textures = null;

/**
 * Sets the loaded textures for sprite-based building rendering.
 */
export function setBuildingTextures(textures) {
    _textures = textures;
}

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
    gold_mine: 0xB8860B,
    gun_smithy: 0x3A3A3A,
    stable: 0xD2691E,
    tank_factory: 0x556B2F,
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
    // Try sprite-based rendering if textures are loaded
    if (_textures && _textures[buildingId]) {
        const sprite = new PIXI.Sprite(_textures[buildingId]);
        sprite.width = tileSize;
        sprite.height = tileSize;
        sprite.alpha = alpha;
        return sprite;
    }

    // Fallback to Graphics-based rendering
    const g = new PIXI.Graphics();
    const S = tileSize;
    const m = 1; // small margin for 80%+ fill
    const s = S - 2;

    g.alpha = alpha;

    // Helper: drop shadow behind building
    const shadow = (ox, oy, w, h) => {
        g.rect(ox + 2, oy + 2, w, h).fill({ color: 0x000000, alpha: 0.25 });
    };

    if (buildingId === 'hut') {
        shadow(m, m + 6, s, s - 6);
        // Dark brown wooden walls with plank lines
        g.rect(m, m + 8, s, s - 8).fill(0x7A3B10);
        // Plank texture lines
        for (let i = 0; i < 3; i++) {
            const ly = m + 12 + i * 6;
            g.moveTo(m + 2, ly).lineTo(S - m - 2, ly).stroke({ width: 0.5, color: 0x5C2E0E });
        }
        // Pointed triangular roof in red-brown
        g.moveTo(S / 2, m).lineTo(m - 1, m + 10).lineTo(S - m + 1, m + 10).closePath().fill(0x8B2500);
        // Roof highlight
        g.moveTo(S / 2, m).lineTo(S / 2 + 2, m + 5).lineTo(S / 2 - 2, m + 5).closePath().fill({ color: 0xCC4422, alpha: 0.5 });
        // Warm yellow window glow
        g.rect(S / 2 - 3, S / 2 + 2, 6, 5).fill(0xFFDD44);
        g.rect(S / 2 - 2, S / 2 + 3, 4, 3).fill(0xFFEE88);
        // Outline
        g.rect(m, m + 8, s, s - 8).stroke({ width: 1, color: 0x4A2008 });
    } else if (buildingId === 'lumber_camp') {
        shadow(m, m + 4, s, s - 4);
        // Green canvas roof covering top half
        g.rect(m, m, s, s * 0.45).fill(0x4A7A28);
        g.rect(m, m, s, 2).fill(0x5C9030);
        // Open wooden structure
        g.rect(m, m + s * 0.4, s, s * 0.6).fill(0x5C3A1E);
        // Interior darker
        g.rect(m + 3, m + s * 0.5, s - 6, s * 0.35).fill(0x3A2510);
        // 3-4 log circles
        g.circle(S - 7, S - 7, 3.5).fill(0x8B6914);
        g.circle(S - 7, S - 13, 3.5).fill(0x7A5C12);
        g.circle(S - 13, S - 7, 3.5).fill(0x9A7824);
        g.circle(S - 13, S - 13, 3).fill(0x8B6914);
        // Axe (crossed lines)
        g.moveTo(m + 5, m + 10).lineTo(m + 12, m + 18).stroke({ width: 2, color: 0xBBBBBB });
        g.moveTo(m + 9, m + 9).lineTo(m + 14, m + 12).stroke({ width: 2.5, color: 0x999999 });
        // Outline
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x3A2008 });
    } else if (buildingId === 'gathering_post') {
        shadow(m, m, s, s);
        // Green lean-to tent filling most of tile
        g.moveTo(S / 2, m).lineTo(m, S - m - 2).lineTo(S - m, S - m - 2).closePath().fill(0x6B8E23);
        g.moveTo(S / 2, m).lineTo(S / 2 + 3, m + 8).lineTo(S / 2 - 3, m + 8).closePath().fill({ color: 0x8BB840, alpha: 0.5 });
        // Tent pole
        g.moveTo(S / 2, m).lineTo(S / 2, S - m - 2).stroke({ width: 1.5, color: 0x5C3A1E });
        // Basket
        g.arc(S / 2, S - m, 6, Math.PI, 0).fill(0xD2B48C);
        g.arc(S / 2, S - m, 4, Math.PI, 0).fill(0xC4A67A);
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x4A6818 });
    } else if (buildingId === 'farm') {
        shadow(m, m, s, s);
        // Golden wheat field base
        g.rect(m, m, s, s).fill(0xD4A017);
        // Alternating rows of golden-yellow crop lines
        for (let row = 0; row < s; row += 3) {
            const rowColor = row % 6 === 0 ? 0xE8B830 : 0xC09010;
            g.rect(m, m + row, s, 2).fill(rowColor);
            // Wheat grain dots along rows
            if (row % 6 === 0) {
                for (let col = 0; col < s; col += 5) {
                    g.circle(m + col + 2, m + row + 1, 1).fill(0xF0D060);
                }
            }
        }
        // Green border (fence)
        g.rect(m, m, s, s).stroke({ width: 2, color: 0x5A8828 });
    } else if (buildingId === 'quarry') {
        shadow(m, m, s, s);
        g.rect(m, m, s, s).fill(0x7A6A5A);
        // Large rock pile
        g.roundRect(m + 3, m + 3, s * 0.5, s * 0.4, 4).fill(0x999999);
        g.roundRect(m + s * 0.3, m + s * 0.35, s * 0.55, s * 0.45, 4).fill(0x888888);
        g.roundRect(m + 2, m + s * 0.5, s * 0.4, s * 0.35, 3).fill(0xAAAAAA);
        // Pick-axe
        g.moveTo(S - 8, m + 4).lineTo(S - 16, m + 16).stroke({ width: 2, color: 0x8B6914 });
        g.moveTo(S - 12, m + 6).lineTo(S - 6, m + 6).stroke({ width: 2.5, color: 0xBBBBBB });
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x5A4A3A });
    } else if (buildingId === 'storage') {
        shadow(m, m + 3, s, s - 3);
        // Large brown building
        g.rect(m, m + 5, s, s - 5).fill(0xCD853F);
        // Roof
        g.rect(m - 1, m, s + 2, 7).fill(0x8B5A2B);
        // Two barrels
        g.roundRect(S / 2 - 10, S / 2 + 1, 8, 10, 3).fill(0x8B6914);
        g.roundRect(S / 2 + 2, S / 2 + 1, 8, 10, 3).fill(0x7A5C12);
        // Barrel bands
        g.moveTo(S / 2 - 10, S / 2 + 5).lineTo(S / 2 - 2, S / 2 + 5).stroke({ width: 1, color: 0x444444 });
        g.moveTo(S / 2 + 2, S / 2 + 5).lineTo(S / 2 + 10, S / 2 + 5).stroke({ width: 1, color: 0x444444 });
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x6A4020 });
    } else if (buildingId === 'hunter_hut') {
        shadow(m, m + 6, s, s - 6);
        // Green-toned wooden hut
        g.rect(m, m + 8, s, s - 8).fill(0x556B2F);
        // Plank lines
        g.moveTo(m + 2, m + 14).lineTo(S - m - 2, m + 14).stroke({ width: 0.5, color: 0x3B4A1F });
        g.moveTo(m + 2, m + 20).lineTo(S - m - 2, m + 20).stroke({ width: 0.5, color: 0x3B4A1F });
        // Roof
        g.moveTo(S / 2, m).lineTo(m - 1, m + 10).lineTo(S - m + 1, m + 10).closePath().fill(0x3B4A1F);
        // Animal hide hanging
        g.arc(S - 6, S / 2 + 4, 5, -Math.PI / 2, Math.PI / 2).fill(0xD2B48C);
        g.arc(S - 6, S / 2 + 4, 3, -Math.PI / 2, Math.PI / 2).fill(0xC4A67A);
        g.rect(m, m + 8, s, s - 8).stroke({ width: 1, color: 0x3A4A1A });
    } else if (buildingId === 'blacksmith') {
        shadow(m, m + 3, s, s - 3);
        // Dark teal building
        g.rect(m, m + 5, s, s - 5).fill(0x2F4F4F);
        g.rect(m - 1, m, s + 2, 7).fill(0x1C3333);
        // Orange forge glow (larger)
        g.circle(S / 2, S / 2 + 3, 7).fill({ color: 0xFF4400, alpha: 0.25 });
        g.circle(S / 2, S / 2 + 3, 5).fill({ color: 0xFF6600, alpha: 0.6 });
        g.circle(S / 2, S / 2 + 3, 3).fill({ color: 0xFFAA00, alpha: 0.8 });
        // Anvil
        g.moveTo(S / 2 - 6, S - 6).lineTo(S / 2 + 6, S - 6)
            .lineTo(S / 2 + 4, S - 11).lineTo(S / 2 - 4, S - 11)
            .closePath().fill(0x444444);
        g.rect(S / 2 - 3, S - 11, 6, 1).fill({ color: 0xCCCCCC, alpha: 0.3 });
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x1A3030 });
    } else if (buildingId === 'mine') {
        shadow(m, m, s, s);
        g.rect(m, m, s, s).fill(0x7A6A5A);
        // Dark entrance arch
        g.arc(S / 2, m + 12, 10, Math.PI, 0).fill(0x1A1A1A);
        g.rect(S / 2 - 10, m + 12, 20, s - 12).fill(0x1A1A1A);
        // Wooden support beams
        g.moveTo(m + 3, m + 4).lineTo(m + 3, S - m).stroke({ width: 2.5, color: 0x8B6914 });
        g.moveTo(S - m - 3, m + 4).lineTo(S - m - 3, S - m).stroke({ width: 2.5, color: 0x8B6914 });
        g.moveTo(m + 2, m + 4).lineTo(S - m - 2, m + 4).stroke({ width: 2.5, color: 0x8B6914 });
        // Ore cart
        g.roundRect(S - 13, S - 9, 10, 5, 1).fill(0x8B6914);
        g.circle(S - 11, S - 3, 2.5).fill(0x555555);
        g.circle(S - 5, S - 3, 2.5).fill(0x555555);
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x4A3A2A });
    } else if (buildingId === 'archery_range') {
        shadow(m, m, s, s);
        // Ground
        g.rect(m, m, s, s).fill(0x5A7A1E);
        // Target (larger concentric circles)
        g.circle(S / 2 + 4, S / 2, 10).fill(0xFFFFFF);
        g.circle(S / 2 + 4, S / 2, 8).fill(0xCC0000);
        g.circle(S / 2 + 4, S / 2, 5).fill(0xFFFFFF);
        g.circle(S / 2 + 4, S / 2, 3).fill(0xCC0000);
        g.circle(S / 2 + 4, S / 2, 1).fill(0xFFD700);
        // Wooden posts
        g.moveTo(m + 3, m + 3).lineTo(m + 3, S - m - 3).stroke({ width: 2, color: 0x8B6914 });
        g.moveTo(m + 3, S / 2).lineTo(S / 2 - 7, S / 2).stroke({ width: 1, color: 0xCCCCCC });
        // Arrow stuck in target
        g.moveTo(m + 8, S / 2 - 2).lineTo(S / 2 + 3, S / 2).stroke({ width: 1, color: 0x8B6914 });
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x3A5A10 });
    } else if (buildingId === 'wall') {
        // Stone brick wall with individual blocks
        g.rect(m, m, s, s).fill(0xA8A8A8);
        // Brick pattern: alternating light/dark gray
        for (let row = 0; row < s; row += 4) {
            const isEven = (row / 4) % 2 === 0;
            for (let col = 0; col < s; col += (isEven ? 8 : 8)) {
                const brickX = m + col + (isEven ? 0 : 4);
                if (brickX >= S - m) continue;
                const brickW = Math.min(8, S - m - brickX);
                const brickColor = (row + col) % 16 < 8 ? 0xB8B8B8 : 0x989898;
                g.rect(brickX, m + row, brickW, 4).fill(brickColor);
            }
            // Mortar lines
            g.moveTo(m, m + row).lineTo(S - m, m + row).stroke({ width: 0.5, color: 0x787878 });
        }
        // Top highlight
        g.rect(m, m, s, 1).fill({ color: 0xFFFFFF, alpha: 0.15 });
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x707070 });
    } else if (buildingId === 'watchtower') {
        shadow(S / 2 - 8, m + 4, 16, s - 4);
        // Stone base (wider)
        g.rect(m + 2, S / 2, s - 4, S / 2 - m).fill(0x808890);
        // Tall wooden tower structure
        g.rect(S / 2 - 7, m + 4, 14, S / 2 - 2).fill(0x8B6914);
        // Plank lines
        g.moveTo(S / 2 - 6, m + 10).lineTo(S / 2 + 6, m + 10).stroke({ width: 0.5, color: 0x6A4A0A });
        g.moveTo(S / 2 - 6, m + 16).lineTo(S / 2 + 6, m + 16).stroke({ width: 0.5, color: 0x6A4A0A });
        // Platform at top (wider)
        g.rect(m, m, s, 6).fill(0x6A5A48);
        // Red flag (triangle) at top
        g.moveTo(S - m - 3, m - 1).lineTo(S - m - 3, m - 6).stroke({ width: 1.5, color: 0x8B6914 });
        g.moveTo(S - m - 3, m - 6).lineTo(S - m + 4, m - 3).lineTo(S - m - 3, m).closePath().fill(0xCC0000);
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x505860 });
    } else if (buildingId === 'barracks') {
        shadow(m, m + 3, s, s - 3);
        // Military red-brown building
        g.rect(m, m + 5, s, s - 5).fill(0x8B1A1A);
        g.rect(m - 1, m, s + 2, 7).fill(0x6A0000);
        // Shield symbol (circle with cross)
        g.circle(S / 2, S / 2 + 4, 7).fill(0xFFD700);
        g.circle(S / 2, S / 2 + 4, 5.5).fill(0xDDB200);
        g.moveTo(S / 2 - 5, S / 2 + 4).lineTo(S / 2 + 5, S / 2 + 4).stroke({ width: 1.5, color: 0x8B6914 });
        g.moveTo(S / 2, S / 2 - 1).lineTo(S / 2, S / 2 + 9).stroke({ width: 1.5, color: 0x8B6914 });
        // Strong outline
        g.rect(m, m, s, s).stroke({ width: 1.5, color: 0x4A0000 });
    } else if (buildingId === 'market') {
        shadow(m, m, s, s);
        // Wooden counter base
        g.rect(m, S / 2 - 2, s, S / 2 - m + 2).fill(0xBB8844);
        // Counter top
        g.rect(m, S / 2 - 3, s, 4).fill(0x8B6914);
        // Colorful striped awning — red and yellow
        const awningW = s / 4;
        for (let i = 0; i < 4; i++) {
            const aColor = i % 2 === 0 ? 0xEE3333 : 0xFFDD00;
            g.rect(m + i * awningW, m, awningW, S / 2 - m - 2).fill(aColor);
        }
        // Awning bottom edge shadow
        g.rect(m, S / 2 - 4, s, 2).fill({ color: 0x000000, alpha: 0.15 });
        // Goods on counter (small colored rects)
        g.rect(m + 4, S / 2, 5, 4).fill(0xDD8833);
        g.rect(m + 12, S / 2, 4, 3).fill(0x66AA33);
        g.rect(S - m - 10, S / 2, 5, 4).fill(0xCC6644);
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x6A4420 });
    } else if (buildingId === 'defense_tower') {
        shadow(m, m + 3, s, s - 3);
        // Thick dark stone tower
        g.rect(m, m + 5, s, s - 5).fill(0x606060);
        // Crenellations at top
        for (let i = 0; i < s; i += 5) {
            g.rect(m + i, m, 3, 7).fill(0x505050);
        }
        // Stone texture
        g.rect(m + 2, m + 12, s - 4, 2).fill(0x555555);
        g.rect(m + 2, m + 20, s - 4, 2).fill(0x555555);
        // Arrow slit window
        g.rect(S / 2 - 1, S / 2, 2, 6).fill(0x1A1A1A);
        g.rect(m, m, s, s).stroke({ width: 1.5, color: 0x3A3A3A });
    } else if (buildingId === 'gate') {
        shadow(m, m, s, s);
        // Stone base with brick pattern
        g.rect(m, m, s, s).fill(0xA8A8A8);
        for (let row = 0; row < 6; row++) {
            g.rect(m, m + row * 4, s, 2).fill(row % 2 === 0 ? 0xB0B0B0 : 0x989898);
        }
        // Arch shape
        g.arc(S / 2, m + 12, 9, Math.PI, 0).fill(0x777777);
        // Wooden door
        g.rect(S / 2 - 7, m + 12, 14, s - 12).fill(0x8B6914);
        g.moveTo(S / 2, m + 12).lineTo(S / 2, S - m).stroke({ width: 1, color: 0x6A4A0A });
        // Metal studs (larger)
        g.circle(S / 2 - 4, S / 2 + 2, 2).fill(0x555555);
        g.circle(S / 2 + 4, S / 2 + 2, 2).fill(0x555555);
        g.circle(S / 2 - 4, S / 2 + 8, 2).fill(0x555555);
        g.circle(S / 2 + 4, S / 2 + 8, 2).fill(0x555555);
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x707070 });
    } else if (buildingId === 'gun_smithy') {
        shadow(m, m + 4, s, s - 4);
        // Dark stone building
        g.roundRect(m, m + 4, s, s - 4, 2).fill(0x3A3A3A);
        // Chimney with smoke
        g.rect(S - 8, m, 4, 8).fill(0x4A4A4A);
        g.circle(S - 6, m - 2, 2).fill({ color: 0x999999, alpha: 0.5 });
        g.circle(S - 7, m - 5, 1.5).fill({ color: 0xAAAAAA, alpha: 0.3 });
        // Forge glow (orange)
        g.rect(S / 2 - 4, S / 2 + 2, 8, 5).fill(0x222222);
        g.rect(S / 2 - 3, S / 2 + 3, 6, 3).fill(0xFF6600);
        g.rect(S / 2 - 2, S / 2 + 4, 4, 1).fill(0xFFAA33);
        // Musket on rack (horizontal gun shape)
        g.moveTo(m + 4, m + 8).lineTo(S - m - 4, m + 8).stroke({ width: 2, color: 0x666666 });
        g.moveTo(m + 4, m + 8).lineTo(m + 8, m + 12).stroke({ width: 2.5, color: 0x8B6914 });
        // Second musket
        g.moveTo(m + 4, m + 12).lineTo(S - m - 4, m + 12).stroke({ width: 2, color: 0x555555 });
        // Outline
        g.roundRect(m, m + 4, s, s - 4, 2).stroke({ width: 1, color: 0x555555 });
    } else if (buildingId === 'stable') {
        shadow(m, m + 4, s, s - 4);
        // Wide building with warm brown
        g.rect(m, m + 7, s, s - 7).fill(0xCC6622);
        // Roof
        g.rect(m - 1, m, s + 2, 9).fill(0xA0522D);
        // Large open door
        g.rect(S / 2 - 7, S / 2 - 2, 14, S / 2 - m + 2).fill(0x4A2A10);
        // Hay bale
        g.circle(m + 7, S - 7, 5).fill(0xDAA520);
        g.circle(m + 7, S - 7, 3).fill(0xE8C040);
        // Horseshoe hint
        g.arc(S - 8, S / 2 + 4, 4, Math.PI * 0.2, Math.PI * 0.8).stroke({ width: 1.5, color: 0x888888 });
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x6A3A10 });
    } else if (buildingId === 'citadel') {
        shadow(m, m + 3, s, s - 3);
        // Large imposing dark structure
        g.rect(m, m + 5, s, s - 5).fill(0x2A2A2A);
        // Thick walls
        g.rect(m, m + 5, s, 3).fill(0x444444);
        // Corner towers (larger)
        g.rect(m, m, 8, 10).fill(0x3A3A3A);
        g.rect(S - m - 8, m, 8, 10).fill(0x3A3A3A);
        g.rect(m, S - m - 7, 8, 7).fill(0x3A3A3A);
        g.rect(S - m - 8, S - m - 7, 8, 7).fill(0x3A3A3A);
        // Gold flag at top center
        g.moveTo(S / 2, m - 1).lineTo(S / 2, m - 7).stroke({ width: 1.5, color: 0x8B6914 });
        g.moveTo(S / 2, m - 7).lineTo(S / 2 + 6, m - 4).lineTo(S / 2, m - 1).closePath().fill(0xFFD700);
        // Center emblem
        g.circle(S / 2, S / 2 + 4, 4).fill(0xFFD700);
        g.circle(S / 2, S / 2 + 4, 2.5).fill(0xDDB200);
        g.rect(m, m, s, s).stroke({ width: 2, color: 0x1A1A1A });
    } else if (buildingId === 'catapult') {
        shadow(m, m, s, s);
        // Ground
        g.rect(m, m, s, s).fill(0x5A8C2A);
        // Wooden base frame
        g.rect(S / 2 - 10, S - m - 4, 20, 4).fill(0x8B6914);
        // Wheels
        g.circle(S / 2 - 7, S - m - 1, 3).fill(0x555555);
        g.circle(S / 2 + 7, S - m - 1, 3).fill(0x555555);
        // V-frame supports
        g.moveTo(S / 2, S - m - 6).lineTo(S / 2 - 9, S - m - 2).stroke({ width: 2.5, color: 0x8B6914 });
        g.moveTo(S / 2, S - m - 6).lineTo(S / 2 + 9, S - m - 2).stroke({ width: 2.5, color: 0x8B6914 });
        // Throwing arm (diagonal)
        g.moveTo(S / 2 + 2, S - m - 6).lineTo(S / 2 - 8, m + 3).stroke({ width: 2.5, color: 0x8B6914 });
        // Boulder
        g.circle(S / 2 - 8, m + 3, 5).fill(0x888888);
        g.circle(S / 2 - 8, m + 3, 3).fill(0x999999);
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x3A5A10 });
    } else if (buildingId === 'gold_mine') {
        shadow(m, m + 4, s, s - 4);
        // Rocky golden-brown entrance
        g.roundRect(m, m + 4, s, s - 4, 2).fill(0x8B7355);
        // Mine entrance (dark arch)
        g.arc(S / 2, S / 2 + 4, 8, Math.PI, 0).fill(0x222222);
        g.rect(S / 2 - 8, S / 2 + 4, 16, 8).fill(0x222222);
        // Wooden support beams
        g.moveTo(S / 2 - 9, S / 2 - 2).lineTo(S / 2 - 9, S / 2 + 12).stroke({ width: 2, color: 0x8B6914 });
        g.moveTo(S / 2 + 9, S / 2 - 2).lineTo(S / 2 + 9, S / 2 + 12).stroke({ width: 2, color: 0x8B6914 });
        g.moveTo(S / 2 - 10, S / 2 - 2).lineTo(S / 2 + 10, S / 2 - 2).stroke({ width: 2, color: 0x8B6914 });
        // Gold nuggets / ore
        g.circle(m + 5, m + 8, 3).fill(0xFFD700);
        g.circle(m + 10, m + 6, 2).fill(0xFFC200);
        g.circle(S - m - 6, m + 7, 2.5).fill(0xFFD700);
        // Gold sparkle
        g.circle(m + 5, m + 7, 1).fill({ color: 0xFFFFFF, alpha: 0.6 });
        g.roundRect(m, m + 4, s, s - 4, 2).stroke({ width: 1, color: 0x6B5335 });
    } else if (buildingId === 'tank_factory') {
        shadow(m, m + 2, s, s - 2);
        // Large industrial building (olive/military green)
        g.roundRect(m, m + 2, s, s - 2, 2).fill(0x4A5A30);
        // Roof (corrugated metal look — horizontal lines)
        g.rect(m, m + 2, s, 8).fill(0x555555);
        for (let i = 0; i < s; i += 4) {
            g.rect(m + i, m + 2, 2, 8).fill(0x4A4A4A);
        }
        // Large factory door
        g.rect(S / 2 - 8, S / 2 + 2, 16, 10).fill(0x333333);
        g.rect(S / 2 - 7, S / 2 + 3, 14, 8).fill(0x3A3A3A);
        // Door gap line
        g.moveTo(S / 2, S / 2 + 3).lineTo(S / 2, S / 2 + 11).stroke({ width: 1, color: 0x222222 });
        // Smokestack
        g.rect(S - m - 6, m - 2, 4, 8).fill(0x444444);
        g.circle(S - m - 4, m - 3, 2).fill({ color: 0x888888, alpha: 0.5 });
        g.circle(S - m - 5, m - 6, 1.5).fill({ color: 0x999999, alpha: 0.3 });
        // Military star on side
        g.moveTo(m + 6, S / 2 + 4).lineTo(m + 10, S / 2 + 4).stroke({ width: 1.5, color: 0xCCCC44 });
        g.moveTo(m + 8, S / 2 + 2).lineTo(m + 8, S / 2 + 6).stroke({ width: 1.5, color: 0xCCCC44 });
        g.roundRect(m, m + 2, s, s - 2, 2).stroke({ width: 1, color: 0x3A4A20 });
    } else {
        // Fallback colored rectangle
        const color = BUILDING_COLORS[buildingId] || 0xFFFFFF;
        shadow(m, m, s, s);
        g.rect(m, m, s, s).fill(color);
        g.rect(m, m, s, s).stroke({ width: 1, color: 0x333333 });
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
    revealTiles(gameState.mapData, tileX, tileY, 7, mapContainer);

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
    revealTiles(gameState.mapData, tileX, tileY, 7, mapContainer);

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
            const interval = building.type.productionInterval || 12;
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

        // Wall sprites are always Graphics-based (no texture for walls)
        if (typeof wall.sprite.clear !== 'function') continue;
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

        // Shadow
        wall.sprite.rect(wx + 2, wy + 2, ww, wh).fill({ color: 0x000000, alpha: 0.2 });
        // Stone brick pattern with alternating light/dark
        wall.sprite.rect(wx, wy, ww, wh).fill(0xA8A8A8);
        for (let row = 0; row < wh; row += 4) {
            const isEven = (row / 4) % 2 === 0;
            for (let col = 0; col < ww; col += 8) {
                const brickX = wx + col + (isEven ? 0 : 4);
                if (brickX >= wx + ww) continue;
                const brickW = Math.min(8, wx + ww - brickX);
                const brickColor = (row + col) % 16 < 8 ? 0xB8B8B8 : 0x989898;
                wall.sprite.rect(brickX, wy + row, brickW, Math.min(4, wh - row)).fill(brickColor);
            }
            // Horizontal mortar line
            wall.sprite.moveTo(wx, wy + row).lineTo(wx + ww, wy + row)
                .stroke({ width: 0.5, color: 0x787878 });
        }
        // Top highlight
        wall.sprite.rect(wx, wy, ww, 1).fill({ color: 0xFFFFFF, alpha: 0.15 });
        // Outline
        wall.sprite.rect(wx, wy, ww, wh).stroke({ width: 1, color: 0x707070 });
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
