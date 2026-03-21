import { CONFIG } from './config.js';
import { generateMap, createMapContainer } from './map.js';

const app = new PIXI.Application();

const gameState = {
    mapData: null,
    mapContainer: null,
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

    // Generate the map
    gameState.mapData = generateMap();

    // Create and add the map container to the stage
    gameState.mapContainer = createMapContainer(app, gameState.mapData);
    app.stage.addChild(gameState.mapContainer);

    // Center the view on the starting area
    const centerPixelX = (CONFIG.MAP_WIDTH / 2) * CONFIG.TILE_SIZE;
    const centerPixelY = (CONFIG.MAP_HEIGHT / 2) * CONFIG.TILE_SIZE;
    gameState.mapContainer.x = window.innerWidth / 2 - centerPixelX;
    gameState.mapContainer.y = window.innerHeight / 2 - centerPixelY;
}

init();
