import { surge } from './src/surge.js';

// A single extra row crosses a tier.
const zone = { quarters: 4, power: 6, bank: Array(19).fill('line') };
console.log(surge(zone));
zone.bank.push('line');
console.log(surge(zone));
