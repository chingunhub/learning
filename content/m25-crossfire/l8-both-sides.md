---
title: "Two locks in the same instant"
minutes: 14
---

Master sends four. Counter sends six. Neither had any debt when the clock reached this instant.

Here's the tempting loop.

```js
for (const turn of turns) {
  const result = settle(turn.player, turn.note, now);
  receive(turn.target, turn.player.id, result.outgoing, now);
}
```

It runs without an error. In fact, if you're testing with just one clear per frame, it looks completely right.

## Swap the order

Run Master first. Then run Counter first without changing anything else. Both versions leave two incoming rows for Master. Look closely at the **holes** left by those rows.

```viz crossfire
{}
```

Master first sends four. Counter cancels those four and returns two rows in a single packet. Play Counter first and it sends all six, split into a five and a one. Master cancels four from the first packet. One row from each packet survives. Same amount, different holes.

The second player gets to defend against an attack that didn't exist at the beginning of the frame. We accidentally gave that privilege to a seat number.

Here's the bug stripped down to arithmetic. Stop at the **first** line that touches the other board. How much attack can the second player spend on defence now?

```js trace
const debt = [0, 0];
const sends = [4, 6];
for (const i of [0, 1]) {
  const spend = Math.min(debt[i], sends[i]);
  debt[i] -= spend;
  debt[1 - i] += sends[i] - spend;
}
console.log(debt);
```

Swap the order to `[1, 0]`. Checking the last two numbers alone would let both implementations pass. A useful test can look at *when* the first packet was added.

## Two passes

Freeze the set of turns for this instant. First settle every player against **their old queue**. Collect the decisions. Then deliver all the new packets.

This isn't an argument about whether opposing attacks should cancel. You could design a rule that clashes them in mid-air. If you did, you'd want an explicit step for that rule. The order of a JavaScript array should never make the decision for you.

## Why sort at all?

In a duel each player has only one opponent. In a larger arena two opponents might target the same seat. Their packets will sit in a queue. Whose gap gets rolled first? Which packet will the next clear cancel?

We'll settle simultaneous events in ascending **source seat** order. A delayed message can then join its proper place instead of getting whatever place its delivery happened to give it.

```quiz
Q: Both seats top out on the same tick. When can we safely choose a winner?
- [ ] Immediately after applying the first loss
- [x] After all the tick's results have been applied
- [ ] Whichever player was drawn last survives
> With no survivors the result is a draw. Earlier in the tick it might have looked like a win.
```

We'll use this same separation when seven bots think in parallel, and again when the commands come from two real browsers.

```checkpoint
Q: Two players perform an identical full spin double with matching chains at different levels. What should be equal?
L: m25/l5-send-lines
- [x] The attack before cancellation
- [ ] Their total match scores
- [ ] The rows left after different incoming queues are paid
> Our attack rules depend on the move and streaks. Level affects points, and each player's debt affects delivery.
---
Q: You face two packets of three rows each, with different gaps. You earn four attack. What remains?
L: m25/l6-packets
- [x] Two rows with the second packet's gap
- [ ] Two rows with the first packet's gap
- [ ] Four new outgoing rows
> Spend three on the oldest packet and one on the next. The surviving part keeps its gap and deadline.
---
Q: Both players have empty queues and send four on the same tick. What reaches each queue at the end of this batch?
L: m25/l8-both-sides
- [x] Four on each side
- [ ] Nothing on either side
- [ ] Only the first player's four
> Every player settled against the old queues. Delivery comes after all those decisions.
```
