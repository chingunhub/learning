import { settleRatings } from './src/rating.js';

export function ratings(api) {
  api.ratings = true;
  const { data, roster, save } = api.league;
  return {
    finish(room) {
      const result = settleRatings(room, roster);
      if (!result) return;
      room.scorecard = result;
      data.results.unshift(result);
      data.results.length = Math.min(48, data.results.length);
      save();
    },
    view(client, room, dataOut) {
      if (room?.scorecard) dataOut.rating = room.scorecard;
      if (dataOut.phase === 'idle') dataOut.recent = data.results.slice(0, 8);
    },
  };
}
