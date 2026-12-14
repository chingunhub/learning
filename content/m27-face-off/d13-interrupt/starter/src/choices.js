// Fixed boards for comparing decisions. No planned inputs live here.
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
import { receive } from './settle.js';
import { activate, emptyZone } from './charge.js';

export const positions = ['Hidden triple', 'Five incoming', 'Low ceiling', 'One square', 'Opening'];
export function scene(s, position) {
  const g = s.game;
  if (position === 'Hidden triple') {
    g.grid = boardFrom(['....#.....', '..........', '####.#####', '###..#####', '####.#####']);
    g.piece = createPiece('O');
    g.hold = 'T';
    g.queue.unshift('S', 'J', 'L');
  }
  if (position === 'Five incoming') {
    s.zone = emptyZone(6);
    receive(s, 'Tester', 5, 0);
  }
  if (position === 'Low ceiling') {
    s.zone = activate(emptyZone(12), 0);
    s.zone.bank = Array.from({ length: 21 }, () => Array(10).fill('#72beef'));
    s.zone.power = 14;
    g.grid = boardFrom(['ZZ........', '##....##..', '##....##..']).slice(-5);
    g.combo = 4;
    g.backToBack = 6;
    g.piece = createPiece('O');
    g.hold = 'O';
  }
  if (position === 'One square') {
    g.grid = boardFrom(['########..', '########..']);
    g.piece = createPiece('O');
  }
}
