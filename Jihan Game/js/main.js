import { CONFIG, VILLAGE_STAGES } from './config.js';
import { generateMap, createMapContainer, updateVisibleTiles } from './map.js';
import { createInput, resetFrameInput } from './input.js';
import { createCamera, updateCamera, applyCamera } from './camera.js';
import { createResourceState, updatePopulation, checkVillageStage } from './resources.js';
import { handleBuildingInput, updateBuildings, placeStartingBuilding } from './buildings.js';
import { createDayNightState, updateDayNight, createDayNightOverlay, updateDayNightOverlay } from './daynight.js';
import { createUI, updateUI, showNotification } from './ui.js';
import { updateUnits } from './units.js';
import { updateEnemies, checkRaidWarning } from './enemies.js';

const app = new PIXI.Application();

const gameState = {
    mapData: null,
    mapContainer: null,
    camera: null,
    input: null,
    resources: createResourceState(),
    buildings: [],
    units: [],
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

async function init() {
    await app.init({
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: 0x1a1a2e,
        resizeTo: window,
        antialias: false,
    });
    document.getElementById('game-container').appendChild(app.canvas);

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

    // Place starting hut at map center (free, no cost)
    const centerX = Math.floor(CONFIG.MAP_WIDTH / 2);
    const centerY = Math.floor(CONFIG.MAP_HEIGHT / 2);
    placeStartingBuilding(gameState, centerX, centerY, 'HUT', gameState.mapContainer);

    // Create DOM UI overlay
    gameState.ui = createUI();

    // Apply initial camera position
    applyCamera(gameState.camera, gameState.mapContainer);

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

        // Building input and updates
        handleBuildingInput(gameState, app);
        updateBuildings(gameState, dt);

        // Unit system (auto-production + AI)
        updateUnits(gameState, dt);

        // Enemy system
        updateEnemies(gameState, dt);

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
