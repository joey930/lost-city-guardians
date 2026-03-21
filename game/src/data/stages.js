// Stage 1 — organic map with pixel-coordinate paths and placement spots
export const STAGE_1 = {
  name: '학교 정문',
  chapter: '폭스파이어',
  mapWidth: 1024,
  mapHeight: 640,

  // Path A: winding S-curve from left to right-bottom
  pathA: [
    { x: -30, y: 280 },
    { x: 30, y: 275 },
    { x: 80, y: 260 },
    { x: 130, y: 240 },
    { x: 180, y: 215 },
    { x: 220, y: 200 },
    { x: 260, y: 195 },
    { x: 300, y: 200 },
    { x: 340, y: 220 },
    { x: 370, y: 250 },
    { x: 390, y: 285 },
    { x: 400, y: 320 },
    { x: 405, y: 355 },
    { x: 410, y: 390 },
    { x: 420, y: 420 },
    { x: 440, y: 445 },
    { x: 465, y: 460 },
    { x: 500, y: 465 },
    { x: 535, y: 455 },
    { x: 565, y: 435 },
    { x: 590, y: 410 },
    { x: 610, y: 380 },
    { x: 630, y: 350 },
    { x: 650, y: 325 },
    { x: 675, y: 305 },
    { x: 705, y: 295 },
    { x: 740, y: 300 },
    { x: 770, y: 315 },
    { x: 795, y: 340 },
    { x: 815, y: 370 },
    { x: 830, y: 400 },
    { x: 845, y: 435 },
    { x: 860, y: 465 },
    { x: 880, y: 490 },
    { x: 905, y: 505 },
    { x: 935, y: 510 },
    { x: 960, y: 510 },
  ],

  // Path B: from top-right, merging with A near the base
  pathB: [
    { x: 820, y: -30 },
    { x: 815, y: 20 },
    { x: 800, y: 65 },
    { x: 780, y: 105 },
    { x: 755, y: 140 },
    { x: 725, y: 168 },
    { x: 695, y: 185 },
    { x: 660, y: 195 },
    { x: 625, y: 200 },
    { x: 590, y: 210 },
    { x: 560, y: 225 },
    { x: 535, y: 248 },
    { x: 520, y: 275 },
    { x: 515, y: 305 },
    { x: 520, y: 335 },
    { x: 535, y: 360 },
    { x: 558, y: 380 },
    { x: 585, y: 393 },
    { x: 615, y: 395 },
    { x: 645, y: 385 },
    { x: 670, y: 365 },
    { x: 690, y: 340 },
    { x: 705, y: 310 },
    { x: 720, y: 305 },
    // merges with path A from here
    { x: 740, y: 300 },
    { x: 770, y: 315 },
    { x: 795, y: 340 },
    { x: 815, y: 370 },
    { x: 830, y: 400 },
    { x: 845, y: 435 },
    { x: 860, y: 465 },
    { x: 880, y: 490 },
    { x: 905, y: 505 },
    { x: 935, y: 510 },
    { x: 960, y: 510 },
  ],

  // Predefined placement spots (pixel coords)
  placementSpots: [
    // Along path A — left section
    { id: 's1', x: 140, y: 310 },
    { id: 's2', x: 250, y: 145 },
    { id: 's3', x: 320, y: 280 },
    // Along path A — middle S-curve
    { id: 's4', x: 465, y: 370 },
    { id: 's5', x: 355, y: 430 },
    { id: 's6', x: 530, y: 520 },
    // Along path A — right section
    { id: 's7', x: 680, y: 240 },
    { id: 's8', x: 760, y: 380 },
    { id: 's9', x: 900, y: 435 },
    // Along path B — top section
    { id: 's10', x: 740, y: 90 },
    { id: 's11', x: 640, y: 140 },
    { id: 's12', x: 560, y: 310 },
    // Near intersection / strategic spots
    { id: 's13', x: 175, y: 165 },
    { id: 's14', x: 830, y: 530 },
    { id: 's15', x: 470, y: 530 },
  ],

  // Base position (pixel coords)
  base: { x: 980, y: 510 },

  waves: [
    {
      type: 'normal',
      groups: [
        { enemy: 'grunt', count: 5, path: 'A', interval: 800 },
      ],
    },
    {
      type: 'normal',
      groups: [
        { enemy: 'grunt', count: 8, path: 'A', interval: 700 },
      ],
    },
    {
      type: 'rush',
      groups: [
        { enemy: 'grunt', count: 6, path: 'A', interval: 600 },
        { enemy: 'ogre', count: 2, path: 'B', interval: 1500 },
      ],
    },
    {
      type: 'normal',
      groups: [
        { enemy: 'grunt', count: 5, path: 'A', interval: 600 },
        { enemy: 'scout', count: 4, path: 'A', interval: 500 },
      ],
    },
    {
      type: 'boss',
      groups: [
        { enemy: 'grunt', count: 4, path: 'A', interval: 800 },
        { enemy: 'boss', count: 1, path: 'A', interval: 0, delay: 3000 },
      ],
    },
  ],
};
