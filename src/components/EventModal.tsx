import React, { useState } from 'react';
import { ScrollText } from 'lucide-react';
import { canAfford } from '../engine/simulation';
import { EventChoice, GameEvent, ResourceBundle } from '../types/game';

interface EventModalProps {
  event: GameEvent;
  resources: ResourceBundle;
  onChoose: (choice: EventChoice) => void;
}

const PORTRAITS = {
  envoy: '/src/assets/images/steward_envoy_portrait_1796929174747.jpg',
  guildmaster: '/src/assets/images/guild_master_portrait_1796929175257.jpg',
};

export const EventModal: React.FC<EventModalProps> = ({ event, resources, onChoose }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      className="fixed inset-0 z-40 bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl bg-stone-900 border border-stone-700 rounded-lg shadow-2xl overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
          {/* Portrait Column */}
          <div className="sm:col-span-5 bg-stone-950 relative min-h-56">
            {!imgError ? (
              <img
                src={PORTRAITS[event.speaker]}
                alt={event.speakerName}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-stone-900 text-stone-400">
                <ScrollText className="w-10 h-10 mb-2 text-amber-500" />
                <span className="text-xs font-medium">{event.speakerName}</span>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-stone-950 via-stone-950/75 to-transparent p-3">
              <div className="text-xs font-semibold text-amber-400">{event.speakerName}</div>
            </div>
          </div>

          {/* Decision Column */}
          <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="text-xs text-stone-400">Village Council Decree</div>
              <h2
                id="event-modal-title"
                className="font-display text-xl font-bold text-stone-100 mt-1 text-balance"
              >
                {event.title}
              </h2>
              <p className="text-sm text-stone-300 leading-relaxed mt-3">{event.description}</p>
            </div>

            <div className="space-y-2.5">
              {event.choices.map((choice) => {
                const affordable = !choice.cost || canAfford(resources, choice.cost);
                return (
                  <button
                    key={choice.label}
                    type="button"
                    disabled={!affordable}
                    onClick={() => onChoose(choice)}
                    className="w-full text-left px-4 py-3 rounded-md border border-stone-700 bg-stone-950/70 hover:bg-stone-800 hover:border-amber-500/60 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    <div className="text-xs font-semibold text-stone-100">{choice.label}</div>
                    <div className="text-xs text-stone-400 mt-0.5">{choice.description}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
