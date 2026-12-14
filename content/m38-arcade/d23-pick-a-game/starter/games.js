// The same four rooms you played earlier. All use the current workspace.
import { open as solo } from './solo.js';
import { open as practice } from './powerPlay.js';
import { open as pair } from './faceoff.js';
import { open as arena } from './crowd.js';
import * as goals from './src/goals.js';
import * as splits from './src/splits.js';
import * as garbage from './src/garbage.js';
import * as climb from './src/climb.js';
import * as charge from './src/charge.js';
import * as bank from './src/bank.js';
import * as surge from './src/surge.js';
import * as zone from './src/zone.js';
import * as duel from './src/duel.js';
import * as pilot from './src/pilot.js';
import * as royale from './src/royale.js';
import * as pool from './src/pool.js';
import * as target from './src/target.js';
import * as report from './src/report.js';
import * as results from './src/results.js';

export const games = [
  {
    id: 'sprint',
    group: 'solo',
    title: 'Sprint',
    detail: '40 lines',
    face: 'speed',
    mood: 'smug',
    color: '#83ffe7',
    sky: '#10788e',
    caption: 'Clear forty lines as fast as you can. Chase your best splits on the same seed.',
  },
  {
    id: 'blitz',
    group: 'solo',
    title: 'Blitz',
    detail: '2 minutes',
    face: 'master',
    mood: 'hype',
    color: '#ffd477',
    sky: '#b94d4b',
    caption: 'Two minutes for the highest score. Link spins and keep the chain alive.',
  },
  {
    id: 'dig',
    group: 'solo',
    title: 'Dig',
    detail: '20 rows',
    face: 'perfect',
    mood: 'focus',
    color: '#8ccaff',
    sky: '#375dc5',
    caption: 'Uncover the gaps and clear twenty garbage rows. Clean lines alone won’t count.',
  },
  {
    id: 'survival',
    group: 'solo',
    title: 'Survival',
    detail: 'Rising floor',
    face: 'counter',
    mood: 'stun',
    color: '#ff987f',
    sky: '#be375b',
    caption: 'The floor keeps rising. Clear a line to delay the next wave for one more turn.',
  },
  {
    id: 'marathon',
    group: 'solo',
    title: 'Marathon',
    detail: '150 lines',
    face: 'stacker',
    mood: 'win',
    color: '#ffcb84',
    sky: '#ae5c39',
    caption: 'Reach 150 lines before the stack catches you. Gravity gets faster as you climb.',
  },
  {
    id: 'free',
    group: 'solo',
    title: 'Free play',
    detail: 'No timer',
    face: 'adaptive',
    mood: 'bliss',
    color: '#d5b9ff',
    sky: '#7045bb',
    caption: 'Set your own pace. Try an opener or rehearse a perfect clear in one drop.',
  },
  {
    id: 'zone',
    group: 'battle',
    title: 'Zone',
    detail: 'Practice',
    face: 'perfect',
    mood: 'bliss',
    color: '#a29fff',
    sky: '#5f38a9',
    caption: 'Trap cleared rows under the well. Start one drop away from a 25-line release.',
  },
  {
    id: 'duel',
    group: 'battle',
    title: 'Duel',
    detail: 'Head to head',
    face: 'master',
    mood: 'smug',
    color: '#ffd58a',
    sky: '#c14e56',
    caption: 'Face a rival or watch two bots trade attacks. Take the left seat at any time.',
  },
  {
    id: 'royale',
    group: 'battle',
    title: 'Battle royale',
    detail: '7 rivals',
    face: 'wide',
    mood: 'win',
    color: '#83fada',
    sky: '#1584a5',
    caption: 'Follow seven rivals to the last board standing. Take over or join as player eight.',
  },
];

export function openGame(screen) {
  if (screen.id === 'zone') practice(12, { charge, bank, surge, zone }, screen);
  else if (screen.id === 'duel') pair(16, { duel, pilot }, screen);
  else if (screen.id === 'royale')
    arena(22, { royale, pool: screen.measure?.(pool) ?? pool, target, report, results }, screen);
  else solo(4, { goals, splits, garbage, climb }, screen);
}
