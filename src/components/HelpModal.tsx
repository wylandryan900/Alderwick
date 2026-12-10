import React from 'react';
import { X } from 'lucide-react';

interface HelpModalProps {
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ onClose }) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg bg-stone-900 border border-stone-700 rounded-lg p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 id="help-modal-title" className="font-display text-xl font-bold text-stone-100">
            Steward’s Guide
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="p-1.5 text-stone-400 hover:text-stone-100 hover:bg-stone-800 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-xs text-stone-300 leading-relaxed">
          <div className="space-y-1.5">
            <div className="font-semibold text-amber-400">Building & Adjacency</div>
            <p>
              Select a structure from the bottom dock and click a highlighted tile. Place Wheat
              Farms on fertile riverbanks beside Windmills, Woodcutter’s Camps beside forests, and
              Markets next to Timber Cottages and Cobble Roads.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold text-amber-400">Workers, Seasons & Raids</div>
            <p>
              Click any building to adjust workers, pause output, or upgrade it up to Level 3.
              Stockpile Food and Wood before Winter, and build Watchtowers before brigand checks
              every 12 days.
            </p>
          </div>

          <div className="pt-3 border-t border-stone-800 space-y-1.5">
            <div className="font-semibold text-stone-100">Controls & Shortcuts</div>
            <div className="grid grid-cols-2 gap-y-1 text-stone-400">
              <span>Pan valley</span>
              <span className="font-mono text-stone-200">Click + Drag</span>
              <span>Zoom camera</span>
              <span className="font-mono text-stone-200">Mouse Wheel</span>
              <span>Pause / Resume</span>
              <span className="font-mono text-stone-200">Space</span>
              <span>Game Speed</span>
              <span className="font-mono text-stone-200">1 / 2 / 3</span>
              <span>Cancel Tool</span>
              <span className="font-mono text-stone-200">Esc / Right-Click</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-md bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
