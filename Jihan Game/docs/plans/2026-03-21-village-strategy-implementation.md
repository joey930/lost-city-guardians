# Village Strategy Simulation — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a top-down 2D village-building strategy game with day/night cycle, resource management, progressive village development, and auto-combat defense system.

**Architecture:** PixiJS v8 renders a 64x64 tile map with camera scrolling. ES modules split logic into map, buildings, resources, units, enemies, day/night, UI, and input. A global `gameState` object drives all systems; localStorage persists saves.

**Tech Stack:** PixiJS v8 (CDN), vanilla JS ES modules, Kenney free assets, no build tools

**Design Doc:** `docs/plans/2026-03-21-village-strategy-game-design.md`

---

### Task 1: Project Scaffold + PixiJS Boot

**Files:**
- Create: `index.html`
- Create: `css/style.css`
- Create: `js/main.js`
- Create: `js/config.js`

**Step 1: Create index.html**

```html
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Village Strategy</title>
    <link rel="stylesheet" href="css/style.css">
</head>
<body>
    <div id="game-container"></div>
    <script src="https://cdn.jsdelivr.net/npm/pixi.js@8/dist/pixi.min.js"></script>
    <script type="module" src="js/main.js"></script>
</body>
</html>
```

**Step 2: Create css/style.css**

```css
* { margin: 0; padding: 0; box-sizing: border-box; }
body { overflow: hidden; background: #000; }
#game-container { width: 100vw; height: 100vh; }
canvas { display: block; }
```

**Step 3: Create js/config.js**

```js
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
```

**Step 4: Create js/main.js — PixiJS app boot**

```js
import { CONFIG } from './config.js';

const app = new PIXI.Application();

async function init() {
    await app.init({
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: 0x2d5a1b,
        resizeTo: window,
        antialias: false,
    });
    document.getElementById('game-container').appendChild(app.canvas);

    // Placeholder text
    const text = new PIXI.Text({ text: 'Village Strategy — Boot OK', style: { fill: 0xffffff, fontSize: 24 } });
    text.x = window.innerWidth / 2 - text.width / 2;
    text.y = window.innerHeight / 2;
    app.stage.addChild(text);
}

init();
```

**Step 5: Verify** — Open `index.html` in browser (via local server). Green background + white text visible.

**Step 6: Commit**

```bash
git add index.html css/ js/
git commit -m "feat: project scaffold with PixiJS v8 boot"
```

---

### Task 2: Tile Map Generation + Rendering

**Files:**
- Create: `js/map.js`
- Modify: `js/main.js`
- Modify: `js/config.js`

**Step 1: Create js/map.js — procedural map generation**

Generate a 64x64 tile map with noise-based terrain. Center area cleared for starting village. Render only visible tiles (viewport culling).

Key functions:
- `generateMap()` — creates 2D array of tile types using simple noise. Center 10x10 area is guaranteed grass. Forests cluster, rocks scatter, water forms small ponds, mountains at edges.
- `createMapContainer(app)` — creates a PIXI.Container with sprite for each tile. Uses colored rectangles initially (asset sprites added later).
- `updateVisibleTiles(camera)` — show/hide tiles based on camera viewport for performance.
- `getTile(x, y)` — returns tile type at grid coordinates.

Fog of war: each tile has a `revealed` boolean. Only tiles within radius of buildings are revealed. Unrevealed tiles render as dark overlay.

**Step 2: Wire map into main.js**

```js
import { generateMap, createMapContainer } from './map.js';

// In init():
const gameState = { map: generateMap() };
const mapContainer = createMapContainer(app, gameState.map);
app.stage.addChild(mapContainer);
```

**Step 3: Verify** — Browser shows a colored grid: green (grass), dark green (forest), gray (rock), blue (water), dark gray (mountain). Center area is clear grass.

**Step 4: Commit**

```bash
git add js/map.js js/main.js
git commit -m "feat: procedural tile map generation and rendering"
```

---

### Task 3: Camera System

**Files:**
- Create: `js/camera.js`
- Create: `js/input.js`
- Modify: `js/main.js`

**Step 1: Create js/camera.js**

Camera tracks position and zoom. Clamps to map bounds. Provides `worldToScreen` and `screenToWorld` coordinate conversion.

