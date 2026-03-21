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

export const BUILDING_TYPES = {
    // ─── Stage 1: 오두막 ───
    HUT: {
        id: 'hut', name: '오두막', nameEn: 'Hut', stage: 1,
        cost: { wood: 15 }, size: 1, buildTime: 5,
        production: null, populationAdd: 2,
        description: '주민 거주 공간',
    },
    LUMBER_CAMP: {
        id: 'lumber_camp', name: '벌목소', nameEn: 'Lumber Camp', stage: 1,
        cost: { wood: 10 }, size: 1, buildTime: 6,
        production: { wood: 3 }, populationAdd: 0,
        description: '목재를 생산하는 시설',
    },
    GATHERING_POST: {
        id: 'gathering_post', name: '채집소', nameEn: 'Gathering Post', stage: 1,
        cost: { wood: 10 }, size: 1, buildTime: 6,
        production: { food: 2 }, populationAdd: 0,
        description: '식량을 채집하는 시설',
    },

    // ─── Stage 2: 정착지 ───
    FARM: {
        id: 'farm', name: '농장', nameEn: 'Farm', stage: 2,
        cost: { wood: 25, stone: 10 }, size: 1, buildTime: 10,
        production: { food: 4 }, populationAdd: 0,
        description: '식량을 대량 생산하는 시설',
    },
    QUARRY: {
        id: 'quarry', name: '채석장', nameEn: 'Quarry', stage: 2,
        cost: { wood: 20 }, size: 1, buildTime: 10,
        production: { stone: 3 }, populationAdd: 0,
        description: '석재를 생산하는 시설',
    },
    STORAGE: {
        id: 'storage', name: '저장고', nameEn: 'Storage', stage: 2,
        cost: { wood: 30, stone: 15 }, size: 1, buildTime: 12,
        production: null, populationAdd: 0, capsIncrease: 150,
        description: '자원 저장 한도를 늘려주는 시설',
    },
    HUNTER_HUT: {
        id: 'hunter_hut', name: '사냥꾼 오두막', nameEn: 'Hunter Hut', stage: 2,
        cost: { wood: 20 }, size: 1, buildTime: 10,
        production: { food: 3, leather: 1 }, populationAdd: 0,
        description: '식량과 가죽을 생산하는 시설',
    },

    // ─── Stage 3: 마을 ─── (적 습격 시작, 금 획득 시작)
    MINE: {
        id: 'mine', name: '광산', nameEn: 'Mine', stage: 3,
        cost: { wood: 35, stone: 25 }, size: 1, buildTime: 18,
        production: { iron: 2, gold: 1 }, populationAdd: 0,
        description: '철과 소량의 금을 채굴하는 시설',
    },
    BLACKSMITH: {
        id: 'blacksmith', name: '대장간', nameEn: 'Blacksmith', stage: 3,
        cost: { wood: 35, stone: 30, iron: 10 }, size: 1, buildTime: 18,
        production: null, populationAdd: 0,
        description: '장비 업그레이드를 할 수 있는 시설',
    },
    ARCHERY_RANGE: {
        id: 'archery_range', name: '궁술 훈련장', nameEn: 'Archery Range', stage: 3,
        cost: { wood: 40, stone: 20, leather: 15 }, size: 1, buildTime: 20,
        production: null, populationAdd: 0, produces: 'archer',
        description: '궁병을 훈련하는 시설',
    },
    WALL: {
        id: 'wall', name: '성벽', nameEn: 'Wall', stage: 3,
        cost: { stone: 8 }, size: 1, buildTime: 4,
        production: null, populationAdd: 0,
        defense: { hp: 150 },
        description: '적의 침입을 막는 방벽',
    },
    WATCHTOWER: {
        id: 'watchtower', name: '감시탑', nameEn: 'Watchtower', stage: 3,
        cost: { wood: 25, stone: 25 }, size: 1, buildTime: 15,
        production: null, populationAdd: 0,
        combat: { range: 5, damage: 8 },
        description: '적을 자동으로 공격하는 방어 시설',
    },

    // ─── Stage 4: 도시 ─── (금 본격 사용)
    GOLD_MINE: {
        id: 'gold_mine', name: '금광', nameEn: 'Gold Mine', stage: 4,
        cost: { wood: 50, stone: 40, iron: 15 }, size: 1, buildTime: 22,
        production: { gold: 3 }, populationAdd: 0,
        description: '금을 전문적으로 채굴하는 시설',
    },
    BARRACKS: {
        id: 'barracks', name: '병영', nameEn: 'Barracks', stage: 4,
        cost: { wood: 50, stone: 35, iron: 15 }, size: 1, buildTime: 25,
        production: null, populationAdd: 0, produces: 'militia',
        description: '민병을 훈련하는 시설',
    },
    MARKET: {
        id: 'market', name: '시장', nameEn: 'Market', stage: 4,
        cost: { wood: 40, stone: 30, iron: 10 }, size: 1, buildTime: 20,
        production: { gold: 2 }, productionInterval: 15, populationAdd: 0,
        description: '교역으로 금을 생산하는 시설',
    },
    DEFENSE_TOWER: {
        id: 'defense_tower', name: '방어탑', nameEn: 'Defense Tower', stage: 4,
        cost: { stone: 45, iron: 20 }, size: 1, buildTime: 22,
        production: null, populationAdd: 0,
        combat: { range: 7, damage: 15 },
        description: '강력한 방어 시설',
    },
    GATE: {
        id: 'gate', name: '성문', nameEn: 'Gate', stage: 4,
        cost: { stone: 30, iron: 15 }, size: 1, buildTime: 18,
        production: null, populationAdd: 0,
        defense: { hp: 120 },
        description: '출입을 통제하는 성문',
    },
    GUN_SMITHY: {
        id: 'gun_smithy', name: '총기 제작소', nameEn: 'Gun Smithy', stage: 4,
        cost: { wood: 45, stone: 30, iron: 25 }, size: 1, buildTime: 25,
        production: null, populationAdd: 0, produces: 'musketeer',
        description: '총병을 훈련하는 시설',
    },
    STABLE: {
        id: 'stable', name: '마구간', nameEn: 'Stable', stage: 4,
        cost: { wood: 50, iron: 20, food: 30 }, size: 1, buildTime: 25,
        production: null, populationAdd: 0, produces: 'cavalry',
        description: '기마병을 훈련하는 시설',
    },

    // ─── Stage 5: 요새 ─── (최종 병기)
    CITADEL: {
        id: 'citadel', name: '성채', nameEn: 'Citadel', stage: 5,
        cost: { stone: 80, iron: 50, gold: 30 }, size: 1, buildTime: 35,
        production: null, populationAdd: 0,
        defense: { hp: 800 },
        description: '강력한 최종 방어 시설',
    },
    CATAPULT: {
        id: 'catapult', name: '투석기', nameEn: 'Catapult', stage: 5,
        cost: { wood: 60, iron: 30, gold: 15 }, size: 1, buildTime: 28,
        production: null, populationAdd: 0,
        combat: { range: 9, damage: 35, aoe: true },
        description: '광역 공격이 가능한 공성 무기',
    },
    TANK_FACTORY: {
        id: 'tank_factory', name: '전차 공장', nameEn: 'Tank Factory', stage: 5,
        cost: { wood: 70, stone: 60, iron: 40, gold: 25 }, size: 1, buildTime: 35,
        production: null, populationAdd: 0, produces: 'tank',
        description: '전차를 생산하는 시설',
    },
};

