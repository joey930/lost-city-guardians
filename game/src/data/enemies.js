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
    stealth: true,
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

  // ── 마법사 (타워 약화) ──
  mage: {
    name: '마법사', emoji: '🔮',
    hp: 70, speed: 38, color: 0x8844aa,
    damage: 1, reward: 22,
    debuffTowers: true, debuffRange: 100, debuffPercent: 0.3,
  },

  // ── 돌진병 (매우 빠름) ──
  charger: {
    name: '돌진병', emoji: '🐗',
    hp: 100, speed: 85, color: 0xaa6633,
    damage: 3, reward: 20,
    knockbackResist: true,
  },

  // ── 네버신 정예 ──
  elite: {
    name: '네버신 정예', emoji: '⚔️',
    hp: 300, speed: 35, color: 0x442244,
    damage: 3, reward: 40,
    knockbackResist: true,
    stealth: true,
  },

  // ═══════════════════════════════════════
  // ── 중간보스 / 대형 적 (새로 추가) ──
  // ═══════════════════════════════════════

  // ── 트롤 — 재생 탱커 (HP가 서서히 회복) ──
  troll: {
    name: '트롤', emoji: '🧌',
    hp: 400, speed: 20, color: 0x336644,
    damage: 3, reward: 50,
    knockbackResist: true,
    regenerate: true, regenAmount: 3, regenInterval: 500,
    miniBoss: true,
  },

  // ── 네크로맨서 — 죽은 적 부활 ──
  necromancer: {
    name: '네크로맨서', emoji: '☠️',
    hp: 200, speed: 28, color: 0x553366,
    damage: 2, reward: 60,
    summonOnDeath: true, summonType: 'grunt', summonCount: 3,
    miniBoss: true,
  },

  // ── 고렘 — 초대형 탱커 (매우 느리지만 거의 안 죽음) ──
  golem: {
    name: '고렘', emoji: '🗿',
    hp: 800, speed: 12, color: 0x666655,
    damage: 4, reward: 80,
    knockbackResist: true,
    damageReduction: 0.3, // 받는 데미지 30% 감소
    miniBoss: true,
  },

  // ── 그림자 드래곤 — 비행 유닛 (경로 무시, 직선 이동) ──
  dragon: {
    name: '그림자 드래곤', emoji: '🐉',
    hp: 350, speed: 50, color: 0x443355,
    damage: 4, reward: 70,
    knockbackResist: true,
    flying: true, // 경로 무시, 기지로 직선 이동
    miniBoss: true,
  },

  // ── 네버신 사령관 — 주변 적 강화 + 보호막 ──
  commander: {
    name: '네버신 사령관', emoji: '👑',
    hp: 500, speed: 22, color: 0x882222,
    damage: 3, reward: 90,
    knockbackResist: true,
    buffNearby: true, buffRange: 150,
    shield: true, shieldHp: 200, // 보호막 먼저 깨야 함
    miniBoss: true,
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
