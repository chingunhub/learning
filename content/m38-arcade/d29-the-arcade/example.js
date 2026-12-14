import { arcade } from './src/router.js';
let last;
const log = [];
const make = () => ({ end: () => log.push('end') });
const menu = (room, play) => { log.push('menu'); last = play; };
const dig = (room, leave) => { log.push('dig'); last = leave; };

const stop = arcade(make, menu, { dig });
last?.('dig');
const oldExit = last;
last?.();
last?.('dig');
oldExit?.();
console.log(log);
