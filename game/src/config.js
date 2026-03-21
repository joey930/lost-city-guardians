export const GAME_WIDTH = 1440;
export const GAME_HEIGHT = 900;

export const TILE_SIZE = 64;
export const MAP_COLS = 22; // 1440 / 64 ≈ 22
export const MAP_ROWS = 12; // 770 / 64 ≈ 12

export const UI_HEIGHT = 130;
export const MAP_HEIGHT = GAME_HEIGHT - UI_HEIGHT;

export const MAP_WIDTH = 1440;
export const MAP_WIDE_WIDTH = 1800; // wider maps for later stages
export const MAP_AREA_HEIGHT = GAME_HEIGHT - UI_HEIGHT; // 770px playable area

export const COLORS = {
  BG: 0x1a0e2e,
  PATH: 0x3a2a1a,
  PLACEABLE: 0x1a3a1a,
  BLOCKED: 0x2a1a2a,
  GRID_LINE: 0x2a2a3a,
  GOLD: 0xffd740,
  RED: 0xff4444,
  WHITE: 0xffffff,
};

export const STARTING_GOLD = 200;
export const BASE_HP = 20;
export const GOLD_PER_SECOND = 2;
export const GOLD_PER_KILL = 10;