Key functions:
- `createCamera()` — returns camera state object `{ x, y, zoom }`
- `updateCamera(camera, input, dt)` — moves camera based on WASD/edge scroll, applies zoom
- `applyCamera(camera, mapContainer)` — sets mapContainer position and scale
- `centerOn(camera, worldX, worldY)` — center camera on world position
- `screenToTile(camera, screenX, screenY)` — convert screen coords to tile grid coords

**Step 2: Create js/input.js**

Track keyboard state, mouse position, mouse clicks, and scroll wheel.

```js
export function createInput(canvas) {
    const state = {
        keys: {},
        mouse: { x: 0, y: 0, clicked: false, tileX: -1, tileY: -1 },
        wheel: 0,
    };
    // addEventListener for keydown, keyup, mousemove, mousedown, mouseup, wheel
    return state;
}
```

**Step 3: Wire into main.js game loop**

```js
app.ticker.add((ticker) => {
    const dt = ticker.deltaTime / 60;
    updateCamera(camera, input, dt);
    applyCamera(camera, mapContainer);
});
```

**Step 4: Verify** — WASD scrolls the map. Mouse wheel zooms. Space centers on map middle. Camera stops at map edges.

**Step 5: Commit**

```bash
git add js/camera.js js/input.js js/main.js
git commit -m "feat: camera system with WASD scroll, zoom, and edge detection"
```

---

### Task 4: Game State + Resource System

**Files:**
- Create: `js/resources.js`
- Modify: `js/main.js`
- Modify: `js/config.js`

**Step 1: Define building configs in config.js**

Add `BUILDING_TYPES` object with all buildings: id, name, stage requirement, cost (resource map), size, buildTime, production (what it produces per cycle), populationAdd, description.

**Step 2: Create js/resources.js**

```js
export function createResourceState() {
    return {
        wood: 50, stone: 0, food: 30, iron: 0, gold: 0, leather: 0,
        caps: { wood: 200, stone: 200, food: 200, iron: 100, gold: 100, leather: 100 },
    };
}

export function canAfford(resources, cost) { ... }
export function spendResources(resources, cost) { ... }
export function addResource(resources, type, amount) { ... }
export function getStorageCap(resources, type) { ... }
```

**Step 3: Initialize gameState in main.js**

```js
const gameState = {
    map: generateMap(),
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
};
```

**Step 4: Verify** — Console log gameState, confirm resource values.

**Step 5: Commit**

```bash
git add js/resources.js js/main.js js/config.js
git commit -m "feat: game state initialization and resource system"
```

---

### Task 5: Building Placement System

**Files:**
- Create: `js/buildings.js`
- Modify: `js/main.js`
- Modify: `js/map.js`

**Step 1: Create js/buildings.js**

Key functions:
- `selectBuilding(buildingType)` — enter placement mode, show ghost sprite following mouse
- `canPlaceBuilding(map, buildings, tileX, tileY, buildingType)` — check tile is grass, not occupied, revealed
- `placeBuilding(gameState, tileX, tileY, buildingType)` — deduct resources, add building to list, start build timer
- `updateBuildings(gameState, dt)` — tick build timers, tick production timers, generate resources
- `renderBuildingGhost(camera, input, selectedBuilding)` — green/red overlay at cursor position

Building object structure:
```js
{
    type: 'lumber_camp',
    tileX: 30, tileY: 32,
    built: false,
    buildProgress: 0,
    buildTime: 5,
    level: 1,
}
```

**Step 2: Place starting hut at map center**

In main.js init, auto-place the starting hut at center tile.

**Step 3: Wire building placement to click**

- Number keys 1~9 select building type from available buildings
- Left click places if valid
- Right click or Escape cancels placement mode

**Step 4: Update map.js** — reveal fog around placed buildings (radius 5 tiles).

**Step 5: Verify** — Press 1 to select hut, see green ghost on valid tiles, click to place. Resources deducted. Fog clears around building.

**Step 6: Commit**

```bash
git add js/buildings.js js/main.js js/map.js
git commit -m "feat: building placement system with ghost preview and fog reveal"
```

---

### Task 6: Day/Night Cycle

**Files:**
- Create: `js/daynight.js`
- Modify: `js/main.js`

**Step 1: Create js/daynight.js**

