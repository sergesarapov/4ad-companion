import React, { useState, useRef, useEffect } from 'react';
import {
  Users,
  Pencil,
  DoorClosed,
  RotateCw,
  Eraser,
  Swords,
  TreePine,
  Mountain,
  Waves,
  Shuffle,
  Undo2,
} from 'lucide-react';
import { FaBridge } from 'react-icons/fa6';
import { generateDungeon } from '../utils/dungeonGenerator';
import { Grid, Position, DoorOrientation, CellValue, CellObject } from '../types';

const orientations: DoorOrientation[] = ['top', 'right', 'bottom', 'left'];

const COL_COUNT = 20;
const MAX_CELL = 24; // desktop size, unchanged
const MIN_CELL = 14; // below this, pinch-zoom is the better tool
const MAX_HISTORY = 50;
// Touch: a quick tap toggles one cell, press-and-hold then drag paints, and anything
// else (swipe, pinch) is left to the browser for scrolling and zooming.
const LONG_PRESS_MS = 250;
const TOUCH_SLOP_PX = 10;

/** Every cell on the straight line between two cells (Bresenham), endpoints included. */
const cellsBetween = (r0: number, c0: number, r1: number, c1: number): [number, number][] => {
  const cells: [number, number][] = [];
  const dr = Math.abs(r1 - r0);
  const dc = Math.abs(c1 - c0);
  const sr = r0 < r1 ? 1 : -1;
  const sc = c0 < c1 ? 1 : -1;
  let err = dc - dr;
  let [r, c] = [r0, c0];
  for (;;) {
    cells.push([r, c]);
    if (r === r1 && c === c1) return cells;
    const e2 = 2 * err;
    if (e2 > -dr) {
      err -= dr;
      c += sc;
    }
    if (e2 < dc) {
      err += dc;
      r += sr;
    }
  }
};

type DrawMode =
  | 'draw'
  | 'character'
  | 'door'
  | 'erase'
  | 'encounter'
  | 'searched'
  | 'forest'
  | 'mountain'
  | 'water'
  | 'bridge';

interface DungeonGridProps {
  grid: Grid;
  position?: Position | null;
  onGridUpdate: (gridOrUpdater: Grid | ((prevGrid: Grid) => Grid)) => void;
  onCharacterUpdate: (position: Position) => void;
  encounterCount?: number;
}

