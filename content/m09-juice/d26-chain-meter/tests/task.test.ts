import { expect } from 'expect';
import { fakeContext } from '@blockfall/kit';
import { CELL, CHAIN_COLORS, FX_CAPTION_Y, FX_GRAVITY, FX_PIECE_LIFE, FX_SHARD_LIFE, METER_X, METER_Y, TEXT_COLOR } from '../src/config.js';
import * as fxFile from '../src/fx.js';

const T_DOWN = [
  [0, 0, 0],
  [1, 1, 1],
  [0, 1, 0],
];
const BLUE = '#5aa9e6';
const lower = (s) => String(s).trim().toLowerCase();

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
/** A random that hands out these numbers in turn, round and round. */
function sequence(values) {
  let i = 0;
  const random = () => values[i++ % values.length];
  random.calls = () => i;
  return random;
}
const shards = (fx) => fx.items.filter((item) => item.kind === 'shard');
/** The size in pixels named in a font such as '800 24px system-ui'. */
const sizeOf = (font) => Number(/(\d+(?:\.\d+)?)px/.exec(font)[1]);
/** Draw the meters for a game with this combo and chain, and return what was written. */
function meters(combo, chain, time = 0) {
  const ctx = fakeContext();
  fxFile.drawMeters(ctx, { combo, backToBack: chain }, time);
  return ctx.texts;
}
const chainText = (texts) => texts.find((t) => /^x\d+$/.test(t.text));

// ---------- the three look functions ----------

test('chainSize grows by 2 for each clear, up to 34', () => {
  expect([2, 3, 5, 10, 11, 50].map((n) => fxFile.chainSize(n))).toEqual([18, 20, 24, 34, 34, 34]);
}, { hint: 'chainSize(chain) is Math.min(14 + chain * 2, 34).' });

test('chainShake is nothing for a short chain, and never more than 4', () => {
  expect([0, 1, 2, 3, 6, 10, 11, 50].map((n) => fxFile.chainShake(n))).toEqual([0, 0, 0, 0.5, 2, 4, 4, 4]);
}, { hint: '(chain - 2) * 0.5, held between 0 and 4: Math.max keeps it from going below 0, and Math.min from going above 4.' });

test('chainColor heats up every three clears, and stops at the hottest', () => {
  expect([0, 2, 3, 5, 6, 8, 9, 12, 50].map((n) => fxFile.chainColor(n))).toEqual([
    CHAIN_COLORS[0],
    CHAIN_COLORS[0],
    CHAIN_COLORS[1],
    CHAIN_COLORS[1],
    CHAIN_COLORS[2],
    CHAIN_COLORS[2],
    CHAIN_COLORS[3],
    CHAIN_COLORS[3],
    CHAIN_COLORS[3],
  ]);
}, { hint: 'The index is Math.floor(chain / 3), and Math.min keeps it at CHAIN_COLORS.length - 1 or below.' });

// ---------- drawMeters ----------

test('with no combo and no chain, the meters draw nothing', () => {
  expect(meters(0, 0)).toEqual([]);
  expect(meters(1, 1)).toEqual([]);
}, { hint: 'Each meter is only drawn from 2 upwards. A combo or chain of 1 is not shown.' });

test('the combo is shown from 2 upwards, beside the well', () => {
  const texts = meters(4, 0);
  expect(texts.length).toBe(1);
  expect({ text: texts[0].text, x: texts[0].x, y: texts[0].y, align: texts[0].align }).toEqual({ text: '4 COMBO', x: METER_X, y: METER_Y + 44, align: 'center' });
  expect(texts[0].color).toBe(lower(TEXT_COLOR));
}, { hint: 'Add drawMeters(ctx, game, time) to src/fx.js and export it. When game.combo >= 2: ctx.textAlign = \'center\', ctx.fillStyle = TEXT_COLOR, and fillText(`${game.combo} COMBO`, METER_X, METER_Y + 44).' });

test('the chain is shown from 2 upwards, with its label', () => {
  const texts = meters(0, 2);
  expect(texts.map((t) => t.text).sort()).toEqual(['B2B', 'x2']);
  const label = texts.find((t) => t.text === 'B2B');
  expect({ x: label.x, y: label.y }).toEqual({ x: METER_X, y: METER_Y - 28 });
  const number = chainText(texts);
  expect({ x: number.x, y: number.y, align: number.align }).toEqual({ x: METER_X, y: METER_Y, align: 'center' });
}, { hint: 'When game.backToBack >= 2: the label \'B2B\' at (METER_X, METER_Y - 28), and the text `x${chain}` at (METER_X + dx, METER_Y + dy). A chain of 2 has no shake, so dx and dy are 0.' });

test('the two meters do not depend on each other', () => {
  expect(meters(3, 5).map((t) => t.text).sort()).toEqual(['3 COMBO', 'B2B', 'x5']);
  expect(meters(1, 5).map((t) => t.text).sort()).toEqual(['B2B', 'x5']);
  expect(meters(6, 1).map((t) => t.text)).toEqual(['6 COMBO']);
}, { hint: 'Two separate ifs, one for the combo and one for the chain.' });

