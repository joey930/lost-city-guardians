/**
 * Asset loading system for Kenney free asset packs.
 * Loads Tiny Town tilemap spritesheet (16x16 tiles) and Medieval RTS PNGs (64x64).
 * Exports loadAssets() and TEXTURES object.
 */

const TINY_TOWN_SPRITESHEET = 'assets/tiny-town/Tilemap/tilemap_packed.png';
const MEDIEVAL_BASE = 'assets/medieval-rts/PNG/Default size';

/**
 * Cut a 16x16 tile from the Tiny Town spritesheet.
 * Tiles are arranged in a 12-column grid with 1px spacing.
 * Tile index = row * 12 + col. Pixel position: x = col * 17, y = row * 17.
 */
function frameTile(source, col, row) {
    const x = col * 17;
    const y = row * 17;
    return new PIXI.Texture({
        source: source,
        frame: new PIXI.Rectangle(x, y, 16, 16),
    });
}

/**
 * Loads all game textures and returns a TEXTURES object with named references.
 * Returns null if loading fails (game will fall back to Graphics rendering).
 */
export async function loadAssets() {
    try {
        // Load Tiny Town spritesheet
        const tinyTownSheet = await PIXI.Assets.load(TINY_TOWN_SPRITESHEET);

        // Load Medieval RTS individual PNGs
        const medievalPaths = {
            // Structures
            medievalStructure_01: `${MEDIEVAL_BASE}/Structure/medievalStructure_01.png`,
            medievalStructure_05: `${MEDIEVAL_BASE}/Structure/medievalStructure_05.png`,
            medievalStructure_10: `${MEDIEVAL_BASE}/Structure/medievalStructure_10.png`,
            medievalStructure_15: `${MEDIEVAL_BASE}/Structure/medievalStructure_15.png`,
            medievalStructure_20: `${MEDIEVAL_BASE}/Structure/medievalStructure_20.png`,
            // Units
            medievalUnit_01: `${MEDIEVAL_BASE}/Unit/medievalUnit_01.png`,
            medievalUnit_05: `${MEDIEVAL_BASE}/Unit/medievalUnit_05.png`,
            medievalUnit_09: `${MEDIEVAL_BASE}/Unit/medievalUnit_09.png`,
            medievalUnit_13: `${MEDIEVAL_BASE}/Unit/medievalUnit_13.png`,
            // Tiles
            medievalTile_29: `${MEDIEVAL_BASE}/Tile/medievalTile_29.png`,
            // Environment
            medievalEnvironment_01: `${MEDIEVAL_BASE}/Environment/medievalEnvironment_01.png`,
        };

        // Load all medieval assets in parallel
        const medievalTextures = {};
        const entries = Object.entries(medievalPaths);
        const loaded = await Promise.all(
            entries.map(([key, path]) =>
                PIXI.Assets.load(path).catch((err) => {
                    console.warn(`Failed to load asset: ${path}`, err);
                    return null;
                })
            )
        );
        for (let i = 0; i < entries.length; i++) {
            medievalTextures[entries[i][0]] = loaded[i];
        }

        // Build the TEXTURES object
        const TEXTURES = {
            // Terrain tiles (from Tiny Town tilemap_packed.png, 16x16 + 1px spacing)
            grass1: frameTile(tinyTownSheet.source, 0, 0),      // tile_0000
            grass2: frameTile(tinyTownSheet.source, 1, 0),      // tile_0001
            tree1: frameTile(tinyTownSheet.source, 6, 0),       // tile_0006 round tree
            tree2: frameTile(tinyTownSheet.source, 7, 0),       // tile_0007 dark tree
            tree3: frameTile(tinyTownSheet.source, 8, 0),       // tile_0008 pointy tree
            rock: frameTile(tinyTownSheet.source, 0, 4),        // tile_0048 stone
            mountain: frameTile(tinyTownSheet.source, 0, 5),    // tile_0060 stone darker

            // Water (Medieval RTS)
            water: medievalTextures.medievalTile_29,

            // Buildings (Medieval RTS, 64x64)
            hut: medievalTextures.medievalStructure_01,             // red roof house
            lumber_camp: medievalTextures.medievalStructure_20,     // green building
            farm: medievalTextures.medievalStructure_15,            // windmill
            watchtower: medievalTextures.medievalStructure_05,      // stone tower
            barracks: medievalTextures.medievalStructure_10,        // green roof building

            // Units (Medieval RTS, 64x64)
            militia: medievalTextures.medievalUnit_01,    // blue knight
            archer: medievalTextures.medievalUnit_09,     // shield unit
            cavalry: medievalTextures.medievalUnit_05,    // mounted

            // Environment
            bush: medievalTextures.medievalEnvironment_01,
        };

        console.log('Assets loaded successfully');
        return TEXTURES;
    } catch (err) {
        console.warn('Asset loading failed, falling back to Graphics rendering:', err);
        return null;
    }
}
