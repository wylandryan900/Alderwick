import { BUILDINGS } from '../data/buildings';
import { GAME_EVENTS } from '../data/events';
import {
  AdjacencySummary,
  BuildingType,
  GameEvent,
  GameState,
  PlacedBuilding,
  ResourceBundle,
  Season,
  TileData,
  VillageRates,
} from '../types/game';
import { GRID_COLS, GRID_ROWS } from './mapGenerator';

export const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 10;

export function getNeighbors(grid: TileData[][], x: number, y: number): TileData[] {
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const result: TileData[] = [];
  for (const [dx, dy] of dirs) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx >= 0 && nx < GRID_COLS && ny >= 0 && ny < GRID_ROWS) {
      result.push(grid[ny][nx]);
    }
  }
  return result;
}

export function getAdjacencySummary(
  grid: TileData[][],
  x: number,
  y: number,
  type: BuildingType
): AdjacencySummary {
  const tile = grid[y]?.[x];
  const neighbors = getNeighbors(grid, x, y);
  let multiplier = 1;
  let flatGoldBonus = 0;
  let flatFoodBonus = 0;
  let moraleBonus = 0;
  const reasons: string[] = [];

  const adjacentRoads = neighbors.filter((n) => n.building?.type === 'road').length;
  const adjacentForest = neighbors.filter((n) => n.terrain === 'forest' && !n.building).length;
  const adjacentStone = neighbors.filter((n) => n.terrain === 'stone' && !n.building).length;
  const adjacentCottages = neighbors.filter((n) => n.building?.type === 'cottage').length;
  const adjacentWindmills = neighbors.filter((n) => n.building?.type === 'windmill').length;
  const adjacentChapels = neighbors.filter((n) => n.building?.type === 'chapel').length;

  if (type === 'farm') {
    if (tile?.terrain === 'fertile') {
      multiplier += 0.5;
      reasons.push('+50% Fertile riverbank');
    }
    if (adjacentWindmills > 0) {
      multiplier += 0.5;
      reasons.push('+50% Beside Windmill');
    }
    if (adjacentRoads > 0) {
      multiplier += 0.15;
      reasons.push('+15% Road access');
    }
  }

  if (type === 'woodcutter') {
    if (adjacentForest > 0) {
      const bonus = Math.min(1.2, adjacentForest * 0.4);
      multiplier += bonus;
      reasons.push(`+${Math.round(bonus * 100)}% Forest edge`);
    }
    if (adjacentRoads > 0) {
      multiplier += 0.15;
      reasons.push('+15% Road access');
    }
  }

  if (type === 'quarry') {
    if (tile?.terrain === 'stone') {
      multiplier += 0.5;
      reasons.push('+50% Granite vein');
    }
    if (adjacentStone > 0) {
      const bonus = Math.min(1.05, adjacentStone * 0.35);
      multiplier += bonus;
      reasons.push(`+${Math.round(bonus * 100)}% Adjacent crags`);
    }
    if (adjacentRoads > 0) {
      multiplier += 0.15;
      reasons.push('+15% Road access');
    }
  }

  if (type === 'windmill') {
    const adjFarms = neighbors.filter((n) => n.building?.type === 'farm').length;
    if (adjFarms > 0) {
      flatFoodBonus += adjFarms * 2;
      reasons.push(`+${adjFarms * 2} Flour from ${adjFarms} farm${adjFarms > 1 ? 's' : ''}`);
    }
    if (adjacentRoads > 0) {
      multiplier += 0.15;
      reasons.push('+15% Road access');
    }
  }

  if (type === 'market') {
    if (adjacentCottages > 0) {
      flatGoldBonus += adjacentCottages * 4;
      reasons.push(`+${adjacentCottages * 4} Gold from cottages`);
    }
    if (adjacentRoads > 0) {
      multiplier += 0.25;
      reasons.push('+25% Trade road');
    }
  }

  if (type === 'tavern') {
    if (adjacentCottages > 0) {
      moraleBonus += adjacentCottages * 3;
      reasons.push(`+${adjacentCottages * 3} Morale near cottages`);
    }
  }

  if (type === 'cottage') {
    if (adjacentChapels > 0) {
      moraleBonus += 3;
      reasons.push('+3 Morale near Chapel');
    }
    if (adjacentRoads > 0) {
      flatGoldBonus += 1;
      reasons.push('+1 Gold on Road');
    }
  }

  return { multiplier, flatGoldBonus, flatFoodBonus, moraleBonus, reasons };
}

