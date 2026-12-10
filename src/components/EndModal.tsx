import React from 'react';
import { Award, RotateCcw, Skull } from 'lucide-react';
import { GameState, VillageRates } from '../types/game';

interface EndModalProps {
  gameState: GameState;
  rates: VillageRates;
  onPlayAgain: () => void;
  onContinueEndless?: () => void;
}

export const EndModal: React.FC<EndModalProps> = ({
  gameState,
  rates,
  onPlayAgain,
  onContinueEndless,
}) => {
  const isVictory = gameState.phase === 'VICTORY';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg bg-stone-900 border border-stone-700 rounded-lg p-7 shadow-2xl space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold">
            {isVictory ? (
              <>
                <Award className="w-4 h-4 text-amber-400" />
                <span className="text-amber-400">Royal Charter Granted</span>
              </>
            ) : (
              <>
                <Skull className="w-4 h-4 text-rose-400" />
                <span className="text-rose-400">Charter Dissolved</span>
              </>
            )}
          </div>
          <h2 className="font-display text-2xl font-bold text-stone-50">
            {isVictory ? 'Alderwick Proclaimed a Grand Barony' : 'Alderwick Has Fallen'}
          </h2>
          <p className="text-sm text-stone-300 leading-relaxed">
            {isVictory
              ? 'Your careful stewardship transformed a frontier clearing into a prosperous medieval barony celebrated across the realm.'
              : gameState.gameOverReason || 'The valley settlement could not endure the season.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-stone-800 text-xs">
          <div>
            <div className="text-stone-400">Days Governed</div>
            <div className="font-mono text-lg font-semibold tabular-nums text-stone-100 mt-0.5">
              {gameState.day}
            </div>
          </div>
          <div>
            <div className="text-stone-400">Population</div>
            <div className="font-mono text-lg font-semibold tabular-nums text-stone-100 mt-0.5">
              {gameState.population}
            </div>
          </div>
          <div>
            <div className="text-stone-400">Morale</div>
            <div className="font-mono text-lg font-semibold tabular-nums text-stone-100 mt-0.5">
              {gameState.morale}%
            </div>
          </div>
          <div>
            <div className="text-stone-400">Defense Rating</div>
            <div className="font-mono text-lg font-semibold tabular-nums text-stone-100 mt-0.5">
              {rates.defense}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {isVictory && onContinueEndless && (
            <button
              type="button"
              onClick={onContinueEndless}
              className="px-5 py-2.5 rounded-md bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
            >
              Continue Endless Mode
            </button>
          )}
          <button
            type="button"
            onClick={onPlayAgain}
            className={`px-5 py-2.5 rounded-md font-semibold text-xs transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              isVictory
                ? 'border border-stone-700 text-stone-200 hover:bg-stone-800'
                : 'bg-amber-600 hover:bg-amber-500 text-stone-950'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Play Again</span>
          </button>
        </div>
      </div>
    </div>
  );
};
