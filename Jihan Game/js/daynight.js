import { CONFIG } from './config.js';
import { shouldRaid, spawnRaid, getDawnSummary } from './enemies.js';
import { showNotification } from './ui.js';

export function createDayNightState() {
    return {
        phase: 'day',
        timer: CONFIG.DAY_DURATION,
        day: 1,
    };
}

export function updateDayNight(state, gameState, dt) {
    state.timer -= dt * gameState.gameSpeed;

    if (state.timer <= 0) {
        if (state.phase === 'day') {
            state.phase = 'night';
            state.timer = CONFIG.NIGHT_DURATION;

            // Trigger raid if conditions met
            if (shouldRaid(gameState)) {
                spawnRaid(gameState);
            }
        } else if (state.phase === 'night') {
            state.phase = 'dawn';
            state.timer = 5;

            // Show dawn summary
            const summary = getDawnSummary(gameState);
            if (summary) {
                showNotification(gameState, summary, 5000);
            }
        } else if (state.phase === 'dawn') {
            state.phase = 'day';
            state.timer = CONFIG.DAY_DURATION;
            state.day++;
            gameState.raidWarning = false;
        }
    }

    gameState.timeOfDay = state.phase;
    gameState.day = state.day;
}

export function getDayNightTint(state) {
    if (state.phase === 'day') {
        // Transition to night in last 10 seconds of day
        if (state.timer <= 10) {
            const progress = 1 - state.timer / 10; // 0 → 1
            return { color: 0x000033, alpha: 0.5 * progress };
        }
        return { color: 0x000000, alpha: 0 };
    }

    if (state.phase === 'night') {
        return { color: 0x000033, alpha: 0.5 };
    }

    // dawn: warm orange fading out over 5 seconds
    if (state.phase === 'dawn') {
        const progress = state.timer / 5; // 1 → 0
        return { color: 0x331100, alpha: 0.3 * progress };
    }

    return { color: 0x000000, alpha: 0 };
}

export function createDayNightOverlay(app) {
    const overlay = new PIXI.Graphics();
    overlay.label = 'dayNightOverlay';
    return overlay;
}

export function updateDayNightOverlay(overlay, state, screenWidth, screenHeight) {
    const tint = getDayNightTint(state);
    overlay.clear();

    if (tint.alpha > 0) {
        overlay.rect(0, 0, screenWidth, screenHeight);
        overlay.fill({ color: tint.color, alpha: tint.alpha });
    }
}
