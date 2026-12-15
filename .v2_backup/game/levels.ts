import { TILE, TOTAL_LEVELS, WORLDS } from './constants';
import type {
  BossDef,
  BossKind,
  CheckpointDef,
  CollectibleDef,
  EnemyDef,
  HiddenWallDef,
  JumpPadDef,
  LevelDef,
  PlatformDef,
  TrapDef,
  WorldId,
} from './types';

const LEVEL_HEIGHT = 768; // 16 tiles
const GROUND_Y = 624; // tile 13

const WORLD_LEVEL_TITLES: Record<WorldId, string[]> = {
  forest: [
    'Whispering Glade',
    'Mossy Cliffs',
    "Stalker's Hollow",
    'Canopy Crossing',
    'Heart of the Forest',
    'Bramble Descent',
    'Lantern Ridge',
    'Rootbound Shaft',
    'Misty Ravine',
    'Elder Gate',
  ],
  city: [
    'Broken Viaduct',
    'Sunken Plaza',
    'Rusted Belfry',
    'Ashen Rooftops',
    'Clockwork Spires',
    'Ivy Aqueduct',
    'Silent Market',
    'Watchman Pillars',
    'Collapse Alley',
    'Citadel Arch',
  ],
  underground: [
    'Echo Cavern',
    'Crystal Chasm',
    'Basalt Shaft',
    'Sunken Tunnels',
    'Obsidian Steps',
    'Dripping Vault',
    'Glimmer Bridge',
    'Abyssal Crossing',
    'Deep Kiln',
    'Core Passage',
  ],
  castle: [
    'Moonlit Cloister',
    'Crimson Gallery',
    'Iron Battlements',
    'Belfry Ascent',
    'Pendulum Hall',
    'Gargoyle Parapet',
    'Phantom Spire',
    'Crypt Stairwell',
    'Throne Antechamber',
    'Sovereign Gate',
  ],
  shadow: [
    'Eclipse Edge',
    'Fractured Monolith',
    'Void Causeway',
    'Mirror Gauntlet',
    'Dusk Citadel',
    'Chain Abyss',
    'Umbral Spire',
    'Twin Eclipse',
    'Threshold of Night',
    'The Final Seal',
  ],
};

const WORLD_BOSSES: Record<
  WorldId,
  {
    kind: BossKind;
    name: string;
    hindiName: string;
    title: string;
    hindiTitle: string;
    maxHp: number;
    accentColor: string;
  }
> = {
  forest: {
    kind: 'forest_warden',
    name: 'Thornbark Warden',
    hindiName: 'कंटक वन रक्षक',
    title: 'Rootbound Guardian of the Dark Forest',
    hindiTitle: 'अंधेरे जंगल का प्राचीन रक्षक',
    maxHp: 4,
    accentColor: '#34D399',
  },
  city: {
    kind: 'clockwork_reaper',
    name: 'Clockwork Reaper',
    hindiName: 'घड़ीसाज़ छाया दैत्य',
    title: 'Iron Executioner of the Fallen Spires',
    hindiTitle: 'खंडहर शहर का लौह शिकारी',
    maxHp: 5,
    accentColor: '#F59E0B',
  },
  underground: {
    kind: 'abyss_golem',
    name: 'Abyssal Golem',
    hindiName: 'पाताल पाषाण दानव',
    title: 'Colossus of the Sunken Crystal Deep',
    hindiTitle: 'अंधेरी सुरंग का महापाषाण दैत्य',
    maxHp: 6,
    accentColor: '#2DD4BF',
  },
  castle: {
    kind: 'vampire_sovereign',
    name: 'Crimson Sovereign',
    hindiName: 'रक्त महल सम्राट',
    title: 'Undying Lord of the Haunted Citadel',
    hindiTitle: 'डरावने महल का अमर सम्राट',
    maxHp: 7,
    accentColor: '#F43F5E',
  },
  shadow: {
    kind: 'eclipse_overlord',
    name: 'Eclipse Overlord',
    hindiName: 'ग्रहण महाछाया',
    title: 'Architect of the Eternal Shadow Trap',
    hindiTitle: 'अंतिम दुनिया का महास्वामी',
    maxHp: 9,
    accentColor: '#E879F9',
  },
};

function getWorldForLevel(levelNumber: number) {
  const idx = Math.min(WORLDS.length - 1, Math.floor((levelNumber - 1) / 10));
  return WORLDS[idx];
}

// ============================================================================
// HANDCRAFTED FLAGSHIP LEVELS 1 - 5 (DARK FOREST)
// ============================================================================

function buildLevel1(): LevelDef {
  return {
    number: 1,
    worldId: 'forest',
    worldIndex: 0,
    stageInWorld: 1,
    title: WORLD_LEVEL_TITLES.forest[0],
    archetype: 'glade_intro',
    hindiHint: 'दौड़ें, कूदें, चाबी लें और अपनी Shadow Copy से बचें',
    width: 2304,
    height: LEVEL_HEIGHT,
    spawnX: 96,
    spawnY: GROUND_Y - 46,
    shadowDelay: 3.3,
    platforms: [
      { id: 'p1', x: 0, y: GROUND_Y, w: 432, h: 160, kind: 'solid' },
      { id: 'p2', x: 544, y: 576, w: 336, h: 208, kind: 'solid' },
      { id: 'p3', x: 960, y: GROUND_Y, w: 480, h: 160, kind: 'solid' },
      { id: 'p4', x: 1056, y: 492, w: 220, h: 32, kind: 'solid' },
      { id: 'p5', x: 1008, y: 528, w: 48, h: 96, kind: 'solid' },
      { id: 'p6', x: 1520, y: 576, w: 420, h: 208, kind: 'solid' },
      { id: 'p7', x: 1968, y: 528, w: 336, h: 256, kind: 'solid' },
    ],
    hiddenWalls: [{ id: 'hw1', x: 960, y: 528, w: 48, h: 96 }],
    jumpPads: [{ id: 'jp1', x: 1308, y: GROUND_Y - 14, w: 48, power: -820 }],
    traps: [{ id: 't1', kind: 'spikes', x: 688, y: 556, w: 64, h: 20 }],
    enemies: [
      { id: 'e1', kind: 'prowler', x: 1740, y: 576 - 36, patrolMinX: 1620, patrolMaxX: 1880, speed: 90 },
    ],
    keys: [{ id: 'k1', x: 1164, y: 446 }],
    coins: [
      { id: 'c1', x: 472, y: 536 },
      { id: 'c2', x: 506, y: 524 },
      { id: 'c3', x: 720, y: 500 },
      { id: 'c4', x: 984, y: 584, secret: true },
      { id: 'c5', x: 1120, y: 452 },
      { id: 'c6', x: 1210, y: 452 },
      { id: 'c7', x: 1476, y: 524 },
      { id: 'c8', x: 1750, y: 516 },
    ],
    gems: [
      { id: 'g1', x: 984, y: 554, secret: true },
      { id: 'g2', x: 1332, y: 448 },
    ],
    checkpoints: [{ id: 'cp1', x: 1368, y: GROUND_Y }],
    exitGate: { x: 2136, y: 528 - 96, w: 68, h: 96 },
  };
}