```js
export function createDayNightState() {
    return { phase: 'day', timer: CONFIG.DAY_DURATION, day: 1 };
}

export function updateDayNight(state, gameState, dt) {
    state.timer -= dt * gameState.gameSpeed;
    if (state.timer <= 0) {
        if (state.phase === 'day') {
            state.phase = 'night';
            state.timer = CONFIG.NIGHT_DURATION;
        } else if (state.phase === 'night') {
            state.phase = 'dawn';
            state.timer = 5; // 5 second summary
        } else {
            state.phase = 'day';
            state.timer = CONFIG.DAY_DURATION;
            state.day++;
        }
    }
}

export function getDayNightTint(state) {
    // Returns color tint: day=warm white, night=dark blue, dawn=orange
}
```

**Step 2: Apply tint overlay to map**

Create a full-screen semi-transparent rectangle that changes color/opacity based on phase. Night = dark blue overlay. Dawn = warm orange fade.

**Step 3: Wire into game loop**

```js
app.ticker.add((ticker) => {
    updateDayNight(dayNightState, gameState, dt);
    // apply tint
});
```

**Step 4: Verify** — Time passes, screen tint changes. Day counter increments. Dawn shows briefly.

**Step 5: Commit**

```bash
git add js/daynight.js js/main.js
git commit -m "feat: day/night cycle with visual tint transitions"
```

---

### Task 7: UI — HUD, Resource Bar, Building Panel

**Files:**
- Create: `js/ui.js`
- Modify: `js/main.js`
- Modify: `css/style.css`

**Step 1: Create js/ui.js**

Build UI as HTML overlay (not PixiJS) for crisp text and easy styling.

Key elements:
- **Top resource bar:** Icons + counts for all 6 resources
- **Bottom building panel:** Grid of available buildings (filtered by village stage), hotkey labels
- **Bottom-right:** Minimap canvas (64x64 pixel representation of map)
- **Bottom-right:** Day/Night indicator + Day count
- **Bottom-right:** Speed controls (1x, 2x, 3x buttons)
- **Center-top:** Notification area for fade-in/out alerts
- **Selection panel:** Shows info when a building is clicked (name, level, production, upgrade button)

Functions:
- `createUI()` — generate all DOM elements
- `updateUI(gameState)` — refresh resource counts, day info, building availability
- `showNotification(message, duration)` — fade in/out notification
- `updateMinimap(gameState)` — redraw minimap canvas

**Step 2: Style in css/style.css**

Dark semi-transparent panels, pixel-friendly font, clean layout matching design spec.

**Step 3: Wire into game loop**

```js
app.ticker.add(() => {
    updateUI(gameState);
});
```

**Step 4: Verify** — Resource bar shows at top with correct values. Building panel at bottom shows stage-1 buildings. Day counter visible. Speed buttons work.

**Step 5: Commit**

```bash
git add js/ui.js css/style.css js/main.js
git commit -m "feat: HUD with resource bar, building panel, minimap, and notifications"
```

---

### Task 8: Resource Production + Population Growth

**Files:**
- Modify: `js/buildings.js`
- Modify: `js/resources.js`
- Modify: `js/main.js`

**Step 1: Implement production ticks in buildings.js**

Each built production building generates resources every N seconds:
- Lumber Camp: +3 wood / 10s
- Gathering Post: +2 food / 10s
- Farm: +5 food / 10s
- Quarry: +3 stone / 10s
- Hunter's Hut: +3 food, +1 leather / 10s
- Mine: +2 iron / 10s
- Market: +1 gold / 15s

**Step 2: Population growth**

- Each hut adds +2 max population
- Population grows by 1 every 30s if food > 50% capacity
- Food consumed: 1 per person per 30s
- If food hits 0, population slowly decreases

**Step 3: Village stage auto-upgrade**

Check population and building count against VILLAGE_STAGES thresholds. Auto-promote with notification ("마을이 정착지로 발전했습니다!").

**Step 4: Storage cap increase**

Each Storage building adds +100 to all resource caps.

**Step 5: Verify** — Place lumber camp, watch wood increase. Place huts, population grows. Hit stage 2 threshold, notification appears, new buildings unlock in panel.

**Step 6: Commit**

```bash
git add js/buildings.js js/resources.js js/main.js
git commit -m "feat: resource production, population growth, and village stage progression"
```

---

### Task 9: Unit System

**Files:**
- Create: `js/units.js`
- Modify: `js/main.js`
- Modify: `js/config.js`

**Step 1: Define unit types in config.js**