test('the chain\'s number grows with the chain', () => {
  expect([2, 5, 10, 30].map((chain) => sizeOf(chainText(meters(0, chain)).font))).toEqual([18, 24, 34, 34]);
}, { hint: 'Set ctx.font with the size from chainSize(chain) in it, such as `800 ${chainSize(chain)}px system-ui, sans-serif`, before drawing the number.' });

test('the chain\'s label and number are in the chain\'s colour', () => {
  for (const chain of [2, 4, 7, 20]) {
    const texts = meters(0, chain);
    expect(chainText(texts).color).toBe(lower(fxFile.chainColor(chain)));
    expect(texts.find((t) => t.text === 'B2B').color).toBe(lower(fxFile.chainColor(chain)));
  }
}, { hint: 'ctx.fillStyle = chainColor(chain) for both the label and the number.' });

test('a long chain shakes: its number moves with time, within its limit', () => {
  const places = new Set();
  for (let time = 0; time < 2000; time += 50) {
    const number = chainText(meters(0, 8, time));
    const dx = number.x - METER_X;
    const dy = number.y - METER_Y;
    expect(Math.abs(dx)).toBeLessThanOrEqual(fxFile.chainShake(8) + 1e-9);
    expect(Math.abs(dy)).toBeLessThanOrEqual(fxFile.chainShake(8) + 1e-9);
    places.add(`${dx.toFixed(3)},${dy.toFixed(3)}`);
  }
  expect(places.size).toBeGreaterThan(20);
  const at = chainText(meters(0, 8, 500));
  expect(at.x).toBeCloseTo(METER_X + 3 * Math.sin(500 / 37), 6);
  expect(at.y).toBeCloseTo(METER_Y + 3 * Math.cos(500 / 53), 6);
}, { hint: 'dx = chainShake(chain) * Math.sin(time / 37) and dy = chainShake(chain) * Math.cos(time / 53). The number is drawn at (METER_X + dx, METER_Y + dy).' });

test('a chain of 2 does not shake, and the label and the combo never do', () => {
  for (const time of [0, 130, 777]) {
    expect(chainText(meters(0, 2, time)).x).toBe(METER_X);
    const texts = meters(5, 9, time);
    expect(texts.find((t) => t.text === 'B2B').x).toBe(METER_X);
    expect(texts.find((t) => t.text === '5 COMBO').x).toBe(METER_X);
  }
}, { hint: 'Only the chain\'s number is moved by dx and dy.' });

test('drawMeters only reads the game', () => {
  const game = { combo: 3, backToBack: 4 };
  fxFile.drawMeters(fakeContext(), game, 100);
  expect(game).toEqual({ combo: 3, backToBack: 4 });
}, { hint: 'The meters are a picture of the game. They change nothing in it.' });

// ---------- the shatter ----------

test('a broken chain starts shards: four for each clear it had, up to 32', () => {
  const counts = [0, 1, 2, 3, 8, 20].map((broke) => {
    const fx = fxFile.createFx(sequence([0.5]));
    fxFile.addLandingFx(fx, note({ rows: 1, combo: 1, broke }));
    return shards(fx).length;
  });
  expect(counts).toEqual([0, 0, 8, 12, 32, 32]);
}, { hint: 'In addLandingFx: if landing.broke >= 2, push Math.min(landing.broke * 4, 32) shards. A chain of 1 was never shown, so it has nothing to shatter.' });

test('each shard starts at the meter, with speeds from fx.random', () => {
  const random = sequence([0.75, 0.2, 0.25, 1]);
  const fx = fxFile.createFx(random);
  fxFile.addLandingFx(fx, note({ rows: 1, combo: 1, broke: 2 }));
  const [first, second] = shards(fx);
  expect(first).toEqual({ kind: 'shard', x: METER_X, y: METER_Y, vx: expect.closeTo(0.1, 9), vy: expect.closeTo(-0.07, 9), color: fxFile.chainColor(2), age: 0, life: FX_SHARD_LIFE });
  expect(second.vx).toBeCloseTo(-0.1, 9);
  expect(second.vy).toBeCloseTo(-0.35, 9);
  expect(random.calls()).toBe(16); // eight shards, two numbers each
}, { hint: 'vx is (fx.random() - 0.5) * 0.4 and vy is -fx.random() * 0.35, with vx asked for first. Use fx.random, the one the effects were created with, not Math.random.' });

test('shards take the colour of the chain that broke', () => {
  const fx = fxFile.createFx(sequence([0.5]));
  fxFile.addLandingFx(fx, note({ rows: 2, combo: 1, broke: 9 }));
  expect(shards(fx).every((s) => s.color === fxFile.chainColor(9))).toBe(true);
}, { hint: 'color: chainColor(landing.broke).' });