function buildLevel2(): LevelDef {
  return {
    number: 2,
    worldId: 'forest',
    worldIndex: 0,
    stageInWorld: 2,
    title: WORLD_LEVEL_TITLES.forest[1],
    archetype: 'wall_cliff_ascent',
    hindiHint: 'दीवारों पर चढ़ने के लिए दीवार से टकराकर Jump दबाएँ',
    width: 2544,
    height: LEVEL_HEIGHT,
    spawnX: 96,
    spawnY: GROUND_Y - 46,
    shadowDelay: 3.05,
    platforms: [
      { id: 'p1', x: 0, y: GROUND_Y, w: 384, h: 160, kind: 'solid' },
      { id: 'p2', x: 480, y: GROUND_Y, w: 432, h: 160, kind: 'solid' },
      { id: 'p3', x: 576, y: 240, w: 48, h: 288, kind: 'solid' },
      { id: 'p4', x: 792, y: 312, w: 48, h: 312, kind: 'solid' },
      { id: 'p5', x: 792, y: 312, w: 576, h: 40, kind: 'solid' },
      { id: 'p6', x: 480, y: 528, w: 96, h: 24, kind: 'solid' },
      { id: 'p7', x: 1440, y: 456, w: 384, h: 328, kind: 'solid' },
      { id: 'p8', x: 1920, y: 528, w: 288, h: 256, kind: 'solid' },
      { id: 'p9', x: 2064, y: 288, w: 48, h: 156, kind: 'solid' },
      { id: 'p10', x: 1872, y: 348, w: 144, h: 28, kind: 'solid' },
      { id: 'p11', x: 2256, y: 480, w: 288, h: 304, kind: 'solid' },
    ],
    hiddenWalls: [{ id: 'hw1', x: 576, y: 528, w: 48, h: 96 }],
    jumpPads: [{ id: 'jp1', x: 1968, y: 528 - 14, w: 48, power: -840 }],
    traps: [
      { id: 't1', kind: 'timed_spikes', x: 1008, y: 292, w: 80, h: 20, period: 3.0, cycleOffset: 0 },
      { id: 't2', kind: 'spikes', x: 1680, y: 436, w: 64, h: 20 },
    ],
    enemies: [
      { id: 'e1', kind: 'prowler', x: 1180, y: 312 - 36, patrolMinX: 1104, patrolMaxX: 1320, speed: 105 },
    ],
    keys: [{ id: 'k1', x: 1936, y: 300 }],
    coins: [
      { id: 'c1', x: 660, y: 530 },
      { id: 'c2', x: 744, y: 450 },
      { id: 'c3', x: 660, y: 370 },
      { id: 'c4', x: 744, y: 290 },
      { id: 'c5', x: 516, y: 584, secret: true },
      { id: 'c6', x: 548, y: 584, secret: true },
      { id: 'c7', x: 1048, y: 244 },
      { id: 'c8', x: 1220, y: 260 },
      { id: 'c9', x: 2016, y: 472 },
    ],
    gems: [
      { id: 'g1', x: 532, y: 556, secret: true },
      { id: 'g2', x: 1296, y: 240 },
    ],
    checkpoints: [{ id: 'cp1', x: 1524, y: 456 }],
    exitGate: { x: 2376, y: 480 - 96, w: 68, h: 96 },
  };
}

function buildLevel3(): LevelDef {
  return {
    number: 3,
    worldId: 'forest',
    worldIndex: 0,
    stageInWorld: 3,
    title: WORLD_LEVEL_TITLES.forest[2],
    archetype: 'stalker_hollow',
    hindiHint: 'ऊपर और नीचे के रास्ते चुनें — नए Shadow Stalker से सावधान',
    width: 2784,
    height: LEVEL_HEIGHT,
    spawnX: 96,
    spawnY: GROUND_Y - 46,
    shadowDelay: 2.85,
    platforms: [
      { id: 'p1', x: 0, y: GROUND_Y, w: 384, h: 160, kind: 'solid' },
      { id: 'p2', x: 480, y: GROUND_Y, w: 672, h: 160, kind: 'solid' },
      { id: 'p3', x: 576, y: 480, w: 480, h: 32, kind: 'solid' },
      { id: 'p4', x: 432, y: 540, w: 110, h: 28, kind: 'solid' },
      { id: 'p5', x: 1248, y: 576, w: 384, h: 208, kind: 'solid' },
      { id: 'p6', x: 1728, y: 528, w: 528, h: 36, kind: 'solid' },
      { id: 'p7', x: 1872, y: 648, w: 288, h: 120, kind: 'solid' },
      { id: 'p8', x: 1728, y: 564, w: 48, h: 204, kind: 'solid' },
      { id: 'p9', x: 2352, y: 480, w: 432, h: 304, kind: 'solid' },
      { id: 'p10', x: 2256, y: 576, w: 96, h: 28, kind: 'solid' },
    ],
    hiddenWalls: [{ id: 'hw1', x: 2112, y: 564, w: 48, h: 84 }],
    jumpPads: [{ id: 'jp1', x: 1476, y: 576 - 14, w: 48, power: -830 }],
    traps: [
      { id: 't1', kind: 'timed_spikes', x: 648, y: GROUND_Y - 20, w: 84, h: 20, period: 2.8, cycleOffset: 0 },
      { id: 't2', kind: 'timed_spikes', x: 888, y: GROUND_Y - 20, w: 84, h: 20, period: 2.8, cycleOffset: 1.4 },
      { id: 't3', kind: 'spikes', x: 1940, y: 508, w: 72, h: 20 },
    ],
    enemies: [
      { id: 'e1', kind: 'stalker', x: 820, y: 480 - 38, patrolMinX: 600, patrolMaxX: 1020, speed: 110 },
      { id: 'e2', kind: 'swooper', x: 1960, y: 340, patrolMinX: 1760, patrolMaxX: 2200, speed: 120 },
      { id: 'e3', kind: 'prowler', x: 2480, y: 480 - 36, patrolMinX: 2380, patrolMaxX: 2560, speed: 105 },
    ],
    keys: [{ id: 'k1', x: 800, y: GROUND_Y - 52 }],
    coins: [
      { id: 'c1', x: 640, y: 428 },
      { id: 'c2', x: 760, y: 428 },
      { id: 'c3', x: 880, y: 428 },
      { id: 'c4', x: 1460, y: 520 },
      { id: 'c5', x: 1840, y: 472 },
      { id: 'c6', x: 2080, y: 472 },
      { id: 'c7', x: 1940, y: 606, secret: true },
      { id: 'c8', x: 2000, y: 606, secret: true },
      { id: 'c9', x: 2060, y: 606, secret: true },
    ],
    gems: [
      { id: 'g1', x: 1996, y: 584, secret: true },
      { id: 'g2', x: 1500, y: 420 },
    ],
    checkpoints: [{ id: 'cp1', x: 1344, y: 576 }],
    exitGate: { x: 2616, y: 480 - 96, w: 68, h: 96 },
  };
}

function buildLevel4(): LevelDef {
  return {
    number: 4,
    worldId: 'forest',
    worldIndex: 0,
    stageInWorld: 4,
    title: WORLD_LEVEL_TITLES.forest[3],
    archetype: 'canopy_pendulum',
    hindiHint: 'टूटते पुलों और झूलते ब्लेड से बचकर 2 चाबियाँ इकट्ठा करें',
    width: 2976,
    height: LEVEL_HEIGHT,
    spawnX: 96,
    spawnY: GROUND_Y - 46,
    shadowDelay: 2.65,
    platforms: [
      { id: 'p1', x: 0, y: GROUND_Y, w: 384, h: 160, kind: 'solid' },
      { id: 'p2', x: 468, y: 600, w: 132, h: 28, kind: 'crumble' },
      { id: 'p3', x: 684, y: 564, w: 132, h: 28, kind: 'crumble' },
      { id: 'p4', x: 900, y: 528, w: 336, h: 256, kind: 'solid' },
      { id: 'p5', x: 948, y: 312, w: 48, h: 144, kind: 'solid' },
      { id: 'p6', x: 1128, y: 264, w: 48, h: 192, kind: 'solid' },
      { id: 'p7', x: 1080, y: 264, w: 144, h: 28, kind: 'solid' },
      { id: 'p8', x: 1344, y: 528, w: 360, h: 256, kind: 'solid' },
      { id: 'p9', x: 1800, y: 528, w: 576, h: 40, kind: 'solid' },
      { id: 'p10', x: 1584, y: 408, w: 120, h: 28, kind: 'solid' },
      { id: 'p11', x: 2448, y: 492, w: 132, h: 28, kind: 'crumble' },
      { id: 'p12', x: 2640, y: 456, w: 336, h: 328, kind: 'solid' },
      { id: 'p13', x: 2424, y: 360, w: 144, h: 28, kind: 'solid' },
    ],
    hiddenWalls: [{ id: 'hw1', x: 1584, y: 436, w: 48, h: 92 }],
    jumpPads: [{ id: 'jp1', x: 1368, y: 528 - 14, w: 48, power: -840 }],
    traps: [
      {
        id: 't1',
        kind: 'pendulum',
        x: 1968,
        y: 260,
        w: 36,
        h: 36,
        armLength: 205,
        swingAngle: 0.78,
        period: 2.6,
        cycleOffset: 0,
      },
      {
        id: 't2',
        kind: 'pendulum',
        x: 2208,
        y: 260,
        w: 36,
        h: 36,
        armLength: 205,
        swingAngle: 0.78,
        period: 2.6,
        cycleOffset: 1.3,
      },
      { id: 't3', kind: 'timed_spikes', x: 1020, y: 508, w: 72, h: 20, period: 2.8, cycleOffset: 0.5 },
    ],
    enemies: [
      { id: 'e1', kind: 'swooper', x: 750, y: 360, patrolMinX: 520, patrolMaxX: 900, speed: 125 },
      { id: 'e2', kind: 'splitter', x: 2120, y: 528 - 36, patrolMinX: 1860, patrolMaxX: 2320, speed: 95 },
    ],
    keys: [
      { id: 'k1', x: 1152, y: 218 },
      { id: 'k2', x: 2496, y: 312 },
    ],
    coins: [
      { id: 'c1', x: 534, y: 552 },
      { id: 'c2', x: 750, y: 516 },
      { id: 'c3', x: 1056, y: 380 },
      { id: 'c4', x: 1656, y: 484, secret: true },
      { id: 'c5', x: 1684, y: 484, secret: true },
      { id: 'c6', x: 1968, y: 472 },
      { id: 'c7', x: 2208, y: 472 },
      { id: 'c8', x: 2514, y: 444 },
    ],
    gems: [
      { id: 'g1', x: 1670, y: 454, secret: true },
      { id: 'g2', x: 2088, y: 400 },
    ],
    checkpoints: [{ id: 'cp1', x: 1440, y: 528 }],
    exitGate: { x: 2808, y: 456 - 96, w: 68, h: 96 },
  };
}