export function canAfford(resources: ResourceBundle, cost: Partial<ResourceBundle>): boolean {
  return (
    resources.gold >= (cost.gold ?? 0) &&
    resources.wood >= (cost.wood ?? 0) &&
    resources.stone >= (cost.stone ?? 0) &&
    resources.food >= (cost.food ?? 0)
  );
}

export function getUpgradeCost(building: PlacedBuilding): ResourceBundle {
  const def = BUILDINGS[building.type];
  const mult = building.level === 1 ? 1.25 : 1.8;
  if (building.type === 'keep') {
    const keepGold = building.level === 1 ? 95 : 170;
    const keepWood = building.level === 1 ? 45 : 80;
    const keepStone = building.level === 1 ? 50 : 95;
    return { gold: keepGold, wood: keepWood, stone: keepStone, food: 0 };
  }
  return {
    gold: Math.round(def.cost.gold * mult),
    wood: Math.round(def.cost.wood * mult),
    stone: Math.round((def.cost.stone + 8) * mult),
    food: 0,
  };
}

export function getSeasonModifiers(season: Season): { farmMult: number; woodUpkeepPerCottage: number } {
  switch (season) {
    case 'Spring':
      return { farmMult: 1.0, woodUpkeepPerCottage: 0 };
    case 'Summer':
      return { farmMult: 1.15, woodUpkeepPerCottage: 0 };
    case 'Autumn':
      return { farmMult: 1.35, woodUpkeepPerCottage: 0 };
    case 'Winter':
      return { farmMult: 0.45, woodUpkeepPerCottage: 1 };
  }
}

export function getVillageRank(pop: number, morale: number, hasChapel: boolean, defense: number): string {
  if (pop >= 40 && morale >= 70 && hasChapel && defense >= 25) return 'Grand Barony';
  if (pop >= 28 && morale >= 60) return 'Chartered Town';
  if (pop >= 16) return 'Market Village';
  if (pop >= 9) return 'Growing Hamlet';
  return 'Frontier Camp';
}