```js
export const UNIT_TYPES = {
    MILITIA: { name: '민병', hp: 50, attack: 8, defense: 3, speed: 1.5, range: 1, prodTime: 15 },
    ARCHER: { name: '궁병', hp: 35, attack: 12, defense: 2, speed: 1.2, range: 5, prodTime: 20 },
    CAVALRY: { name: '기마병', hp: 70, attack: 15, defense: 5, speed: 3.0, range: 1, prodTime: 25 },
};
```

**Step 2: Create js/units.js**

Key functions:
- `spawnUnit(gameState, unitType, x, y)` — create unit at position
- `updateUnits(gameState, dt)` — AI: patrol during day, engage nearest enemy at night
- `unitAttack(unit, target)` — deal damage, check death
- `renderUnits(unitContainer, units, camera)` — draw unit sprites

Unit AI states: `idle` → `patrol` → `chase` → `attack` → `return`
- Day: patrol around village center in random radius
- Night: if enemy in detection range (6 tiles), chase and attack
- Archers on towers: stationary, increased range

**Step 3: Auto-production from military buildings**

Barracks produces militia, Archery Range produces archers, Stable produces cavalry. One at a time, using population slot.

**Step 4: Verify** — Build archery range (stage 3), archers spawn and patrol. Visual confirmation.

**Step 5: Commit**

```bash
git add js/units.js js/main.js js/config.js
git commit -m "feat: unit system with auto-production and patrol AI"
```

---

### Task 10: Enemy System + Raids

**Files:**
- Create: `js/enemies.js`
- Modify: `js/main.js`
- Modify: `js/daynight.js`

**Step 1: Create js/enemies.js**

Key functions:
- `shouldRaid(gameState)` — returns true if village stage >= 3 and 3~5 days since last raid
- `spawnRaid(gameState)` — pick random map edge, spawn wave of enemies based on village stage
- `updateEnemies(gameState, dt)` — enemy AI: move toward village center, attack buildings/units in path
- `enemyAttack(enemy, target)` — damage buildings or units

Enemy AI: move toward village center (pathfinding: simple A* or direct walk avoiding water/mountain). If wall encountered, attack wall. If unit nearby, engage.

**Step 2: Raid warning system**

During daytime before a raid night: trigger "정찰병이 발견되었습니다!" notification. Set `gameState.raidWarning = true`.

**Step 3: Wire into day/night transition**

```js
// In daynight.js, when transitioning to night:
if (shouldRaid(gameState)) {
    spawnRaid(gameState);
}
```

**Step 4: Dawn summary**

After night phase, show summary: enemies killed, buildings damaged, units lost.

**Step 5: Verify** — Reach stage 3, wait for raid. Enemies appear from edge, attack village. Units engage. Dawn shows summary.

**Step 6: Commit**

```bash
git add js/enemies.js js/main.js js/daynight.js
git commit -m "feat: enemy raid system with wave scaling and dawn summary"
```

---

### Task 11: Defense Buildings — Walls, Towers, Gates

**Files:**
- Modify: `js/buildings.js`
- Modify: `js/enemies.js`
- Modify: `js/units.js`

**Step 1: Wall mechanics**

- Walls are placed per-tile, visually connect to adjacent walls (auto-tiling)
- Enemies must attack walls (HP: 100) to break through or path around
- Wall segments rendered with connected textures (horizontal, vertical, corner, T, cross)

**Step 2: Tower mechanics**

- Watchtower: auto-attacks enemies within 4-tile range, damage 5/s
- Defense Tower: 6-tile range, damage 10/s
- Archers garrisoned in towers get +2 range bonus

**Step 3: Gate mechanics**

- Placed on wall segments
- Allied units pass through, enemies must break it
- Gate HP: 80

**Step 4: Catapult mechanics**

- AoE attack: hits 3x3 tile area
- Slow fire rate (every 3s), high damage (25)
- Range: 8 tiles

**Step 5: Update enemy pathfinding**

Enemies check for walls. If wall in path, either attack it or path around (whichever is shorter).

**Step 6: Verify** — Build walls around village. Enemies approach, attack walls. Towers shoot. Gates let allies through.

**Step 7: Commit**

```bash
git add js/buildings.js js/enemies.js js/units.js
git commit -m "feat: defense buildings — walls, towers, gates, catapult with enemy interaction"
```

---

### Task 12: Save/Load System

