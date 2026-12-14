import { expect } from 'expect';
import { fakeContext } from '@blockfall/kit';
import { CELL, COLS, FX_CAPTION_Y, FX_PIECE_LIFE, FX_RISE, FX_TEXT_LIFE, TEXT_COLOR } from '../src/config.js';
import * as fxFile from '../src/fx.js';

const T_DOWN = [
  [0, 0, 0],
  [1, 1, 1],
  [0, 1, 0],
];
const BLUE = '#5aa9e6';
const HALF = CELL / 2;
const lower = (s) => String(s).trim().toLowerCase();
const ease = (p) => 1 - (1 - p) * (1 - p);

/** A landing note, as the game leaves it. */
const note = (over = {}) => ({
  kind: 'landing',
  type: 'T',
  shape: T_DOWN,
  color: BLUE,
  row: 10,
  col: 3,
  rows: 0,
  spin: 'none',
  combo: 0,
  chain: 0,
  broke: 0,
  perfect: false,
  points: 0,
  ...over,
});
const spinDouble = () => note({ spin: 'full', rows: 2, combo: 1, chain: 1 });
/** A fresh set of effects with one landing added. */
function after(landing) {
  const fx = fxFile.createFx();
  fxFile.addLandingFx(fx, landing);
  return fx;
}
const kinds = (fx) => fx.items.map((item) => item.kind);

// ---------- createFx and easeOut ----------

test('createFx returns an empty list of effects, and keeps its random', () => {
  const random = () => 0.5;
  const fx = fxFile.createFx(random);
  expect(fx.items).toEqual([]);
  expect(fx.random).toBe(random);
  expect(fxFile.createFx().random).toBe(Math.random);
  expect(fxFile.createFx().items).not.toBe(fxFile.createFx().items);
}, { hint: 'createFx(random = Math.random) returns { items: [], random }. Each call makes its own new list.' });

test('easeOut starts at 0, ends at 1, and is ahead in between', () => {
  expect(fxFile.easeOut(0)).toBe(0);
  expect(fxFile.easeOut(1)).toBe(1);
  expect(fxFile.easeOut(0.5)).toBeCloseTo(0.75, 10);
  expect(fxFile.easeOut(0.25)).toBeCloseTo(0.4375, 10);
  for (let p = 0.1; p < 1; p += 0.1) expect(fxFile.easeOut(p)).toBeGreaterThan(p);
}, { hint: 'easeOut(progress) is 1 - (1 - progress) * (1 - progress).' });

// ---------- addLandingFx ----------

test('an ordinary landing starts no effects', () => {
  expect(after(note()).items).toEqual([]);
}, { hint: 'No spin, and describeLanding has no lines: nothing is pushed.' });

test('a clear starts one caption above the well', () => {
  const fx = after(note({ rows: 2, combo: 1 }));
  expect(fx.items).toEqual([{ kind: 'text', text: 'DOUBLE', x: (COLS * CELL) / 2, y: FX_CAPTION_Y, age: 0, life: FX_TEXT_LIFE }]);
}, { hint: 'Show just the first line, centred at FX_CAPTION_Y. The preview reserves the space above the well.' });

test('a quad in a chain still has one headline', () => {
  const fx = after(note({ rows: 4, combo: 3, chain: 2 }));
  expect(fx.items.map(item => [item.text, item.y])).toEqual([['QUAD', FX_CAPTION_Y]]);
}, { hint: 'The next drill gives the counters their own space. Use only the first line of describeLanding here.' });

test('a perfect clear gets the headline even on a spin', () => {
  const fx = after({ ...spinDouble(), perfect: true });
  expect(kinds(fx)).toEqual(['piece', 'text']);
  expect(fx.items[1].text).toBe('PERFECT CLEAR');
}, { hint: 'Check landing.perfect before picking the first line.' });

test('a spin starts a floating piece first, then its words', () => {
  const fx = after(spinDouble());
  expect(kinds(fx)).toEqual(['piece', 'text']);
  expect(fx.items[0]).toEqual({ kind: 'piece', shape: T_DOWN, color: BLUE, x: 3 * CELL, y: 10 * CELL, age: 0, life: FX_PIECE_LIFE });
  expect(fx.items[1].text).toBe('T-SPIN DOUBLE');
}, { hint: 'When landing.spin is not \'none\', push { kind: \'piece\', shape, color, x, y, age: 0, life: FX_PIECE_LIFE } before the lines of text. Its x is landing.col * CELL and its y is landing.row * CELL.' });

