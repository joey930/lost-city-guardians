export const CONFIG = {
    TILE_SIZE: 32,
    MAP_WIDTH: 64,
    MAP_HEIGHT: 64,
    DAY_DURATION: 150,    // seconds
    NIGHT_DURATION: 30,   // seconds
    GAME_SPEED: 1,
    CAMERA_SPEED: 8,
    CAMERA_EDGE_THRESHOLD: 50,
    ZOOM_MIN: 0.5,
    ZOOM_MAX: 2.0,
    ZOOM_STEP: 0.1,
};

export const TILE_TYPES = {
    GRASS: 0,
    FOREST: 1,
    ROCK: 2,
    WATER: 3,
    MOUNTAIN: 4,
};

export const RESOURCES = {
    WOOD: 'wood',
    STONE: 'stone',
    FOOD: 'food',
    IRON: 'iron',
    GOLD: 'gold',
    LEATHER: 'leather',
};

export const VILLAGE_STAGES = {
    HUT: { level: 1, name: '오두막', popReq: 0, buildingReq: 0 },
    SETTLEMENT: { level: 2, name: '정착지', popReq: 5, buildingReq: 3 },
    VILLAGE: { level: 3, name: '마을', popReq: 15, buildingReq: 8 },
    TOWN: { level: 4, name: '도시', popReq: 30, buildingReq: 15 },
    FORTRESS: { level: 5, name: '요새', popReq: 50, buildingReq: 25 },
};
