/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BuildDock } from './components/BuildDock';
import { EndModal } from './components/EndModal';
import { EventModal } from './components/EventModal';
import { HelpModal } from './components/HelpModal';
import { InspectorPanel } from './components/InspectorPanel';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { VillageCanvas } from './components/VillageCanvas';
import { BUILDINGS } from './data/buildings';
import { createInitialGameState, GRID_COLS, GRID_ROWS } from './engine/mapGenerator';
import {
  adjustWorkersAt,
  advanceSimulationDay,
  autoAssignIdleWorkers,
  canPlaceBuilding,
  computeVillageRates,
  demolishBuildingAt,
  placeBuilding,
  toggleBuildingPauseAt,
  upgradeBuildingAt,
} from './engine/simulation';
import { BuildingType, EventChoice, FloatingPopup, GameState } from './types/game';
import { sfx } from './utils/audio';

const STORAGE_KEY = 'alderwick_village_save_v1';

function loadSavedState(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !Array.isArray(parsed.grid) || parsed.grid.length !== GRID_ROWS) {
      return null;
    }
    return { ...parsed, phase: 'TITLE_MENU' };
  } catch {
    return null;
  }
}

export default function App() {
  const [savedState, setSavedState] = useState<GameState | null>(() => loadSavedState());
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState());
  const [selectedTool, setSelectedTool] = useState<BuildingType | null>(null);
  const [selectedCoords, setSelectedCoords] = useState<{ x: number; y: number } | null>(null);
  const [muted, setMuted] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);

  const rates = useMemo(() => computeVillageRates(gameState), [gameState]);

  // Persist active village progress locally
  useEffect(() => {
    if (gameState.phase === 'TITLE_MENU') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
      setSavedState(gameState);
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [gameState]);

  const spawnPopup = useCallback((x: number, y: number, text: string, color: string) => {
    const id = `${x}-${y}-${Date.now()}-${Math.random()}`;
    setPopups((prev) => [...prev.slice(-18), { id, x, y, text, color, createdAt: Date.now() }]);
  }, []);

  // Cleanup expired popups
  useEffect(() => {
    if (popups.length === 0) return;
    const t = setTimeout(() => {
      const cutoff = Date.now() - 1900;
      setPopups((prev) => prev.filter((p) => p.createdAt > cutoff));
    }, 600);
    return () => clearTimeout(t);
  }, [popups.length]);

  // Simulation Day Loop
  useEffect(() => {
    if (gameState.phase !== 'PLAYING') return;
    const delayMs = gameState.speed === 3 ? 950 : gameState.speed === 2 ? 1850 : 3400;

    const timer = setInterval(() => {
      setGameState((prev) => {
        if (prev.phase !== 'PLAYING') return prev;
        const { nextState, raidTriggered, starving } = advanceSimulationDay(prev);

        if (nextState.phase === 'EVENT_MODAL') {
          sfx.playEvent();
        } else if (raidTriggered || starving) {
          sfx.playWarning();
        }

        // Emit subtle resource popups above active producers
        const now = Date.now();
        const batch: FloatingPopup[] = [];
        for (let y = 0; y < GRID_ROWS; y++) {
          for (let x = 0; x < GRID_COLS; x++) {
            const b = nextState.grid[y][x].building;
            if (!b || b.paused || b.type === 'road') continue;
            const def = BUILDINGS[b.type];
            if (def.maxWorkers > 0 && b.workers === 0) continue;

            if (b.type === 'farm') {
              batch.push({
                id: `p-${x}-${y}-${now}`,
                x,
                y,
                text: '+Food',
                color: '#facc15',
                createdAt: now,
              });
            } else if (b.type === 'woodcutter') {
              batch.push({
                id: `p-${x}-${y}-${now}`,
                x,
                y,
                text: '+Wood',
                color: '#4ade80',
                createdAt: now,
              });
            } else if (b.type === 'quarry') {
              batch.push({
                id: `p-${x}-${y}-${now}`,
                x,
                y,
                text: '+Stone',
                color: '#d6d3d1',
                createdAt: now,
              });
            } else if (b.type === 'market' || b.type === 'windmill') {
              batch.push({
                id: `p-${x}-${y}-${now}`,
                x,
                y,
                text: '+Gold',
                color: '#fbbf24',
                createdAt: now,
              });
            }
          }
        }
        if (batch.length > 0) {
          setPopups((p) => [...p.slice(-12), ...batch.slice(0, 6)]);
        }

        return nextState;
      });
    }, delayMs);

    return () => clearInterval(timer);
  }, [gameState.phase, gameState.speed]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameState.phase === 'TITLE_MENU') return;
      if (e.key === 'Escape') {
        setSelectedTool(null);
        setSelectedCoords(null);
        setShowHelp(false);
      } else if (e.code === 'Space' && !showHelp && gameState.phase !== 'EVENT_MODAL') {
        e.preventDefault();
        setGameState((prev) =>
          prev.phase === 'PLAYING'
            ? { ...prev, phase: 'PAUSED' }
            : prev.phase === 'PAUSED'
            ? { ...prev, phase: 'PLAYING' }
            : prev
        );
      } else if (e.key === '1') {
        setGameState((prev) => ({ ...prev, speed: 1 }));
      } else if (e.key === '2') {
        setGameState((prev) => ({ ...prev, speed: 2 }));
      } else if (e.key === '3') {
        setGameState((prev) => ({ ...prev, speed: 3 }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState.phase, showHelp]);

  const handleStartNew = () => {
    const fresh = createInitialGameState();
    setGameState({ ...fresh, phase: 'PLAYING' });
    setSelectedTool(null);
    setSelectedCoords({ x: 7, y: 5 });
    setPopups([]);
  };

  const handleContinue = () => {
    if (!savedState) {
      handleStartNew();
      return;
    }
    setGameState({ ...savedState, phase: 'PLAYING' });
    setSelectedTool(null);
    setSelectedCoords(null);
  };

  const handlePlaceAt = (x: number, y: number) => {
    if (!selectedTool) return;
    const check = canPlaceBuilding(gameState, x, y, selectedTool);
    if (!check.valid) {
      sfx.playWarning();
      spawnPopup(x, y, check.reason || 'Cannot build', '#f87171');
      return;
    }
    sfx.playBuild();
    const next = placeBuilding(gameState, x, y, selectedTool);
    setGameState(next);
    setSelectedCoords({ x, y });
    spawnPopup(x, y, `Built ${BUILDINGS[selectedTool].name}`, '#34d399');
    if (selectedTool !== 'road') {
      setSelectedTool(null);
    }
  };

  const handleUpgrade = (x: number, y: number) => {
    sfx.playUpgrade();
    setGameState((prev) => upgradeBuildingAt(prev, x, y));
    spawnPopup(x, y, 'Upgraded!', '#fbbf24');
  };

  const handleDemolish = (x: number, y: number) => {
    sfx.playDemolish();
    setGameState((prev) => demolishBuildingAt(prev, x, y));
    setSelectedCoords(null);
    spawnPopup(x, y, 'Cleared', '#a8a29e');
  };

  const handleEventChoice = (choice: EventChoice) => {
    setGameState((prev) => {
      if (!prev.activeEvent) return prev;
      const eff = choice.effects;
      const nextPop = Math.max(1, prev.population + (eff.population ?? 0));
      const nextMorale = Math.max(0, Math.min(100, prev.morale + (eff.morale ?? 0)));

      let updated: GameState = {
        ...prev,
        phase: 'PLAYING',
        activeEvent: null,
        population: nextPop,
        morale: nextMorale,
        temporaryDefense: prev.temporaryDefense + (eff.defenseBonusDays ?? 0),
        resources: {
          gold: Math.max(0, prev.resources.gold + (eff.gold ?? 0)),
          wood: Math.max(0, prev.resources.wood + (eff.wood ?? 0)),
          stone: Math.max(0, prev.resources.stone + (eff.stone ?? 0)),
          food: Math.max(0, prev.resources.food + (eff.food ?? 0)),
        },
        chronicle: [
          {
            id: `ev-${prev.day}-${prev.activeEvent.id}`,
            day: prev.day,
            season: prev.season,
            year: prev.year,
            title: prev.activeEvent.title,
            summary: choice.outcomeText,
            tone: (eff.morale ?? 0) >= 0 ? ('positive' as const) : ('warning' as const),
          },
          ...prev.chronicle,
        ].slice(0, 24),
      };

      if ((eff.population ?? 0) > 0) {
        updated = autoAssignIdleWorkers(updated);
      }
      return updated;
    });
    sfx.playUpgrade();
  };

  const handleToggleMute = () => {
    const next = !muted;
    sfx.muted = next;
    setMuted(next);
  };

  if (gameState.phase === 'TITLE_MENU') {
    return (
      <TitleScreen
        hasSavedGame={savedState !== null && savedState.day > 1}
        onContinue={handleContinue}
        onStartNew={handleStartNew}
      />
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-stone-950 text-stone-100">
      <TopHud
        gameState={gameState}
        rates={rates}
        muted={muted}
        onToggleMute={handleToggleMute}
        onTogglePause={() =>
          setGameState((prev) => ({
            ...prev,
            phase: prev.phase === 'PAUSED' ? 'PLAYING' : 'PAUSED',
          }))
        }
        onSetSpeed={(speed) =>
          setGameState((prev) => ({
            ...prev,
            speed,
            phase: prev.phase === 'PAUSED' ? 'PLAYING' : prev.phase,
          }))
        }
        onResetVillage={handleStartNew}
        onOpenHelp={() => setShowHelp(true)}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden">
        <VillageCanvas
          gameState={gameState}
          selectedTool={selectedTool}
          selectedCoords={selectedCoords}
          onSelectTile={(x, y) => setSelectedCoords({ x, y })}
          onPlaceAt={handlePlaceAt}
          onCancelTool={() => setSelectedTool(null)}
          popups={popups}
        />

        <InspectorPanel
          gameState={gameState}
          rates={rates}
          selectedCoords={selectedCoords}
          onClearSelection={() => setSelectedCoords(null)}
          onUpgrade={handleUpgrade}
          onDemolish={handleDemolish}
          onAdjustWorkers={(x, y, delta) =>
            setGameState((prev) => adjustWorkersAt(prev, x, y, delta))
          }
          onToggleBuildingPause={(x, y) =>
            setGameState((prev) => toggleBuildingPauseAt(prev, x, y))
          }
        />
      </div>

      <BuildDock
        resources={gameState.resources}
        selectedTool={selectedTool}
        onSelectTool={setSelectedTool}
      />

      {gameState.phase === 'EVENT_MODAL' && gameState.activeEvent && (
        <EventModal
          event={gameState.activeEvent}
          resources={gameState.resources}
          onChoose={handleEventChoice}
        />
      )}

      {(gameState.phase === 'VICTORY' || gameState.phase === 'GAME_OVER') && (
        <EndModal
          gameState={gameState}
          rates={rates}
          onPlayAgain={handleStartNew}
          onContinueEndless={
            gameState.phase === 'VICTORY'
              ? () =>
                  setGameState((prev) => ({
                    ...prev,
                    phase: 'PLAYING',
                    endlessMode: true,
                  }))
              : undefined
          }
        />
      )}

      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
    </div>
  );
}
