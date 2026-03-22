import { CONFIG, BUILDING_TYPES, VILLAGE_STAGES } from './config.js';
import { generateMap, createMapContainer, updateVisibleTiles, revealTiles, setMapTextures } from './map.js';
import { createInput, resetFrameInput } from './input.js';
import { createCamera, updateCamera, applyCamera } from './camera.js';
import { createResourceState, updatePopulation, checkVillageStage } from './resources.js';
import { handleBuildingInput, updateBuildings, updateBuildingHPBars, placeStartingBuilding, setBuildingTextures } from './buildings.js';
import { createDayNightState, updateDayNight, createDayNightOverlay, updateDayNightOverlay } from './daynight.js';
import { createUI, updateUI, showNotification } from './ui.js';
import { updateUnits, setUnitTextures, handleUnitCommands } from './units.js';
import { spawnUnit } from './units.js';
import { updateEnemies, checkRaidWarning, setEnemyTextures } from './enemies.js';
import { saveGame, loadGame, hasSave, deleteSave } from './save.js';
import { loadAssets } from './assets.js';

const app = new PIXI.Application();

const gameState = {
    mapData: null,
    mapContainer: null,
    camera: null,
    input: null,
    resources: createResourceState(),
    buildings: [],
    units: [],
    selectedUnits: [],
    enemies: [],
    population: { current: 2, max: 2 },
    villageStage: 1,
    day: 1,
    timeOfDay: 'day',
    timeRemaining: CONFIG.DAY_DURATION,
    gameSpeed: 1,
    dayNightState: null,
    dayNightOverlay: null,
    ui: null,
    lastRaidDay: 0,
    raidWarning: false,
    _nightStats: null,
};

// Track previous phase for auto-save detection
let _prevPhase = null;

/**
 * Shows title screen for new games. Returns a promise that resolves when clicked.
 */
function showTitleScreen() {
    return new Promise((resolve) => {
        const screen = document.createElement('div');
        screen.id = 'title-screen';

        const title = document.createElement('div');
        title.className = 'title-text';
        title.textContent = '\uB9C8\uC744 \uC804\uB7B5';
        screen.appendChild(title);

        const start = document.createElement('div');
        start.className = 'start-text';
        start.textContent = '\uD074\uB9AD\uD558\uC5EC \uC2DC\uC791';
        screen.appendChild(start);

        document.body.appendChild(screen);

        screen.addEventListener('click', () => {
            screen.remove();
            resolve();
        });
    });
}

/**
 * Shows Continue / New Game overlay. Returns a promise that resolves to 'continue' or 'new'.
 */
function showLoadPrompt() {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.id = 'save-load-overlay';
        overlay.style.cssText = `
            position: fixed; inset: 0; z-index: 9999;
            display: flex; flex-direction: column; align-items: center; justify-content: center;
            background: rgba(0,0,0,0.85);
            font-family: sans-serif; color: #fff;
        `;

        const title = document.createElement('h1');
        title.textContent = 'Save Data Found';
        title.style.cssText = 'margin-bottom: 32px; font-size: 28px;';
        overlay.appendChild(title);

        const btnStyle = `
            padding: 14px 40px; margin: 8px; font-size: 18px; cursor: pointer;
            border: 2px solid #fff; border-radius: 6px; background: transparent; color: #fff;
            transition: background 0.15s;
        `;

        const continueBtn = document.createElement('button');
        continueBtn.textContent = 'Continue';
        continueBtn.style.cssText = btnStyle;
        continueBtn.addEventListener('mouseenter', () => { continueBtn.style.background = 'rgba(255,255,255,0.2)'; });
        continueBtn.addEventListener('mouseleave', () => { continueBtn.style.background = 'transparent'; });
        continueBtn.addEventListener('click', () => { overlay.remove(); resolve('continue'); });

        const newBtn = document.createElement('button');
        newBtn.textContent = 'New Game';
        newBtn.style.cssText = btnStyle;
        newBtn.addEventListener('mouseenter', () => { newBtn.style.background = 'rgba(255,255,255,0.2)'; });
        newBtn.addEventListener('mouseleave', () => { newBtn.style.background = 'transparent'; });
        newBtn.addEventListener('click', () => { overlay.remove(); resolve('new'); });

        overlay.appendChild(continueBtn);
        overlay.appendChild(newBtn);
        document.body.appendChild(overlay);
    });
}

/**
 * Restores game state from save data. Must be called after map and containers are created.
 */
