import { CONFIG, BUILDING_TYPES, UNIT_TYPES, VILLAGE_STAGES } from './config.js';
import { getAvailableBuildings, selectBuilding, getSelectedBuilding } from './buildings.js';

const RESOURCE_ICONS = {
    wood: '\u{1FAB5}',
    stone: '\u{1FAA8}',
    food: '\u{1F33E}',
    iron: '\u26CF\uFE0F',
    gold: '\u{1F4B0}',
    leather: '\u{1F98C}',
};

const PHASE_ICONS = {
    day: '\u2600\uFE0F',
    night: '\u{1F319}',
    dawn: '\u{1F305}',
};

let lastVillageStage = -1;
let minimapTimer = 0;
let notificationTimeout = null;

/**
 * Creates the full HTML DOM UI overlay. Returns a ui object with references.
 */
export function createUI() {
    // Root overlay container
    const overlay = document.createElement('div');
    overlay.id = 'ui-overlay';
    document.body.appendChild(overlay);

    // ─── Top Resource Bar ───
    const resourceBar = document.createElement('div');
    resourceBar.id = 'resource-bar';
    overlay.appendChild(resourceBar);

    const resourceEls = {};
    const resourceKeys = ['wood', 'stone', 'food', 'iron', 'gold', 'leather'];
    for (const key of resourceKeys) {
        const item = document.createElement('div');
        item.className = 'resource-item';
        const icon = document.createElement('span');
        icon.className = 'resource-icon';
        icon.textContent = RESOURCE_ICONS[key];
        const value = document.createElement('span');
        value.className = 'resource-value';
        value.textContent = '0/0';
        item.appendChild(icon);
        item.appendChild(value);
        resourceBar.appendChild(item);
        resourceEls[key] = value;
    }

    // ─── Center-Top Notification Area ───
    const notification = document.createElement('div');
    notification.id = 'notification';
    overlay.appendChild(notification);

    // ─── Selection Info Panel (Bottom-Center, above building panel) ───
    const selectionPanel = document.createElement('div');
    selectionPanel.id = 'selection-panel';
    selectionPanel.style.display = 'none';
    overlay.appendChild(selectionPanel);

    // ─── Bottom Building Panel ───
    const buildingPanelOuter = document.createElement('div');
    buildingPanelOuter.id = 'building-panel-outer';
    overlay.appendChild(buildingPanelOuter);

    // Scroll left button
    const scrollLeftBtn = document.createElement('button');
    scrollLeftBtn.className = 'panel-scroll-btn panel-scroll-left';
    scrollLeftBtn.textContent = '\u25C0';
    scrollLeftBtn.style.display = 'none';
    buildingPanelOuter.appendChild(scrollLeftBtn);

    const buildingPanel = document.createElement('div');
    buildingPanel.id = 'building-panel';
    buildingPanelOuter.appendChild(buildingPanel);

    // Scroll right button
    const scrollRightBtn = document.createElement('button');
    scrollRightBtn.className = 'panel-scroll-btn panel-scroll-right';
    scrollRightBtn.textContent = '\u25B6';
    scrollRightBtn.style.display = 'none';
    buildingPanelOuter.appendChild(scrollRightBtn);

    // Scroll button logic
    scrollLeftBtn.addEventListener('click', () => {
        buildingPanel.scrollBy({ left: -200, behavior: 'smooth' });
    });
    scrollRightBtn.addEventListener('click', () => {
        buildingPanel.scrollBy({ left: 200, behavior: 'smooth' });
    });

    // ─── Bottom-Right Info Panel ───
    const infoPanel = document.createElement('div');
    infoPanel.id = 'info-panel';
    overlay.appendChild(infoPanel);

    const dayNightEl = document.createElement('div');
    dayNightEl.className = 'info-row';
    dayNightEl.id = 'info-daynight';
    infoPanel.appendChild(dayNightEl);

    const dayEl = document.createElement('div');
    dayEl.className = 'info-row';
    dayEl.id = 'info-day';
    infoPanel.appendChild(dayEl);

    const timerEl = document.createElement('div');
    timerEl.className = 'info-row';
    timerEl.id = 'info-timer';
    infoPanel.appendChild(timerEl);

    const speedRow = document.createElement('div');
    speedRow.className = 'info-row speed-row';
    speedRow.id = 'info-speed';
    const speedLabel = document.createElement('span');
    speedLabel.textContent = '\u{1F3AC} ';
    speedRow.appendChild(speedLabel);

    const speedButtons = {};
    for (const spd of [1, 2, 3]) {
        const btn = document.createElement('button');
        btn.className = 'speed-btn';
        btn.textContent = `${spd}x`;
        btn.dataset.speed = spd;
        if (spd === 1) btn.classList.add('active');
        speedRow.appendChild(btn);
        speedButtons[spd] = btn;
    }
    infoPanel.appendChild(speedRow);

    const stageEl = document.createElement('div');
    stageEl.className = 'info-row';
    stageEl.id = 'info-stage';
    infoPanel.appendChild(stageEl);

    const popEl = document.createElement('div');
    popEl.className = 'info-row';
    popEl.id = 'info-pop';
    infoPanel.appendChild(popEl);

    // Unit count row
    const unitCountEl = document.createElement('div');
    unitCountEl.className = 'info-row';
    unitCountEl.id = 'info-units';
    infoPanel.appendChild(unitCountEl);

    // Keyboard shortcuts hint
    const shortcutsEl = document.createElement('div');
    shortcutsEl.className = 'info-row shortcuts-hint';
    shortcutsEl.textContent = 'WASD: Move | Scroll: Zoom | Space: Center | 1-9: Build | Esc: Cancel';
    infoPanel.appendChild(shortcutsEl);

    // ─── Minimap ───
    const minimapContainer = document.createElement('div');
    minimapContainer.id = 'minimap-container';
    overlay.appendChild(minimapContainer);

    const minimapCanvas = document.createElement('canvas');
    minimapCanvas.id = 'minimap-canvas';
    minimapCanvas.width = 128;
    minimapCanvas.height = 128;
    minimapContainer.appendChild(minimapCanvas);

    // ─── Tooltip ───
    const tooltip = document.createElement('div');
    tooltip.id = 'building-tooltip';
    overlay.appendChild(tooltip);

    const ui = {
        overlay,
        resourceBar,
        resourceEls,
        notification,
        selectionPanel,
        buildingPanel,
        buildingPanelOuter,
        scrollLeftBtn,
        scrollRightBtn,
        infoPanel,
        dayNightEl,
        dayEl,
        timerEl,
        speedButtons,
        stageEl,
        popEl,
        unitCountEl,
        minimapCanvas,
        tooltip,
    };

    // Speed button event listeners
    for (const spd of [1, 2, 3]) {
        speedButtons[spd].addEventListener('click', () => {
            // Will be connected to gameState in updateUI
            speedButtons[spd]._pendingSpeed = spd;
        });
    }

    return ui;
}