export function computeVillageRates(state: GameState): VillageRates {
  let gold = 0;
  let wood = 0;
  let stone = 0;
  let food = 0;
  let housingCap = 0;
  let assignedWorkers = 0;
  let moraleTarget = 55; // base frontier morale
  let defense = state.temporaryDefense;
  let hasChapel = false;
  let cottageCount = 0;

  const { farmMult, woodUpkeepPerCottage } = getSeasonModifiers(state.season);
  const moraleFactor = state.morale >= 75 ? 1.1 : state.morale < 35 ? 0.8 : 1.0;

  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const b = state.grid[y][x].building;
      if (!b) continue;

      const def = BUILDINGS[b.type];
      const levelMult = 1 + (b.level - 1) * 0.5;
      const adj = getAdjacencySummary(state.grid, x, y, b.type);

      if (b.type === 'chapel') hasChapel = true;
      if (b.type === 'cottage') cottageCount += 1;

      housingCap += def.housing + (def.housing > 0 ? (b.level - 1) * 2 : 0);

      if (b.paused) continue;

      assignedWorkers += b.workers;
      const workerRatio = def.maxWorkers > 0 ? b.workers / def.maxWorkers : 1;

      if (def.maxWorkers === 0 || b.workers > 0) {
        const effectiveMult = levelMult * adj.multiplier * workerRatio * moraleFactor;
        const seasonFarm = b.type === 'farm' ? farmMult : 1;

        gold += Math.round((def.baseProduction.gold * effectiveMult + adj.flatGoldBonus * workerRatio));
        wood += Math.round(def.baseProduction.wood * effectiveMult);
        stone += Math.round(def.baseProduction.stone * effectiveMult);
        food += Math.round((def.baseProduction.food * effectiveMult * seasonFarm) + adj.flatFoodBonus * workerRatio);

        gold -= Math.round((def.upkeep.gold ?? 0) * workerRatio);
        food -= Math.round((def.upkeep.food ?? 0) * workerRatio);

        moraleBonusApply();
      }

      function moraleBonusApply() {
        moraleTarget += (def.moraleBonus + (b!.level - 1) * 2) * workerRatio + adj.moraleBonus;
        defense += Math.round((def.defenseBonus + (b!.level - 1) * 4) * (def.maxWorkers > 0 ? Math.max(0.4, workerRatio) : 1));
      }
    }
  }

  // Villager food consumption: ~0.6 food per villager per day
  const foodDemand = Math.ceil(state.population * 0.65);
  food -= foodDemand;

  // Winter heating wood cost
  if (woodUpkeepPerCottage > 0) {
    wood -= cottageCount * woodUpkeepPerCottage;
  }

  // Crowding or starvation penalties to morale target
  if (state.population > housingCap) {
    moraleTarget -= (state.population - housingCap) * 5;
  }
  if (state.resources.food <= 0 && food < 0) {
    moraleTarget -= 25;
  }

  moraleTarget = Math.max(5, Math.min(100, Math.round(moraleTarget)));
  const availableWorkers = Math.max(0, state.population - assignedWorkers);
  const rank = getVillageRank(state.population, state.morale, hasChapel, defense);

  return {
    gold,
    wood,
    stone,
    food,
    housingCap,
    assignedWorkers,
    availableWorkers,
    moraleTarget,
    defense,
    rank,
  };
}

export function canPlaceBuilding(
  state: GameState,
  x: number,
  y: number,
  type: BuildingType
): { valid: boolean; reason?: string } {
  const def = BUILDINGS[type];
  if (!def.buildable) return { valid: false, reason: 'Cannot build directly' };

  const tile = state.grid[y]?.[x];
  if (!tile) return { valid: false, reason: 'Out of valley bounds' };
  if (tile.building) return { valid: false, reason: 'Tile already occupied' };
  if (!def.allowedTerrains.includes(tile.terrain)) {
    return {
      valid: false,
      reason: `Requires ${def.allowedTerrains.join(' or ')} terrain`,
    };
  }
  if (!canAfford(state.resources, def.cost)) {
    return { valid: false, reason: 'Insufficient resources' };
  }
  return { valid: true };
}

export function placeBuilding(state: GameState, x: number, y: number, type: BuildingType): GameState {
  const check = canPlaceBuilding(state, x, y, type);
  if (!check.valid) return state;

  const def = BUILDINGS[type];
  const rates = computeVillageRates(state);
  const autoWorkers = def.maxWorkers > 0 ? Math.min(def.maxWorkers, rates.availableWorkers) : 0;

  const newGrid = state.grid.map((row, ry) =>
    row.map((tile, rx) => {
      if (rx !== x || ry !== y) return tile;
      return {
        ...tile,
        building: {
          id: `${type}-${x}-${y}-${Date.now()}`,
          type,
          x,
          y,
          level: 1,
          workers: autoWorkers,
          paused: false,
          builtDay: state.day,
        },
      };
    })
  );

  return {
    ...state,
    resources: {
      gold: state.resources.gold - def.cost.gold,
      wood: state.resources.wood - def.cost.wood,
      stone: state.resources.stone - def.cost.stone,
      food: state.resources.food - def.cost.food,
    },
    grid: newGrid,
  };
}

