import { lifetime } from './src/lifetime.js';
const done = [];
const room = lifetime({});
room.own(() => done.push('canvas'));
room.own(() => done.push('worker'));
room.end();
room.end();
console.log(done);