test('a mini spin floats a piece too, and a spin that clears nothing still does', () => {
  expect(kinds(after(note({ spin: 'mini', rows: 1, combo: 1, chain: 1 })))).toEqual(['piece', 'text']);
  expect(kinds(after(note({ spin: 'full' })))).toEqual(['piece', 'text']);
}, { hint: 'Both \'mini\' and \'full\' count: test for spin !== \'none\'.' });

test('a new headline replaces only the old text, leaving the piece in flight', () => {
  const fx = after(spinDouble());
  const piece = fx.items[0];
  fxFile.addLandingFx(fx, note({ rows: 1, combo: 2 }));
  expect(kinds(fx)).toEqual(['piece', 'text']);
  expect(fx.items[0]).toBe(piece);
  expect(fx.items[1].text).toBe('SINGLE');
}, { hint: 'When a new caption arrives, filter out just the older text. Keep every other kind of item.' });

test('a quiet landing lets the current headline finish', () => {
  const fx = after(spinDouble());
  const text = fx.items[1];
  fxFile.addLandingFx(fx, note());
  expect(kinds(fx)).toEqual(['piece', 'text']);
  expect(fx.items[1]).toBe(text);
}, { hint: 'Only remove an old caption if there is another one to show.' });

test('addLandingFx does not change the note', () => {
  const landing = spinDouble();
  const before = JSON.stringify(landing);
  fxFile.addLandingFx(fxFile.createFx(), landing);
  expect(JSON.stringify(landing)).toBe(before);
}, { hint: 'The note is only read.' });

// ---------- updateFx ----------

test('updateFx makes every effect older', () => {
  const fx = after(spinDouble());
  fxFile.updateFx(fx, 100);
  expect(fx.items.map((item) => item.age)).toEqual([100, 100]);
  fxFile.updateFx(fx, 16);
  expect(fx.items.map((item) => item.age)).toEqual([116, 116]);
}, { hint: 'For each item in fx.items: item.age += dt.' });

test('updateFx drops an effect when its age reaches its life', () => {
  const fx = after(spinDouble()); // a piece that lives FX_PIECE_LIFE, and text that lives FX_TEXT_LIFE
  fxFile.updateFx(fx, FX_PIECE_LIFE - 1);
  expect(kinds(fx)).toEqual(['piece', 'text']);
  fxFile.updateFx(fx, 1);
  expect(kinds(fx)).toEqual(['text']);
  fxFile.updateFx(fx, FX_TEXT_LIFE - FX_PIECE_LIFE);
  expect(fx.items).toEqual([]);
}, { hint: 'After ageing them, keep only the effects whose age is still below their life: fx.items = fx.items.filter(…). An age equal to the life has finished.' });

test('updateFx leaves the lives alone, and copes with an empty list', () => {
  const fx = after(spinDouble());
  fxFile.updateFx(fx, 50);
  expect(fx.items.map((item) => item.life)).toEqual([FX_PIECE_LIFE, FX_TEXT_LIFE]);
  const empty = fxFile.createFx();
  fxFile.updateFx(empty, 1000);
  expect(empty.items).toEqual([]);
}, { hint: 'Only age changes. life is the length of the effect, and stays what it was.' });

// ---------- drawFx: text ----------

test('a new call-out is drawn solid, centred, where it started', () => {
  const ctx = fakeContext();
  fxFile.drawFx(ctx, after(note({ rows: 2, combo: 1 })));
  expect(ctx.texts.length).toBe(1);
  const [text] = ctx.texts;
  expect({ text: text.text, x: text.x, y: text.y, alpha: text.alpha, align: text.align }).toEqual({
    text: 'DOUBLE',
    x: (COLS * CELL) / 2,
    y: FX_CAPTION_Y,
    alpha: 1,
    align: 'center',
  });
  expect(text.color).toBe(lower(TEXT_COLOR));
}, { hint: 'For a text effect: ctx.fillStyle = TEXT_COLOR, ctx.textAlign = \'center\', and ctx.fillText(item.text, item.x, item.y - rise). At age 0 the rise is 0 and the alpha is 1.' });

test('a call-out fades and rises as it ages', () => {
  const fx = after(note({ rows: 2, combo: 1 }));
  for (const age of [300, 600, 900]) {
    fx.items[0].age = age;
    const ctx = fakeContext();
    fxFile.drawFx(ctx, fx);
    const progress = age / FX_TEXT_LIFE;
    expect(ctx.texts[0].alpha).toBeCloseTo(1 - progress, 6);
    expect(ctx.texts[0].y).toBeCloseTo(FX_CAPTION_Y - FX_RISE * ease(progress), 6);
  }
}, { hint: 'progress is item.age / item.life. The alpha is 1 - progress, and the rise is FX_RISE * easeOut(progress): the eased number for the movement, the plain one for the fade.' });

