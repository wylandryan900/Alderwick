import React, { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  CheckCircle2,
  Circle,
  Minus,
  Pause,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { BUILDINGS } from '../data/buildings';
import {
  canAfford,
  getAdjacencySummary,
  getUpgradeCost,
} from '../engine/simulation';
import { GameState, TerrainType, VillageRates } from '../types/game';

interface InspectorPanelProps {
  gameState: GameState;
  rates: VillageRates;
  selectedCoords: { x: number; y: number } | null;
  onClearSelection: () => void;
  onUpgrade: (x: number, y: number) => void;
  onDemolish: (x: number, y: number) => void;
  onAdjustWorkers: (x: number, y: number, delta: number) => void;
  onToggleBuildingPause: (x: number, y: number) => void;
}

const TERRAIN_INFO: Record<TerrainType, { label: string; note: string }> = {
  meadow: {
    label: 'Valley Meadow',
    note: 'Firm turf suited for cottages, workshops, and civic halls.',
  },
  fertile: {
    label: 'Fertile Riverbank',
    note: 'Rich alluvial loam. Grants +50% output to Wheat Farms.',
  },
  forest: {
    label: 'Ancient Oakwood',
    note: 'Dense timber stand. Woodcutters gain +40% per adjacent forest.',
  },
  stone: {
    label: 'Granite Highland',
    note: 'Exposed bedrock. Grants +50% yield to Stone Quarries.',
  },
  water: {
    label: 'Alder River',
    note: 'Swift valley stream. Nourishes adjacent riverbanks.',
  },
};

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  gameState,
  rates,
  selectedCoords,
  onClearSelection,
  onUpgrade,
  onDemolish,
  onAdjustWorkers,
  onToggleBuildingPause,
}) => {
  const [activeTab, setActiveTab] = useState<'inspect' | 'chronicle'>('inspect');

  useEffect(() => {
    if (selectedCoords) {
      setActiveTab('inspect');
    }
  }, [selectedCoords]);

  const tile = selectedCoords ? gameState.grid[selectedCoords.y]?.[selectedCoords.x] : null;
  const building = tile?.building ?? null;

  let hasChapel = false;
  let buildingCount = 0;
  for (const row of gameState.grid) {
    for (const t of row) {
      if (t.building) {
        buildingCount++;
        if (t.building.type === 'chapel') hasChapel = true;
      }
    }
  }

  const showInspectorTab = tile !== null && activeTab === 'inspect';

  return (
    <aside className="w-80 shrink-0 bg-stone-900 border-l border-stone-800 flex flex-col overflow-hidden">
      {/* Panel Mode Tabs */}
      <div className="p-3 border-b border-stone-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-stone-950 border border-stone-800 rounded-md p-0.5 flex-1">
          <button
            type="button"
            onClick={() => setActiveTab('inspect')}
            className={`flex-1 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'inspect'
                ? 'bg-stone-800 text-amber-400'
                : 'text-stone-400 hover:text-stone-100'
            }`}
          >
            {tile ? 'Selection' : 'Charter'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chronicle')}
            className={`flex-1 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'chronicle'
                ? 'bg-stone-800 text-amber-400'
                : 'text-stone-400 hover:text-stone-100'
            }`}
          >
            Chronicle
          </button>
        </div>

        {tile && (
          <button
            type="button"
            onClick={onClearSelection}
            aria-label="Clear selection"
            className="p-1.5 text-stone-400 hover:text-stone-100 hover:bg-stone-800 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto scroll-quiet p-4 space-y-5">
        {showInspectorTab && tile ? (
          building ? (
            (() => {
              const def = BUILDINGS[building.type];
              const adj = getAdjacencySummary(gameState.grid, tile.x, tile.y, building.type);
              const upgradeCost = getUpgradeCost(building);
              const canUpgrade =
                building.level < def.maxLevel && canAfford(gameState.resources, upgradeCost);

              return (
                <div className="space-y-5">
                  <div>
                    <div className="text-xs text-stone-400 flex items-center gap-1.5">
                      <span>{def.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Level {building.level}/{def.maxLevel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{TERRAIN_INFO[tile.terrain].label}</span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-stone-100 mt-1">
                      {def.name}
                    </h2>
                    <p className="text-xs text-stone-300 leading-relaxed mt-1.5">
                      {def.description}
                    </p>
                  </div>

                  {/* Worker Allocation */}
                  {def.maxWorkers > 0 && (
                    <div className="pt-4 border-t border-stone-800 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-stone-200">Assigned Workers</span>
                        <span className="font-mono tabular-nums text-stone-300">
                          {building.workers} / {def.maxWorkers}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-stone-400 tabular-nums">
                          {rates.availableWorkers} idle villagers
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={building.workers <= 0}
                            onClick={() => onAdjustWorkers(tile.x, tile.y, -1)}
                            aria-label="Remove worker"
                            className="p-2 rounded border border-stone-700 text-stone-200 hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={
                              building.workers >= def.maxWorkers || rates.availableWorkers <= 0
                            }
                            onClick={() => onAdjustWorkers(tile.x, tile.y, 1)}
                            aria-label="Assign worker"
                            className="p-2 rounded border border-stone-700 text-stone-200 hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Active Output & Adjacency Bonuses */}
                  <div className="pt-4 border-t border-stone-800 space-y-2">
                    <div className="text-xs font-semibold text-stone-200">
                      Production & Effects
                    </div>
                    <div className="grid grid-cols-2 gap-y-1.5 text-xs text-stone-300">
                      {def.housing > 0 && (
                        <div>
                          Housing:{' '}
                          <span className="font-mono tabular-nums text-stone-100">
                            +{def.housing + (building.level - 1) * 2}
                          </span>
                        </div>
                      )}
                      {def.defenseBonus > 0 && (
                        <div>
                          Defense:{' '}
                          <span className="font-mono tabular-nums text-stone-100">
                            +{def.defenseBonus + (building.level - 1) * 4}
                          </span>
                        </div>
                      )}
                      {def.moraleBonus > 0 && (
                        <div>
                          Morale:{' '}
                          <span className="font-mono tabular-nums text-stone-100">
                            +{def.moraleBonus + (building.level - 1) * 2}%
                          </span>
                        </div>
                      )}
                      {def.baseProduction.food > 0 && (
                        <div>
                          Base Food:{' '}
                          <span className="font-mono tabular-nums text-yellow-400">
                            +{def.baseProduction.food}/day
                          </span>
                        </div>
                      )}
                      {def.baseProduction.wood > 0 && (
                        <div>
                          Base Wood:{' '}
                          <span className="font-mono tabular-nums text-emerald-400">
                            +{def.baseProduction.wood}/day
                          </span>
                        </div>
                      )}
                      {def.baseProduction.stone > 0 && (
                        <div>
                          Base Stone:{' '}
                          <span className="font-mono tabular-nums text-stone-200">
                            +{def.baseProduction.stone}/day
                          </span>
                        </div>
                      )}
                      {def.baseProduction.gold > 0 && (
                        <div>
                          Base Gold:{' '}
                          <span className="font-mono tabular-nums text-amber-400">
                            +{def.baseProduction.gold}/day
                          </span>
                        </div>
                      )}
                    </div>

                    {adj.reasons.length > 0 && (
                      <div className="pt-2 space-y-1">
                        <div className="text-[11px] font-medium text-emerald-400">
                          Active Adjacency Bonuses
                        </div>
                        {adj.reasons.map((r) => (
                          <div key={r} className="text-xs text-stone-300">
                            {r}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Building Actions */}
                  <div className="pt-4 border-t border-stone-800 space-y-2.5">
                    {building.level < def.maxLevel && (
                      <button
                        type="button"
                        disabled={!canUpgrade}
                        onClick={() => onUpgrade(tile.x, tile.y)}
                        className="w-full px-4 py-2 rounded-md bg-amber-600 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-semibold text-xs transition-colors flex items-center justify-between gap-2"
                      >
                        <span className="flex items-center gap-1.5 whitespace-nowrap">
                          <ArrowUpCircle className="w-4 h-4" />
                          <span>Upgrade to Lv {building.level + 1}</span>
                        </span>
                        <span className="font-mono tabular-nums text-[11px] whitespace-nowrap">
                          {upgradeCost.gold}g · {upgradeCost.wood}w · {upgradeCost.stone}s
                        </span>
                      </button>
                    )}

                    {building.type !== 'keep' && (
                      <div className="flex items-center gap-2">
                        {building.type !== 'road' && (
                          <button
                            type="button"
                            onClick={() => onToggleBuildingPause(tile.x, tile.y)}
                            className="flex-1 px-3 py-2 rounded-md border border-stone-700 text-xs font-medium text-stone-200 hover:bg-stone-800 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                          >
                            {building.paused ? (
                              <>
                                <Play className="w-3.5 h-3.5" />
                                <span>Resume</span>
                              </>
                            ) : (
                              <>
                                <Pause className="w-3.5 h-3.5" />
                                <span>Halt Work</span>
                              </>
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onDemolish(tile.x, tile.y)}
                          className="flex-1 px-3 py-2 rounded-md border border-rose-900/70 text-xs font-medium text-rose-300 hover:bg-rose-950/60 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Demolish</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="space-y-4">
              <div>
                <div className="text-xs text-stone-400 font-mono tabular-nums">
                  Parcel ({tile.x + 1}, {tile.y + 1})
                </div>
                <h2 className="font-display text-lg font-bold text-stone-100 mt-1">
                  {TERRAIN_INFO[tile.terrain].label}
                </h2>
                <p className="text-xs text-stone-300 leading-relaxed mt-1.5">
                  {TERRAIN_INFO[tile.terrain].note}
                </p>
              </div>
              <div className="pt-4 border-t border-stone-800 text-xs text-stone-400 leading-relaxed">
                Select any structure from the build dock below to place it on open land.
              </div>
            </div>
          )
        ) : activeTab === 'inspect' ? (
          /* Default Charter & Victory Progress Overview */
          <div className="space-y-5">
            <div>
              <div className="text-xs text-stone-400">Royal Charter Progress</div>
              <h2 className="font-display text-lg font-bold text-stone-100 mt-1">
                Grand Barony Goals
              </h2>
              <p className="text-xs text-stone-300 leading-relaxed mt-1.5">
                Grow Alderwick from a frontier camp into a chartered barony resilient against winter
                and brigands.
              </p>
            </div>

            <div className="pt-4 border-t border-stone-800 space-y-3">
              {[
                {
                  label: 'Population 40+',
                  current: `${gameState.population}/40`,
                  done: gameState.population >= 40,
                },
                {
                  label: 'Morale 70%+',
                  current: `${gameState.morale}%`,
                  done: gameState.morale >= 70,
                },
                {
                  label: 'Defense 25+',
                  current: `${rates.defense}/25`,
                  done: rates.defense >= 25,
                },
                {
                  label: 'Stone Chapel Built',
                  current: hasChapel ? 'Built' : 'Needed',
                  done: hasChapel,
                },
              ].map((goal) => (
                <div key={goal.label} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-stone-200">
                    {goal.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-stone-600 shrink-0" />
                    )}
                    <span>{goal.label}</span>
                  </div>
                  <span
                    className={`font-mono tabular-nums ${
                      goal.done ? 'text-emerald-400' : 'text-stone-400'
                    }`}
                  >
                    {goal.current}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-stone-800 space-y-2 text-xs">
              <div className="font-semibold text-stone-200">Valley Snapshot</div>
              <div className="flex justify-between text-stone-400">
                <span>Structures Built</span>
                <span className="font-mono tabular-nums text-stone-200">{buildingCount}</span>
              </div>
              <div className="flex justify-between text-stone-400">
                <span>Assigned Workers</span>
                <span className="font-mono tabular-nums text-stone-200">
                  {rates.assignedWorkers} / {gameState.population}
                </span>
              </div>
              <div className="flex justify-between text-stone-400">
                <span>Next Brigand Check</span>
                <span className="font-mono tabular-nums text-stone-200">
                  Day {Math.max(12, Math.ceil((gameState.day + 0.1) / 12) * 12)}
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* Chronicle History Tab */
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-stone-100">Valley Chronicle</h2>
            <div className="divide-y divide-stone-800/80">
              {gameState.chronicle.map((entry) => (
                <div key={entry.id} className="py-3 first:pt-0 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-stone-400 font-mono tabular-nums">
                    <span>Day {entry.day}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {entry.season}, Yr {entry.year}
                    </span>
                  </div>
                  <div
                    className={`text-xs font-semibold ${
                      entry.tone === 'positive'
                        ? 'text-emerald-400'
                        : entry.tone === 'warning'
                        ? 'text-amber-400'
                        : 'text-stone-100'
                    }`}
                  >
                    {entry.title}
                  </div>
                  <p className="text-xs text-stone-300 leading-relaxed">{entry.summary}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
