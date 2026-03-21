const STORAGE_KEY = 'idm_td_progress';

const DEFAULT_PROGRESS = {
  unlockedStages: [1],
  stageStars: {},
  totalGold: 0,
};

export class ProgressManager {
  static load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        return { ...DEFAULT_PROGRESS, ...data };
      }
    } catch (e) {
      console.warn('ProgressManager: failed to load progress', e);
    }
    return { ...DEFAULT_PROGRESS, unlockedStages: [1], stageStars: {} };
  }

  static save(progress) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (e) {
      console.warn('ProgressManager: failed to save progress', e);
    }
  }

  static reset() {
    localStorage.removeItem(STORAGE_KEY);
  }

  /**
   * Call after a stage is completed with victory.
   * @param {number} stageIndex - 0-based index into STAGES array
   * @param {number} stars - 1, 2, or 3
   */
  static completeStage(stageIndex, stars) {
    const progress = ProgressManager.load();
    const stageNum = stageIndex + 1; // 1-based stage number

    // Save best star rating
    const prev = progress.stageStars[stageNum] || 0;
    if (stars > prev) {
      progress.stageStars[stageNum] = stars;
    }

    // Unlock the next stage
    const nextStage = stageNum + 1;
    if (!progress.unlockedStages.includes(nextStage)) {
      progress.unlockedStages.push(nextStage);
      progress.unlockedStages.sort((a, b) => a - b);
    }

    ProgressManager.save(progress);
    return progress;
  }

  static isStageUnlocked(stageNum) {
    const progress = ProgressManager.load();
    return progress.unlockedStages.includes(stageNum);
  }

  static getStars(stageNum) {
    const progress = ProgressManager.load();
    return progress.stageStars[stageNum] || 0;
  }

  /**
   * Calculate star rating from base HP ratio.
   * @param {number} currentHp
   * @param {number} maxHp
   * @returns {number} 1, 2, or 3
   */
  static calculateStars(currentHp, maxHp) {
    const ratio = currentHp / maxHp;
    if (ratio > 0.8) return 3;
    if (ratio > 0.4) return 2;
    return 1;
  }
}