function buildLevel5(): LevelDef {
  return {
    number: 5,
    worldId: 'forest',
    worldIndex: 0,
    stageInWorld: 5,
    title: WORLD_LEVEL_TITLES.forest[4],
    archetype: 'forest_heart_gauntlet',
    hindiHint: 'छत से गिरने वाले Crusher और Sentinel से बचकर 2 चाबियाँ खोजें',
    width: 3264,
    height: LEVEL_HEIGHT,
    spawnX: 96,
    spawnY: GROUND_Y - 46,
    shadowDelay: 2.45,
    platforms: [
      { id: 'p1', x: 0, y: GROUND_Y, w: 384, h: 160, kind: 'solid' },
      { id: 'p2', x: 480, y: 576, w: 480, h: 208, kind: 'solid' },
      { id: 'p3', x: 1056, y: 576, w: 288, h: 208, kind: 'solid' },
      { id: 'p4', x: 1056, y: 240, w: 48, h: 240, kind: 'solid' },
      { id: 'p5', x: 1272, y: 288, w: 48, h: 288, kind: 'solid' },
      { id: 'p6', x: 1272, y: 288, w: 288, h: 36, kind: 'solid' },
      { id: 'p7', x: 1632, y: 480, w: 360, h: 304, kind: 'solid' },
      { id: 'p8', x: 2076, y: 480, w: 132, h: 28, kind: 'crumble' },
      { id: 'p9', x: 2292, y: 456, w: 132, h: 28, kind: 'crumble' },
      { id: 'p10', x: 2496, y: 480, w: 432, h: 304, kind: 'solid' },
      { id: 'p11', x: 2640, y: 348, w: 192, h: 28, kind: 'solid' },
      { id: 'p12', x: 1776, y: 360, w: 168, h: 28, kind: 'solid' },
      { id: 'p13', x: 2976, y: 432, w: 288, h: 352, kind: 'solid' },
    ],
    hiddenWalls: [{ id: 'hw1', x: 1776, y: 388, w: 48, h: 92 }],
    jumpPads: [{ id: 'jp1', x: 2544, y: 480 - 14, w: 48, power: -840 }],
    traps: [
      { id: 't1', kind: 'timed_spikes', x: 624, y: 556, w: 80, h: 20, period: 2.5, cycleOffset: 0 },
      {
        id: 't2',
        kind: 'pendulum',
        x: 1416,
        y: 96,
        w: 36,
        h: 36,
        armLength: 145,
        swingAngle: 0.72,
        period: 2.4,
        cycleOffset: 0.4,
      },
      { id: 't3', kind: 'timed_spikes', x: 2640, y: 460, w: 84, h: 20, period: 2.4, cycleOffset: 1.1 },
    ],
    enemies: [
      {
        id: 'e1',
        kind: 'crusher',
        x: 820,
        y: 350,
        patrolMinX: 820,
        patrolMaxX: 820,
        ceilingY: 350,
        floorY: 576 - 42,
      },
      { id: 'e2', kind: 'swooper', x: 2200, y: 290, patrolMinX: 2040, patrolMaxX: 2440, speed: 135 },
      { id: 'e3', kind: 'sentinel', x: 2832, y: 480 - 44, patrolMinX: 2832, patrolMaxX: 2832, speed: 0 },
    ],
    keys: [
      { id: 'k1', x: 1488, y: 240 },
      { id: 'k2', x: 2736, y: 300 },
    ],
    coins: [
      { id: 'c1', x: 664, y: 500 },
      { id: 'c2', x: 1140, y: 470 },
      { id: 'c3', x: 1212, y: 390 },
      { id: 'c4', x: 1140, y: 310 },
      { id: 'c5', x: 1854, y: 432, secret: true },
      { id: 'c6', x: 1894, y: 432, secret: true },
      { id: 'c7', x: 1934, y: 432, secret: true },
      { id: 'c8', x: 2142, y: 432 },
      { id: 'c9', x: 2358, y: 408 },
      { id: 'c10', x: 2736, y: 420 },
    ],
    gems: [
      { id: 'g1', x: 1894, y: 404, secret: true },
      { id: 'g2', x: 1416, y: 238 },
      { id: 'g3', x: 2568, y: 330 },
    ],
    checkpoints: [{ id: 'cp1', x: 1704, y: 480 }],
    exitGate: { x: 3108, y: 432 - 96, w: 68, h: 96 },
  };
}

// ============================================================================
// 5 BESPOKE WORLD BOSS ARENAS (LEVELS 10, 20, 30, 40, 50)
// ============================================================================

