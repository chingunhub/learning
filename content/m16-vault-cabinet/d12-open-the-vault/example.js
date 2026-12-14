import { createCampaign, act } from './src/campaign.js';

// Walk through a one-move room twice.
const levels = [{ id: 'exit', rows: ['@E'], limit: 3, slots: 1 }];
const start = createCampaign(levels);
if (start) {
  const won = act(start, 'R');
  if (won) {
    const reset = act(won, 'restart');
    console.log(won.best, reset?.best);
  }
}
