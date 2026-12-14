import { record } from './src/record.js';

// Two quiet ticks and one lost connection. Which ticks need entries?
const writer = record({ rule: 'Duel' }, 31);
if (writer) {
  writer.write(1, [null, null]);
  writer.lost(1);
  writer.write(2, [null, null]);
  writer.write(3, ['x', null]);
  console.log(writer.read());
}