function buildBossLevel(levelNumber: number): LevelDef {
  const world = getWorldForLevel(levelNumber);
  const meta = WORLD_BOSSES[world.id];
  const arenaStartX = 640;
  const arenaWidth = 1080;
  const arenaFloorY = 600;
  const exitX = arenaStartX + arenaWidth + 140;

  const platforms: PlatformDef[] = [
    // Atmospheric approach runway with safe spawn
    { id: 'bp1', x: 0, y: GROUND_Y, w: 560, h: 160, kind: 'solid' },
    // Grand Boss Arena main floor
    { id: 'bp2', x: arenaStartX, y: arenaFloorY, w: arenaWidth, h: 184, kind: 'solid' },
    // Left & right arena boundary walls (wall-jumpable!)
    { id: 'bp3', x: arenaStartX - 36, y: 180, w: 36, h: 310, kind: 'solid' },
    // Exit sanctum behind the arena
    { id: 'bp4', x: arenaStartX + arenaWidth + 60, y: 552, w: 360, h: 232, kind: 'solid' },
  ];

  // Distinct arena platform topology per World Boss!
  if (world.id === 'forest') {
    platforms.push(
      { id: 'ba1', x: arenaStartX + 150, y: 480, w: 180, h: 28, kind: 'solid' },
      { id: 'ba2', x: arenaStartX + 450, y: 408, w: 180, h: 28, kind: 'solid' },
      { id: 'ba3', x: arenaStartX + 750, y: 480, w: 180, h: 28, kind: 'solid' },
    );
  } else if (world.id === 'city') {
    platforms.push(
      { id: 'ba1', x: arenaStartX + 160, y: 468, w: 150, h: 26, kind: 'moving', moveDx: 0, moveDy: 48, moveSpeed: 1.5 },
      { id: 'ba2', x: arenaStartX + 460, y: 456, w: 160, h: 28, kind: 'solid' },
      { id: 'ba3', x: arenaStartX + 770, y: 468, w: 150, h: 26, kind: 'moving', moveDx: 0, moveDy: -48, moveSpeed: 1.5 },
    );
  } else if (world.id === 'underground') {
    platforms.push(
      { id: 'ba1', x: arenaStartX + 140, y: 492, w: 140, h: 28, kind: 'crumble' },
      { id: 'ba2', x: arenaStartX + 370, y: 420, w: 340, h: 28, kind: 'solid' },
      { id: 'ba3', x: arenaStartX + 800, y: 492, w: 140, h: 28, kind: 'crumble' },
    );
  } else if (world.id === 'castle') {
    platforms.push(
      { id: 'ba1', x: arenaStartX + 120, y: 472, w: 170, h: 28, kind: 'solid' },
      { id: 'ba2', x: arenaStartX + 440, y: 384, w: 200, h: 28, kind: 'solid' },
      { id: 'ba3', x: arenaStartX + 790, y: 472, w: 170, h: 28, kind: 'solid' },
      { id: 'ba4', x: arenaStartX + 290, y: 312, w: 110, h: 24, kind: 'solid' },
      { id: 'ba5', x: arenaStartX + 680, y: 312, w: 110, h: 24, kind: 'solid' },
    );
  } else {
    // Shadow World Final Boss: Eclipse Overlord Sanctum
    platforms.push(
      { id: 'ba1', x: arenaStartX + 130, y: 480, w: 156, h: 26, kind: 'moving', moveDx: 40, moveDy: 0, moveSpeed: 1.4 },
      { id: 'ba2', x: arenaStartX + 462, y: 396, w: 156, h: 28, kind: 'solid' },
      { id: 'ba3', x: arenaStartX + 794, y: 480, w: 156, h: 26, kind: 'moving', moveDx: -40, moveDy: 0, moveSpeed: 1.4 },
    );
  }

  const traps: TrapDef[] =
    world.index >= 3
      ? [
          {
            id: 'bt1',
            kind: 'timed_spikes',
            x: arenaStartX + 480,
            y: arenaFloorY - 20,
            w: 120,
            h: 20,
            period: 3.4,
            cycleOffset: 1.0,
          },
        ]
      : [];

  const boss: BossDef = {
    id: `boss_${world.id}`,
    kind: meta.kind,
    name: meta.name,
    hindiName: meta.hindiName,
    title: meta.title,
    hindiTitle: meta.hindiTitle,
    maxHp: meta.maxHp,
    x: arenaStartX + arenaWidth - 220,
    y: arenaFloorY - 88,
    arenaMinX: arenaStartX + 36,
    arenaMaxX: arenaStartX + arenaWidth - 110,
    floorY: arenaFloorY,
    accentColor: meta.accentColor,
  };

  return {
    number: levelNumber,
    worldId: world.id,
    worldIndex: world.index,
    stageInWorld: 10,
    title: WORLD_LEVEL_TITLES[world.id][9],
    archetype: `boss_${world.id}`,
    hindiHint: `${meta.name} के कमज़ोर समय में उस पर कूदें या चमकती Seal दबाएँ!`,
    width: exitX + 290,
    height: LEVEL_HEIGHT,
    spawnX: 96,
    spawnY: GROUND_Y - 46,
    shadowDelay: Math.max(2.6, 3.6 - world.index * 0.2),
    platforms,
    hiddenWalls: [{ id: 'hw1', x: 240, y: GROUND_Y - 92, w: 48, h: 92 }],
    jumpPads: [
      { id: 'bjp1', x: arenaStartX + 76, y: arenaFloorY - 14, w: 48, power: -860 },
      { id: 'bjp2', x: arenaStartX + arenaWidth - 124, y: arenaFloorY - 14, w: 48, power: -860 },
    ],
    traps,
    enemies: [],
    boss,
    keys: [{ id: 'k1', x: 460, y: GROUND_Y - 56 }],
    coins: [
      { id: 'c1', x: 264, y: GROUND_Y - 40, secret: true },
      { id: 'c2', x: 312, y: GROUND_Y - 40, secret: true },
      { id: 'c3', x: arenaStartX + 240, y: 420 },
      { id: 'c4', x: arenaStartX + 540, y: 340 },
      { id: 'c5', x: arenaStartX + 840, y: 420 },
      { id: 'c6', x: exitX - 24, y: 496 },
    ],
    gems: [
      { id: 'g1', x: 288, y: GROUND_Y - 72, secret: true },
      { id: 'g2', x: arenaStartX + 540, y: 274 },
    ],
    checkpoints: [{ id: 'cp1', x: 496, y: GROUND_Y }],
    exitGate: { x: exitX + 60, y: 552 - 96, w: 68, h: 96 },
  };
}

// ============================================================================
// 40 DISTINCT ARCHITECTURAL LEVEL BLUEPRINTS (LEVELS 6-9, 11-19, 21-29, 31-39, 41-49)
// ============================================================================

type ChamberKind =
  | 'spike_deck'
  | 'wall_chimney'
  | 'crumble_chasm'
  | 'pendulum_hall'
  | 'sentinel_keep'
  | 'split_vault'
  | 'moving_lifts'
  | 'crusher_corridor'
  | 'stalker_bridge'
  | 'splitter_basin'
  | 'stair_ascent'
  | 'twin_towers';

interface StageRecipe {
  archetype: string;
  chambers: ChamberKind[];
  elevationBias: number; // -48 | 0 | 48
  keyCount: number;
  shadowOffset: number;
}