**Files:**
- Create: `js/save.js`
- Modify: `js/main.js`

**Step 1: Create js/save.js**

```js
const SAVE_KEY = 'village_strategy_save';

export function saveGame(gameState) {
    const data = {
        version: 1,
        timestamp: Date.now(),
        resources: gameState.resources,
        buildings: gameState.buildings,
        units: gameState.units.map(u => ({ type: u.type, x: u.x, y: u.y, hp: u.hp })),
        population: gameState.population,
        villageStage: gameState.villageStage,
        day: gameState.dayNight.day,
        mapSeed: gameState.mapSeed,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}

export function loadGame() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
}

export function hasSave() {
    return localStorage.getItem(SAVE_KEY) !== null;
}

export function deleteSave() {
    localStorage.removeItem(SAVE_KEY);
}
```

**Step 2: Auto-save every dawn**

After dawn summary, auto-save.

**Step 3: Load on startup**

If save exists, show "Continue" / "New Game" choice. Load restores full gameState.

**Step 4: Verify** — Play a few days, refresh browser. Game resumes from last dawn.

**Step 5: Commit**

```bash
git add js/save.js js/main.js
git commit -m "feat: localStorage save/load with auto-save at dawn"
```

---

### Task 13: Kenney Asset Integration

**Files:**
- Create: `assets/` directory with downloaded sprites
- Modify: `js/map.js` — replace colored rectangles with tile sprites
- Modify: `js/buildings.js` — building sprites
- Modify: `js/units.js` — unit sprites
- Modify: `js/enemies.js` — enemy sprites

**Step 1: Download and organize Kenney assets**

Use Kenney's free packs:
- "Tiny Town" or "Micro Roguelike" for tiles and buildings
- "Tiny Dungeon" for characters/enemies

Organize into `assets/tiles/`, `assets/buildings/`, `assets/units/`, `assets/enemies/`.

**Step 2: Create sprite mappings**

Map each tile type, building type, unit type, and enemy type to specific sprite file/frame.

**Step 3: Replace placeholder graphics**

- Map tiles: grass, tree, rock, water, mountain sprites
- Buildings: unique sprite per building type
- Units: small character sprites with directional facing
- Enemies: distinct enemy sprites (bandit, soldier, cavalry)

**Step 4: Verify** — Full visual pass. All placeholder rectangles replaced with proper sprites.

**Step 5: Commit**

```bash
git add assets/ js/map.js js/buildings.js js/units.js js/enemies.js
git commit -m "feat: Kenney asset integration — tiles, buildings, units, enemies"
```

---

### Task 14: Polish — Sounds, Particles, Balance

**Files:**
- Modify: `js/config.js` — balance numbers
- Modify: `js/ui.js` — polish notifications, transitions
- Modify: `js/daynight.js` — smooth tint transitions
- Modify: all as needed

**Step 1: Balance pass**

- Adjust resource production rates so progression feels smooth
- Tune enemy wave difficulty curve
- Ensure stage transitions happen at satisfying intervals
- Test full playthrough from stage 1 to 5

**Step 2: UI polish**

- Smooth notification fade animations
- Building placement sound feedback (CSS/JS)
- Selection highlight effects
- Minimap enemy dots during raids (red blinking)

**Step 3: Day/night transition polish**

- Gradual sky color transition (not abrupt)
- Stars at night (small white dots on tint overlay)
- Sunrise/sunset glow effects

**Step 4: Verify** — Full playthrough feels good. Progression is satisfying. Combat is exciting.

**Step 5: Commit**

```bash
git add -A
git commit -m "feat: polish pass — balance, UI transitions, day/night effects"
```

---

## Task Dependency Graph

```
Task 1 (Scaffold)
  └→ Task 2 (Map)
      └→ Task 3 (Camera)
          └→ Task 4 (Game State + Resources)
              ├→ Task 5 (Building Placement)
              │   └→ Task 8 (Production + Population)
              │       └→ Task 9 (Units)
              │           └→ Task 10 (Enemies + Raids)
              │               └→ Task 11 (Defense Buildings)
              ├→ Task 6 (Day/Night)
              └→ Task 7 (UI/HUD)
Task 12 (Save/Load) — after Task 8
Task 13 (Assets) — after Task 11
Task 14 (Polish) — after all
```

## Estimated Task Count: 14 tasks, each 15-30 min implementation