export function upgradeBuildingAt(state: GameState, x: number, y: number): GameState {
  const tile = state.grid[y]?.[x];
  const building = tile?.building;
  if (!building) return state;
  const def = BUILDINGS[building.type];
  if (building.level >= def.maxLevel) return state;

  const cost = getUpgradeCost(building);
  if (!canAfford(state.resources, cost)) return state;

  const newGrid = state.grid.map((row, ry) =>
    row.map((t, rx) => {
      if (rx !== x || ry !== y || !t.building) return t;
      return {
        ...t,
        building: {
          ...t.building,
          level: t.building.level + 1,
        },
      };
    })
  );

  return {
    ...state,
    resources: {
      gold: state.resources.gold - cost.gold,
      wood: state.resources.wood - cost.wood,
      stone: state.resources.stone - cost.stone,
      food: state.resources.food - cost.food,
    },
    grid: newGrid,
    chronicle: [
      {
        id: `upg-${state.day}-${x}-${y}`,
        day: state.day,
        season: state.season,
        year: state.year,
        title: `${def.name} Expanded`,
        summary: `Upgraded to Level ${building.level + 1}, boosting valley capacity.`,
        tone: 'positive' as const,
      },
      ...state.chronicle,
    ].slice(0, 24),
  };
}

export function demolishBuildingAt(state: GameState, x: number, y: number): GameState {
  const tile = state.grid[y]?.[x];
  const building = tile?.building;
  if (!building || building.type === 'keep') return state;

  const def = BUILDINGS[building.type];
  const refundWood = Math.floor(def.cost.wood * 0.5);
  const refundStone = Math.floor(def.cost.stone * 0.5);

  const newGrid = state.grid.map((row, ry) =>
    row.map((t, rx) => (rx === x && ry === y ? { ...t, building: null } : t))
  );

  return {
    ...state,
    resources: {
      ...state.resources,
      wood: state.resources.wood + refundWood,
      stone: state.resources.stone + refundStone,
    },
    grid: newGrid,
  };
}

export function adjustWorkersAt(state: GameState, x: number, y: number, delta: number): GameState {
  const tile = state.grid[y]?.[x];
  const building = tile?.building;
  if (!building) return state;

  const def = BUILDINGS[building.type];
  const rates = computeVillageRates(state);

  if (delta > 0 && rates.availableWorkers <= 0) return state;
  const nextWorkers = Math.max(0, Math.min(def.maxWorkers, building.workers + delta));
  if (nextWorkers === building.workers) return state;

  const newGrid = state.grid.map((row, ry) =>
    row.map((t, rx) =>
      rx === x && ry === y && t.building
        ? { ...t, building: { ...t.building, workers: nextWorkers } }
        : t
    )
  );

  return { ...state, grid: newGrid };
}

export function toggleBuildingPauseAt(state: GameState, x: number, y: number): GameState {
  const tile = state.grid[y]?.[x];
  if (!tile?.building || tile.building.type === 'keep') return state;

  const newGrid = state.grid.map((row, ry) =>
    row.map((t, rx) =>
      rx === x && ry === y && t.building
        ? { ...t, building: { ...t.building, paused: !t.building.paused } }
        : t
    )
  );

  return { ...state, grid: newGrid };
}

export function autoAssignIdleWorkers(state: GameState): GameState {
  const rates = computeVillageRates(state);
  let idle = rates.availableWorkers;
  if (idle <= 0) return state;

  const newGrid = state.grid.map((row) =>
    row.map((tile) => {
      if (!tile.building || tile.building.paused || idle <= 0) return tile;
      const def = BUILDINGS[tile.building.type];
      if (tile.building.workers < def.maxWorkers) {
        const needed = def.maxWorkers - tile.building.workers;
        const add = Math.min(needed, idle);
        idle -= add;
        return {
          ...tile,
          building: { ...tile.building, workers: tile.building.workers + add },
        };
      }
      return tile;
    })
  );

  return { ...state, grid: newGrid };
}

