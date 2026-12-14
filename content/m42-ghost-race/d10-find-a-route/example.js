import { poseKey } from './src/routes.js';

const piece = { row: 17, col: 3, rotation: 2 };
const turn = { piece, turned: true, kicked: false, path: 'CSC' };
console.log(poseKey(turn));
console.log(poseKey({ ...turn, turned: false, path: 'ADD' }));
