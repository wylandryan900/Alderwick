import React, { useEffect, useRef, useState, useCallback } from 'react';
import { LocateFixed, ZoomIn, ZoomOut } from 'lucide-react';
import { BUILDINGS } from '../data/buildings';
import { GRID_COLS, GRID_ROWS } from '../engine/mapGenerator';
import { canPlaceBuilding, getAdjacencySummary } from '../engine/simulation';
import {
  BuildingType,
  FloatingPopup,
  GameState,
  PlacedBuilding,
  Season,
  TileData,
  VillagerAgent,
} from '../types/game';

interface VillageCanvasProps {
  gameState: GameState;
  selectedTool: BuildingType | null;
  selectedCoords: { x: number; y: number } | null;
  onSelectTile: (x: number, y: number) => void;
  onPlaceAt: (x: number, y: number) => void;
  onCancelTool: () => void;
  popups: FloatingPopup[];
}

const TILE_W = 64;
const TILE_H = 54;
const WORLD_W = GRID_COLS * TILE_W;
const WORLD_H = GRID_ROWS * TILE_H;

const TUNIC_COLORS = ['#b45309', '#1d4ed8', '#15803d', '#991b1b', '#6d28d9', '#0f766e'];

interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

function getTerrainPalette(season: Season) {
  switch (season) {
    case 'Spring':
      return {
        meadowA: '#3f5e36',
        meadowB: '#385530',
        fertileA: '#4a6e39',
        fertileB: '#426432',
        forestFloor: '#2b4426',
        treeA: '#2d5a27',
        treeB: '#3a6f30',
        stone: '#5a5853',
        stoneHi: '#78756e',
        water: '#295770',
        waterEdge: '#3e748c',
        snow: false,
      };
    case 'Summer':
      return {
        meadowA: '#486232',
        meadowB: '#40582c',
        fertileA: '#557335',
        fertileB: '#4c682e',
        forestFloor: '#2e4624',
        treeA: '#2b5422',
        treeB: '#3f6e2d',
        stone: '#5e5b54',
        stoneHi: '#7c786e',
        water: '#265b75',
        waterEdge: '#3d7994',
        snow: false,
      };
    case 'Autumn':
      return {
        meadowA: '#5c5830',
        meadowB: '#524e29',
        fertileA: '#6b6434',
        fertileB: '#605a2d',
        forestFloor: '#3d3921',
        treeA: '#8f471e',
        treeB: '#b46922',
        stone: '#5a5650',
        stoneHi: '#757068',
        water: '#2c5166',
        waterEdge: '#436c82',
        snow: false,
      };
    case 'Winter':
      return {
        meadowA: '#6f7b78',
        meadowB: '#64706d',
        fertileA: '#637169',
        fertileB: '#58665f',
        forestFloor: '#4c5956',
        treeA: '#2c4738',
        treeB: '#466153',
        stone: '#646669',
        stoneHi: '#85898e',
        water: '#355970',
        waterEdge: '#87a5b5',
        snow: true,
      };
  }
}

