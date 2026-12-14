---
title: "What the scoreboard leaves out"
minutes: 16
---

Master sends 50 lines. Counter sends 30. The first place badge is on Counter.

Is the game broken? Let's put both players' clocks and cancellations back in the picture.

```viz scorecard
{}
```

## A rate needs a definition

For this course, **APM** means rows actually sent to an opponent per minute alive. Some games count raw attack instead. Display the units near any unfamiliar number.

```js trace
for (const [time, sent] of [[0, 0], [45000, 30], [90000, 60]]) {
  const minutes = time / 60000;
  const apm = minutes > 0 ? sent / minutes : 0;
  console.log(sent, apm);
}
```

The same player can survive twice as long and send twice as much without changing their rate. That's why we keep the totals too.

We already have the running counts of power generated, rows cancelled, rows delivered and garbage that rose. Use them directly. Adding the receipts to those totals again would double the result.

## When a single event means several things

A T-spin double goes in the doubles column **and** in the T2 column. If it also empties the board, it counts as a perfect clear. These are different questions about the same landing.

A back-to-back streak isn't a sum. It's a high-water mark. Take the maximum while you still have the original note. The last board of the game may have a chain of zero.

## The release that turned up twice

Remember the tick with a timeout followed by a new hard drop? It produced two receipts at one time. `seat.lastBurst` can refer to the same release while you handle both.

Count it once. Keep a reference to the last object you counted, and require `burst.at === hit.at` too. A fresh object in a later event should still count. This technique works in our local memory. Once we send copies across a network we'll want a different identity.

```quiz
Q: The losing seat was alive for 30 seconds. The match lasted two minutes. It sent 18 rows and spent 12 cancelling attacks. What's its APM here?
- [x] 36
- [ ] 9
- [ ] 60
> Eighteen actual sends in half a minute. Neither the extra 90 seconds of spectating nor the cancelled power belongs in this rate.
```

The first two entries point at the same release. The third looks identical. Will a JavaScript `Set` see one, two or three releases?

```js trace
const burst = { at: 5000, lines: 10 };
const receipts = [burst, burst, { ...burst }];
const counted = new Set(receipts);
console.log(counted.size);
```

Send a copy of **each** entry through `structuredClone` before inserting it. What information would you add if the scorekeeper lived in a different browser?

## End of the local season

In **Play**, run a match. Open **Results**, switch between Battle, Speed, Streaks and Zone, then select any rival. Find a player whose score and place tell different stories. Try to explain the difference before changing a single weight in the bot.

You have nine games that can run in one browser. So far a player needs to know which drill to open for each one. Let's give them a single menu and a way to come home without leaving any workers behind.

```checkpoint
Q: A bot's board still has the same version, but we replaced its search with a newer request. Which number rejects the first reply?
L: m28/l17-post-a-position
- [x] The ticket
- [ ] The version alone
- [ ] The player's place
> Version identifies the position. Ticket distinguishes two jobs even on the same position.
---
Q: A leader with 80 sent rows is eliminated before the next player locks. A pinned rival has already gone out too. Who can receive this attack?
L: m28/l20-pick-a-rival
- [x] A living opponent selected at settlement
- [ ] The eliminated leader
- [ ] Both former targets, with half each
> Build the eligible list first. A preference or a pin has meaning only among eligible destinations.
---
Q: A bot sends 30 rows in a minute and is eliminated. The match continues for another minute. What is its final sent APM?
L: m28/l22-scorecard
- [x] 30
- [ ] 15
- [ ] 60
> Freeze the player's clock on elimination. The second minute was spent watching.
```
