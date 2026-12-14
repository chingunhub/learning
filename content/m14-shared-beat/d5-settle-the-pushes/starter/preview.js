import { createVaultStage } from './vault-stage.js';
import { parseRoom } from './src/room.js';
import { propose } from './src/intent.js';
import { resolve } from './src/resolve.js';

const level = { name: 'Push laboratory', rows: ['#####', '#@..#', '#...#', '#..E#', '#####'] };
const room = parseRoom(level.rows),
  lab = createVaultStage();
const trials = [
  {
    name: 'Together',
    actors: [11, 11],
    crates: [12],
    keys: ['R', 'R'],
    cue: 'Two actors push the same box east.',
  },
  {
    name: 'Crossed push',
    actors: [11, 7],
    crates: [12],
    keys: ['R', 'D'],
    cue: 'The two hands on one box disagree about its destination.',
  },
  {
    name: 'Crossing paths',
    actors: [11, 8],
    crates: [12],
    keys: ['R', 'D'],
    cue: 'A box and a walker both want the right-hand cell.',
  },
];
const bridge = { name: 'Two crates', rows: ['#######','#@...E#','#.....#','#######'] };
trials.push({ name:'Pinch', actors:[15,19], crates:[16,18], keys:['R','L'], cue:'Two different boxes aim for cell 17. Does the order of the plans matter?', stage:bridge, floor:parseRoom(bridge.rows) });
let selected = 0,
  applied;
function draw() {
  const t = trials[selected],
    before = { actors: t.actors, crates: t.crates };
  const plans = t.keys.map((key,i)=>propose(t.floor??room,before,i,key));
  const after = resolve(before,plans);
  const state = applied ? after : before;
  lab.draw(t.stage??level, t.floor??room, state, {
    plans:applied?[]:plans,
    caption:applied?'After resolution':'Echo '+t.keys[0]+'    ·    You '+t.keys[1]+'    ·    Proposed moves',
  });
  lab.status('Actors ' + state.actors.join(', ') + ' · Crate ' + state.crates.join(', '));
  lab.say(t.cue);
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(selected===i)));
  apply.textContent=applied?'Show plans':'Resolve beat';
}
const tabs=trials.map((t, i) =>
  lab.button(t.name, () => {
    selected = i;
    applied = false;
    draw();
  }),
);
const apply=lab.button('Resolve beat', () => {
  applied = !applied;
  draw();
});
draw();
