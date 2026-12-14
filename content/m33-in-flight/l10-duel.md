---
title: "Play across two windows"
minutes: 21
---

Put two windows next to each other. It would be easy to create a game in each one. But which browser gets the last word if they disagree about who cleared first?

We'll start the game in a **third place**. The same Node process that matched the players will keep both wells.

## Follow a key

The browser sends a request. The transport calls `handle(id, command)` with **two** separate arguments. The connection supplies the ID. Your decoder supplies the command.

The director finds that ID's room and seat. A command for a different round or a duplicate key stops at its mailbox. Only the clock gets to advance the game.

```viz roomMap
{}
```

Try making a key claim the other player's seat. Then change the round number. In the first case we already know whose input this is. In the second, the entire command is stale.

## Follow time

`venue.js` measures elapsed time on the server. A timer wakes up, passes elapsed time into `clock` and occasionally publishes pictures. The clock spends it in 20 ms ticks. Moving a browser window or opening Setup doesn't give that player a private timeout.

Each live room has its own world and mailboxes. A new round uses a fresh pair with the same piece order on both sides. `round` always puts **two humans** in the match. Neither a pause nor a switch to a CPU is part of this protocol.

## Give observers a place to listen

The director also receives an optional `events` object. It's a set of callbacks for the things that can happen during a match. Today they can be empty. Later we'll use the exact same hooks for effects, replays and ratings.

Try a director with a single argument. The `?.` before the parentheses means we only call the function when it's present.

```js trace
let calls = 0;
const events = {};
function publish(tick) {
  events.tick?.(tick);
}
publish(1);
events.tick = tick => {
  calls++;
  console.log("First tick I saw", tick);
};
publish(2);
console.log(calls);
```

Remove the `?` and the following dot so the line reads `events.tick(tick)`. Which tick fails?

In the drill we'll call `events.tick?.(room, tick, keys, hits)` **after** the engine has done its work. Keeping it outside the rules lets us measure and draw the game without accidentally changing who won.

```quiz
Q: Both players send a drop while the server is between ticks. Which code should update the score?
- [ ] Each browser's keyboard handler
- [ ] Each incoming message handler
- [x] The shared game step when the clock reaches a tick
> Both keys wait in their own mailboxes. One update gets the chance to see both.
```

## Play it

Choose **Join queue**, open **player 2** and join from there too. Use blank codes for a public match. The first seat can change Duel to Crossfire. Ready both players and hard drop in one window. Try to cancel from the other.

In a narrow preview you can switch between your well and both wells. Open **Network** to see what the server has accepted and applied. Add a little delay. That gap between your hand and the piece is the next thing we'll work on.

*Editing starts another preview server. Open player 2 again from the updated build. This early version closes a match when someone leaves. In the recovery chapter you'll give disconnected players time to return.*
