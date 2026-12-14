import { passes } from './src/ticket.js';

// A pretend ticket and two attempts to reclaim the same seat.
const desk = passes(() => 'practice');
if (desk) {
  const token = desk.issue('east');
  desk.hold('east', 1200);
  console.log(desk.claim(token, 1199));
  console.log(desk.claim(token, 1199));
}