function rebalanceWorkersIfNeeded(grid: TileData[][], population: number): TileData[][] {
  let assigned = 0;
  for (const row of grid) {
    for (const tile of row) {
      if (tile.building && !tile.building.paused) {
        assigned += tile.building.workers;
      }
    }
  }
  if (assigned <= population) return grid;

  let excess = assigned - population;
  return grid.map((row) =>
    row.map((tile) => {
      if (excess <= 0 || !tile.building || tile.building.workers <= 0) return tile;
      const drop = Math.min(excess, tile.building.workers);
      excess -= drop;
      return {
        ...tile,
        building: { ...tile.building, workers: tile.building.workers - drop },
      };
    })
  );
}

export function advanceSimulationDay(state: GameState): {
  nextState: GameState;
  raidTriggered: boolean;
  starving: boolean;
} {
  const rates = computeVillageRates(state);
  const nextDay = state.day + 1;
  const seasonIdx = Math.floor(((nextDay - 1) % (DAYS_PER_SEASON * 4)) / DAYS_PER_SEASON);
  const nextSeason = SEASONS[seasonIdx];
  const nextYear = Math.floor((nextDay - 1) / (DAYS_PER_SEASON * 4)) + 1;

  let nextGold = Math.max(0, state.resources.gold + rates.gold);
  let nextWood = Math.max(0, state.resources.wood + rates.wood);
  let nextStone = Math.max(0, state.resources.stone + rates.stone);
  let nextFood = state.resources.food + rates.food;

  let starving = false;
  if (nextFood < 0) {
    starving = true;
    nextFood = 0;
  }

  // Smooth morale drift toward moraleTarget
  let nextMorale = state.morale;
  if (nextMorale < rates.moraleTarget) {
    nextMorale = Math.min(rates.moraleTarget, nextMorale + 2);
  } else if (nextMorale > rates.moraleTarget) {
    nextMorale = Math.max(rates.moraleTarget, nextMorale - (starving ? 6 : 2));
  }
  if (starving) {
    nextMorale = Math.max(0, nextMorale - 5);
  }

  // Population growth or departure
  let nextPop = state.population;
  const chronicle = [...state.chronicle];

  if (!starving && nextPop < rates.housingCap && nextMorale >= 58 && nextDay % 2 === 0) {
    nextPop += 1;
    chronicle.unshift({
      id: `pop-${nextDay}`,
      day: nextDay,
      season: nextSeason,
      year: nextYear,
      title: 'New Settler Arrived',
      summary: 'A new villager settled into an open cottage, eager for work.',
      tone: 'positive',
    });
  } else if ((starving || nextMorale < 25) && nextPop > 1 && nextDay % 2 === 0) {
    nextPop -= 1;
    chronicle.unshift({
      id: `dep-${nextDay}`,
      day: nextDay,
      season: nextSeason,
      year: nextYear,
      title: 'Settler Departed',
      summary: starving
        ? 'Empty granaries drove a hungry villager away from Alderwick.'
        : 'Low morale caused a family to pack up and leave the valley.',
      tone: 'warning',
    });
  }

  // Season change note
  if (nextSeason !== state.season) {
    chronicle.unshift({
      id: `season-${nextDay}`,
      day: nextDay,
      season: nextSeason,
      year: nextYear,
      title: `${nextSeason} Arrives`,
      summary:
        nextSeason === 'Winter'
          ? 'Frost settles on the roofs. Farms yield less and cottages burn extra wood.'
          : nextSeason === 'Autumn'
          ? 'Golden harvest winds boost wheat farm yields across the valley.'
          : `The ${nextSeason.toLowerCase()} sun warms the riverlands.`,
      tone: nextSeason === 'Winter' ? ('warning' as const) : ('neutral' as const),
    });
  }

  // Periodic bandit raid check every 12 days after Day 12
  let raidTriggered = false;
  if (nextDay >= 12 && nextDay % 12 === 0) {
    const raidStrength = 10 + Math.floor(nextDay * 0.45);
    if (rates.defense >= raidStrength) {
      chronicle.unshift({
        id: `raid-def-${nextDay}`,
        day: nextDay,
        season: nextSeason,
        year: nextYear,
        title: 'Brigands Repelled',
        summary: `Watchmen held the perimeter (${rates.defense} Defense vs ${raidStrength} Threat) without loss.`,
        tone: 'positive',
      });
    } else {
      raidTriggered = true;
      const stolenGold = Math.min(nextGold, 18 + Math.floor(nextDay * 0.5));
      const stolenFood = Math.min(nextFood, 14);
      nextGold -= stolenGold;
      nextFood -= stolenFood;
      nextMorale = Math.max(0, nextMorale - 8);
      chronicle.unshift({
        id: `raid-hit-${nextDay}`,
        day: nextDay,
        season: nextSeason,
        year: nextYear,
        title: 'Outskirts Raided',
        summary: `Brigands breached weak defenses (${rates.defense}/${raidStrength}), taking ${stolenGold} Gold and ${stolenFood} Food.`,
        tone: 'warning',
      });
    }
  }

  let nextGrid = rebalanceWorkersIfNeeded(state.grid, nextPop);
  const nextTempDefense = Math.max(0, state.temporaryDefense - 2);

  // Check Chapel presence for Grand Barony victory
  let hasChapel = false;
  for (const row of nextGrid) {
    for (const t of row) {
      if (t.building?.type === 'chapel') hasChapel = true;
    }
  }

  const reachedGrandBarony =
    !state.victoryAchieved &&
    !state.endlessMode &&
    nextPop >= 40 &&
    nextMorale >= 70 &&
    hasChapel &&
    rates.defense >= 25;

  // Game Over check
  let nextPhase = state.phase;
  let gameOverReason: string | null = null;
  if (nextMorale <= 0 || nextPop <= 0) {
    nextPhase = 'GAME_OVER';
    gameOverReason =
      nextPop <= 0
        ? 'The last settlers abandoned Alderwick after prolonged hardship.'
        : 'Village morale collapsed completely, and the charter was dissolved.';
  } else if (reachedGrandBarony) {
    nextPhase = 'VICTORY';
  }

  // Trigger periodic chronicle event every 7 days
  let activeEvent: GameEvent | null = state.activeEvent;
  let seenEventIds = state.seenEventIds;

  if (nextPhase === 'PLAYING' && nextDay >= 4 && nextDay % 7 === 0) {
    const eligible = GAME_EVENTS.filter(
      (ev) => (ev.minDay ?? 1) <= nextDay && !seenEventIds.includes(ev.id)
    );
    const pool = eligible.length > 0 ? eligible : GAME_EVENTS.filter((ev) => (ev.minDay ?? 1) <= nextDay);
    if (pool.length > 0) {
      const picked = pool[(nextDay + state.seed) % pool.length];
      activeEvent = picked;
      seenEventIds = eligible.length > 0 ? [...seenEventIds, picked.id] : [picked.id];
      nextPhase = 'EVENT_MODAL';
    }
  }

  const nextState: GameState = {
    ...state,
    phase: nextPhase,
    day: nextDay,
    year: nextYear,
    season: nextSeason,
    resources: {
      gold: nextGold,
      wood: nextWood,
      stone: nextStone,
      food: nextFood,
    },
    population: nextPop,
    morale: nextMorale,
    temporaryDefense: nextTempDefense,
    victoryAchieved: state.victoryAchieved || reachedGrandBarony,
    gameOverReason,
    grid: nextGrid,
    chronicle: chronicle.slice(0, 24),
    activeEvent,
    seenEventIds,
    lastDailyNet: {
      gold: rates.gold,
      wood: rates.wood,
      stone: rates.stone,
      food: rates.food,
    },
  };

  // Auto-assign new settlers to open workshops smoothly
  return {
    nextState: nextPop > state.population ? autoAssignIdleWorkers(nextState) : nextState,
    raidTriggered,
    starving,
  };
}
