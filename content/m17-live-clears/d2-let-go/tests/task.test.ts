import { expect } from 'expect';
import * as subject from '../src/resolve.js';
import { createGame, startGame, gameState, hardDrop } from '../engine/game.js';
import { createPiece } from '../engine/pieces.js';
function land(clear = true) {
  const g = createGame(() => 0.3);
  startGame(g);
  g.clearDelay = g.entryDelay = 0;
  g.piece = createPiece('O');
  g.queue.unshift('T');
  if (clear)
    for (const row of g.grid.slice(-2)) {
      row.fill('#fff');
      row[4] = row[5] = null;
    }
  hardDrop(g);
  return g;
}

test(
  'A single call finishes both waits with the original picture',
  () => {
    const g = land();
    const note = subject.release(g);
    expect(gameState(g)).toBe('playing');
    expect(g.piece.type).toBe('T');
    expect(note).toMatchObject({ rows: 2, type: 'O', perfect: true });
    expect(note.cells).toHaveLength(20);
    expect(note.cells[0]).toEqual({ row: 18, col: 0, color: '#fff' });
    expect(subject.release(g)).toBeNull();
  },
  { hint: 'Snapshot first. Re-read gameState after the first update to decide whether to enter.' },
);

test(
  'A placement skips clearing and uses a buffered turn only once',
  () => {
    const g = land(false);
    g.buffer.turn = 1;
    const original = g.events[0];
    const note = subject.release(g);
    expect(note).toEqual({ ...original, cells: [] });
    expect(note).not.toBe(original);
    expect(g.piece.rotation).toBe(1);
    expect(g.buffer.turn).toBe(0);
    expect(g.events).toEqual([]);
    expect(g.dropTimer).toBe(0);
  },
  { hint: 'The no-clear path already has a landing note and is waiting to enter.' },
);

test(
  'Pause and ordinary play leave clocks and pending events alone',
  () => {
    const g = land();
    g.paused = true;
    const before = JSON.stringify(g);
    expect(subject.release(g)).toBeNull();
    expect(JSON.stringify(g)).toBe(before);
    const playing = createGame();
    startGame(playing);
    playing.events.push({ kind: 'sentinel' });
    playing.dropTimer = 300;
    const untouched = JSON.stringify(playing);
    expect(subject.release(playing)).toBeNull();
    expect(JSON.stringify(playing)).toBe(untouched);
  },
  {
    hint: 'gameState gives pause priority over clearing. Do an early return before draining anything.',
  },
);

test(
  'An entry with no note returns null and a late block-out still pays',
  () => {
    const early = land(false);
    early.events = [];
    expect(subject.release(early)).toBeNull();
    expect(gameState(early)).toBe('playing');
    const g = land();
    g.grid[18][0] = null;
    g.grid[0][4] = 'stone';
    expect(subject.release(g).rows).toBe(1);
    expect(gameState(g)).toBe('over');
  },
  { hint: 'Once inside a landing, drain the final note even if the spawn fails.' },
);