/**
 * Rebuilds the building panel buttons based on available buildings for the current stage.
 */
function rebuildBuildingPanel(ui, villageStage) {
    const panel = ui.buildingPanel;
    panel.innerHTML = '';

    const available = getAvailableBuildings(villageStage);
    available.forEach((bt, index) => {
        const btn = document.createElement('button');
        btn.className = 'building-btn';
        btn.dataset.key = bt.key;

        const hotkey = document.createElement('span');
        hotkey.className = 'building-hotkey';
        hotkey.textContent = index < 9 ? `${index + 1}` : '';

        const name = document.createElement('span');
        name.className = 'building-name';
        name.textContent = bt.name;

        const cost = document.createElement('span');
        cost.className = 'building-cost';
        cost.textContent = Object.entries(bt.cost)
            .map(([r, v]) => `${RESOURCE_ICONS[r]}${v}`)
            .join(' ');

        btn.appendChild(hotkey);
        btn.appendChild(name);
        btn.appendChild(cost);

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            selectBuilding(bt.key);
        });

        // Tooltip on hover
        btn.addEventListener('mouseenter', (e) => {
            ui.tooltip.textContent = `${bt.name} — ${bt.description}`;
            ui.tooltip.style.display = 'block';
        });
        btn.addEventListener('mousemove', (e) => {
            ui.tooltip.style.left = `${e.clientX}px`;
            ui.tooltip.style.top = `${e.clientY - 40}px`;
        });
        btn.addEventListener('mouseleave', () => {
            ui.tooltip.style.display = 'none';
        });

        panel.appendChild(btn);
    });

    lastVillageStage = villageStage;

    // Show/hide scroll buttons if more than 9 buildings
    updateScrollButtons(ui, available.length);
}