function restoreFromSave(gameState, saveData, mapContainer) {
    // Restore resources (including caps)
    gameState.resources = saveData.resources;

    // Restore population
    gameState.population = saveData.population;

    // Restore village stage
    gameState.villageStage = saveData.villageStage;

    // Restore day/night state
    gameState.dayNightState.day = saveData.day;
    gameState.day = saveData.day;

    // Restore last raid day
    gameState.lastRaidDay = saveData.lastRaidDay;

    // Apply revealed tiles to map
    if (saveData.mapRevealed) {
        for (const [x, y] of saveData.mapRevealed) {
            if (y >= 0 && y < gameState.mapData.length && x >= 0 && x < gameState.mapData[0].length) {
                gameState.mapData[y][x].revealed = true;
                if (mapContainer._fogGraphics && mapContainer._fogGraphics[y] && mapContainer._fogGraphics[y][x]) {
                    mapContainer._fogGraphics[y][x].visible = false;
                    mapContainer._fogGraphics[y][x]._fogActive = false;
                }
            }
        }
    }

    // Recreate buildings
    // Reset population max to base (2) and rebuild from buildings
    gameState.population.max = 2;
    for (const bData of saveData.buildings) {
        const buildingType = BUILDING_TYPES[bData.typeKey];
        if (!buildingType) continue;

        // Use placeStartingBuilding for built buildings, otherwise create manually
        const building = placeStartingBuilding(gameState, bData.tileX, bData.tileY, bData.typeKey, mapContainer);
        if (!building) continue;

        // Restore saved state
        building.built = bData.built;
        building.buildProgress = bData.buildProgress;
        building.level = bData.level;
        building.hp = bData.hp;
        building.maxHp = bData.maxHp;
        building._capsApplied = bData._capsApplied;

        // If not built, show partial alpha
        if (!building.built) {
            if (typeof building.sprite.clear === 'function') {
                // Graphics-based sprite: redraw as placeholder
                const size = CONFIG.TILE_SIZE - 4;
                building.sprite.clear();
                building.sprite.rect(2, 2, size, size).fill({ color: 0xFFFFFF, alpha: 0.7 });
            } else {
                // Texture-based sprite: just set alpha
                building.sprite.alpha = 0.7;
            }
        }
    }

    // Recreate units (reset population.current first since spawnUnit increments it)
    gameState.population.current = 0;
    for (const uData of saveData.units) {
        spawnUnit(gameState, uData.typeKey, uData.x, uData.y);
        // Restore HP after spawn
        const unit = gameState.units[gameState.units.length - 1];
        if (unit) {
            unit.hp = uData.hp;
        }
    }
}

async function init() {
    await app.init({
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: 0x2d5a1b,
        resizeTo: window,
        antialias: false,
    });
    document.getElementById('game-container').appendChild(app.canvas);

    // Check for existing save before setting up the game
    let saveData = null;
    if (hasSave()) {
        const choice = await showLoadPrompt();
        if (choice === 'continue') {
            saveData = loadGame();
        } else {
            deleteSave();
            await showTitleScreen();
        }
    } else {
        await showTitleScreen();
    }

    // Load sprite assets (Kenney packs)
    const textures = await loadAssets();
    if (textures) {
        setMapTextures(textures);
        setBuildingTextures(textures);
        setUnitTextures(textures);
        setEnemyTextures(textures);
    }

    // Set up input handling
    gameState.input = createInput(app.canvas);

    // Generate the map
    gameState.mapData = generateMap();

    // Create and add the map container to the stage
    gameState.mapContainer = createMapContainer(app, gameState.mapData);
    app.stage.addChild(gameState.mapContainer);

    // Create a building layer container between map and UI
    gameState.buildingLayer = new PIXI.Container();
    gameState.buildingLayer.label = 'buildingLayer';
    gameState.mapContainer.addChild(gameState.buildingLayer);

    // Create a unit layer container above buildings
    gameState.unitLayer = new PIXI.Container();
    gameState.unitLayer.label = 'unitLayer';
    gameState.mapContainer.addChild(gameState.unitLayer);

    // Create day/night cycle state and overlay
    gameState.dayNightState = createDayNightState();
    gameState.dayNightOverlay = createDayNightOverlay(app);
    app.stage.addChild(gameState.dayNightOverlay);

    // Create camera centered on map
    gameState.camera = createCamera();

    if (saveData) {
        // Restore from save
        restoreFromSave(gameState, saveData, gameState.mapContainer);
    } else {
        // Place starting hut at map center (free, no cost)
        const centerX = Math.floor(CONFIG.MAP_WIDTH / 2);
        const centerY = Math.floor(CONFIG.MAP_HEIGHT / 2);
        placeStartingBuilding(gameState, centerX, centerY, 'HUT', gameState.mapContainer);
    }

    // Create DOM UI overlay
    gameState.ui = createUI();

    // Apply initial camera position
    applyCamera(gameState.camera, gameState.mapContainer);

    // Initialize phase tracking for auto-save
    _prevPhase = gameState.dayNightState.phase;

    // Start game loop
    app.ticker.add((ticker) => {
        const dt = ticker.deltaTime / 60; // normalize to seconds

        updateCamera(
            gameState.camera,
            gameState.input,
            dt,
            window.innerWidth,
            window.innerHeight
        );

        applyCamera(gameState.camera, gameState.mapContainer);

        // Day/night cycle
        updateDayNight(gameState.dayNightState, gameState, dt);
        updateDayNightOverlay(
            gameState.dayNightOverlay,
            gameState.dayNightState,
            window.innerWidth,
            window.innerHeight
        );

        // Auto-save at dawn
        if (_prevPhase !== 'dawn' && gameState.dayNightState.phase === 'dawn') {
            saveGame(gameState);
        }
        _prevPhase = gameState.dayNightState.phase;

        // Unit selection and commands (before building input so selection works when not building)
        handleUnitCommands(gameState, app);

        // Building input and updates
        handleBuildingInput(gameState, app);
        updateBuildings(gameState, dt);

        // Unit system (auto-production + AI)
        updateUnits(gameState, dt);

        // Enemy system
        updateEnemies(gameState, dt);

        // Building HP bars
        updateBuildingHPBars(gameState);

        // Raid warning during day phase
        if (gameState.timeOfDay === 'day') {
            checkRaidWarning(gameState);
        }

        // Resource production is handled inside updateBuildings
        // Population growth and village stage progression
        updatePopulation(gameState, dt);
        checkVillageStage(gameState, VILLAGE_STAGES, showNotification);

        // Viewport culling
        updateVisibleTiles(gameState.mapContainer, {
            x: gameState.camera.x - (window.innerWidth / gameState.camera.zoom) / 2,
            y: gameState.camera.y - (window.innerHeight / gameState.camera.zoom) / 2,
            width: window.innerWidth,
            height: window.innerHeight,
            zoom: gameState.camera.zoom,
        });

        // Update DOM UI
        updateUI(gameState, dt);

        resetFrameInput(gameState.input);
    });
}

init();
