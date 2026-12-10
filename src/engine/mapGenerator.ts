import { GameState, TileData, TerrainType } from '../types/game';

export const GRID_COLS = 16;
export const GRID_ROWS = 12;

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function generateValleyGrid(seed: number): TileData[][] {
  const rand = createRng(seed);
  const grid: TileData[][] = [];

  // Initialize base meadow
  for (let y = 0; y < GRID_ROWS; y++) {
    const row: TileData[] = [];
    for (let x = 0; x < GRID_COLS; x++) {
      row.push({
        x,
        y,
        terrain: 'meadow',
        elevation: 0,
        building: null,
        decorationSeed: rand(),
      });
    }
    grid.push(row);
  }

  // Carve a winding river along the southern/western curve
  const riverOffset = Math.floor(rand() * 2);
  const riverPoints: Array<[number, number]> = [];
  for (let x = 0; x < GRID_COLS; x++) {
    const wave = Math.round(Math.sin((x + seed % 5) * 0.48) * 1.1);
    const ry = Math.min(GRID_ROWS - 1, Math.max(7, 9 + wave - (x > 10 ? 1 : 0) + riverOffset * 0));
    riverPoints.push([x, ry]);
  }

  for (const [rx, ry] of riverPoints) {
    grid[ry][rx].terrain = 'water';
    // Adjacent fertile riverbanks
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = rx + dx;
        const ny = ry + dy;
        if (nx >= 0 && nx < GRID_COLS && ny >= 0 && ny < GRID_ROWS) {
          if (grid[ny][nx].terrain === 'meadow' && Math.abs(dx) + Math.abs(dy) <= 1) {
            grid[ny][nx].terrain = 'fertile';
          }
        }
      }
    }
  }

  // Place rocky stone outcrops in the north-east and north-west highlands
  const stoneCenters: Array<[number, number]> = [
    [13, 1],
    [14, 3],
    [1, 1],
  ];
  for (const [cx, cy] of stoneCenters) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 0 && nx < GRID_COLS && ny >= 0 && ny < GRID_ROWS) {
          const dist = Math.abs(dx) + Math.abs(dy);
          if (dist <= 1 || (dist === 2 && rand() > 0.45)) {
            if (grid[ny][nx].terrain === 'meadow') {
              grid[ny][nx].terrain = 'stone';
              grid[ny][nx].elevation = 1;
            }
          }
        }
      }
    }
  }

  // Place dense oak forest groves in west, north-center, and east edges
  const forestCenters: Array<[number, number]> = [
    [1, 4],
    [2, 5],
    [5, 1],
    [8, 1],
    [14, 6],
    [11, 2],
  ];
  for (const [cx, cy] of forestCenters) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 0 && nx < GRID_COLS && ny >= 0 && ny < GRID_ROWS) {
          if (grid[ny][nx].terrain === 'meadow' && (Math.abs(dx) + Math.abs(dy) <= 1 || rand() > 0.4)) {
            grid[ny][nx].terrain = 'forest';
          }
        }
      }
    }
  }

  // Ensure central village clearing around Keep (7, 5) is open meadow/fertile
  const centerX = 7;
  const centerY = 5;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const nx = centerX + dx;
      const ny = centerY + dy;
      if (nx >= 0 && nx < GRID_COLS && ny >= 0 && ny < GRID_ROWS) {
        const t: TerrainType = grid[ny][nx].terrain;
        if (t === 'forest' || t === 'stone' || t === 'water') {
          grid[ny][nx].terrain = 'meadow';
          grid[ny][nx].elevation = 0;
        }
      }
    }
  }

  // Place founding Keep, starter roads, and starter Cottage
  grid[5][7].building = {
    id: 'keep-init',
    type: 'keep',
    x: 7,
    y: 5,
    level: 1,
    workers: 0,
    paused: false,
    builtDay: 1,
  };

  grid[6][7].building = {
    id: 'road-init-1',
    type: 'road',
    x: 7,
    y: 6,
    level: 1,
    workers: 0,
    paused: false,
    builtDay: 1,
  };

  grid[6][6].building = {
    id: 'road-init-2',
    type: 'road',
    x: 6,
    y: 6,
    level: 1,
    workers: 0,
    paused: false,
    builtDay: 1,
  };

  grid[5][6].building = {
    id: 'cottage-init',
    type: 'cottage',
    x: 6,
    y: 5,
    level: 1,
    workers: 0,
    paused: false,
    builtDay: 1,
  };

  return grid;
}

export function createInitialGameState(seed = Math.floor(Math.random() * 90000) + 10000): GameState {
  const grid = generateValleyGrid(seed);
  return {
    phase: 'TITLE_MENU',
    seed,
    day: 1,
    year: 1,
    season: 'Spring',
    speed: 1,
    resources: {
      gold: 165,
      wood: 95,
      stone: 45,
      food: 85,
    },
    population: 5,
    morale: 76,
    temporaryDefense: 0,
    victoryAchieved: false,
    endlessMode: false,
    gameOverReason: null,
    grid,
    chronicle: [
      {
        id: 'chron-1',
        day: 1,
        season: 'Spring',
        year: 1,
        title: 'Founding of Alderwick',
        summary: 'Five settlers raised the stone Keep and lit the first hearth in the river valley.',
        tone: 'positive',
      },
    ],
    activeEvent: null,
    seenEventIds: [],
    lastDailyNet: { gold: 7, wood: 0, stone: 0, food: -3 },
  };
}
