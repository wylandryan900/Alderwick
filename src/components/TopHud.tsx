import React from 'react';
import {
  Coins,
  FastForward,
  Heart,
  HelpCircle,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Trees,
  Users,
  Volume2,
  VolumeX,
  Wheat,
} from 'lucide-react';
import { GameState, VillageRates } from '../types/game';

interface TopHudProps {
  gameState: GameState;
  rates: VillageRates;
  muted: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onSetSpeed: (speed: 1 | 2 | 3) => void;
  onResetVillage: () => void;
  onOpenHelp: () => void;
}

function formatNet(val: number): string {
  if (val > 0) return `+${val}`;
  return `${val}`;
}

export const TopHud: React.FC<TopHudProps> = ({
  gameState,
  rates,
  muted,
  onToggleMute,
  onTogglePause,
  onSetSpeed,
  onResetVillage,
  onOpenHelp,
}) => {
  const isPaused = gameState.phase === 'PAUSED';
  const seasonColor =
    gameState.season === 'Winter'
      ? 'text-sky-300'
      : gameState.season === 'Autumn'
      ? 'text-amber-400'
      : gameState.season === 'Summer'
      ? 'text-lime-300'
      : 'text-emerald-300';

  return (
    <header className="h-14 shrink-0 bg-stone-900 border-b border-stone-800 px-4 flex items-center justify-between gap-4">
      {/* Zone 1: Brand & Calendar */}
      <div className="flex items-baseline gap-3 min-w-0 shrink-0">
        <span className="font-display text-lg font-bold tracking-wide text-stone-100 whitespace-nowrap">
          Alderwick
        </span>
        <div className="hidden lg:flex items-center gap-1.5 text-xs text-stone-400 whitespace-nowrap">
          <span className="text-amber-400 font-medium">{rates.rank}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Year {gameState.year}</span>
          <span aria-hidden="true">·</span>
          <span className={seasonColor}>{gameState.season}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">Day {gameState.day}</span>
        </div>
      </div>

      {/* Zone 2: Resource & Population Counters (clean unboxed metrics) */}
      <div className="flex items-center gap-4 xl:gap-5 overflow-x-auto scroll-quiet py-1">
        <div className="flex items-center gap-1.5 shrink-0" title="Gold Treasury & Daily Net">
          <Coins className="w-4 h-4 text-amber-400" />
          <span className="font-mono text-sm font-semibold tabular-nums text-stone-100">
            {gameState.resources.gold}
          </span>
          <span
            className={`font-mono text-xs tabular-nums ${
              rates.gold >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatNet(rates.gold)}
          </span>
        </div>

        <div className="h-4 w-px bg-stone-800 shrink-0" />

        <div className="flex items-center gap-1.5 shrink-0" title="Timber & Daily Net">
          <Trees className="w-4 h-4 text-emerald-500" />
          <span className="font-mono text-sm font-semibold tabular-nums text-stone-100">
            {gameState.resources.wood}
          </span>
          <span
            className={`font-mono text-xs tabular-nums ${
              rates.wood >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatNet(rates.wood)}
          </span>
        </div>

        <div className="h-4 w-px bg-stone-800 shrink-0" />

        <div className="flex items-center gap-1.5 shrink-0" title="Stone & Daily Net">
          <Mountain className="w-4 h-4 text-stone-400" />
          <span className="font-mono text-sm font-semibold tabular-nums text-stone-100">
            {gameState.resources.stone}
          </span>
          <span
            className={`font-mono text-xs tabular-nums ${
              rates.stone >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatNet(rates.stone)}
          </span>
        </div>

        <div className="h-4 w-px bg-stone-800 shrink-0" />

        <div className="flex items-center gap-1.5 shrink-0" title="Food Granary & Daily Net">
          <Wheat className="w-4 h-4 text-yellow-400" />
          <span
            className={`font-mono text-sm font-semibold tabular-nums ${
              gameState.resources.food <= 10 ? 'text-rose-400' : 'text-stone-100'
            }`}
          >
            {gameState.resources.food}
          </span>
          <span
            className={`font-mono text-xs tabular-nums ${
              rates.food >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatNet(rates.food)}
          </span>
        </div>

        <div className="h-4 w-px bg-stone-800 shrink-0" />

        <div
          className="flex items-center gap-1.5 shrink-0"
          title="Population / Housing Capacity (Idle Workers)"
        >
          <Users className="w-4 h-4 text-sky-400" />
          <span className="font-mono text-sm font-semibold tabular-nums text-stone-100">
            {gameState.population}/{rates.housingCap}
          </span>
          <span className="text-xs text-stone-400 tabular-nums hidden sm:inline">
            ({rates.availableWorkers} idle)
          </span>
        </div>

        <div className="h-4 w-px bg-stone-800 shrink-0" />

        <div className="flex items-center gap-1.5 shrink-0" title="Village Morale">
          <Heart
            className={`w-4 h-4 ${
              gameState.morale >= 60
                ? 'text-emerald-400'
                : gameState.morale >= 35
                ? 'text-amber-400'
                : 'text-rose-500'
            }`}
          />
          <span className="font-mono text-sm font-semibold tabular-nums text-stone-100">
            {gameState.morale}%
          </span>
        </div>

        <div className="h-4 w-px bg-stone-800 shrink-0" />

        <div className="flex items-center gap-1.5 shrink-0" title="Village Defense Rating">
          <Shield className="w-4 h-4 text-indigo-400" />
          <span className="font-mono text-sm font-semibold tabular-nums text-stone-100">
            {rates.defense}
          </span>
        </div>
      </div>

      {/* Zone 3: Simulation Speed & Controls */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center bg-stone-950 border border-stone-800 rounded-md p-0.5">
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={isPaused ? 'Resume game' : 'Pause game'}
            className={`px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
              isPaused
                ? 'bg-amber-600 text-stone-950'
                : 'text-stone-300 hover:text-stone-50 hover:bg-stone-800'
            }`}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
          </button>
          {([1, 2, 3] as const).map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onSetSpeed(spd)}
              className={`px-2 py-1.5 rounded text-xs font-mono font-medium transition-colors whitespace-nowrap shrink-0 ${
                !isPaused && gameState.speed === spd
                  ? 'bg-stone-800 text-amber-400'
                  : 'text-stone-400 hover:text-stone-100 hover:bg-stone-800/60'
              }`}
            >
              {spd === 3 ? (
                <span className="inline-flex items-center gap-0.5">
                  3x
                  <FastForward className="w-3 h-3" />
                </span>
              ) : (
                `${spd}x`
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="p-2 rounded-md text-stone-400 hover:text-stone-100 hover:bg-stone-800 transition-colors shrink-0"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          aria-label="Guide and shortcuts"
          className="p-2 rounded-md text-stone-400 hover:text-stone-100 hover:bg-stone-800 transition-colors shrink-0"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onResetVillage}
          className="px-3 py-1.5 rounded-md border border-stone-700 text-xs font-medium text-stone-200 hover:bg-stone-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden md:inline">New Valley</span>
        </button>
      </div>
    </header>
  );
};