/**
 * Show or hide building panel scroll buttons based on count.
 */
function updateScrollButtons(ui, count) {
    if (count > 9) {
        ui.scrollLeftBtn.style.display = 'flex';
        ui.scrollRightBtn.style.display = 'flex';
    } else {
        ui.scrollLeftBtn.style.display = 'none';
        ui.scrollRightBtn.style.display = 'none';
    }
}

/**
 * Gets the village stage name from VILLAGE_STAGES config.
 */
function getStageName(level) {
    for (const [, stage] of Object.entries(VILLAGE_STAGES)) {
        if (stage.level === level) return stage.name;
    }
    return '???';
}

/**
 * Renders the minimap onto the minimap canvas.
 */
function renderMinimap(ui, gameState) {
    const canvas = ui.minimapCanvas;
    const ctx = canvas.getContext('2d');
    const { MAP_WIDTH, MAP_HEIGHT, TILE_SIZE } = CONFIG;
    const mapData = gameState.mapData;

    if (!mapData) return;

    const pxPerTile = canvas.width / MAP_WIDTH;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Tile colors mapping
    const tileColors = {
        0: '#4a8c2a', // GRASS
        1: '#2d5a1b', // FOREST
        2: '#808080', // ROCK
        3: '#2980b9', // WATER
        4: '#5a5a5a', // MOUNTAIN
    };

    // Draw tiles
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            const tile = mapData[y][x];
            if (tile.revealed) {
                ctx.fillStyle = tileColors[tile.type] || '#000';
            } else {
                ctx.fillStyle = '#111';
            }
            ctx.fillRect(
                x * pxPerTile,
                y * pxPerTile,
                Math.ceil(pxPerTile),
                Math.ceil(pxPerTile)
            );
        }
    }

    // Draw buildings as white dots
    ctx.fillStyle = '#fff';
    for (const b of gameState.buildings) {
        ctx.fillRect(
            b.tileX * pxPerTile,
            b.tileY * pxPerTile,
            Math.max(2, pxPerTile),
            Math.max(2, pxPerTile)
        );
    }

    // Draw camera viewport as white rectangle outline
    const camera = gameState.camera;
    if (camera) {
        const halfW = (window.innerWidth / camera.zoom) / 2;
        const halfH = (window.innerHeight / camera.zoom) / 2;
        const vx = ((camera.x - halfW) / TILE_SIZE) * pxPerTile;
        const vy = ((camera.y - halfH) / TILE_SIZE) * pxPerTile;
        const vw = ((halfW * 2) / TILE_SIZE) * pxPerTile;
        const vh = ((halfH * 2) / TILE_SIZE) * pxPerTile;

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.strokeRect(vx, vy, vw, vh);
    }
}

/**
 * Called each frame to update UI elements.
 */
