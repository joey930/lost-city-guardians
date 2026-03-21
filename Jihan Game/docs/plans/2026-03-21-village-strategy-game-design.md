# Village Strategy Simulation Game — Design Document

## Overview

숲속 작은 오두막에서 시작해 마을을 개발해나가는 탑다운 2D 전략 시뮬레이션 웹게임. 낮에는 자원을 모으고 건물을 짓고, 밤에는 도적과 이웃 나라의 침공을 방어한다.

## Core Decisions

- **시점:** 탑다운 2D 타일 기반
- **조작:** 마우스 클릭 + 키보드 단축키
- **전투:** 자동 전투 (건물 배치와 유닛 생산에 집중)
- **진행:** 낮/밤 사이클
- **저장:** localStorage
- **그래픽:** 일러스트풍 (Kenney 무료 에셋)
- **기술:** PixiJS v8 + ES 모듈, 빌드 도구 없음

---

## 1. Game Loop — Day/Night Cycle

- **낮 (150초):** 자원 수집, 건설, 업그레이드
- **밤 (30초):** 적 습격 (단계 3 이후, 3~5일마다)
- **새벽:** 결과 요약 (수집 자원, 처치 적, 피해 현황)
- 배속 조절: 1x, 2x, 3x
- 화면에 해/달 아이콘 + 배경색 점진적 변화

---

## 2. Village Progression (5 Stages)

| Stage | Name | Trigger | Unlocks |
|-------|------|---------|---------|
| 1 | Hut (오두막) | Game start | Lumber, Gathering |
| 2 | Settlement (정착지) | Pop 5, 3 buildings | Farm, Quarry, Storage, Hunter's Hut |
| 3 | Village (마을) | Pop 15, 8 buildings | Blacksmith, Walls, Watchtower, Mine, Archery Range → **Raids begin** |
| 4 | Town (도시) | Pop 30, 15 buildings | Market, Barracks, Defense Tower, Gate, Stable |
| 5 | Fortress (요새) | Pop 50, 25 buildings | Citadel, Catapult |

---

## 3. Resource System (6 Types)

| Resource | Source | Usage |
|----------|--------|-------|
| Wood (나무) | Lumber Camp | Buildings, tools |
| Stone (돌) | Quarry | Buildings, walls |
| Food (식량) | Farm, Hunting | Population maintenance & growth |
| Iron (철) | Mine (Stage 3+) | Weapons, advanced buildings |
| Gold (금) | Mine/Market (Stage 4+) | Upgrades, mercenaries |
| Leather (가죽) | Hunting | Armor, trade |

---

## 4. Buildings

### Production Buildings

| Building | Stage | Cost | Function |
|----------|-------|------|----------|
| Hut (오두막) | 1 | Wood 10 | Pop +2 |
| Lumber Camp (벌목장) | 1 | Wood 5 | Auto wood collection |
| Gathering Post (채집터) | 1 | Wood 5 | Small food collection |
| Farm (농장) | 2 | Wood 15, Stone 5 | Auto food production |
| Quarry (채석장) | 2 | Wood 10 | Auto stone collection |
| Storage (창고) | 2 | Wood 20, Stone 10 | Resource cap increase |
| Hunter's Hut (사냥꾼 오두막) | 2 | Wood 15 | Food + leather |
| Blacksmith (대장간) | 3 | Wood 20, Stone 20, Iron 5 | Weapons/armor crafting |
| Mine (광산) | 3 | Wood 25, Stone 15 | Auto iron collection |
| Market (시장) | 4 | Wood 30, Stone 20, Gold 5 | Resource exchange, gold production |

### Military Buildings

| Building | Stage | Cost | Function |
|----------|-------|------|----------|
| Archery Range (궁병 훈련소) | 3 | Wood 25, Stone 15, Leather 10 | Auto archer production |
| Barracks (병영) | 4 | Wood 30, Stone 20, Iron 10 | Auto militia production |
| Stable (마구간) | 4 | Wood 35, Iron 15, Food 20 | Auto cavalry production |