export const UNIT_TYPES = {
    MILITIA: { id: 'militia', name: '민병', hp: 60, attack: 10, defense: 4, speed: 1.5, range: 1, prodTime: 25 },
    ARCHER: { id: 'archer', name: '궁병', hp: 40, attack: 14, defense: 2, speed: 1.2, range: 6, prodTime: 30 },
    MUSKETEER: { id: 'musketeer', name: '총병', hp: 45, attack: 22, defense: 3, speed: 1.0, range: 7, prodTime: 40 },
    CAVALRY: { id: 'cavalry', name: '기마병', hp: 90, attack: 18, defense: 6, speed: 3.0, range: 1, prodTime: 40 },
    TANK: { id: 'tank', name: '전차', hp: 250, attack: 35, defense: 15, speed: 0.7, range: 3, prodTime: 60 },
};

export const VILLAGE_STAGES = {
    HUT: { level: 1, name: '오두막', popReq: 0, buildingReq: 0 },
    SETTLEMENT: { level: 2, name: '정착지', popReq: 5, buildingReq: 3 },
    VILLAGE: { level: 3, name: '마을', popReq: 15, buildingReq: 8 },
    TOWN: { level: 4, name: '도시', popReq: 30, buildingReq: 15 },
    FORTRESS: { level: 5, name: '요새', popReq: 50, buildingReq: 25 },
};