export function updateUI(gameState, dt) {
    const ui = gameState.ui;
    if (!ui) return;

    // ─── Resource counts ───
    const res = gameState.resources;
    for (const key of ['wood', 'stone', 'food', 'iron', 'gold', 'leather']) {
        ui.resourceEls[key].textContent = `${Math.floor(res[key])}/${res.caps[key]}`;
    }

    // ─── Day/Night info ───
    const dns = gameState.dayNightState;
    if (dns) {
        const icon = PHASE_ICONS[dns.phase] || '\u2600\uFE0F';
        const phaseName = dns.phase === 'day' ? '\uB0AE' : dns.phase === 'night' ? '\uBC24' : '\uC0C8\uBCBD';
        ui.dayNightEl.textContent = `${icon} ${phaseName}`;
        ui.dayEl.textContent = `\u{1F4C5} ${dns.day}\uC77C\uCC28`;
        ui.timerEl.textContent = `\u23F1\uFE0F ${Math.ceil(dns.timer)}\uCD08`;
    }

    // ─── Speed buttons ───
    for (const spd of [1, 2, 3]) {
        const btn = ui.speedButtons[spd];
        if (btn._pendingSpeed) {
            gameState.gameSpeed = btn._pendingSpeed;
            btn._pendingSpeed = null;
        }
        btn.classList.toggle('active', gameState.gameSpeed === spd);
    }

    // ─── Village stage & population ───
    ui.stageEl.textContent = `\u{1F3F0} ${getStageName(gameState.villageStage)}`;
    ui.popEl.textContent = `\u{1F465} ${gameState.population.current}/${gameState.population.max}`;

    // ─── Unit count ───
    const militiaCount = gameState.units.filter(u => u.typeKey === 'MILITIA' && u.hp > 0).length;
    const archerCount = gameState.units.filter(u => u.typeKey === 'ARCHER' && u.hp > 0).length;
    const cavalryCount = gameState.units.filter(u => u.typeKey === 'CAVALRY' && u.hp > 0).length;
    ui.unitCountEl.textContent = `\u2694\uFE0F \uBBFC\uBCD1: ${militiaCount} | \uAD81\uBCD1: ${archerCount} | \uAE30\uB9C8\uBCD1: ${cavalryCount}`;

    // ─── Building panel — rebuild if stage changed ───
    if (gameState.villageStage !== lastVillageStage) {
        rebuildBuildingPanel(ui, gameState.villageStage);
    }

    // ─── Highlight selected building button ───
    const selected = getSelectedBuilding();
    const btns = ui.buildingPanel.querySelectorAll('.building-btn');
    btns.forEach(btn => {
        btn.classList.toggle('selected', btn.dataset.key === selected);
    });

    // ─── Minimap — update every 500ms ───
    minimapTimer += (dt || 0.016) * 1000;
    if (minimapTimer >= 500) {
        minimapTimer = 0;
        renderMinimap(ui, gameState);
    }
}

/**
 * Shows a notification message with slide-down and fade-in animation.
 */
export function showNotification(gameState, message, duration = 3000) {
    const ui = gameState.ui;
    if (!ui) return;

    const el = ui.notification;
    el.textContent = message;
    el.classList.remove('notif-out');
    el.classList.add('notif-in');

    if (notificationTimeout) clearTimeout(notificationTimeout);

    notificationTimeout = setTimeout(() => {
        el.classList.remove('notif-in');
        el.classList.add('notif-out');
        setTimeout(() => {
            el.classList.remove('notif-out');
        }, 500);
    }, duration);
}

/**
 * Sets game speed and updates UI.
 */
export function setGameSpeed(gameState, speed) {
    gameState.gameSpeed = speed;
}

/**
 * Shows the selection info panel for a placed building.
 */
export function showSelectionInfo(gameState, building) {
    const ui = gameState.ui;
    if (!ui) return;

    const panel = ui.selectionPanel;
    panel.style.display = 'block';

    const bt = building.type;
    let html = `<div class="sel-name">${bt.name} (Lv.${building.level})</div>`;
    html += `<div class="sel-hp">HP: ${building.hp}/${building.maxHp}</div>`;
    if (bt.production) {
        const prodStr = Object.entries(bt.production)
            .map(([r, v]) => `${RESOURCE_ICONS[r]} +${v}/cycle`)
            .join(' ');
        html += `<div class="sel-prod">${prodStr}</div>`;
    }
    if (!building.built) {
        const pct = Math.floor((building.buildProgress / building.buildTime) * 100);
        html += `<div class="sel-build">\u{1F6A7} ${pct}%</div>`;
        html += `<div class="sel-build-bar"><div class="sel-build-fill" style="width:${pct}%"></div></div>`;
    }
    html += `<button class="upgrade-btn" disabled>\u2B06\uFE0F \uC5C5\uADF8\uB808\uC774\uB4DC</button>`;
    panel.innerHTML = html;
}

/**
 * Hides the selection info panel.
 */
export function hideSelectionInfo(gameState) {
    if (gameState.ui) {
        gameState.ui.selectionPanel.style.display = 'none';
    }
}
