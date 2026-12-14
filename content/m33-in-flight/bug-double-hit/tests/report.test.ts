import { receiver } from '../src/feedback.js';
import { expect } from 'expect';

test(
  'Report · A second impact with no second drop',
  () => {
    const play = receiver();
    const heard = [];
    const sound = (event) => heard.push(event.id);
    play(3, [{ id: 1 }, { id: 2 }], sound);
    play(3, [{ id: 2 }, { id: 3 }], sound);
    play(4, [{ id: 1 }], sound);
    play(3, [{ id: 4 }], sound);
    expect(heard).toEqual([1, 2, 3, 1]);
  },
  { hint: 'There is no need to change the event history or to give up retransmission.' },
);