// Every single non-boss level from 6 to 49 gets its own unique architectural sequence!
const DISTINCT_RECIPES: Record<number, StageRecipe> = {
  // World 1: Dark Forest (6-9)
  6: { archetype: 'bramble_crusher', chambers: ['spike_deck', 'crusher_corridor', 'wall_chimney', 'split_vault'], elevationBias: 0, keyCount: 1, shadowOffset: 0 },
  7: { archetype: 'lantern_lifts', chambers: ['moving_lifts', 'stalker_bridge', 'crumble_chasm', 'pendulum_hall'], elevationBias: -24, keyCount: 2, shadowOffset: -0.05 },
  8: { archetype: 'root_towers', chambers: ['twin_towers', 'splitter_basin', 'wall_chimney', 'sentinel_keep'], elevationBias: -48, keyCount: 2, shadowOffset: -0.1 },
  9: { archetype: 'misty_ravine', chambers: ['crumble_chasm', 'pendulum_hall', 'crusher_corridor', 'stalker_bridge', 'stair_ascent'], elevationBias: 0, keyCount: 2, shadowOffset: -0.15 },

  // World 2: Abandoned City (11-19)
  11: { archetype: 'viaduct_arches', chambers: ['moving_lifts', 'pendulum_hall', 'split_vault', 'stalker_bridge'], elevationBias: -24, keyCount: 2, shadowOffset: 0 },
  12: { archetype: 'sunken_plaza', chambers: ['splitter_basin', 'crusher_corridor', 'stair_ascent', 'sentinel_keep'], elevationBias: 48, keyCount: 2, shadowOffset: 0 },
  13: { archetype: 'rusted_belfry', chambers: ['wall_chimney', 'twin_towers', 'crumble_chasm', 'pendulum_hall'], elevationBias: -48, keyCount: 2, shadowOffset: -0.05 },
  14: { archetype: 'ashen_rooftops', chambers: ['stair_ascent', 'moving_lifts', 'stalker_bridge', 'splitter_basin', 'spike_deck'], elevationBias: -48, keyCount: 2, shadowOffset: -0.05 },
  15: { archetype: 'clockwork_spires', chambers: ['pendulum_hall', 'moving_lifts', 'crusher_corridor', 'twin_towers', 'sentinel_keep'], elevationBias: 0, keyCount: 2, shadowOffset: -0.1 },
  16: { archetype: 'ivy_aqueduct', chambers: ['crumble_chasm', 'splitter_basin', 'moving_lifts', 'split_vault', 'stalker_bridge'], elevationBias: 24, keyCount: 2, shadowOffset: -0.1 },
  17: { archetype: 'silent_market', chambers: ['split_vault', 'crusher_corridor', 'stalker_bridge', 'sentinel_keep', 'crumble_chasm'], elevationBias: 0, keyCount: 2, shadowOffset: -0.12 },
  18: { archetype: 'watchman_pillars', chambers: ['twin_towers', 'sentinel_keep', 'pendulum_hall', 'wall_chimney', 'moving_lifts'], elevationBias: -48, keyCount: 2, shadowOffset: -0.15 },
  19: { archetype: 'collapse_alley', chambers: ['crumble_chasm', 'crusher_corridor', 'moving_lifts', 'splitter_basin', 'stalker_bridge'], elevationBias: 24, keyCount: 3, shadowOffset: -0.18 },

  // World 3: Underground (21-29)
  21: { archetype: 'echo_cavern', chambers: ['crusher_corridor', 'split_vault', 'splitter_basin', 'wall_chimney', 'spike_deck'], elevationBias: 48, keyCount: 2, shadowOffset: 0 },
  22: { archetype: 'crystal_chasm', chambers: ['moving_lifts', 'crumble_chasm', 'stalker_bridge', 'twin_towers', 'pendulum_hall'], elevationBias: 0, keyCount: 2, shadowOffset: 0 },
  23: { archetype: 'basalt_shaft', chambers: ['wall_chimney', 'crusher_corridor', 'stair_ascent', 'sentinel_keep', 'split_vault'], elevationBias: -48, keyCount: 2, shadowOffset: -0.05 },
  24: { archetype: 'sunken_tunnels', chambers: ['splitter_basin', 'stalker_bridge', 'crusher_corridor', 'crumble_chasm', 'moving_lifts'], elevationBias: 48, keyCount: 2, shadowOffset: -0.05 },
  25: { archetype: 'obsidian_steps', chambers: ['stair_ascent', 'twin_towers', 'pendulum_hall', 'sentinel_keep', 'splitter_basin'], elevationBias: -24, keyCount: 2, shadowOffset: -0.08 },
  26: { archetype: 'dripping_vault', chambers: ['split_vault', 'crusher_corridor', 'moving_lifts', 'stalker_bridge', 'crusher_corridor'], elevationBias: 24, keyCount: 2, shadowOffset: -0.1 },
  27: { archetype: 'glimmer_bridge', chambers: ['crumble_chasm', 'moving_lifts', 'sentinel_keep', 'splitter_basin', 'wall_chimney'], elevationBias: 0, keyCount: 3, shadowOffset: -0.12 },
  28: { archetype: 'abyssal_crossing', chambers: ['pendulum_hall', 'crumble_chasm', 'stalker_bridge', 'twin_towers', 'crusher_corridor'], elevationBias: 24, keyCount: 3, shadowOffset: -0.15 },
  29: { archetype: 'deep_kiln', chambers: ['splitter_basin', 'sentinel_keep', 'moving_lifts', 'pendulum_hall', 'stair_ascent', 'stalker_bridge'], elevationBias: 0, keyCount: 3, shadowOffset: -0.18 },

  // World 4: Haunted Castle (31-39)
  31: { archetype: 'moonlit_cloister', chambers: ['pendulum_hall', 'stalker_bridge', 'split_vault', 'wall_chimney', 'sentinel_keep'], elevationBias: 0, keyCount: 2, shadowOffset: 0 },
  32: { archetype: 'crimson_gallery', chambers: ['crusher_corridor', 'splitter_basin', 'pendulum_hall', 'moving_lifts', 'stalker_bridge'], elevationBias: 0, keyCount: 2, shadowOffset: -0.04 },
  33: { archetype: 'iron_battlements', chambers: ['stair_ascent', 'sentinel_keep', 'crumble_chasm', 'twin_towers', 'pendulum_hall'], elevationBias: -48, keyCount: 2, shadowOffset: -0.06 },
  34: { archetype: 'belfry_ascent', chambers: ['wall_chimney', 'twin_towers', 'moving_lifts', 'crusher_corridor', 'stalker_bridge'], elevationBias: -48, keyCount: 2, shadowOffset: -0.08 },
  35: { archetype: 'pendulum_cathedral', chambers: ['pendulum_hall', 'crumble_chasm', 'pendulum_hall', 'splitter_basin', 'sentinel_keep'], elevationBias: 0, keyCount: 3, shadowOffset: -0.1 },
  36: { archetype: 'gargoyle_parapet', chambers: ['stalker_bridge', 'moving_lifts', 'twin_towers', 'crumble_chasm', 'sentinel_keep', 'spike_deck'], elevationBias: -24, keyCount: 3, shadowOffset: -0.12 },
  37: { archetype: 'phantom_spire', chambers: ['twin_towers', 'stalker_bridge', 'crusher_corridor', 'moving_lifts', 'wall_chimney', 'splitter_basin'], elevationBias: -48, keyCount: 3, shadowOffset: -0.14 },
  38: { archetype: 'crypt_stairwell', chambers: ['splitter_basin', 'crusher_corridor', 'split_vault', 'pendulum_hall', 'stalker_bridge', 'sentinel_keep'], elevationBias: 48, keyCount: 3, shadowOffset: -0.16 },
  39: { archetype: 'throne_antechamber', chambers: ['sentinel_keep', 'pendulum_hall', 'crumble_chasm', 'crusher_corridor', 'twin_towers', 'stalker_bridge'], elevationBias: 0, keyCount: 3, shadowOffset: -0.18 },

  // World 5: Shadow World (41-49)
  41: { archetype: 'eclipse_edge', chambers: ['moving_lifts', 'stalker_bridge', 'crumble_chasm', 'sentinel_keep', 'pendulum_hall', 'splitter_basin'], elevationBias: 0, keyCount: 2, shadowOffset: -0.04 },
  42: { archetype: 'fractured_monolith', chambers: ['twin_towers', 'crusher_corridor', 'moving_lifts', 'stalker_bridge', 'crumble_chasm', 'sentinel_keep'], elevationBias: -48, keyCount: 2, shadowOffset: -0.06 },
  43: { archetype: 'void_causeway', chambers: ['crumble_chasm', 'splitter_basin', 'pendulum_hall', 'moving_lifts', 'crusher_corridor', 'stalker_bridge'], elevationBias: 24, keyCount: 3, shadowOffset: -0.08 },
  44: { archetype: 'mirror_gauntlet', chambers: ['split_vault', 'stalker_bridge', 'wall_chimney', 'sentinel_keep', 'crumble_chasm', 'pendulum_hall'], elevationBias: 0, keyCount: 3, shadowOffset: -0.1 },
  45: { archetype: 'dusk_citadel', chambers: ['stair_ascent', 'crusher_corridor', 'twin_towers', 'splitter_basin', 'pendulum_hall', 'sentinel_keep'], elevationBias: -24, keyCount: 3, shadowOffset: -0.12 },
  46: { archetype: 'chain_abyss', chambers: ['pendulum_hall', 'moving_lifts', 'crumble_chasm', 'stalker_bridge', 'crusher_corridor', 'twin_towers'], elevationBias: 24, keyCount: 3, shadowOffset: -0.14 },
  47: { archetype: 'umbral_spire', chambers: ['wall_chimney', 'sentinel_keep', 'splitter_basin', 'twin_towers', 'moving_lifts', 'stalker_bridge'], elevationBias: -48, keyCount: 3, shadowOffset: -0.16 },
  48: { archetype: 'twin_eclipse', chambers: ['stalker_bridge', 'crusher_corridor', 'pendulum_hall', 'crumble_chasm', 'splitter_basin', 'sentinel_keep'], elevationBias: 0, keyCount: 3, shadowOffset: -0.18 },
  49: { archetype: 'threshold_of_night', chambers: ['twin_towers', 'moving_lifts', 'crusher_corridor', 'pendulum_hall', 'stalker_bridge', 'sentinel_keep'], elevationBias: -24, keyCount: 3, shadowOffset: -0.2 },
};

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function buildDistinctLevel(levelNumber: number): LevelDef {
  const world = getWorldForLevel(levelNumber);
  const stageInWorld = ((levelNumber - 1) % 10) + 1;
  const recipe = DISTINCT_RECIPES[levelNumber];
  const rng = seededRandom(levelNumber * 1299709 + world.index * 104729 + 73);

  const platforms: PlatformDef[] = [];
  const hiddenWalls: HiddenWallDef[] = [];
  const jumpPads: JumpPadDef[] = [];
  const traps: TrapDef[] = [];
  const enemies: EnemyDef[] = [];
  const keys: CollectibleDef[] = [];
  const coins: CollectibleDef[] = [];
  const gems: CollectibleDef[] = [];
  const checkpoints: CheckpointDef[] = [];

  let pIdx = 1;
  let tIdx = 1;
  let eIdx = 1;
  let cIdx = 1;
  let kIdx = 1;
  let gIdx = 1;
  let jpIdx = 1;

  const difficulty = (levelNumber - 1) / (TOTAL_LEVELS - 1);
  const shadowDelay = Number(
    Math.max(1.8, 3.05 - difficulty * 1.05 + (recipe?.shadowOffset ?? 0)).toFixed(2),
  );
  const chambers: ChamberKind[] = recipe?.chambers ?? [
    'spike_deck',
    'wall_chimney',
    'crumble_chasm',
    'pendulum_hall',
  ];
  const targetKeys = recipe?.keyCount ?? 2;
  const enemySpeedBase = 104 + Math.round(difficulty * 72);

  // Guaranteed wide safe spawn terrace
  platforms.push({
    id: `p${pIdx++}`,
    x: 0,
    y: GROUND_Y,
    w: 360,
    h: 160,
    kind: 'solid',
  });

  let curX = 360;
  let curY = GROUND_Y;
  let placedSecret = false;
  const checkpointAfterSegment = Math.floor(chambers.length / 2) - 1;

  const keySegments = new Set<number>();
  for (let i = 0; i < targetKeys; i++) {
    const segIdx = Math.min(chambers.length - 1, Math.floor(((i + 1) * chambers.length) / (targetKeys + 0.35)));
    keySegments.add(segIdx);
  }
  while (keySegments.size < targetKeys) {
    keySegments.add(Math.floor(rng() * chambers.length));
  }

  for (let s = 0; s < chambers.length; s++) {
    const segType = chambers[s];
    const hasKey = keySegments.has(s);
    const gap = 92 + Math.floor(rng() * 34); // 92..126px always comfortably jumpable
    curX += gap;

    const rawDy = ((Math.floor(rng() * 3) - 1) * 48) + ((recipe?.elevationBias ?? 0) * (s % 2 === 0 ? 0.5 : 0));
    curY = Math.max(384, Math.min(GROUND_Y, Math.round((curY + rawDy) / 24) * 24));

    if (segType === 'wall_chimney') {
      const baseFloorY = Math.max(528, Math.min(GROUND_Y, curY + 48));
      const topY = Math.max(264, baseFloorY - 240);
      platforms.push({ id: `p${pIdx++}`, x: curX, y: baseFloorY, w: 312, h: LEVEL_HEIGHT - baseFloorY + 40, kind: 'solid' });
      platforms.push({ id: `p${pIdx++}`, x: curX + 48, y: topY - 48, w: 48, h: baseFloorY - topY - 48, kind: 'solid' });
      platforms.push({ id: `p${pIdx++}`, x: curX + 264, y: topY, w: 48, h: baseFloorY - topY, kind: 'solid' });
      platforms.push({ id: `p${pIdx++}`, x: curX + 264, y: topY, w: 264, h: 36, kind: 'solid' });

      coins.push({ id: `c${cIdx++}`, x: curX + 136, y: baseFloorY - 64 });
      coins.push({ id: `c${cIdx++}`, x: curX + 220, y: baseFloorY - 140 });
      coins.push({ id: `c${cIdx++}`, x: curX + 136, y: baseFloorY - 210 });

      if (!placedSecret) {
        placedSecret = true;
        hiddenWalls.push({ id: 'hw1', x: curX + 48, y: baseFloorY - 96, w: 48, h: 96 });
        coins.push({ id: `c${cIdx++}`, x: curX + 18, y: baseFloorY - 40, secret: true });
        coins.push({ id: `c${cIdx++}`, x: curX + 70, y: baseFloorY - 40, secret: true });
        gems.push({ id: `g${gIdx++}`, x: curX + 44, y: baseFloorY - 68, secret: true });
      }
      if (jumpPads.length < 2) {
        jumpPads.push({ id: `jp${jpIdx++}`, x: curX + 168, y: baseFloorY - 14, w: 48, power: -860 });
      }
      if (hasKey) keys.push({ id: `k${kIdx++}`, x: curX + 420, y: topY - 48 });
      enemies.push({
        id: `e${eIdx++}`,
        kind: levelNumber >= 14 ? 'stalker' : 'prowler',
        x: curX + 400,
        y: topY - 38,
        patrolMinX: curX + 324,
        patrolMaxX: curX + 492,
        speed: enemySpeedBase,
      });
      curX += 528;
      curY = topY;
    } else if (segType === 'twin_towers') {
      const floorY = Math.max(552, Math.min(GROUND_Y, curY + 48));
      platforms.push({ id: `p${pIdx++}`, x: curX, y: floorY, w: 576, h: LEVEL_HEIGHT - floorY + 40, kind: 'solid' });
      // Tower 1
      platforms.push({ id: `p${pIdx++}`, x: curX + 96, y: floorY - 156, w: 48, h: 156, kind: 'solid' });
      // Tower 2 with high skybridge
      platforms.push({ id: `p${pIdx++}`, x: curX + 288, y: floorY - 216, w: 48, h: 216, kind: 'solid' });
      platforms.push({ id: `p${pIdx++}`, x: curX + 288, y: floorY - 216, w: 240, h: 32, kind: 'solid' });
      // Mid step
      platforms.push({ id: `p${pIdx++}`, x: curX + 168, y: floorY - 108, w: 96, h: 26, kind: 'solid' });

      traps.push({ id: `t${tIdx++}`, kind: 'spikes', x: curX + 176, y: floorY - 20, w: 80, h: 20 });
      enemies.push({
        id: `e${eIdx++}`,
        kind: 'swooper',
        x: curX + 380,
        y: floorY - 310,
        patrolMinX: curX + 200,
        patrolMaxX: curX + 520,
        speed: enemySpeedBase + 12,
      });
      coins.push({ id: `c${cIdx++}`, x: curX + 216, y: floorY - 152 });
      coins.push({ id: `c${cIdx++}`, x: curX + 410, y: floorY - 262 });
      if (jumpPads.length < 2) {
        jumpPads.push({ id: `jp${jpIdx++}`, x: curX + 26, y: floorY - 14, w: 48, power: -850 });
      }
      if (gems.length < 3) {
        gems.push({ id: `g${gIdx++}`, x: curX + 360, y: floorY - 270 });
      }
      if (hasKey) keys.push({ id: `k${kIdx++}`, x: curX + 468, y: floorY - 266 });
      curX += 576;
      curY = floorY - 144;
    } else if (segType === 'moving_lifts') {
      const startY = Math.max(432, Math.min(GROUND_Y, curY));
      platforms.push({
        id: `p${pIdx++}`,
        x: curX,
        y: startY,
        w: 136,
        h: 26,
        kind: 'moving',
        moveDx: 0,
        moveDy: -54,
        moveSpeed: 1.55 + difficulty * 0.4,
      });
      platforms.push({
        id: `p${pIdx++}`,
        x: curX + 216,
        y: startY - 36,
        w: 136,
        h: 26,
        kind: 'moving',
        moveDx: 48,
        moveDy: 0,
        moveSpeed: 1.45 + difficulty * 0.35,
      });
      // Stable landing island
      platforms.push({
        id: `p${pIdx++}`,
        x: curX + 448,
        y: startY - 24,
        w: 216,
        h: LEVEL_HEIGHT - (startY - 24) + 40,
        kind: 'solid',
      });
      coins.push({ id: `c${cIdx++}`, x: curX + 68, y: startY - 72 });
      coins.push({ id: `c${cIdx++}`, x: curX + 284, y: startY - 96 });
      if (hasKey) keys.push({ id: `k${kIdx++}`, x: curX + 540, y: startY - 76 });
      enemies.push({
        id: `e${eIdx++}`,
        kind: 'swooper',
        x: curX + 260,
        y: Math.max(160, startY - 190),
        patrolMinX: curX + 40,
        patrolMaxX: curX + 440,
        speed: enemySpeedBase + 10,
      });
      curX += 664;
      curY = startY - 24;
    } else if (segType === 'crusher_corridor') {
      const floorY = Math.max(504, Math.min(GROUND_Y, curY + 24));
      const w = 552;
      platforms.push({ id: `p${pIdx++}`, x: curX, y: floorY, w, h: LEVEL_HEIGHT - floorY + 40, kind: 'solid' });
      // Stone ceiling rafters
      platforms.push({ id: `p${pIdx++}`, x: curX + 48, y: floorY - 248, w: w - 96, h: 32, kind: 'solid' });

      const count = difficulty > 0.35 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const cx = curX + (count === 1 ? 260 : 156 + i * 216);
        enemies.push({
          id: `e${eIdx++}`,
          kind: 'crusher',
          x: cx,
          y: floorY - 216,
          patrolMinX: cx,
          patrolMaxX: cx,
          ceilingY: floorY - 216,
          floorY: floorY - 42,
        });
        coins.push({ id: `c${cIdx++}`, x: cx + 22, y: floorY - 46 });
      }
      if (hasKey) {
        keys.push({ id: `k${kIdx++}`, x: curX + w - 96, y: floorY - 56 });
      }
      curX += w;
      curY = floorY;
    } else if (segType === 'stalker_bridge') {
      const floorY = Math.max(456, Math.min(GROUND_Y, curY));
      const w = 552;
      platforms.push({ id: `p${pIdx++}`, x: curX, y: floorY, w, h: 40, kind: 'solid' });
      // Elevated escape perch above bridge
      platforms.push({ id: `p${pIdx++}`, x: curX + 168, y: floorY - 96, w: 216, h: 26, kind: 'solid' });
      enemies.push({
        id: `e${eIdx++}`,
        kind: 'stalker',
        x: curX + 340,
        y: floorY - 38,
        patrolMinX: curX + 48,
        patrolMaxX: curX + w - 48,
        speed: enemySpeedBase + 12,
      });
      traps.push({
        id: `t${tIdx++}`,
        kind: 'timed_spikes',
        x: curX + 236,
        y: floorY - 20,
        w: 80,
        h: 20,
        period: Math.max(2.0, 2.7 - difficulty * 0.5),
        cycleOffset: 0.4,
      });
      coins.push({ id: `c${cIdx++}`, x: curX + 230, y: floorY - 140 });
      coins.push({ id: `c${cIdx++}`, x: curX + 320, y: floorY - 140 });
      if (hasKey) keys.push({ id: `k${kIdx++}`, x: curX + 276, y: floorY - 148 });
      curX += w;
      curY = floorY;
    } else if (segType === 'splitter_basin') {
      const floorY = Math.max(528, Math.min(GROUND_Y, curY + 24));
      const w = 576;
      platforms.push({ id: `p${pIdx++}`, x: curX, y: floorY, w, h: LEVEL_HEIGHT - floorY + 40, kind: 'solid' });
      // Twin raised stone stepping tables to dodge cursed puddles
      platforms.push({ id: `p${pIdx++}`, x: curX + 96, y: floorY - 84, w: 132, h: 26, kind: 'solid' });
      platforms.push({ id: `p${pIdx++}`, x: curX + 336, y: floorY - 84, w: 132, h: 26, kind: 'solid' });
      enemies.push({
        id: `e${eIdx++}`,
        kind: 'splitter',
        x: curX + 420,
        y: floorY - 36,
        patrolMinX: curX + 180,
        patrolMaxX: curX + w - 60,
        speed: enemySpeedBase - 8,
      });
      coins.push({ id: `c${cIdx++}`, x: curX + 162, y: floorY - 128 });
      coins.push({ id: `c${cIdx++}`, x: curX + 402, y: floorY - 128 });
      if (hasKey) keys.push({ id: `k${kIdx++}`, x: curX + 280, y: floorY - 56 });
      curX += w;
      curY = floorY;
    } else if (segType === 'stair_ascent') {
      const baseY = Math.max(528, Math.min(GROUND_Y, curY + 48));
      for (let step = 0; step < 3; step++) {
        const sy = baseY - step * 60;
        platforms.push({
          id: `p${pIdx++}`,
          x: curX + step * 184,
          y: sy,
          w: 148,
          h: LEVEL_HEIGHT - sy + 40,
          kind: 'solid',
        });
        coins.push({ id: `c${cIdx++}`, x: curX + step * 184 + 74, y: sy - 46 });
        if (step === 1) {
          traps.push({
            id: `t${tIdx++}`,
            kind: 'timed_spikes',
            x: curX + step * 184 + 36,
            y: sy - 20,
            w: 72,
            h: 20,
            period: 2.5,
            cycleOffset: 0.3,
          });
        }
      }
      if (hasKey) {
        keys.push({ id: `k${kIdx++}`, x: curX + 2 * 184 + 74, y: baseY - 120 - 52 });
      }
      curX += 530;
      curY = baseY - 120;
    } else if (segType === 'crumble_chasm') {
      const count = 2 + (difficulty > 0.45 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        platforms.push({ id: `p${pIdx++}`, x: curX, y: curY, w: 132, h: 28, kind: 'crumble' });
        coins.push({ id: `c${cIdx++}`, x: curX + 66, y: curY - 48 });
        if (hasKey && i === Math.floor(count / 2)) {
          keys.push({ id: `k${kIdx++}`, x: curX + 66, y: curY - 92 });
        }
        curX += 216;
        curY = Math.max(384, Math.min(GROUND_Y, curY + (i % 2 === 0 ? -24 : 24)));
      }
      enemies.push({
        id: `e${eIdx++}`,
        kind: 'swooper',
        x: curX - 200,
        y: Math.max(180, curY - 170),
        patrolMinX: curX - 380,
        patrolMaxX: curX - 40,
        speed: enemySpeedBase + 15,
      });
      platforms.push({ id: `p${pIdx++}`, x: curX, y: curY, w: 240, h: LEVEL_HEIGHT - curY + 40, kind: 'solid' });
      curX += 240;
    } else if (segType === 'pendulum_hall') {
      const w = 528;
      const hallY = Math.max(456, Math.min(GROUND_Y, curY));
      platforms.push({ id: `p${pIdx++}`, x: curX, y: hallY, w, h: LEVEL_HEIGHT - hallY + 40, kind: 'solid' });
      const pendCount = difficulty > 0.3 ? 2 : 1;
      for (let i = 0; i < pendCount; i++) {
        const px = curX + (pendCount === 1 ? w * 0.5 : 168 + i * 216);
        traps.push({
          id: `t${tIdx++}`,
          kind: 'pendulum',
          x: px,
          y: hallY - 252,
          w: 36,
          h: 36,
          armLength: 196,
          swingAngle: 0.72 + difficulty * 0.14,
          period: Math.max(1.9, 2.7 - difficulty * 0.6),
          cycleOffset: i * 1.15,
        });
        coins.push({ id: `c${cIdx++}`, x: px, y: hallY - 56 });
      }
      if (hasKey) {
        platforms.push({ id: `p${pIdx++}`, x: curX + 200, y: hallY - 96, w: 128, h: 26, kind: 'solid' });
        keys.push({ id: `k${kIdx++}`, x: curX + 264, y: hallY - 144 });
      }
      curX += w;
      curY = hallY;
    } else if (segType === 'sentinel_keep') {
      const w = 576;
      const deckY = Math.max(432, Math.min(GROUND_Y, curY));
      platforms.push({ id: `p${pIdx++}`, x: curX, y: deckY, w, h: LEVEL_HEIGHT - deckY + 40, kind: 'solid' });
      platforms.push({ id: `p${pIdx++}`, x: curX + 168, y: deckY - 96, w: 192, h: 28, kind: 'solid' });
      enemies.push({
        id: `e${eIdx++}`,
        kind: 'sentinel',
        x: curX + w - 72,
        y: deckY - 44,
        patrolMinX: curX + w - 72,
        patrolMaxX: curX + w - 72,
        speed: 0,
      });
      traps.push({
        id: `t${tIdx++}`,
        kind: 'timed_spikes',
        x: curX + 240,
        y: deckY - 20,
        w: 80,
        h: 20,
        period: Math.max(2.0, 2.8 - difficulty * 0.6),
        cycleOffset: 0.4,
      });
      coins.push({ id: `c${cIdx++}`, x: curX + 220, y: deckY - 140 });
      coins.push({ id: `c${cIdx++}`, x: curX + 300, y: deckY - 140 });
      if (hasKey) keys.push({ id: `k${kIdx++}`, x: curX + 264, y: deckY - 152 });
      curX += w;
      curY = deckY;
    } else if (segType === 'split_vault') {
      const w = 576;
      const floorY = Math.max(528, Math.min(GROUND_Y, curY + 24));
      platforms.push({ id: `p${pIdx++}`, x: curX, y: floorY, w, h: LEVEL_HEIGHT - floorY + 40, kind: 'solid' });
      platforms.push({ id: `p${pIdx++}`, x: curX + 96, y: floorY - 108, w: 384, h: 28, kind: 'solid' });
      enemies.push({
        id: `e${eIdx++}`,
        kind: levelNumber >= 20 ? 'stalker' : 'prowler',
        x: curX + 280,
        y: floorY - 108 - 38,
        patrolMinX: curX + 120,
        patrolMaxX: curX + 440,
        speed: enemySpeedBase + 10,
      });
      traps.push({
        id: `t${tIdx++}`,
        kind: 'timed_spikes',
        x: curX + 220,
        y: floorY - 20,
        w: 84,
        h: 20,
        period: Math.max(2.0, 2.7 - difficulty * 0.5),
        cycleOffset: 0,
      });
      if (!placedSecret) {
        placedSecret = true;
        platforms.push({ id: `p${pIdx++}`, x: curX + 432, y: floorY - 108, w: 96, h: 28, kind: 'solid' });
        hiddenWalls.push({ id: 'hw1', x: curX + 432, y: floorY - 80, w: 48, h: 80 });
        coins.push({ id: `c${cIdx++}`, x: curX + 496, y: floorY - 40, secret: true });
        coins.push({ id: `c${cIdx++}`, x: curX + 528, y: floorY - 40, secret: true });
        gems.push({ id: `g${gIdx++}`, x: curX + 512, y: floorY - 68, secret: true });
      }
      if (jumpPads.length < 2) {
        jumpPads.push({ id: `jp${jpIdx++}`, x: curX + 36, y: floorY - 14, w: 48, power: -820 });
      }
      if (hasKey) keys.push({ id: `k${kIdx++}`, x: curX + 340, y: floorY - 48 });
      coins.push({ id: `c${cIdx++}`, x: curX + 210, y: floorY - 156 });
      coins.push({ id: `c${cIdx++}`, x: curX + 330, y: floorY - 156 });
      curX += w;
      curY = floorY;
    } else {
      // spike_deck
      const w = 480;
      platforms.push({ id: `p${pIdx++}`, x: curX, y: curY, w, h: LEVEL_HEIGHT - curY + 40, kind: 'solid' });
      traps.push({
        id: `t${tIdx++}`,
        kind: rng() > 0.45 ? 'timed_spikes' : 'spikes',
        x: curX + 144,
        y: curY - 20,
        w: 72,
        h: 20,
        period: Math.max(2.0, 2.8 - difficulty * 0.5),
        cycleOffset: 0.2,
      });
      enemies.push({
        id: `e${eIdx++}`,
        kind: rng() > 0.5 ? 'splitter' : 'prowler',
        x: curX + 340,
        y: curY - 36,
        patrolMinX: curX + 240,
        patrolMaxX: curX + w - 40,
        speed: enemySpeedBase,
      });
      coins.push({ id: `c${cIdx++}`, x: curX + 180, y: curY - 80 });
      coins.push({ id: `c${cIdx++}`, x: curX + 320, y: curY - 52 });
      if (hasKey) {
        platforms.push({ id: `p${pIdx++}`, x: curX + 264, y: curY - 96, w: 120, h: 26, kind: 'solid' });
        keys.push({ id: `k${kIdx++}`, x: curX + 324, y: curY - 144 });
      }
      curX += w;
    }

    // Insert mid-level safe Checkpoint terrace
    if (s === checkpointAfterSegment) {
      curX += 84;
      const cpY = Math.max(432, Math.min(GROUND_Y, curY));
      platforms.push({ id: `p${pIdx++}`, x: curX, y: cpY, w: 288, h: LEVEL_HEIGHT - cpY + 40, kind: 'solid' });
      checkpoints.push({ id: 'cp1', x: curX + 144, y: cpY });
      if (!placedSecret) {
        placedSecret = true;
        platforms.push({ id: `p${pIdx++}`, x: curX + 168, y: cpY - 108, w: 120, h: 26, kind: 'solid' });
        hiddenWalls.push({ id: 'hw1', x: curX + 192, y: cpY - 82, w: 48, h: 82 });
        coins.push({ id: `c${cIdx++}`, x: curX + 252, y: cpY - 36, secret: true });
        coins.push({ id: `c${cIdx++}`, x: curX + 272, y: cpY - 36, secret: true });
        gems.push({ id: `g${gIdx++}`, x: curX + 262, y: cpY - 68, secret: true });
      }
      if (jumpPads.length === 0) {
        jumpPads.push({ id: `jp${jpIdx++}`, x: curX + 52, y: cpY - 14, w: 48, power: -830 });
      }
      curX += 288;
      curY = cpY;
    }
  }

  // Final Exit Gate terrace
  curX += 96;
  const exitY = Math.max(432, Math.min(GROUND_Y, curY));
  const exitTerraceW = 336;
  platforms.push({ id: `p${pIdx++}`, x: curX, y: exitY, w: exitTerraceW, h: LEVEL_HEIGHT - exitY + 40, kind: 'solid' });

  if (keys.length === 0) {
    keys.push({ id: 'k1', x: curX + 72, y: exitY - 56 });
  }
  if (gems.length < 2) {
    gems.push({ id: `g${gIdx++}`, x: curX + 84, y: exitY - 118 });
  }

  return {
    number: levelNumber,
    worldId: world.id,
    worldIndex: world.index,
    stageInWorld,
    title: WORLD_LEVEL_TITLES[world.id][stageInWorld - 1] ?? `Stage ${levelNumber}`,
    archetype: recipe?.archetype ?? `stage_${levelNumber}`,
    width: curX + exitTerraceW,
    height: LEVEL_HEIGHT,
    spawnX: 96,
    spawnY: GROUND_Y - 46,
    shadowDelay,
    platforms,
    hiddenWalls,
    jumpPads,
    traps,
    enemies,
    keys,
    coins,
    gems,
    checkpoints,
    exitGate: { x: curX + exitTerraceW - 148, y: exitY - 96, w: 68, h: 96 },
  };
}