### Defense Buildings

| Building | Stage | Cost | Function |
|----------|-------|------|----------|
| Wall (성벽) | 3 | Stone 5 per tile | Blocks enemy movement |
| Watchtower (망루) | 3 | Wood 15, Stone 15 | Ranged auto-attack |
| Defense Tower (방어탑) | 4 | Stone 30, Iron 15 | Stronger attack + wider range |
| Gate (성문) | 4 | Stone 20, Iron 10 | Allies pass, enemies blocked |
| Citadel (성채) | 5 | Stone 50, Iron 30, Gold 20 | Powerful defense, village center |
| Catapult (투석기) | 5 | Wood 40, Iron 20, Gold 10 | AoE attack |

### Construction

- Bottom UI panel with building selection (hotkeys 1~9)
- Click tile to place; green highlight = valid, red = invalid
- Build time: 3~10 seconds depending on building size
- Buildings upgradeable (click → upgrade button)

---

## 5. Combat System

### Friendly Units

| Unit | Building | Traits |
|------|----------|--------|
| Militia (민병) | Barracks | Basic melee, cheap |
| Archer (궁병) | Archery Range | Ranged; bonus range on tower |
| Cavalry (기마병) | Stable | Fast, high attack |

- Auto-produced, auto-combat
- Patrol village during day, engage enemies at night
- Archers on towers/defense towers get range bonus

### Enemy Units

| Enemy | Appears | Traits |
|-------|---------|--------|
| Bandits (small) | Stage 3 early | 2~5, weak melee |
| Bandit Gang | Stage 3 late | 5~10, includes archers |
| Neighbor Scouts | Stage 4 | 10~15, includes cavalry |
| Neighbor Invasion | Stage 4 late | 20+, siege equipment |
| Grand Expedition | Stage 5 | 30+, mixed strong forces |

### Raid Mechanics

- Raids every 3~5 days (not every night)
- Warning during daytime: "Scouts spotted!" → preparation time
- Enemies spawn from map edges, move toward village center
- Walls must be broken or bypassed
- Raid intensity scales with village development

---

## 6. Map & Camera

- **Tile size:** 32x32px
- **Map size:** 64x64 tiles (2048x2048px)
- **Start:** Center hut + surrounding forest, rest fogged
- **Tile types:** Grass, Forest (trees), Rock, Water, Mountain
- **Fog of war:** Clears around buildings (territory expansion feel)
- **Camera:** WASD or mouse-edge scroll, mouse wheel zoom, Space = center on village

---

## 7. UI Layout

```
┌──────────────────────────────────────┐
│ [Resource Bar] Wood Stone Food Iron Gold Leather │
│                                      │
│              GAME MAP                │
│          (camera scroll)             │
│                                      │
│                    [Minimap] [Day/Night indicator] │
├──────────────────────────────────────┤
│ [Building Panel 1~9] [Selection Info] [Speed 1x 2x 3x] │
└──────────────────────────────────────┘
```

- **Top:** Resource bar
- **Bottom-right:** Minimap + day/night + current Day count
- **Bottom:** Building selection, selected info, speed controls
- **Notifications:** Center-top fade in/out ("Scouts spotted!", "Night is coming")

---

## 8. Technical Architecture

### File Structure

```
Jihan Game/
├── index.html
├── assets/
├── js/
│   ├── main.js
│   ├── config.js
│   ├── map.js
│   ├── camera.js
│   ├── buildings.js
│   ├── resources.js
│   ├── units.js
│   ├── enemies.js
│   ├── daynight.js
│   ├── ui.js
│   ├── input.js
│   └── save.js
└── css/
    └── style.css
```

### Key Technical Decisions

- **Rendering:** PixiJS v8 (CDN)
- **Tilemap:** PixiJS Container + Sprite, viewport culling
- **Game loop:** requestAnimationFrame + delta time
- **State:** Global `gameState` object
- **Save:** JSON.stringify(gameState) → localStorage
- **Assets:** Kenney free asset packs
- **No build tools:** ES modules (type="module")