export const VillageCanvas: React.FC<VillageCanvasProps> = ({
  gameState,
  selectedTool,
  selectedCoords,
  onSelectTile,
  onPlaceAt,
  onCancelTool,
  popups,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(gameState);
  const selectedToolRef = useRef(selectedTool);
  const selectedCoordsRef = useRef(selectedCoords);
  const popupsRef = useRef(popups);

  stateRef.current = gameState;
  selectedToolRef.current = selectedTool;
  selectedCoordsRef.current = selectedCoords;
  popupsRef.current = popups;

  const cameraRef = useRef({ x: 0, y: 0, zoom: 1, initialized: false });
  const hoverTileRef = useRef<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    camX: number;
    camY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    camX: 0,
    camY: 0,
  });

  const agentsRef = useRef<VillagerAgent[]>([]);
  const smokeRef = useRef<SmokeParticle[]>([]);
  const [zoomLabel, setZoomLabel] = useState(100);

  const fitCamera = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const padX = 48;
    const padY = 48;
    const scaleX = (rect.width - padX) / WORLD_W;
    const scaleY = (rect.height - padY) / WORLD_H;
    const zoom = Math.max(0.65, Math.min(1.28, Math.min(scaleX, scaleY)));
    cameraRef.current = {
      x: (rect.width - WORLD_W * zoom) / 2,
      y: (rect.height - WORLD_H * zoom) / 2,
      zoom,
      initialized: true,
    };
    setZoomLabel(Math.round(zoom * 100));
  }, []);

  useEffect(() => {
    fitCamera();
    const handleResize = () => fitCamera();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [fitCamera]);

  // Sync villager agents to population & buildings
  useEffect(() => {
    const homes: Array<{ x: number; y: number }> = [];
    const works: Array<{ x: number; y: number }> = [];

    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const b = gameState.grid[y][x].building;
        if (!b) continue;
        if (b.type === 'cottage' || b.type === 'keep') {
          homes.push({ x, y });
        } else if (b.type !== 'road' && !b.paused) {
          works.push({ x, y });
        }
      }
    }

    const desiredCount = Math.min(26, Math.max(3, gameState.population));
    const current = [...agentsRef.current];

    while (current.length < desiredCount) {
      const home = homes[current.length % Math.max(1, homes.length)] ?? { x: 7, y: 5 };
      const work = works[current.length % Math.max(1, works.length)] ?? { x: 7, y: 5 };
      current.push({
        id: `ag-${current.length}-${Math.random()}`,
        x: (home.x + 0.5) * TILE_W,
        y: (home.y + 0.65) * TILE_H,
        targetX: (work.x + 0.5) * TILE_W,
        targetY: (work.y + 0.65) * TILE_H,
        homeX: (home.x + 0.5) * TILE_W,
        homeY: (home.y + 0.65) * TILE_H,
        workX: (work.x + 0.5) * TILE_W,
        workY: (work.y + 0.65) * TILE_H,
        goingToWork: true,
        speed: 18 + (current.length % 5) * 4,
        tunicColor: TUNIC_COLORS[current.length % TUNIC_COLORS.length],
        progress: Math.random(),
      });
    }
    if (current.length > desiredCount) {
      current.length = desiredCount;
    }

    // Rebind work targets cleanly
    current.forEach((ag, idx) => {
      const home = homes[idx % Math.max(1, homes.length)] ?? { x: 7, y: 5 };
      const work = works[idx % Math.max(1, works.length)] ?? { x: 7, y: 5 };
      ag.homeX = (home.x + 0.5) * TILE_W;
      ag.homeY = (home.y + 0.65) * TILE_H;
      ag.workX = (work.x + 0.5) * TILE_W;
      ag.workY = (work.y + 0.65) * TILE_H;
    });

    agentsRef.current = current;
  }, [gameState.population, gameState.grid]);

  const screenToTile = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const cam = cameraRef.current;
    const worldX = (clientX - rect.left - cam.x) / cam.zoom;
    const worldY = (clientY - rect.top - cam.y) / cam.zoom;
    const tx = Math.floor(worldX / TILE_W);
    const ty = Math.floor(worldY / TILE_H);
    if (tx < 0 || tx >= GRID_COLS || ty < 0 || ty >= GRID_ROWS) return null;
    return { x: tx, y: ty };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 2) {
      onCancelTool();
      return;
    }
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      camX: cameraRef.current.x,
      camY: cameraRef.current.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hover = screenToTile(e.clientX, e.clientY);
    hoverTileRef.current = hover;

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 6) {
        dragRef.current.moved = true;
        cameraRef.current.x = dragRef.current.camX + dx;
        cameraRef.current.y = dragRef.current.camY + dy;
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (wasMoved || e.button === 2) return;

    const tile = screenToTile(e.clientX, e.clientY);
    if (!tile) return;

    if (selectedTool) {
      onPlaceAt(tile.x, tile.y);
    } else {
      onSelectTile(tile.x, tile.y);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const cam = cameraRef.current;
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    const nextZoom = Math.max(0.6, Math.min(1.85, cam.zoom * factor));
    const ratio = nextZoom / cam.zoom;

    cam.x = mx - (mx - cam.x) * ratio;
    cam.y = my - (my - cam.y) * ratio;
    cam.zoom = nextZoom;
    setZoomLabel(Math.round(nextZoom * 100));
  };

  const adjustZoom = (delta: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const cam = cameraRef.current;
    const nextZoom = Math.max(0.6, Math.min(1.85, cam.zoom + delta));
    const ratio = nextZoom / cam.zoom;
    cam.x = cx - (cx - cam.x) * ratio;
    cam.y = cy - (cy - cam.y) * ratio;
    cam.zoom = nextZoom;
    setZoomLabel(Math.round(nextZoom * 100));
  };

  // Main render loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const drawRoadConnections = (
      ctx: CanvasRenderingContext2D,
      grid: TileData[][],
      x: number,
      y: number,
      px: number,
      py: number
    ) => {
      const hasRoad = (nx: number, ny: number) => {
        const b = grid[ny]?.[nx]?.building;
        return b && (b.type === 'road' || b.type === 'keep' || b.type === 'market');
      };
      const n = hasRoad(x, y - 1);
      const s = hasRoad(x, y + 1);
      const w = hasRoad(x - 1, y);
      const e = hasRoad(x + 1, y);

      ctx.fillStyle = '#8b7962';
      const rw = 16;
      const cx = px + TILE_W / 2;
      const cy = py + TILE_H / 2;

      ctx.beginPath();
      ctx.arc(cx, cy, rw / 2 + 1, 0, Math.PI * 2);
      ctx.fill();

      if (n) ctx.fillRect(cx - rw / 2, py, rw, TILE_H / 2);
      if (s) ctx.fillRect(cx - rw / 2, cy, rw, TILE_H / 2);
      if (w) ctx.fillRect(px, cy - rw / 2, TILE_W / 2, rw);
      if (e) ctx.fillRect(cx, cy - rw / 2, TILE_W / 2, rw);

      // Cobble accents
      ctx.fillStyle = '#a6947c';
      ctx.fillRect(cx - 4, cy - 3, 4, 3);
      ctx.fillRect(cx + 2, cy + 1, 4, 3);
      if (n || s) ctx.fillRect(cx - 3, cy - 11, 3, 3);
      if (w || e) ctx.fillRect(cx - 11, cy - 2, 3, 3);
    };

    const drawBuilding = (
      ctx: CanvasRenderingContext2D,
      b: PlacedBuilding,
      grid: TileData[][],
      px: number,
      py: number,
      timeSec: number,
      snow: boolean
    ) => {
      const cx = px + TILE_W / 2;
      const cy = py + TILE_H / 2;

      if (b.type === 'road') {
        drawRoadConnections(ctx, grid, b.x, b.y, px, py);
        return;
      }

      // Soft ground shadow
      ctx.fillStyle = 'rgba(12, 10, 9, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx + 2, py + TILE_H - 9, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      const lvl = b.level;
      const roofTone = snow
        ? '#e7e5e4'
        : lvl === 3
        ? '#3b4a5e'
        : lvl === 2
        ? '#8b3a2b'
        : '#a16227';

      switch (b.type) {
        case 'keep': {
          // Stone courtyard & tall crenellated keep
          ctx.fillStyle = '#6b6861';
          ctx.fillRect(cx - 22, cy - 10, 44, 28);
          ctx.fillStyle = '#858178';
          ctx.fillRect(cx - 14, cy - 26, 28, 38);
          // Battlements
          ctx.fillStyle = '#a8a29e';
          for (let i = -14; i <= 10; i += 8) {
            ctx.fillRect(cx + i, cy - 30, 5, 5);
          }
          // Turret peak
          ctx.fillStyle = snow ? '#e7e5e4' : '#7f1d1d';
          ctx.beginPath();
          ctx.moveTo(cx - 10, cy - 30);
          ctx.lineTo(cx, cy - 42);
          ctx.lineTo(cx + 10, cy - 30);
          ctx.closePath();
          ctx.fill();
          // Banner fluttering
          const wave = Math.sin(timeSec * 4) * 2.5;
          ctx.strokeStyle = '#d6d3d1';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 42);
          ctx.lineTo(cx, cy - 51);
          ctx.stroke();
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.moveTo(cx, cy - 51);
          ctx.lineTo(cx + 10, cy - 48 + wave);
          ctx.lineTo(cx, cy - 45);
          ctx.closePath();
          ctx.fill();
          // Gatehouse arch
          ctx.fillStyle = '#292524';
          ctx.fillRect(cx - 5, cy + 4, 10, 14);
          break;
        }
        case 'cottage': {
          // Timber & wattle cottage
          ctx.fillStyle = '#d6c7b2';
          ctx.fillRect(cx - 15, cy - 4, 30, 20);
          // Timber beams
          ctx.strokeStyle = '#573b26';
          ctx.lineWidth = 2;
          ctx.strokeRect(cx - 15, cy - 4, 30, 20);
          // Pitched roof
          ctx.fillStyle = roofTone;
          ctx.beginPath();
          ctx.moveTo(cx - 18, cy - 4);
          ctx.lineTo(cx, cy - 20 - (lvl - 1) * 3);
          ctx.lineTo(cx + 18, cy - 4);
          ctx.closePath();
          ctx.fill();
          // Chimney
          ctx.fillStyle = '#78716c';
          ctx.fillRect(cx + 7, cy - 20, 5, 10);
          // Warm glowing window
          ctx.fillStyle = b.paused ? '#44403c' : '#fbbf24';
          ctx.fillRect(cx - 9, cy + 2, 5, 5);
          ctx.fillStyle = '#451a03';
          ctx.fillRect(cx + 1, cy + 4, 6, 12);
          break;
        }
        case 'farm': {
          // Plowed earth & swaying wheat rows
          ctx.fillStyle = '#5c4028';
          ctx.fillRect(px + 6, py + 8, TILE_W - 12, TILE_H - 16);
          const sway = Math.sin(timeSec * 2.4 + b.x) * 2;
          for (let row = 0; row < 4; row++) {
            const ry = py + 13 + row * 8;
            ctx.strokeStyle = snow ? '#d6d3d1' : b.paused ? '#857855' : '#eab308';
            ctx.lineWidth = 2.5;
            for (let sx = px + 11; sx < px + TILE_W - 11; sx += 7) {
              ctx.beginPath();
              ctx.moveTo(sx, ry + 5);
              ctx.lineTo(sx + sway, ry - 2);
              ctx.stroke();
            }
          }
          // Small barn shed in corner
          ctx.fillStyle = '#7c2d12';
          ctx.fillRect(px + 8, py + 6, 14, 10);
          ctx.fillStyle = roofTone;
          ctx.beginPath();
          ctx.moveTo(px + 6, py + 7);
          ctx.lineTo(px + 15, py + 1);
          ctx.lineTo(px + 24, py + 7);
          ctx.closePath();
          ctx.fill();
          break;
        }
        case 'woodcutter': {
          // Log cabin + stacked timber logs
          ctx.fillStyle = '#6b4423';
          ctx.fillRect(cx - 15, cy - 3, 22, 16);
          ctx.fillStyle = roofTone;
          ctx.beginPath();
          ctx.moveTo(cx - 17, cy - 3);
          ctx.lineTo(cx - 4, cy - 15);
          ctx.lineTo(cx + 9, cy - 3);
          ctx.closePath();
          ctx.fill();
          // Stacked logs & chopping block
          ctx.fillStyle = '#925b2f';
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(cx + 12, cy + 10 - i * 4, 3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#d6b48a';
          ctx.beginPath();
          ctx.arc(cx + 12, cy + 10, 1.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'quarry': {
          // Cut stone pit & wooden crane derrick
          ctx.fillStyle = '#44403c';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 6, 21, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#78716c';
          ctx.fillRect(cx - 14, cy + 2, 10, 7);
          ctx.fillStyle = '#a8a29e';
          ctx.fillRect(cx + 2, cy + 4, 11, 8);
          // Crane mast
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(cx - 12, cy + 4);
          ctx.lineTo(cx - 12, cy - 19);
          ctx.lineTo(cx + 4, cy - 14);
          ctx.stroke();
          break;
        }
        case 'windmill': {
          // Tapered stone & wood tower + spinning sails
          ctx.fillStyle = '#d6cfc2';
          ctx.beginPath();
          ctx.moveTo(cx - 11, cy + 16);
          ctx.lineTo(cx - 7, cy - 14);
          ctx.lineTo(cx + 7, cy - 14);
          ctx.lineTo(cx + 11, cy + 16);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = roofTone;
          ctx.beginPath();
          ctx.moveTo(cx - 9, cy - 14);
          ctx.lineTo(cx, cy - 25);
          ctx.lineTo(cx + 9, cy - 14);
          ctx.closePath();
          ctx.fill();
          // Rotating sails
          const angle = b.paused ? 0.4 : timeSec * 1.4;
          ctx.save();
          ctx.translate(cx, cy - 11);
          ctx.rotate(angle);
          for (let i = 0; i < 4; i++) {
            ctx.rotate(Math.PI / 2);
            ctx.strokeStyle = '#573b26';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -18);
            ctx.stroke();
            ctx.fillStyle = '#f5f5f4';
            ctx.fillRect(1, -17, 5, 11);
          }
          ctx.restore();
          break;
        }
        case 'market': {
          // Paving + colorful striped awnings
          ctx.fillStyle = '#78716c';
          ctx.fillRect(cx - 21, cy - 6, 42, 24);
          // Two market stalls
          const colors = ['#b91c1c', '#d97706'];
          colors.forEach((col, i) => {
            const sx = cx - 18 + i * 20;
            ctx.fillStyle = '#78350f';
            ctx.fillRect(sx, cy - 1, 16, 12);
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.moveTo(sx - 2, cy - 1);
            ctx.lineTo(sx + 8, cy - 11);
            ctx.lineTo(sx + 18, cy - 1);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fef3c7';
            ctx.fillRect(sx + 5, cy - 5, 6, 4);
          });
          break;
        }
        case 'tavern': {
          // Large two-story timber inn + hanging sign
          ctx.fillStyle = '#c4b199';
          ctx.fillRect(cx - 18, cy - 8, 36, 24);
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 2;
          ctx.strokeRect(cx - 18, cy - 8, 36, 24);
          ctx.fillStyle = roofTone;
          ctx.beginPath();
          ctx.moveTo(cx - 21, cy - 8);
          ctx.lineTo(cx, cy - 25);
          ctx.lineTo(cx + 21, cy - 8);
          ctx.closePath();
          ctx.fill();
          // Lanterns & windows
          ctx.fillStyle = b.paused ? '#44403c' : '#f59e0b';
          ctx.fillRect(cx - 12, cy - 2, 6, 6);
          ctx.fillRect(cx + 6, cy - 2, 6, 6);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(cx - 3, cy + 5, 7, 11);
          break;
        }
        case 'chapel': {
          // Dressed stone nave + tall spire
          ctx.fillStyle = '#a8a29e';
          ctx.fillRect(cx - 14, cy - 6, 30, 22);
          ctx.fillStyle = '#d6d3d1';
          ctx.fillRect(cx - 14, cy - 22, 12, 38);
          // Spire
          ctx.fillStyle = snow ? '#f5f5f4' : '#334155';
          ctx.beginPath();
          ctx.moveTo(cx - 16, cy - 22);
          ctx.lineTo(cx - 8, cy - 42);
          ctx.lineTo(cx, cy - 22);
          ctx.closePath();
          ctx.fill();
          // Stained glass window
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(cx + 3, cy - 1, 6, 9);
          break;
        }
        case 'watchtower': {
          // Tall stone/timber lookout tower
          ctx.fillStyle = '#78716c';
          ctx.fillRect(cx - 10, cy - 18, 20, 34);
          ctx.fillStyle = '#573b26';
          ctx.fillRect(cx - 13, cy - 22, 26, 7);
          ctx.fillStyle = roofTone;
          ctx.beginPath();
          ctx.moveTo(cx - 14, cy - 22);
          ctx.lineTo(cx, cy - 35);
          ctx.lineTo(cx + 14, cy - 22);
          ctx.closePath();
          ctx.fill();
          // Torch brazier
          ctx.fillStyle = b.paused ? '#57534e' : '#fb923c';
          ctx.beginPath();
          ctx.arc(cx + 11, cy - 18, 3, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
      }

      // Level pips on building corner (compact brass dots, not DOM pills)
      if (lvl > 1) {
        for (let i = 0; i < lvl; i++) {
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(px + 6 + i * 5, py + TILE_H - 9, 3, 3);
        }
      }

      // Unstaffed / paused subtle warning mark
      const def = BUILDINGS[b.type];
      if ((b.paused || (def.maxWorkers > 0 && b.workers === 0)) && b.type !== 'keep') {
        ctx.fillStyle = 'rgba(28, 25, 23, 0.85)';
        ctx.fillRect(cx - 8, py + 2, 16, 11);
        ctx.fillStyle = b.paused ? '#a8a29e' : '#f59e0b';
        ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.paused ? 'II' : '!', cx, py + 11);
      }
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const timeSec = now / 1000;

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      const targetW = Math.floor(rect.width * dpr);
      const targetH = Math.floor(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const gs = stateRef.current;
      const palette = getTerrainPalette(gs.season);
      const cam = cameraRef.current;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Deep forest valley backdrop surrounding the playable clearing
      ctx.fillStyle = '#182118';
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.translate(cam.x, cam.y);
      ctx.scale(cam.zoom, cam.zoom);

      // Map outer timber frame
      ctx.fillStyle = '#292524';
      ctx.fillRect(-6, -6, WORLD_W + 12, WORLD_H + 12);
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 2;
      ctx.strokeRect(-6, -6, WORLD_W + 12, WORLD_H + 12);

      // Pass 1: Terrain tiles
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const tile = gs.grid[y][x];
          const px = x * TILE_W;
          const py = y * TILE_H;
          const checker = (x + y) % 2 === 0;

          if (tile.terrain === 'water') {
            ctx.fillStyle = palette.waterEdge;
            ctx.fillRect(px, py, TILE_W, TILE_H);
            ctx.fillStyle = palette.water;
            ctx.fillRect(px + 3, py + 4, TILE_W - 6, TILE_H - 8);
            // Animated water shimmer
            const waveX = px + 14 + ((timeSec * 18 + x * 13) % 26);
            ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(waveX, py + 22);
            ctx.lineTo(waveX + 12, py + 22);
            ctx.stroke();
          } else if (tile.terrain === 'fertile') {
            ctx.fillStyle = checker ? palette.fertileA : palette.fertileB;
            ctx.fillRect(px, py, TILE_W, TILE_H);
            // Tiny wildflower / clover specks
            if (!tile.building && tile.decorationSeed > 0.45) {
              ctx.fillStyle = palette.snow ? '#cbd5e1' : '#a3e635';
              ctx.fillRect(px + 16, py + 18, 3, 3);
              ctx.fillRect(px + 42, py + 34, 3, 3);
            }
          } else if (tile.terrain === 'stone') {
            ctx.fillStyle = checker ? palette.meadowA : palette.meadowB;
            ctx.fillRect(px, py, TILE_W, TILE_H);
            if (!tile.building) {
              // Granite boulders
              ctx.fillStyle = palette.stone;
              ctx.beginPath();
              ctx.moveTo(px + 12, py + 38);
              ctx.lineTo(px + 22, py + 14);
              ctx.lineTo(px + 42, py + 16);
              ctx.lineTo(px + 52, py + 38);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = palette.stoneHi;
              ctx.beginPath();
              ctx.moveTo(px + 22, py + 14);
              ctx.lineTo(px + 34, py + 25);
              ctx.lineTo(px + 42, py + 16);
              ctx.closePath();
              ctx.fill();
            }
          } else if (tile.terrain === 'forest') {
            ctx.fillStyle = palette.forestFloor;
            ctx.fillRect(px, py, TILE_W, TILE_H);
            if (!tile.building) {
              // Cluster of 3 stylized oak/pine trees
              const treeOffsets = [
                [20, 26, 11],
                [42, 24, 10],
                [31, 38, 12],
              ];
              treeOffsets.forEach(([ox, oy, rad], idx) => {
                ctx.fillStyle = '#3f2e1d';
                ctx.fillRect(px + ox - 2, py + oy + 2, 4, 9);
                ctx.fillStyle = idx % 2 === 0 ? palette.treeA : palette.treeB;
                ctx.beginPath();
                ctx.arc(px + ox, py + oy - 3, rad, 0, Math.PI * 2);
                ctx.fill();
                if (palette.snow) {
                  ctx.fillStyle = '#e2e8f0';
                  ctx.beginPath();
                  ctx.arc(px + ox, py + oy - 6, rad * 0.6, Math.PI, 0);
                  ctx.fill();
                }
              });
            }
          } else {
            ctx.fillStyle = checker ? palette.meadowA : palette.meadowB;
            ctx.fillRect(px, py, TILE_W, TILE_H);
          }

          // Subtle hairline grid lines
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px, py, TILE_W, TILE_H);
        }
      }

      // Pass 2: Buildings (row-by-row for clean 2.5D vertical overlap)
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const tile = gs.grid[y][x];
          if (tile.building) {
            drawBuilding(ctx, tile.building, gs.grid, x * TILE_W, y * TILE_H, timeSec, palette.snow);

            // Spawn chimney smoke occasionally
            if (
              !tile.building.paused &&
              (tile.building.type === 'keep' ||
                tile.building.type === 'cottage' ||
                tile.building.type === 'tavern') &&
              Math.random() < 0.025 &&
              smokeRef.current.length < 45
            ) {
              smokeRef.current.push({
                x: x * TILE_W + TILE_W / 2 + 8,
                y: y * TILE_H + 8,
                vx: 5 + Math.random() * 4,
                vy: -12 - Math.random() * 6,
                life: 0,
                maxLife: 1.8 + Math.random(),
                size: 3 + Math.random() * 2,
              });
            }
          }
        }
      }

      // Pass 3: Villager Agents walking between homes and workplaces
      const simMultiplier = gs.phase === 'PLAYING' ? gs.speed : 0;
      for (const ag of agentsRef.current) {
        if (simMultiplier > 0) {
          const dx = ag.targetX - ag.x;
          const dy = ag.targetY - ag.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 4) {
            ag.goingToWork = !ag.goingToWork;
            ag.targetX = ag.goingToWork ? ag.workX : ag.homeX;
            ag.targetY = ag.goingToWork ? ag.workY : ag.homeY;
          } else {
            const step = ag.speed * simMultiplier * dt;
            ag.x += (dx / dist) * step;
            ag.y += (dy / dist) * step;
          }
        }

        const bob = simMultiplier > 0 ? Math.abs(Math.sin(timeSec * 8 + ag.speed)) * 1.8 : 0;
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(ag.x, ag.y + 3, 3.5, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
        // Body
        ctx.fillStyle = ag.tunicColor;
        ctx.fillRect(ag.x - 2.5, ag.y - 5 - bob, 5, 7);
        // Head
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.arc(ag.x, ag.y - 7 - bob, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pass 4: Chimney Smoke Particles
      smokeRef.current = smokeRef.current.filter((p) => {
        p.life += dt;
        if (p.life >= p.maxLife) return false;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = (1 - p.life / p.maxLife) * 0.45;
        ctx.fillStyle = `rgba(231, 229, 228, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + p.life * 2, 0, Math.PI * 2);
        ctx.fill();
        return true;
      });

      // Pass 5: Selected tile highlight
      const sel = selectedCoordsRef.current;
      if (sel) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(sel.x * TILE_W + 1.5, sel.y * TILE_H + 1.5, TILE_W - 3, TILE_H - 3);
      }

      // Pass 6: Hover & Placement Preview
      const hover = hoverTileRef.current;
      const tool = selectedToolRef.current;
      if (hover) {
        const px = hover.x * TILE_W;
        const py = hover.y * TILE_H;
        if (tool) {
          const check = canPlaceBuilding(gs, hover.x, hover.y, tool);
          ctx.fillStyle = check.valid ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.28)';
          ctx.fillRect(px, py, TILE_W, TILE_H);
          ctx.strokeStyle = check.valid ? '#10b981' : '#ef4444';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);

          // Live adjacency or placement label above hovered tile
          const adj = check.valid ? getAdjacencySummary(gs.grid, hover.x, hover.y, tool) : null;
          const label = check.valid
            ? adj && adj.reasons.length > 0
              ? adj.reasons[0]
              : `Build ${BUILDINGS[tool].name}`
            : check.reason || 'Blocked';

          ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
          const tw = ctx.measureText(label).width + 14;
          const bx = Math.max(4, Math.min(WORLD_W - tw - 4, px + TILE_W / 2 - tw / 2));
          const by = Math.max(4, py - 24);
          ctx.fillStyle = 'rgba(28, 25, 23, 0.92)';
          ctx.fillRect(bx, by, tw, 20);
          ctx.strokeStyle = check.valid ? '#10b981' : '#ef4444';
          ctx.lineWidth = 1;
          ctx.strokeRect(bx, by, tw, 20);
          ctx.fillStyle = '#f5f5f4';
          ctx.textAlign = 'center';
          ctx.fillText(label, bx + tw / 2, by + 13.5);
        } else {
          ctx.strokeStyle = 'rgba(245, 245, 244, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
        }
      }

      // Pass 7: Floating resource popups
      const nowMs = Date.now();
      for (const pop of popupsRef.current) {
        const age = (nowMs - pop.createdAt) / 1000;
        if (age < 0 || age > 1.8) continue;
        const alpha = 1 - age / 1.8;
        const px = (pop.x + 0.5) * TILE_W;
        const py = pop.y * TILE_H - age * 22;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0c0a09';
        ctx.fillText(pop.text, px + 1, py + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, px, py);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div ref={containerRef} className="relative flex-1 w-full h-full overflow-hidden bg-stone-950 select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          hoverTileRef.current = null;
          dragRef.current.active = false;
        }}
        onWheel={handleWheel}
        onContextMenu={(e) => {
          e.preventDefault();
          onCancelTool();
        }}
        className={`w-full h-full block ${selectedTool ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
      />

      {/* Active Build Tool Hint */}
      {selectedTool && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-stone-900/95 border border-amber-500/40 px-4 py-1.5 rounded-md flex items-center gap-3 shadow-lg">
          <span className="text-xs font-medium text-stone-100 whitespace-nowrap">
            Placing {BUILDINGS[selectedTool].name} — Click a valid tile or right-click to cancel
          </span>
        </div>
      )}

      {/* Subtle Camera Controls */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-stone-900/90 border border-stone-700/70 rounded-md p-1">
        <button
          type="button"
          onClick={() => adjustZoom(-0.15)}
          aria-label="Zoom out"
          className="p-2 text-stone-300 hover:text-stone-50 hover:bg-stone-800 rounded transition-colors"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="px-2 text-xs font-mono tabular-nums text-stone-300 whitespace-nowrap">
          {zoomLabel}%
        </span>
        <button
          type="button"
          onClick={() => adjustZoom(0.15)}
          aria-label="Zoom in"
          className="p-2 text-stone-300 hover:text-stone-50 hover:bg-stone-800 rounded transition-colors"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={fitCamera}
          aria-label="Center valley"
          className="p-2 text-stone-300 hover:text-stone-50 hover:bg-stone-800 rounded transition-colors"
        >
          <LocateFixed className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