export const DungeonGrid: React.FC<DungeonGridProps> = ({
  grid,
  position = null,
  onGridUpdate,
  onCharacterUpdate,
  encounterCount = 0,
}) => {
  const [mode, setMode] = useState<DrawMode>('draw');
  const [doorOrientation, setDoorOrientation] = useState<DoorOrientation>('top');
  const [selectedEncounter, setSelectedEncounter] = useState<number>(1);
  const drawingValue = useRef<boolean>(false);
  // Drag-drawing state lives in refs: pointermove fires far more often than we want to re-render.
  const isDrawing = useRef<boolean>(false);
  const lastDrawnCell = useRef<string | null>(null);

  // Undo history: one snapshot per stroke / tap / generate.
  const history = useRef<Grid[]>([]);
  const [canUndo, setCanUndo] = useState<boolean>(false);

  const pushHistory = (): void => {
    history.current.push(grid);
    if (history.current.length > MAX_HISTORY) history.current.shift();
    setCanUndo(true);
  };

  const undo = (): void => {
    const previous = history.current.pop();
    if (previous) onGridUpdate(previous);
    setCanUndo(history.current.length > 0);
  };
  const undoRef = useRef(undo);
  undoRef.current = undo;

  // Cells shrink to fit narrow screens (down to MIN_CELL) so the whole map stays visible.
  const gridWrapperRef = useRef<HTMLDivElement>(null);
  const [cellSize, setCellSize] = useState<number>(MAX_CELL);

  useEffect(() => {
    const wrapper = gridWrapperRef.current;
    if (!wrapper || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const available = entry.contentRect.width;
      const fitted = Math.floor(available / (COL_COUNT + 1));
      setCellSize(Math.max(MIN_CELL, Math.min(MAX_CELL, fitted)));
    });
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  // Drawing over existing floor keeps its doors/encounters/terrain; erasing clears them.
  const paintCells = (cells: [number, number][]): void => {
    const targets = new Set(cells.map(([r, c]) => `${r}-${c}`));
    const value = drawingValue.current;
    onGridUpdate((prevGrid: Grid) =>
      prevGrid.map((row, rIndex) =>
        row.map((cell, cIndex) => {
          if (!targets.has(`${rIndex}-${cIndex}`)) return cell;
          return value && cell ? cell : value;
        }),
      ),
    );
  };

  const toggleDoor = (rowIndex: number, colIndex: number): void => {
    onGridUpdate((prevGrid: Grid) => {
      const newGrid: Grid = prevGrid.map((row, rIndex) =>
        row.map((cell, cIndex): CellValue => {
          if (rIndex === rowIndex && cIndex === colIndex) {
            const cellObj: CellObject = typeof cell === 'object' ? cell : {};
            // Toggle door state
            if (cellObj.door) {
              return { ...cellObj, door: null } as CellObject;
            } else {
              return { ...cellObj, door: doorOrientation } as CellObject;
            }
          }
          return cell;
        }),
      );
      return newGrid;
    });
  };

  const toggleEncounter = (rowIndex: number, colIndex: number): void => {
    onGridUpdate((prevGrid: Grid) => {
      const newGrid: Grid = prevGrid.map((row, rIndex) =>
        row.map((cell, cIndex): CellValue => {
          if (rIndex === rowIndex && cIndex === colIndex) {
            const cellObj: CellObject = typeof cell === 'object' ? cell : {};
            // Toggle encounter state
            if (cellObj.encounter === selectedEncounter) {
              return { ...cellObj, encounter: null } as CellObject;
            } else {
              return { ...cellObj, encounter: selectedEncounter } as CellObject;
            }
          }
          return cell;
        }),
      );
      return newGrid;
    });
  };

  const toggleForest = (rowIndex: number, colIndex: number): void => {
    onGridUpdate((prevGrid: Grid) => {
      const newGrid: Grid = prevGrid.map((row, rIndex) =>
        row.map((cell, cIndex): CellValue => {
          if (rIndex === rowIndex && cIndex === colIndex) {
            const cellObj: CellObject = typeof cell === 'object' ? cell : {};
            // Toggle forest state
            if (cellObj.terrain === 'forest') {
              return { ...cellObj, terrain: null } as CellObject;
            } else {
              return { ...cellObj, terrain: 'forest' } as CellObject;
            }
          }
          return cell;
        }),
      );
      return newGrid;
    });
  };

  const toggleMountain = (rowIndex: number, colIndex: number): void => {
    onGridUpdate((prevGrid: Grid) => {
      const newGrid: Grid = prevGrid.map((row, rIndex) =>
        row.map((cell, cIndex): CellValue => {
          if (rIndex === rowIndex && cIndex === colIndex) {
            const cellObj: CellObject = typeof cell === 'object' ? cell : {};
            // Toggle mountain state
            if (cellObj.terrain === 'mountain') {
              return { ...cellObj, terrain: null } as CellObject;
            } else {
              return { ...cellObj, terrain: 'mountain' } as CellObject;
            }
          }
          return cell;
        }),
      );
      return newGrid;
    });
  };

  const toggleWater = (rowIndex: number, colIndex: number): void => {
    onGridUpdate((prevGrid: Grid) => {
      const newGrid: Grid = prevGrid.map((row, rIndex) =>
        row.map((cell, cIndex): CellValue => {
          if (rIndex === rowIndex && cIndex === colIndex) {
            const cellObj: CellObject = typeof cell === 'object' ? cell : {};
            // Toggle water state
            if (cellObj.terrain === 'water') {
              return { ...cellObj, terrain: null } as CellObject;
            } else {
              return { ...cellObj, terrain: 'water' } as CellObject;
            }
          }
          return cell;
        }),
      );
      return newGrid;
    });
  };

  const toggleBridge = (rowIndex: number, colIndex: number): void => {
    onGridUpdate((prevGrid: Grid) => {
      const newGrid: Grid = prevGrid.map((row, rIndex) =>
        row.map((cell, cIndex): CellValue => {
          if (rIndex === rowIndex && cIndex === colIndex) {
            const cellObj: CellObject = typeof cell === 'object' ? cell : {};
            // Toggle bridge state
            if (cellObj.terrain === 'bridge') {
              return { ...cellObj, terrain: null } as CellObject;
            } else {
              return { ...cellObj, terrain: 'bridge' } as CellObject;
            }
          }
          return cell;
        }),
      );
      return newGrid;
    });
  };

  const toggleSearched = (rowIndex: number, colIndex: number): void => {
    onGridUpdate((prevGrid: Grid) => {
      const newGrid: Grid = prevGrid.map((row, rIndex) =>
        row.map((cell, cIndex): CellValue => {
          if (rIndex === rowIndex && cIndex === colIndex) {
            const cellObj: CellObject = typeof cell === 'object' ? cell : {};
            return { ...cellObj, searched: cellObj.searched ? null : true } as CellObject;
          }
          return cell;
        }),
      );
      return newGrid;
    });
  };

  const isStrokeMode = mode === 'draw' || mode === 'erase';

  const pendingTouch = useRef<{
    pointerId: number;
    row: number;
    col: number;
    x: number;
    y: number;
    timer: number;
  } | null>(null);
  const strokeIsTouch = useRef<boolean>(false);
  const activeTouches = useRef<Set<number>>(new Set());
  const [isTouchStroke, setIsTouchStroke] = useState<boolean>(false);
  const gridRef = useRef<HTMLDivElement>(null);

  const beginStroke = (rowIndex: number, colIndex: number): void => {
    pushHistory();
    isDrawing.current = true;
    drawingValue.current = mode === 'draw' ? !grid[rowIndex][colIndex] : false;
    lastDrawnCell.current = `${rowIndex}-${colIndex}`;
    paintCells([[rowIndex, colIndex]]);
  };

  const endStroke = (): void => {
    isDrawing.current = false;
    lastDrawnCell.current = null;
    strokeIsTouch.current = false;
    setIsTouchStroke(false);
  };

  const cancelPendingTouch = (): void => {
    if (pendingTouch.current) window.clearTimeout(pendingTouch.current.timer);
    pendingTouch.current = null;
  };

  // A touch stroke that turns into a pinch or scroll was never meant as drawing: revert it.
  const abortTouchStroke = (): void => {
    if (!isDrawing.current || !strokeIsTouch.current) return;
    endStroke();
    undoRef.current();
  };

  const handleCellPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    rowIndex: number,
    colIndex: number,
  ): void => {
    if (!isStrokeMode) return;

    if (e.pointerType === 'touch') {
      // Second finger down means pinch/pan, never drawing.
      if (activeTouches.current.size > 1) return;
      cancelPendingTouch();
      const timer = window.setTimeout(() => {
        pendingTouch.current = null;
        strokeIsTouch.current = true;
        setIsTouchStroke(true);
        beginStroke(rowIndex, colIndex);
        navigator.vibrate?.(10);
      }, LONG_PRESS_MS);
      pendingTouch.current = {
        pointerId: e.pointerId,
        row: rowIndex,
        col: colIndex,
        x: e.clientX,
        y: e.clientY,
        timer,
      };
      return;
    }

    // Mouse and pen draw immediately, as before.
    if (e.button > 0) return;
    beginStroke(rowIndex, colIndex);
  };

  // Touch pointers are captured by the cell they started on, so pointerenter never
  // fires on neighbours. Hit-test the pointer position instead, and fill in any cells
  // a fast swipe skipped between two move events.
  const handleGridPointerMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    const pending = pendingTouch.current;
    if (pending && pending.pointerId === e.pointerId) {
      // Moving before the long-press fires means the user is scrolling.
      if (Math.hypot(e.clientX - pending.x, e.clientY - pending.y) > TOUCH_SLOP_PX) {
        cancelPendingTouch();
      }
      return;
    }
    if (!isDrawing.current) return;
    const target = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>('[data-cell]');
    if (!target) return;
    const key = target.dataset.cell;
    if (!key || key === lastDrawnCell.current) return;
    const [rowIndex, colIndex] = key.split('-').map(Number);
    const [fromRow, fromCol] = (lastDrawnCell.current ?? key).split('-').map(Number);
    lastDrawnCell.current = key;
    paintCells(cellsBetween(fromRow, fromCol, rowIndex, colIndex));
  };

  // A touch released before the long-press fires is a tap: toggle just that cell.
  const handleGridPointerUp = (e: React.PointerEvent<HTMLDivElement>): void => {
    const pending = pendingTouch.current;
    if (!pending || pending.pointerId !== e.pointerId) return;
    cancelPendingTouch();
    beginStroke(pending.row, pending.col);
    endStroke();
  };

  useEffect(() => {
    // Capture phase on window, so the finger count is current before any cell handler runs.
    const onPointerDown = (e: PointerEvent): void => {
      if (e.pointerType !== 'touch') return;
      activeTouches.current.add(e.pointerId);
      if (activeTouches.current.size > 1) {
        cancelPendingTouch();
        abortTouchStroke();
      }
    };
    const onPointerUp = (e: PointerEvent): void => {
      if (e.pointerType === 'touch') activeTouches.current.delete(e.pointerId);
      // The browser cancels the pointer when it takes over for scrolling or zooming.
      if (e.type === 'pointercancel') {
        cancelPendingTouch();
        abortTouchStroke();
      }
      endStroke();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      cancelPendingTouch();
    };
  }, []);

  // Once a touch stroke is under way, stop the page from scrolling under the finger.
  // Needs a non-passive native listener; React's touchmove is passive.
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const onTouchMove = (e: TouchEvent): void => {
      if (isDrawing.current && strokeIsTouch.current && e.cancelable) e.preventDefault();
    };
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => el.removeEventListener('touchmove', onTouchMove);
  }, []);

  // Everything else is a tap. Acting on click (not pointerdown) means a finger that
  // lands on the map while scrolling the page doesn't place anything.
  const handleCellClick = (rowIndex: number, colIndex: number): void => {
    const tapActions: Partial<Record<DrawMode, (r: number, c: number) => void>> = {
      door: toggleDoor,
      encounter: toggleEncounter,
      forest: toggleForest,
      mountain: toggleMountain,
      water: toggleWater,
      bridge: toggleBridge,
      searched: toggleSearched,
    };
    if (mode === 'character') {
      onCharacterUpdate({ row: rowIndex, col: colIndex });
      return;
    }
    const action = tapActions[mode];
    if (action) {
      pushHistory();
      action(rowIndex, colIndex);
    }
  };

  // Ctrl/Cmd+Z undoes map edits, unless the user is typing somewhere.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return;
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return;
      if (el instanceof HTMLSelectElement || (el as HTMLElement | null)?.isContentEditable) return;
      if (history.current.length === 0) return;
      e.preventDefault();
      undoRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleDrawMode = (): void => setMode('draw');
  const toggleEraseMode = (): void => setMode('erase');
  const toggleCharacterMode = (): void => setMode('character');
  const toggleDoorMode = (): void => setMode('door');
  const toggleEncounterMode = (): void => setMode('encounter');
  const toggleForestMode = (): void => setMode('forest');
  const toggleMountainMode = (): void => setMode('mountain');
  const toggleWaterMode = (): void => setMode('water');
  const toggleBridgeMode = (): void => setMode('bridge');
  const toggleSearchedMode = (): void => setMode('searched');

  const rotateDoorOrientation = (): void => {
    setDoorOrientation((prev) => {
      const currentIndex = orientations.indexOf(prev);
      return orientations[(currentIndex + 1) % orientations.length];
    });
  };

  const handleGenerateDungeon = (): void => {
    pushHistory();
    const newGrid = generateDungeon();
    onGridUpdate(newGrid);
  };

  const ROW_COUNT = grid.length;
  // Markers, icons and door thickness scale with the cell.
  const markerFontSize = Math.max(9, Math.round(cellSize * 0.5));
  const smallIcon = Math.round(cellSize * 0.67);
  const largeIcon = Math.round(cellSize * 0.83);
  const doorThickness = cellSize >= 20 ? 4 : 3;

  const columnLabels = Array.from(
    { length: COL_COUNT },
    (_, i) => String.fromCharCode(65 + i), // A–T
  );

  const isCellObject = (cell: CellValue): cell is CellObject => {
    return typeof cell === 'object' && cell !== null;
  };

  return (
    <>
      <div className="ui-panel ui-panel--top dark:bg-gray-800 p-3 pb-0 sm:p-4 sm:pb-0 bg-gray-100 rounded-t mt-4">
        <div className="flex justify-between items-start gap-2">
          <h2 className="text-xl font-bold mb-2">Dungeon Map</h2>
          <div className="flex gap-2 shrink-0">
            <button
              className="inline-flex items-center justify-center py-2 px-3 rounded bg-gray-500 hover:bg-gray-600 text-white disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={undo}
              disabled={!canUndo}
              title="Undo (Ctrl/Cmd+Z)"
              aria-label="Undo"
            >
              <Undo2 size={16} />
            </button>
            <button
              className="font-bold py-2 px-4 rounded bg-purple-500 hover:bg-purple-700 text-white"
              onClick={handleGenerateDungeon}
            >
              <Shuffle className="inline-block mr-2 mb-1" size={16} />
              Generate
            </button>
          </div>
        </div>
        <div className="mb-3 mt-3 sm:mb-4 sm:mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              className={`inline-flex items-center justify-center font-bold py-3 px-3 rounded ${
                mode === 'draw' ? 'bg-blue-500 text-white' : 'bg-gray-300 text-gray-700'
              }`}
              onClick={toggleDrawMode}
              title="Draw"
            >
              <Pencil size={16} />
            </button>
            <button
              onClick={toggleEraseMode}
              className={`inline-flex items-center justify-center font-bold py-3 px-3 rounded ${
                mode === 'erase' ? 'bg-red-500 text-white' : 'bg-red-300 text-gray-700'
              }`}
              title="Erase"
            >
              <Eraser size={16} />
            </button>
            <div className="hidden sm:block h-8 w-[1px] bg-gray-400 dark:bg-gray-500"></div>
            <button
              className={`inline-flex items-center justify-center font-bold py-3 px-3 rounded ${
                mode === 'door' ? 'bg-blue-500 text-white' : 'bg-gray-300 text-gray-700'
              }`}
              onClick={toggleDoorMode}
              title="Door"
            >
              <DoorClosed size={16} />
            </button>
            <button
              className="inline-flex items-center justify-center bg-green-500 hover:bg-green-700 text-white font-bold py-3 px-3 rounded space-x-1"
              onClick={rotateDoorOrientation}
              title="Rotate Door"
            >
              <RotateCw size={16} />
              <div className="inline-block dark:bg-white bg-gray-700 relative justify-center w-4 h-4 border border-gray-400">
                <i
                  className="absolute w-full h-1 bg-amber-500 dark:bg-amber-800"
                  style={{
                    width:
                      doorOrientation === 'top' || doorOrientation === 'bottom' ? '100%' : '4px',
                    height:
                      doorOrientation === 'left' || doorOrientation === 'right' ? '100%' : '4px',
                    top:
                      doorOrientation === 'top'
                        ? 0
                        : doorOrientation === 'bottom'
                          ? 'calc(100% - 4px)'
                          : 0,
                    left:
                      doorOrientation === 'left'
                        ? 0
                        : doorOrientation === 'right'
                          ? 'calc(100% - 4px)'
                          : 0,
                  }}
                ></i>
              </div>
            </button>
            <div className="hidden sm:block h-8 w-[1px] bg-gray-400 dark:bg-gray-500"></div>
            <button
              className={`inline-flex items-center justify-center font-bold py-3 px-3 rounded ${
                mode === 'character' ? 'bg-blue-500 text-white' : 'bg-gray-300 text-gray-700'
              }`}
              onClick={toggleCharacterMode}
              title="Party"
            >
              <Users size={16} />
            </button>
            <div className="hidden sm:block h-8 w-[1px] bg-gray-400 dark:bg-gray-500"></div>
            <div className="inline-flex items-stretch">
              <button
                disabled={encounterCount <= 0}
                className={`inline-flex items-center justify-center font-bold rounded ${
                  mode === 'encounter' ? 'bg-blue-500 text-white' : 'bg-gray-300 text-gray-700'
                }`}
                onClick={toggleEncounterMode}
                title="Encounter"
              >
                <div className="py-3 px-3 ">
                  <Swords size={16} />
                </div>
                <select
                  disabled={encounterCount <= 0}
                  value={selectedEncounter}
                  onChange={(e) => setSelectedEncounter(Number(e.target.value))}
                  className="h-[100%] bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-r text-gray-700 dark:text-white px-2"
                  title="Select encounter number"
                >
                  {[...Array(encounterCount)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </button>
            </div>
            <div className="hidden sm:block h-8 w-[1px] bg-gray-400 dark:bg-gray-500"></div>
            <button
              className={`inline-flex items-center justify-center font-bold py-3 px-3 rounded ${
                mode === 'searched' ? 'bg-yellow-500 text-white' : 'bg-gray-300 text-gray-700'
              }`}
              onClick={toggleSearchedMode}
              title="Searched"
            >
              <span className="text-sm leading-none">S</span>
            </button>
            <div className="hidden sm:block h-8 w-[1px] bg-gray-400 dark:bg-gray-500"></div>
            <div className="flex flex-nowrap gap-2">
              <button
                className={`inline-flex items-center justify-center font-bold py-3 px-3 rounded ${
                  mode === 'forest' ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-700'
                }`}
                onClick={toggleForestMode}
                title="Forest"
              >
                <TreePine size={16} fill="currentColor" />
              </button>
              <button
                className={`inline-flex items-center justify-center font-bold py-3 px-3 rounded ${
                  mode === 'mountain' ? 'bg-gray-600 text-white' : 'bg-gray-300 text-gray-700'
                }`}
                onClick={toggleMountainMode}
                title="Mountain"
              >
                <Mountain size={16} fill="currentColor" />
              </button>
              <button
                className={`inline-flex items-center justify-center font-bold py-3 px-3 rounded ${
                  mode === 'water' ? 'bg-blue-500 text-white' : 'bg-gray-300 text-gray-700'
                }`}
                onClick={toggleWaterMode}
                title="Water"
              >
                <Waves size={16} fill="currentColor" />
              </button>
              <button
                className={`inline-flex items-center justify-center font-bold py-3 px-3 rounded ${
                  mode === 'bridge' ? 'bg-amber-600 text-white' : 'bg-gray-300 text-gray-700'
                }`}
                onClick={toggleBridgeMode}
                title="Bridge"
              >
                <FaBridge size={16} />
              </button>
            </div>
          </div>
          <p className="hidden [@media(pointer:coarse)]:block mt-2 text-xs text-gray-500 dark:text-gray-400">
            {isStrokeMode ? 'Tap a square, or hold then drag to draw' : 'Tap a square'} · swipe to
            scroll · pinch to zoom
          </p>
        </div>
      </div>
      {/* Grid */}
      <div
        ref={gridWrapperRef}
        className="ui-panel ui-panel--bottom dark:bg-gray-800 p-3 pt-0 sm:p-4 sm:pt-0 bg-gray-100 rounded-b overflow-x-auto"
      >
        <div
          ref={gridRef}
          className={`inline-grid select-none [-webkit-touch-callout:none] ${
            isTouchStroke ? 'outline outline-2 outline-offset-2 outline-blue-500' : ''
          }`}
          onPointerUp={handleGridPointerUp}
          onContextMenu={(e) => {
            // Long-press would otherwise open the browser's context menu mid-stroke.
            if (pendingTouch.current || strokeIsTouch.current) e.preventDefault();
          }}
          style={{
            gridTemplateColumns: `${cellSize}px repeat(${COL_COUNT}, ${cellSize}px)`,
            gridTemplateRows: `repeat(${ROW_COUNT}, ${cellSize}px) ${cellSize}px`,
          }}
          onPointerMove={handleGridPointerMove}
        >
          {grid.map((row, rowIndex) => (
            <React.Fragment key={rowIndex}>
              {/* Row number */}
              <div className="map-label flex items-center justify-center text-xs font-bold text-gray-500 dark:text-gray-400">
                {ROW_COUNT - rowIndex}
              </div>
              {row.map((cell, colIndex) => {
                const cellObj = isCellObject(cell) ? cell : {};
                return (
                  <div
                    key={`${rowIndex}-${colIndex}`}
                    data-cell={`${rowIndex}-${colIndex}`}
                    className={`map-cell border border-gray-300 cursor-pointer ${
                      cell
                        ? 'map-cell--floor dark:bg-white bg-gray-700'
                        : 'dark:bg-gray-800 bg-white'
                    } touch-manipulation relative`}
                    style={{ fontSize: markerFontSize }}
                    onPointerDown={(e) => handleCellPointerDown(e, rowIndex, colIndex)}
                    onClick={() => handleCellClick(rowIndex, colIndex)}
                  >
                    {cellObj.door && (
                      <i
                        className="absolute bg-amber-500 dark:bg-amber-800"
                        style={{
                          width:
                            cellObj.door === 'top' || cellObj.door === 'bottom'
                              ? '100%'
                              : doorThickness,
                          height:
                            cellObj.door === 'left' || cellObj.door === 'right'
                              ? '100%'
                              : doorThickness,
                          top: cellObj.door === 'bottom' ? `calc(100% - ${doorThickness}px)` : 0,
                          left: cellObj.door === 'right' ? `calc(100% - ${doorThickness}px)` : 0,
                        }}
                      ></i>
                    )}
                    {cellObj.searched && (
                      <div className="map-searched absolute inset-0 flex items-center justify-center font-bold text-yellow-400 dark:text-yellow-700">
                        S
                      </div>
                    )}
                    {cellObj.encounter && (
                      <div className="map-encounter absolute inset-0 flex items-center justify-center font-bold text-white dark:text-red-500">
                        {cellObj.encounter}
                      </div>
                    )}
                    {cellObj.terrain === 'forest' && (
                      <TreePine
                        size={smallIcon}
                        fill="currentColor"
                        className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-green-600 dark:text-green-400"
                      />
                    )}
                    {cellObj.terrain === 'mountain' && (
                      <Mountain
                        size={smallIcon}
                        fill="currentColor"
                        className="map-mountain absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-white dark:text-gray-400"
                      />
                    )}
                    {cellObj.terrain === 'water' && (
                      <>
                        <div className="map-water absolute inset-0 bg-blue-500 dark:bg-blue-400"></div>
                        <Waves
                          size={smallIcon}
                          fill="white"
                          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-white"
                        />
                      </>
                    )}
                    {cellObj.terrain === 'bridge' && (
                      <>
                        <div className="map-water absolute inset-0 bg-blue-500 dark:bg-blue-400"></div>
                        <FaBridge
                          size={largeIcon}
                          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-black"
                        />
                      </>
                    )}
                    {position && position.row === rowIndex && position.col === colIndex && (
                      <Users
                        size={largeIcon}
                        className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-amber-500 dark:text-red-500"
                      />
                    )}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
          {/* Empty corner cell */}
          <div className="map-label flex items-center justify-center text-xs font-bold text-gray-500 dark:text-gray-400"></div>
          {columnLabels.map((label) => (
            <div
              key={label}
              className="map-label flex items-center justify-center text-xs font-bold text-gray-500 dark:text-gray-400"
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    </>
  );
};