test('two quick clears never paint over each other', () => {
  const ctx = fakeContext();
  const fx = after(note({ rows: 4, combo: 3, chain: 2 }));
  fxFile.updateFx(fx, 30);
  fxFile.addLandingFx(fx, note({ rows: 3 }));
  fxFile.drawFx(ctx, fx);
  expect(ctx.texts.map(t => [t.text, t.y])).toEqual([['TRIPLE', FX_CAPTION_Y]]);
}, { hint: 'The newer caption starts at its own age zero. Only the old words go away.' });

// ---------- drawFx: the floating piece ----------

test('a floating piece is drawn half size, in its colour, where the piece locked', () => {
  const ctx = fakeContext();
  fxFile.drawFx(ctx, after(note({ spin: 'full' })));
  // T_DOWN has blocks at (1,0), (1,1), (1,2) and (2,1) of its box.
  for (const [r, c] of [[1, 0], [1, 1], [1, 2], [2, 1]]) {
    expect(ctx.colorAt(3 * CELL + c * HALF + 3, 10 * CELL + r * HALF + 3)).toBe(BLUE);
  }
  // The empty parts of the box are not painted.
  expect(ctx.colorAt(3 * CELL + 3, 10 * CELL + 3)).toBe(null);
  expect(ctx.colorAt(3 * CELL + 2 * HALF + 3, 10 * CELL + 2 * HALF + 3)).toBe(null);
  // And it is half size: a full cell's width to the right of its last block is clear.
  expect(ctx.colorAt(3 * CELL + 3 * HALF + 3, 10 * CELL + HALF + 3)).toBe(null);
}, { hint: 'With half = CELL / 2: for each 1 at row r, column c of item.shape, fillRect(item.x + c * half, item.y - rise + r * half, half - 1, half - 1), with ctx.fillStyle = item.color.' });

test('a floating piece fades and rises as it ages', () => {
  const fx = after(note({ spin: 'full' }));
  fx.items[0].age = FX_PIECE_LIFE / 2;
  const ctx = fakeContext();
  fxFile.drawFx(ctx, fx);
  const rise = FX_RISE * ease(0.5);
  const x = 3 * CELL + HALF + 3; // inside its middle block
  expect(ctx.colorAt(x, 10 * CELL + HALF - rise + 3)).toBe(BLUE);
  expect(ctx.alphaAt(x, 10 * CELL + HALF - rise + 3)).toBeCloseTo(0.5, 6);
  expect(ctx.colorAt(x, 10 * CELL + HALF + HALF + 3)).toBe(null); // it has left where it started
}, { hint: 'The piece uses the same progress, rise and alpha as the text: y - rise for where, 1 - progress for how solid.' });

test('each effect is drawn with its own fade', () => {
  const fx = after(spinDouble());
  fx.items[0].age = FX_PIECE_LIFE * 0.75; // the piece is nearly gone
  fx.items[1].age = FX_TEXT_LIFE * 0.25; // the text has barely started
  const ctx = fakeContext();
  fxFile.drawFx(ctx, fx);
  expect(ctx.texts[0].alpha).toBeCloseTo(0.75, 6);
  const rise = FX_RISE * ease(0.75);
  expect(ctx.alphaAt(3 * CELL + HALF + 3, 10 * CELL + HALF - rise + 3)).toBeCloseTo(0.25, 6);
}, { hint: 'Work out progress, and set ctx.globalAlpha, inside the loop, once for each effect.' });

test('drawFx puts globalAlpha back to 1, and changes no effect', () => {
  const fx = after(spinDouble());
  fxFile.updateFx(fx, 400);
  const before = JSON.stringify(fx.items);
  const ctx = fakeContext();
  fxFile.drawFx(ctx, fx);
  expect(ctx.globalAlpha).toBe(1);
  expect(JSON.stringify(fx.items)).toBe(before);
}, { hint: 'After the loop: ctx.globalAlpha = 1. Drawing only reads the effects; ageing them is updateFx\'s job.' });

test('drawFx draws nothing when there are no effects', () => {
  const ctx = fakeContext();
  fxFile.drawFx(ctx, fxFile.createFx());
  expect(ctx.texts).toEqual([]);
  expect(ctx.count('fillRect')).toBe(0);
  expect(ctx.globalAlpha).toBe(1);
}, { hint: 'With an empty list the loop does not run.' });
