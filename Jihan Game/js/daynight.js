import { CONFIG } from './config.js';
import { shouldRaid, spawnRaid, getDawnSummary } from './enemies.js';
import { showNotification } from './ui.js';

// Generate fixed star positions (seeded so they don't flicker)
const STAR_POSITIONS = [];
for (let i = 0; i < 25; i++) {
    STAR_POSITIONS.push({
        xRatio: (Math.sin(i * 127.1 + 311.7) * 0.5 + 0.5),
        yRatio: (Math.sin(i * 269.5 + 183.3) * 0.5 + 0.5),
        size: 1 + (i % 3) * 0.5,
    });
}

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
        // Transition to night in last 15 seconds of day (smoother)
        if (state.timer <= 15) {
            const progress = 1 - state.timer / 15; // 0 -> 1
            return { color: 0x000033, alpha: 0.5 * progress };
        }
        // Sunrise warm tint during first 10 seconds of daytime
        const elapsed = CONFIG.DAY_DURATION - state.timer;
        if (elapsed < 10) {
            const sunriseProgress = 1 - elapsed / 10; // 1 -> 0
            return { color: 0xFF6600, alpha: 0.15 * sunriseProgress };
        }
        return { color: 0x000000, alpha: 0 };
    }

    if (state.phase === 'night') {
        return { color: 0x000033, alpha: 0.5 };
    }

    // dawn: warm orange fading out over 5 seconds
    if (state.phase === 'dawn') {
        const progress = state.timer / 5; // 1 -> 0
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

    // Draw stars at night
    if (state.phase === 'night') {
        for (const star of STAR_POSITIONS) {
            const sx = star.xRatio * screenWidth;
            const sy = star.yRatio * screenHeight * 0.6; // stars in upper 60%
            overlay.circle(sx, sy, star.size).fill({ color: 0xFFFFFF, alpha: 0.7 });
        }
    }
    // Fade stars in during day-to-night transition
    if (state.phase === 'day' && state.timer <= 15) {
        const progress = 1 - state.timer / 15;
        if (progress > 0.5) {
            const starAlpha = (progress - 0.5) * 2 * 0.7; // 0 -> 0.7
            for (const star of STAR_POSITIONS) {
                const sx = star.xRatio * screenWidth;
                const sy = star.yRatio * screenHeight * 0.6;
                overlay.circle(sx, sy, star.size).fill({ color: 0xFFFFFF, alpha: starAlpha });
            }
        }
    }
}
