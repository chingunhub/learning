---
title: "Two wells, one bag"
minutes: 12
---

You have a CPU you can question. You can ask which landings it considered, replay how it reached one, and find the seed that exposed a bad weight. Now take the left well and play against it.

## Give both players the same deal

The arena is a twelve-piece, turn-based match. You can move, turn, lower, and hold while the CPU waits. Committing your drop gives the CPU exactly one decision. The pause gives both sides the time model your reachability search used. Each sees two preview letters and its own pocket. Most lines wins at the piece limit. A surviving player beats a player who tops out.

Two calls to `seededGame(seed)` create the same sequence with private state. To see why the private part matters, imagine copying just the human game object. The two wells now share row arrays. Locking a human piece might fill cells in the CPU's well. Sharing only the random closure still lets a refill on one side change what the other side later draws.

## Referee both turns together

The decisions for a round belong to separate boards. Lock your current pose and let the CPU attempt its plan. Then inspect both endings. Giving an instant win the moment the first side tops out would deprive the second side of its chance to top out in that same round.

| After both attempts | Result |
| --- | --- |
| Both sides lost | Draw |
| One side lost | The surviving side wins |
| Both survive and there are rounds left | The next round starts |
| Both survive at the limit | More lines wins, equal lines draw |

A missing or illegal CPU path forfeits its round and the match. Movement during planning cannot advance the other player's game. Committing a finished match leaves it finished. That last property matters when a held key delivers another event as the result appears.

```quiz
Q: On the last round the human tops out with five lines. The CPU also tops out while locking its fourth line. Who wins?
- [ ] The human on lines
- [ ] The CPU because it moved second
- [x] Draw
> Both attempts belong to one round. The joint loss is settled before line totals can break a tie between survivors.
```

Once your drill passes, play seed 42 twice. On the second game, try holding on a different turn. The CPU should repeat its own moves while your sequence diverges. You have built both the opponent and a way to investigate every decision it makes.

What happens if both sides lose on the final attempt? Vary the line lead. Then try a round where both players survive.

```viz verdict
{}
```

### Does the referee favour the first well?

One way to test a symmetric rule is to exchange the two inputs. A draw should remain a draw. This example compares asking who lost first in an array with counting the survivors.

```js trace
const seats = [
  { name: 'you', lost: true },
  { name: 'CPU', lost: true },
];
for (const order of [seats, seats.slice().reverse()]) {
  const first = order.find(player => player.lost);
  const left = order.filter(player => !player.lost);
  console.log(first?.name, left.length);
}
```

Run with two losses, one loss, then none. A missing result from `find` gives us `undefined`. The `?.` in `first?.name` reads the name only when a player was found.

The order of an array is an implementation detail here. When you later send garbage in [a real-time battle](/learn/m25/l8-both-sides), acting on the first result too early can change the outcome of the other player's turn.

## From a bad match back to the cause

After a round, try **Save duel**. The replay lab can take the same seed and the paired inputs from this browser. In [Replay & Training Lab](/course/3), open **CPU duel** and find the earliest turn where your stacks differ. Each project and its demos have separate saves. To cross between them, choose **Copy saved duel**, then **Tape file** in the replay desk. Paste the text and choose **Load tape**. The viewer aligns each pair of drops. No clock was running in the duel.

```checkpoint
Q: A bot refuses the eighth move after locking seven pieces. What should the benchmark record if the move list contains a blocked input?
L: m12/l7-seeded-trials
- [ ] Eight placements and a top-out
- [x] Seven placements and an invalid plan
- [ ] Seven placements and a normal limit
> A refused replay has no successful lock. Keep its stop reason so performance comparisons can exclude it.
---
Q: A new CPU wins three extra lines on one paired seed and loses one line on each of three other seeds. What is the mean change?
L: m12/l8-paired-seeds
- [ ] One line gained
- [x] Zero, with one win and three losses
- [ ] One line lost
> The four signed differences sum to zero. Those losses are still worth replaying.
---
Q: Changing only the human's hold timing changes the CPU's future bags on a rematch. Which part of the arena should you inspect?
L: m12/l9-play-the-cpu
- [ ] The button labels
- [ ] The beam discount
- [x] Whether the two games share a random generator or a queue
> Each player draws from an independent copy of the same sequence. Human input should never consume a CPU letter.
```
