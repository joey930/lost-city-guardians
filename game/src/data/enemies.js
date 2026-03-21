export const ENEMIES = {
  // ── 기본 병사 ──
  grunt: {
    name: '졸개', emoji: '👤',
    hp: 60, speed: 45, color: 0x555555,
    damage: 1, reward: 8,
  },

  // ── 빠른 정찰병 ──
  scout: {
    name: '스카우트', emoji: '🏃',
    hp: 30, speed: 75, color: 0xaaaa44,
    damage: 1, reward: 12,
  },

  // ── 방패 병사 (높은 HP, 느림) ──
  shielder: {
    name: '방패병', emoji: '🛡️',
    hp: 150, speed: 30, color: 0x6688aa,
    damage: 1, reward: 18,
    knockbackResist: true,
  },

  // ── 암살자 (은신, 빠름, 낮은 HP) ──
  assassin: {
    name: '암살자', emoji: '🗡️',
    hp: 40, speed: 70, color: 0x664466,
    damage: 2, reward: 15,
    stealth: true, // 타워 사거리 70%에서만 감지
  },

  // ── 힐러 (주변 적 회복) ──
  healer: {
    name: '치유사', emoji: '💚',
    hp: 80, speed: 35, color: 0x44aa66,
    damage: 1, reward: 20,
    healNearby: true, healAmount: 5, healRange: 80,
  },

  // ── 오그레 (탱커) ──
  ogre: {
    name: '오그레', emoji: '👹',
    hp: 250, speed: 25, color: 0x44aa44,
    damage: 2, reward: 25,
    knockbackResist: true,
  },

  // ── 마법사 (원거리 공격, 타워 약화) ──
  mage: {
    name: '마법사', emoji: '🔮',
    hp: 70, speed: 38, color: 0x8844aa,
    damage: 1, reward: 22,
    debuffTowers: true, debuffRange: 100, debuffPercent: 0.3,
  },

  // ── 돌진병 (매우 빠름, 중간 HP) ──
  charger: {
    name: '돌진병', emoji: '🐗',
    hp: 100, speed: 85, color: 0xaa6633,
    damage: 3, reward: 20,
    knockbackResist: true,
  },

  // ── 네버신 정예 (강력한 복합 유닛) ──
  elite: {
    name: '네버신 정예', emoji: '⚔️',
    hp: 300, speed: 35, color: 0x442244,
    damage: 3, reward: 40,
    knockbackResist: true,
    stealth: true,
  },

  // ── 보스 ──
  boss: {
    name: '보스', emoji: '💀',
    hp: 600, speed: 20, color: 0xcc4444,
    damage: 5, reward: 100,
    knockbackResist: true,
    buffNearby: true, buffRange: 120,
  },
};
