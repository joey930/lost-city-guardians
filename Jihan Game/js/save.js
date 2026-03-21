const SAVE_KEY = 'village_strategy_save';
const SAVE_VERSION = 1;

export function saveGame(gameState) {
    const data = {
        version: SAVE_VERSION,
        timestamp: Date.now(),
        resources: gameState.resources,
        buildings: gameState.buildings.map(b => ({
            typeKey: b.typeKey,
            tileX: b.tileX,
            tileY: b.tileY,
            built: b.built,
            buildProgress: b.buildProgress,
            level: b.level,
            hp: b.hp,
            maxHp: b.maxHp,
            _capsApplied: b._capsApplied || false,
        })),
        units: gameState.units.map(u => ({
            typeKey: u.typeKey,
            x: u.x,
            y: u.y,
            hp: u.hp,
        })),
        population: gameState.population,
        villageStage: gameState.villageStage,
        day: gameState.dayNightState.day,
        lastRaidDay: gameState.lastRaidDay,
        mapRevealed: serializeRevealed(gameState.mapData),
    };
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
        return true;
    } catch (e) {
        console.error('Save failed:', e);
        return false;
    }
}

// Serialize which tiles are revealed (compact format)
function serializeRevealed(mapData) {
    const revealed = [];
    for (let y = 0; y < mapData.length; y++) {
        for (let x = 0; x < mapData[y].length; x++) {
            if (mapData[y][x].revealed) {
                revealed.push([x, y]);
            }
        }
    }
    return revealed;
}

export function loadGame() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (data.version !== SAVE_VERSION) return null;
        return data;
    } catch (e) {
        console.error('Load failed:', e);
        return null;
    }
}

export function hasSave() {
    return localStorage.getItem(SAVE_KEY) !== null;
}

export function deleteSave() {
    localStorage.removeItem(SAVE_KEY);
}
