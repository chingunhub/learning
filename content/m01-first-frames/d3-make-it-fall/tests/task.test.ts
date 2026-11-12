import { expect } from 'expect';
import { fakeAnimationFrame } from '@blockfall/kit';
import { DROP_INTERVAL, MAX_FRAME } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as loop from '../src/loop.js';

// A game with just what update needs, so these tests don't depend on anything else.
const makeGame = (dropInterval = 500) => ({
  grid: [],
  piece: { type: 'T', shape: [[1]], color: '#5aa9e6', row: 0, col: 3 },
  dropTimer: 0,
  dropInterval,
});

let raf;
beforeEach(() => {
  raf = fakeAnimationFrame();
});
afterEach(() => {
  raf.restore();
});

/** Start a loop and collect every dt it reports. */
function recordLoop() {
  const dts = [];
  loop.startLoop((dt) => dts.push(dt));
  return dts;
}

// ---------- startLoop ----------

test('startLoop asks the browser for a frame, and waits for it', () => {
  const dts = recordLoop();
  expect(raf.pending).toBe(1);
  expect(dts).toEqual([]);
}, { hint: 'startLoop ends by calling requestAnimationFrame(frame). It does not call onFrame or frame itself: the browser does that later.' });

test('each frame calls onFrame once and asks for the next frame', () => {
  const dts = recordLoop();
  raf.frame(1000);
  expect(dts.length).toBe(1);
  expect(raf.pending).toBe(1);
  raf.frame(1016);
  expect(dts.length).toBe(2);
  expect(raf.pending).toBe(1);
}, { hint: 'requestAnimationFrame books one call. Inside frame, call onFrame(dt) once, then book the next frame.' });

test('the loop keeps going', () => {
  const dts = recordLoop();
  for (let i = 0; i < 50; i++) raf.frame(1000 + i * 16);
  expect(dts.length).toBe(50);
  expect(raf.pending).toBe(1);
}, { hint: 'Every frame has to ask for the next one, not only the first.' });

test('the first frame has a dt of 0', () => {
  const dts = recordLoop();
  raf.frame(1000);
  expect(dts).toEqual([0]);
}, { hint: 'The first timestamp is not 0: here it is 1000. With no previous frame to measure from, dt is 0. What starting value of "last" could mean "no frame yet"?' });

test('dt is the time since the previous frame', () => {
  const dts = recordLoop();
  raf.frame(1000);
  raf.frame(1016);
  raf.frame(1050);
  raf.frame(1057);
  expect(dts).toEqual([0, 16, 34, 7]);
}, { hint: 'dt = now - last, and then last has to be updated for the next frame. Where is last declared, so that it survives between frames?' });

test('a frame longer than MAX_FRAME is counted as MAX_FRAME', () => {
  const dts = recordLoop();
  raf.frame(1000);
  raf.frame(1000 + MAX_FRAME + 5000);
  expect(dts[1]).toBe(MAX_FRAME);
}, { hint: 'Math.min gives the smaller of two numbers: the real difference, or MAX_FRAME.' });

test('after a long frame, dt is measured from the real time again', () => {
  const dts = recordLoop();
  raf.frame(1000);
  raf.frame(9000);
  raf.frame(9016);
  expect(dts).toEqual([0, MAX_FRAME, 16]);
}, { hint: 'Cap dt, not last. last should always become the real timestamp of this frame.' });

test('two loops keep separate time', () => {
  const first = [];
  loop.startLoop((dt) => first.push(dt));
  raf.frame(1000);
  raf.frame(1020);
  const second = [];
  loop.startLoop((dt) => second.push(dt));
  raf.frame(1040);
  expect(first).toEqual([0, 20, 20]);
  expect(second).toEqual([0]);
}, { hint: 'The last timestamp belongs to one loop. Declare it inside startLoop, not at the top of the file.' });

// ---------- update ----------

test('createGame is still there, with the drop timer fields', () => {
  const game = gameFile.createGame();
  expect(game.dropTimer).toBe(0);
  expect(game.dropInterval).toBe(DROP_INTERVAL);
  expect(game.piece.row).toBe(0);
}, { hint: 'createGame was supplied in the starter. Use "Reset file" on src/game.js if it has gone missing.' });

test('update saves time up in the drop timer', () => {
  const game = makeGame(500);
  gameFile.update(game, 120);
  expect(game.dropTimer).toBe(120);
  gameFile.update(game, 80);
  expect(game.dropTimer).toBe(200);
  expect(game.piece.row).toBe(0);
}, { hint: 'Add dt to game.dropTimer. Nothing moves until the timer holds a whole dropInterval.' });

test('the piece drops one row when the timer reaches the interval', () => {
  const game = makeGame(500);
  gameFile.update(game, 499);
  expect(game.piece.row).toBe(0);
  gameFile.update(game, 1);
  expect(game.piece.row).toBe(1);
}, { hint: 'Exactly 500 saved up is enough for a 500 ms drop: compare with >=, not >.' });

test('leftover time stays in the timer', () => {
  const game = makeGame(500);
  gameFile.update(game, 300);
  gameFile.update(game, 300);
  expect(game.piece.row).toBe(1);
  expect(game.dropTimer).toBe(100);
}, { hint: '300 + 300 = 600. A drop costs 500, so 100 is left. Take the interval off the timer; do not set the timer to 0.' });

test('one long frame can drop several rows', () => {
  const game = makeGame(500);
  gameFile.update(game, 1700);
  expect(game.piece.row).toBe(3);
  expect(game.dropTimer).toBe(200);
}, { hint: '1700 ms pays for three 500 ms drops with 200 left. An if pays once; what keeps paying while there is enough?' });

test('update reads the interval from the game', () => {
  const game = makeGame(100);
  gameFile.update(game, 250);
  expect(game.piece.row).toBe(2);
  expect(game.dropTimer).toBe(50);
}, { hint: 'Use game.dropInterval, not DROP_INTERVAL. The speed changes later in the game, and the preview buttons change it now.' });

test('only the row changes', () => {
  const game = makeGame(500);
  gameFile.update(game, 1200);
  expect(game.piece.col).toBe(3);
  expect(game.piece.shape).toEqual([[1]]);
  expect(game.piece.row).toBe(2);
}, { hint: 'Gravity moves the piece down: row + 1. The column and the shape stay as they are.' });

test('the same 3 seconds give the same fall at any frame rate', () => {
  const fall = (frameMs) => {
    const game = makeGame(500);
    // Whole frames first, then whatever is left of the 3000 ms.
    let left = 3000;
    while (left > 0) {
      const dt = Math.min(frameMs, left);
      gameFile.update(game, dt);
      left -= dt;
    }
    return game.piece.row;
  };
  expect({ fps60: fall(16), fps144: fall(7), fps20: fall(50), oneFrame: fall(3000) }).toEqual({
    fps60: 6,
    fps144: 6,
    fps20: 6,
    oneFrame: 6,
  });
}, { hint: 'Every one of these feeds update exactly 3000 ms in total, so each must fall 6 rows. If they differ, time is being lost: check that leftover time is kept, and that a long frame pays for every drop it can.' });
