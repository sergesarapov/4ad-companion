import React, { useState } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { DungeonGrid } from '../src/components/DungeonGrid';
import { Grid } from '../src/types';

// jsdom has no PointerEvent, so Testing Library would drop pointerType/pointerId and
// every "touch" would look like a mouse.
if (!('PointerEvent' in window)) {
  class PointerEventStub extends MouseEvent {
    pointerId: number;
    pointerType: string;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
      this.pointerType = init.pointerType ?? 'mouse';
    }
  }
  (window as unknown as { PointerEvent: typeof PointerEventStub }).PointerEvent = PointerEventStub;
}

const emptyGrid = (): Grid => Array.from({ length: 4 }, () => Array(20).fill(false));

let latestGrid: Grid;

const Harness: React.FC<{ initial: Grid; encounterCount?: number }> = ({
  initial,
  encounterCount = 0,
}) => {
  const [grid, setGrid] = useState<Grid>(initial);
  latestGrid = grid;
  return (
    <DungeonGrid
      grid={grid}
      onGridUpdate={setGrid}
      onCharacterUpdate={jest.fn()}
      encounterCount={encounterCount}
    />
  );
};

const cell = (r: number, c: number) =>
  document.querySelector(`[data-cell="${r}-${c}"]`) as HTMLElement;

describe('DungeonGrid', () => {
  it('draws on pointer down and undoes the stroke', () => {
    render(<Harness initial={emptyGrid()} />);
    fireEvent.pointerDown(cell(1, 2));
    fireEvent.pointerUp(window);
    expect(latestGrid[1][2]).toBe(true);

    fireEvent.click(screen.getByLabelText('Undo'));
    expect(latestGrid[1][2]).toBe(false);
  });

  it('keeps encounter markers when drawing over existing floor', () => {
    const grid = emptyGrid();
    grid[0][0] = true;
    grid[0][1] = { encounter: 3 };
    render(<Harness initial={grid} encounterCount={3} />);
    // jsdom has no layout, so stand in for the browser's hit-testing during the drag.
    const hitTarget = { current: cell(0, 1) };
    document.elementFromPoint = jest.fn(() => hitTarget.current);

    // Stroke starts on an empty cell (so it draws), then drags across row 0.
    fireEvent.pointerDown(cell(0, 3));
    fireEvent.pointerMove(cell(0, 3));
    fireEvent.pointerUp(window);

    expect(latestGrid[0][3]).toBe(true);
    expect(latestGrid[0][2]).toBe(true); // skipped by the "fast swipe", filled in
    expect(latestGrid[0][1]).toEqual({ encounter: 3 });
  });

  it('places doors on tap only, not on touch-down', () => {
    const grid = emptyGrid();
    grid[1][1] = true;
    render(<Harness initial={grid} />);
    fireEvent.click(screen.getByTitle('Door'));

    fireEvent.pointerDown(cell(1, 1));
    expect(latestGrid[1][1]).toBe(true);

    fireEvent.click(cell(1, 1));
    expect(latestGrid[1][1]).toEqual({ door: 'top' });
  });

  it('can undo a generated dungeon', () => {
    const grid = emptyGrid();
    grid[3][3] = true;
    render(<Harness initial={grid} />);
    fireEvent.click(screen.getByText('Generate'));
    expect(latestGrid).not.toBe(grid);

    fireEvent.click(screen.getByLabelText('Undo'));
    expect(latestGrid).toEqual(grid);
  });

  describe('touch', () => {
    const touch = (id: number, x = 0, y = 0) => ({
      pointerType: 'touch',
      pointerId: id,
      clientX: x,
      clientY: y,
    });

    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('toggles a single cell on a quick tap', () => {
      render(<Harness initial={emptyGrid()} />);
      fireEvent.pointerDown(cell(1, 1), touch(1));
      expect(latestGrid[1][1]).toBe(false); // nothing until we know it was a tap
      fireEvent.pointerUp(cell(1, 1), touch(1));
      expect(latestGrid[1][1]).toBe(true);
    });

    it('draws after press-and-hold, then follows the finger', () => {
      render(<Harness initial={emptyGrid()} />);
      document.elementFromPoint = jest.fn(() => cell(1, 4));
      fireEvent.pointerDown(cell(1, 1), touch(1));
      act(() => jest.advanceTimersByTime(300));
      expect(latestGrid[1][1]).toBe(true);

      fireEvent.pointerMove(cell(1, 1), touch(1, 2, 0));
      fireEvent.pointerUp(cell(1, 1), touch(1));
      expect(latestGrid[1].slice(1, 5)).toEqual([true, true, true, true]);
    });

    it('treats moving before the hold as scrolling, drawing nothing', () => {
      render(<Harness initial={emptyGrid()} />);
      fireEvent.pointerDown(cell(1, 1), touch(1, 0, 0));
      fireEvent.pointerMove(cell(1, 1), touch(1, 0, 40));
      act(() => jest.advanceTimersByTime(300));
      fireEvent.pointerUp(cell(1, 1), touch(1, 0, 40));
      expect(latestGrid[1][1]).toBe(false);
      expect(screen.getByLabelText('Undo')).toBeDisabled();
    });

    it('reverts the stroke when a second finger starts a pinch', () => {
      render(<Harness initial={emptyGrid()} />);
      fireEvent.pointerDown(cell(1, 1), touch(1));
      act(() => jest.advanceTimersByTime(300));
      expect(latestGrid[1][1]).toBe(true);

      fireEvent.pointerDown(cell(3, 8), touch(2));
      expect(latestGrid[1][1]).toBe(false);
      expect(latestGrid[3][8]).toBe(false);
    });

    it('reverts the stroke when the browser takes over the gesture', () => {
      render(<Harness initial={emptyGrid()} />);
      fireEvent.pointerDown(cell(2, 2), touch(1));
      act(() => jest.advanceTimersByTime(300));
      fireEvent.pointerCancel(window, touch(1));
      expect(latestGrid[2][2]).toBe(false);
    });
  });
});
