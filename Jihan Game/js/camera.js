import { CONFIG } from './config.js';

/**
 * Creates a camera object centered on the map center.
 */
export function createCamera() {
    const centerX = (CONFIG.MAP_WIDTH / 2) * CONFIG.TILE_SIZE;
    const centerY = (CONFIG.MAP_HEIGHT / 2) * CONFIG.TILE_SIZE;
    return {
        x: centerX,
        y: centerY,
        zoom: 1.0,
    };
}

/**
 * Updates camera position and zoom based on input.
 * - WASD keys move the camera
 * - Mouse at screen edges scrolls the view
 * - Mouse wheel zooms in/out
 * - Space centers on map center
 */
export function updateCamera(camera, input, dt, screenWidth, screenHeight) {
    const speed = CONFIG.CAMERA_SPEED * CONFIG.TILE_SIZE * dt;
    const threshold = CONFIG.CAMERA_EDGE_THRESHOLD;

    // WASD movement
    let dx = 0;
    let dy = 0;
    if (input.keys['w'] || input.keys['arrowup']) dy -= 1;
    if (input.keys['s'] || input.keys['arrowdown']) dy += 1;
    if (input.keys['a'] || input.keys['arrowleft']) dx -= 1;
    if (input.keys['d'] || input.keys['arrowright']) dx += 1;

    // Edge scrolling
    const mx = input.mouse.x;
    const my = input.mouse.y;
    if (mx < threshold) dx -= 1;
    if (mx > screenWidth - threshold) dx += 1;
    if (my < threshold) dy -= 1;
    if (my > screenHeight - threshold) dy += 1;

    camera.x += dx * speed;
    camera.y += dy * speed;

    // Mouse wheel zoom
    if (input.wheel !== 0) {
        const oldZoom = camera.zoom;
        if (input.wheel < 0) {
            camera.zoom = Math.min(CONFIG.ZOOM_MAX, camera.zoom + CONFIG.ZOOM_STEP);
        } else {
            camera.zoom = Math.max(CONFIG.ZOOM_MIN, camera.zoom - CONFIG.ZOOM_STEP);
        }
        // Adjust camera position so zoom centers on screen center
        const zoomRatio = camera.zoom / oldZoom;
        const viewCenterX = camera.x;
        const viewCenterY = camera.y;
        // Keep the same world point at center after zoom
        // (no adjustment needed since camera.x/y is already the center point)
    }

    // Space to center on map
    if (input.keys[' ']) {
        camera.x = (CONFIG.MAP_WIDTH / 2) * CONFIG.TILE_SIZE;
        camera.y = (CONFIG.MAP_HEIGHT / 2) * CONFIG.TILE_SIZE;
    }

    // Clamp camera to map bounds
    const mapPixelWidth = CONFIG.MAP_WIDTH * CONFIG.TILE_SIZE;
    const mapPixelHeight = CONFIG.MAP_HEIGHT * CONFIG.TILE_SIZE;
    const halfViewW = (screenWidth / camera.zoom) / 2;
    const halfViewH = (screenHeight / camera.zoom) / 2;

    camera.x = Math.max(halfViewW, Math.min(mapPixelWidth - halfViewW, camera.x));
    camera.y = Math.max(halfViewH, Math.min(mapPixelHeight - halfViewH, camera.y));
}

/**
 * Applies camera transform to the map container.
 */
export function applyCamera(camera, mapContainer) {
    mapContainer.scale.set(camera.zoom);
    mapContainer.x = -camera.x * camera.zoom + window.innerWidth / 2;
    mapContainer.y = -camera.y * camera.zoom + window.innerHeight / 2;
}

/**
 * Converts screen coordinates to world (pixel) coordinates.
 */
export function screenToWorld(camera, screenX, screenY, screenWidth, screenHeight) {
    return {
        x: camera.x + (screenX - screenWidth / 2) / camera.zoom,
        y: camera.y + (screenY - screenHeight / 2) / camera.zoom,
    };
}

/**
 * Converts screen coordinates to tile grid coordinates.
 */
export function screenToTile(camera, screenX, screenY, screenWidth, screenHeight) {
    // Convert screen position to world position
    const worldX = camera.x + (screenX - screenWidth / 2) / camera.zoom;
    const worldY = camera.y + (screenY - screenHeight / 2) / camera.zoom;

    const tileX = Math.floor(worldX / CONFIG.TILE_SIZE);
    const tileY = Math.floor(worldY / CONFIG.TILE_SIZE);

    return { x: tileX, y: tileY };
}
