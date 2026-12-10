export type GamePhase =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'EVENT_MODAL'
  | 'VICTORY'
  | 'GAME_OVER';

export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export type TerrainType = 'meadow' | 'fertile' | 'forest' | 'stone' | 'water';

export type BuildingType =
  | 'keep'
  | 'road'
  | 'cottage'
  | 'farm'
  | 'woodcutter'
  | 'quarry'
  | 'windmill'
  | 'market'
  | 'tavern'
  | 'chapel'
  | 'watchtower';

export type BuildingCategory = 'Infrastructure' | 'Production' | 'Civic';

export interface ResourceBundle {
  gold: number;
  wood: number;
  stone: number;
  food: number;
}

export interface BuildingDefinition {
  type: BuildingType;
  name: string;
  category: BuildingCategory;
  description: string;
  cost: ResourceBundle;
  maxWorkers: number;
  maxLevel: number;
  housing: number;
  moraleBonus: number;
  defenseBonus: number;
  baseProduction: ResourceBundle;
  upkeep: Partial<ResourceBundle>;
  allowedTerrains: TerrainType[];
  adjacencyNote: string;
  buildable: boolean;
}

export interface PlacedBuilding {
  id: string;
  type: BuildingType;
  x: number;
  y: number;
  level: number;
  workers: number;
  paused: boolean;
  builtDay: number;
}

export interface TileData {
  x: number;
  y: number;
  terrain: TerrainType;
  elevation: number;
  building: PlacedBuilding | null;
  decorationSeed: number;
}

export interface VillagerAgent {
  id: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  homeX: number;
  homeY: number;
  workX: number;
  workY: number;
  goingToWork: boolean;
  speed: number;
  tunicColor: string;
  progress: number;
}

export interface FloatingPopup {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  createdAt: number;
}

export interface ChronicleEntry {
  id: string;
  day: number;
  season: Season;
  year: number;
  title: string;
  summary: string;
  tone: 'positive' | 'warning' | 'neutral';
}

export interface EventChoice {
  label: string;
  description: string;
  cost?: Partial<ResourceBundle>;
  effects: {
    gold?: number;
    wood?: number;
    stone?: number;
    food?: number;
    morale?: number;
    population?: number;
    defenseBonusDays?: number;
  };
  outcomeText: string;
}

export interface GameEvent {
  id: string;
  title: string;
  speaker: 'envoy' | 'guildmaster';
  speakerName: string;
  description: string;
  minDay?: number;
  choices: EventChoice[];
}

export interface VillageRates {
  gold: number;
  wood: number;
  stone: number;
  food: number;
  housingCap: number;
  assignedWorkers: number;
  availableWorkers: number;
  moraleTarget: number;
  defense: number;
  rank: string;
}

export interface AdjacencySummary {
  multiplier: number;
  flatGoldBonus: number;
  flatFoodBonus: number;
  moraleBonus: number;
  reasons: string[];
}

export interface GameState {
  phase: GamePhase;
  seed: number;
  day: number;
  year: number;
  season: Season;
  speed: 1 | 2 | 3;
  resources: ResourceBundle;
  population: number;
  morale: number;
  temporaryDefense: number;
  victoryAchieved: boolean;
  endlessMode: boolean;
  gameOverReason: string | null;
  grid: TileData[][];
  chronicle: ChronicleEntry[];
  activeEvent: GameEvent | null;
  seenEventIds: string[];
  lastDailyNet: ResourceBundle;
}