const LEVEL_CACHE = new Map<number, LevelDef>();

export function getLevel(levelNumber: number): LevelDef {
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNumber)));
  const cached = LEVEL_CACHE.get(clamped);
  if (cached) return cached;

  let def: LevelDef;
  if (clamped === 1) def = buildLevel1();
  else if (clamped === 2) def = buildLevel2();
  else if (clamped === 3) def = buildLevel3();
  else if (clamped === 4) def = buildLevel4();
  else if (clamped === 5) def = buildLevel5();
  else if (clamped % 10 === 0) def = buildBossLevel(clamped);
  else def = buildDistinctLevel(clamped);

  LEVEL_CACHE.set(clamped, def);
  return def;
}

export interface LevelMeta {
  number: number;
  worldId: WorldId;
  worldIndex: number;
  stageInWorld: number;
  title: string;
  archetype: string;
  keyCount: number;
  coinCount: number;
  gemCount: number;
  isBoss: boolean;
  bossName: string | null;
}

export const ALL_LEVEL_META: LevelMeta[] = Array.from({ length: TOTAL_LEVELS }, (_, idx) => {
  const lvl = getLevel(idx + 1);
  return {
    number: lvl.number,
    worldId: lvl.worldId,
    worldIndex: lvl.worldIndex,
    stageInWorld: lvl.stageInWorld,
    title: lvl.title,
    archetype: lvl.archetype,
    keyCount: lvl.keys.length,
    coinCount: lvl.coins.length,
    gemCount: lvl.gems?.length ?? 0,
    isBoss: Boolean(lvl.boss),
    bossName: lvl.boss?.name ?? null,
  };
});

export { TILE };
