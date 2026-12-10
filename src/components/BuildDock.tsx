import React, { useState } from 'react';
import {
  Axe,
  Beer,
  Church,
  Compass,
  Fan,
  Home,
  Pickaxe,
  Route,
  ShieldAlert,
  Store,
  Wheat,
  X,
} from 'lucide-react';
import { BUILDABLE_ORDER, BUILDINGS } from '../data/buildings';
import { canAfford } from '../engine/simulation';
import { BuildingCategory, BuildingType, ResourceBundle } from '../types/game';

interface BuildDockProps {
  resources: ResourceBundle;
  selectedTool: BuildingType | null;
  onSelectTool: (type: BuildingType | null) => void;
}

const BUILDING_ICONS: Record<BuildingType, React.FC<{ className?: string }>> = {
  keep: Compass,
  road: Route,
  cottage: Home,
  farm: Wheat,
  woodcutter: Axe,
  quarry: Pickaxe,
  windmill: Fan,
  market: Store,
  tavern: Beer,
  chapel: Church,
  watchtower: ShieldAlert,
};

function formatCost(cost: ResourceBundle): string {
  const parts: string[] = [];
  if (cost.gold > 0) parts.push(`${cost.gold}g`);
  if (cost.wood > 0) parts.push(`${cost.wood}w`);
  if (cost.stone > 0) parts.push(`${cost.stone}s`);
  if (cost.food > 0) parts.push(`${cost.food}f`);
  return parts.join(' · ');
}

export const BuildDock: React.FC<BuildDockProps> = ({
  resources,
  selectedTool,
  onSelectTool,
}) => {
  const [category, setCategory] = useState<'All' | BuildingCategory>('All');
  const [hoveredType, setHoveredType] = useState<BuildingType | null>(null);

  const visibleBuildings = BUILDABLE_ORDER.filter((type) =>
    category === 'All' ? true : BUILDINGS[type].category === category
  );

  const previewType = hoveredType ?? selectedTool;
  const previewDef = previewType ? BUILDINGS[previewType] : null;

  return (
    <footer className="relative shrink-0 bg-stone-900 border-t border-stone-800 px-4 py-2.5 flex flex-col gap-2">
      {/* Hover/Active Tooltip Bar */}
      {previewDef && (
        <div className="pointer-events-none absolute -top-14 left-4 right-4 md:left-4 md:right-auto md:max-w-2xl bg-stone-950/95 border border-stone-700/80 rounded-md px-3.5 py-2 shadow-xl flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-amber-400 whitespace-nowrap">
                {previewDef.name}
              </span>
              <span className="text-stone-500" aria-hidden="true">
                ·
              </span>
              <span className="text-stone-300 truncate">{previewDef.description}</span>
            </div>
            <div className="text-[11px] text-stone-400 mt-0.5 truncate">
              Bonus: {previewDef.adjacencyNote}
            </div>
          </div>
          {previewDef.maxWorkers > 0 && (
            <span className="text-[11px] font-mono text-stone-300 whitespace-nowrap shrink-0">
              {previewDef.maxWorkers} workers
            </span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 bg-stone-950 border border-stone-800 rounded-md p-0.5 shrink-0">
          {(['All', 'Production', 'Civic', 'Infrastructure'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-stone-800 text-amber-400'
                  : 'text-stone-400 hover:text-stone-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Building Picker Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto scroll-quiet flex-1 py-0.5">
          {visibleBuildings.map((type) => {
            const def = BUILDINGS[type];
            const Icon = BUILDING_ICONS[type];
            const affordable = canAfford(resources, def.cost);
            const active = selectedTool === type;

            return (
              <button
                key={type}
                type="button"
                onClick={() => onSelectTool(active ? null : type)}
                onMouseEnter={() => setHoveredType(type)}
                onMouseLeave={() => setHoveredType(null)}
                className={`px-3 py-1.5 rounded-md border text-left transition-all flex items-center gap-2.5 shrink-0 ${
                  active
                    ? 'bg-amber-600/20 border-amber-500 text-stone-50'
                    : affordable
                    ? 'bg-stone-950/70 border-stone-800 text-stone-200 hover:border-stone-600 hover:bg-stone-800/70'
                    : 'bg-stone-950/40 border-stone-800/60 text-stone-500 opacity-70 hover:opacity-95'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-amber-400' : affordable ? 'text-stone-300' : 'text-stone-500'
                  }`}
                />
                <div className="leading-tight">
                  <div className="text-xs font-semibold whitespace-nowrap">{def.name}</div>
                  <div
                    className={`text-[11px] font-mono tabular-nums whitespace-nowrap ${
                      affordable ? 'text-stone-400' : 'text-rose-400/90'
                    }`}
                  >
                    {formatCost(def.cost)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {selectedTool && (
          <button
            type="button"
            onClick={() => onSelectTool(null)}
            className="px-3 py-1.5 rounded-md border border-stone-700 text-xs font-medium text-stone-300 hover:text-stone-50 hover:bg-stone-800 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        )}
      </div>
    </footer>
  );
};
