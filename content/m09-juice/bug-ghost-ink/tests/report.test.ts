import { drawFx } from '../src/fx.js';
import { expect } from 'expect';

test(
  'Report · The score fades with the shards',
  () => {
    const opacity = [];
    const ctx = {
      globalAlpha: 1,
      fillRect() {
        opacity.push(this.globalAlpha);
      },
    };
    const shard = { kind: 'shard', x: 5, y: 8, color: 'blue', age: 75, life: 100 };
    drawFx(ctx, { items: [shard] });
    ctx.fillRect(1, 2, 40, 10);
    expect(opacity).toEqual([0.25, 1]);
  },
  { hint: 'Inspect the context after drawFx has returned.' },
);
