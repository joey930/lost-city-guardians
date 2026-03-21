export const ENEMIES = {
  grunt: {
    name: '보병', emoji: '👤',
    hp: 50, speed: 80, color: 0x888888,
    damage: 1, reward: 10,
  },
  scout: {
    name: '스카우트', emoji: '🏃',
    hp: 25, speed: 150, color: 0xaaaa44,
    damage: 1, reward: 15,
  },
  ogre: {
    name: '오그레', emoji: '👹',
    hp: 200, speed: 40, color: 0x44aa44,
    damage: 2, reward: 25,
    knockbackResist: true,
  },
  boss: {
    name: '보스', emoji: '💀',
    hp: 500, speed: 35, color: 0xcc4444,
    damage: 5, reward: 100,
    knockbackResist: true,
    buffNearby: true,
  },
};
