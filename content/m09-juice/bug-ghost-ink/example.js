import { drawFx } from './src/fx.js';

const ctx = document.querySelector('canvas').getContext('2d');
ctx.fillStyle = '#ffd467';
ctx.fillRect(60, 30, 180, 28);

const shard = { kind: 'shard', x: 148, y: 73, color: '#5aa9e6', age: 75, life: 100 };
drawFx(ctx, { items: [shard] });

ctx.fillStyle = '#ffd467';
ctx.fillRect(60, 92, 180, 28);
console.log('Score opacity', ctx.globalAlpha);