test('the other effects are still started, before the shards', () => {
  const fx = fxFile.createFx(sequence([0.5]));
  fxFile.addLandingFx(fx, note({ rows: 2, combo: 3, broke: 4 }));
  expect(fx.items[0].text).toBe('DOUBLE');
  expect(fx.items.filter((item) => item.kind === 'text')).toHaveLength(1);
  expect(fx.items[1].kind).toBe('shard');
  expect(shards(fx).length).toBe(16);
  const spin = fxFile.createFx(sequence([0.5]));
  fxFile.addLandingFx(spin, note({ spin: 'full', rows: 2, combo: 1, chain: 1 }));
  expect(spin.items.map((item) => item.kind)).toEqual(['piece', 'text']);
}, { hint: 'The shards are added after the piece and the text. Nothing about those two changes.' });

test('a shard moves by its speed, and gravity changes its speed', () => {
  const fx = fxFile.createFx();
  fx.items.push({ kind: 'shard', x: 10, y: 100, vx: 0.2, vy: -0.3, color: '#fff', age: 0, life: FX_SHARD_LIFE });
  fxFile.updateFx(fx, 100);
  const [shard] = fx.items;
  expect(shard.x).toBeCloseTo(30, 9);
  expect(shard.y).toBeCloseTo(70, 9); // moved with the speed it had
  expect(shard.vy).toBeCloseTo(-0.3 + FX_GRAVITY * 100, 9);
  expect(shard.vx).toBe(0.2);
  expect(shard.age).toBe(100);
}, { hint: 'In updateFx, for a shard: x += vx * dt, then y += vy * dt, then vy += FX_GRAVITY * dt. Move first, with the speed it has, and change the speed afterwards.' });

test('a shard rises, slows, and falls', () => {
  const fx = fxFile.createFx();
  fx.items.push({ kind: 'shard', x: 0, y: 0, vx: 0, vy: -0.3, color: '#fff', age: 0, life: 100000 });
  const heights = [];
  for (let i = 0; i < 40; i++) {
    fxFile.updateFx(fx, 16);
    heights.push(fx.items[0].y);
  }
  const top = Math.min(...heights);
  expect(top).toBeLessThan(0); // it went up
  expect(heights[heights.length - 1]).toBeGreaterThan(top); // and came back down
  expect(fx.items[0].vy).toBeGreaterThan(0);
}, { hint: 'Gravity is added to vy on every update, so an upward speed shrinks, passes zero, and becomes a fall.' });

test('shards are dropped when their life is up, and other effects do not move', () => {
  const fx = fxFile.createFx(sequence([0.5]));
  fxFile.addLandingFx(fx, note({ spin: 'full', rows: 1, combo: 1, broke: 2 }));
  const piece = fx.items.find((item) => item.kind === 'piece');
  const text = fx.items.find((item) => item.kind === 'text');
  fxFile.updateFx(fx, FX_SHARD_LIFE);
  expect(shards(fx)).toEqual([]);
  expect({ x: piece.x, y: piece.y }).toEqual({ x: 3 * CELL, y: 10 * CELL });
  expect(text.y).toBe(FX_CAPTION_Y);
  expect(piece.age).toBe(FX_SHARD_LIFE);
  expect(FX_PIECE_LIFE).toBeGreaterThan(FX_SHARD_LIFE);
}, { hint: 'Only shards are moved. Every effect is still aged, and dropped when its age reaches its life.' });

test('a shard is painted as a small square where it is, fading', () => {
  const fx = fxFile.createFx();
  fx.items.push({ kind: 'shard', x: 40, y: 50, vx: 0, vy: 0, color: '#ff5a4d', age: FX_SHARD_LIFE / 4, life: FX_SHARD_LIFE });
  const ctx = fakeContext();
  fxFile.drawFx(ctx, fx);
  expect(ctx.colorAt(41, 51)).toBe('#ff5a4d');
  expect(ctx.colorAt(43.5, 53.5)).toBe('#ff5a4d');
  expect(ctx.colorAt(45, 51)).toBe(null); // 4 pixels wide
  expect(ctx.colorAt(41, 49)).toBe(null); // and it has not floated up
  expect(ctx.alphaAt(41, 51)).toBeCloseTo(0.75, 6);
  expect(ctx.globalAlpha).toBe(1);
}, { hint: 'In drawFx, for a shard: ctx.fillStyle = item.color and fillRect(item.x, item.y, 4, 4). It uses the fade, and not the rise.' });

test('text and pieces are still painted as they were', () => {
  const fx = fxFile.createFx(sequence([0.5]));
  fxFile.addLandingFx(fx, note({ spin: 'full', rows: 2, combo: 1, chain: 1 }));
  const ctx = fakeContext();
  fxFile.drawFx(ctx, fx);
  expect(ctx.texts.map((t) => t.text)).toEqual(['T-SPIN DOUBLE']);
  expect(ctx.colorAt(3 * CELL + CELL / 2 + 3, 10 * CELL + CELL / 2 + 3)).toBe(BLUE);
}, { hint: 'Each kind of effect has its own if in drawFx. Adding the shard\'s should not change the other two.' });
