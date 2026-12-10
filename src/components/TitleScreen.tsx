import React, { useState } from 'react';
import { Compass, Play, RotateCcw } from 'lucide-react';

interface TitleScreenProps {
  hasSavedGame: boolean;
  onContinue: () => void;
  onStartNew: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedGame,
  onContinue,
  onStartNew,
}) => {
  const [bgError, setBgError] = useState(false);

  return (
    <div className="relative min-h-screen w-full bg-stone-950 flex items-center justify-center p-6 overflow-hidden">
      {/* Painted Valley Backdrop */}
      {!bgError && (
        <img
          src="/src/assets/images/alderwick_title_vista_1796929174388.jpg"
          alt="Medieval village overlooking a river valley"
          referrerPolicy="no-referrer"
          onError={() => setBgError(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/80 to-stone-950/60" />

      <main className="relative z-10 w-full max-w-2xl bg-stone-900/90 backdrop-blur-sm border border-stone-700/80 rounded-lg p-8 md:p-10 shadow-2xl space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
            <Compass className="w-4 h-4" />
            <span>Medieval Village Builder</span>
            <span aria-hidden="true">·</span>
            <span className="text-stone-400">Valley Stewardship Simulation</span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-bold text-stone-50 tracking-wide text-balance">
            Alderwick
          </h1>
          <p className="text-sm md:text-base text-stone-300 leading-relaxed max-w-xl">
            Shape a river valley settlement from a humble timber keep into a chartered barony.
            Site farms along fertile banks, balance workers through harsh winters, and fortify your
            walls before brigands test your resolve.
          </p>
        </div>

        {/* Concise Rules Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-stone-800 text-xs text-stone-300">
          <div className="space-y-1">
            <div className="font-semibold text-stone-100">Site for Synergy</div>
            <p className="text-stone-400 leading-relaxed">
              Place Farms on fertile soil near Windmills, Woodcutters by forests, and Markets beside
              cottages.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-stone-100">Survive Seasons</div>
            <p className="text-stone-400 leading-relaxed">
              Autumn swells harvests, while Winter slows fields and demands stored firewood and
              grain.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-stone-100">Claim the Charter</div>
            <p className="text-stone-400 leading-relaxed">
              Reach 40 villagers, 70% morale, 25 defense, and raise a Stone Chapel to earn a Grand
              Barony.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {hasSavedGame ? (
            <>
              <button
                type="button"
                onClick={onContinue}
                className="px-6 py-3 rounded-md bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4" />
                <span>Continue Village</span>
              </button>
              <button
                type="button"
                onClick={onStartNew}
                className="px-5 py-3 rounded-md border border-stone-700 hover:bg-stone-800 text-stone-200 font-medium text-sm transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Start New Village</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onStartNew}
              className="px-6 py-3 rounded-md bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4" />
              <span>Start Game</span>
            </button>
          )}
        </div>
      </main>
    </div>
  );
};
