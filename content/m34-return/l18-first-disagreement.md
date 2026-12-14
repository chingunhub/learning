---
title: "Rewind to the first disagreement"
minutes: 17
---

A player reports a bug. “We both dropped at the same time. I should have cancelled those four lines.” A video shows the flash but misses the keys. A final score shows a difference but misses **when** it happened.

Let's make a replay you can edit without risking the original game.

## Keep the causes

In [Replay & Training Lab](/learn/m39/l1-start-the-tape) a recording begins with one seed and one player. A deterministic game needs a starting state and the decisions made along the way. In our match we need the rule, the piece seed, a count of ticks and the keys **supplied to each tick**.

Which time matters? The instant a player presses the space bar? The arrival of a packet in Node? Neither guarantees the drop will reach this step. The director has a better observation point. Its tick callback already knows the keys it supplied to the engine.

```viz wireFilm
{}
```

Try dropping on the same tick and on two adjacent ticks. The clock in the lesson advances 20 ms each time. The difference may last only one step. The final score alone could miss it.

## Skip empty pages, keep empty time

```js
{
  seed: 4, rule: 'Crossfire', ticks: 120,
  actions: [
    { tick: 1,  keys: [' ', null], resets: [] },
    { tick: 53, keys: [null, ' '], resets: [] }
  ]
}
```

Only two entries. The replay still needs **all 120 updates**. Gravity, automatic locks, incoming garbage and the Zone timer can act with no input at all. Use `null` for an absent key because the tape takes a round trip through JSON.

A disconnect also changes the game. Collect those seat indices in a Set. Write their releases into the next tick **before** reading its keys.

### What survives a save?

Before writing the replay viewer, send this small list through JSON. Which two entries become indistinguishable? Does the hard drop survive?

```js trace
const tape = [undefined, null, " ", "ArrowLeft"];
const bytes = JSON.stringify(tape);
const played = JSON.parse(bytes);
console.log(tape[0] === played[0], played[2].length);
```

Try the same trip with `{ key: undefined, tick: 2 }`. JavaScript omits that object property entirely.

## Scrub the tape

Keep a cursor at the next saved action. Moving forward is cheap. For each tick, check only that entry. When the learner drags backwards, build the original world again and move the cursor back to zero.

A display can seek often. Return the working world, but remember that it will change on the next step. To keep an old picture, take a `picture` of each seat before seeking again.

## Branch the past

Give the second player a different history. Skip the keys at **one entry**, but still advance time, release controls and play all other entries. The viewer can show the same seat in both worlds. It uses [the first-change search](/learn/m40/l5-first-change) from the replay lab. Each reader now returns two fields, one string for each public picture. The first field that differs tells the viewer which seat to show. The search checks the edited tick and up to two more seconds.

```quiz
Q: A 500-tick recording has only nine entries. How many times should a full replay step the game?
- [ ] Nine
- [x] 500 unless the game has already ended
- [ ] 25, once per 20 ticks
> We compressed the record of inputs. A gravity tick still happened even if nobody pressed anything.
```

## Try a real investigation

Play Crossfire. Drop as the first player, cancel as the second. **Concede** and open **Replay match** on the result. Its first check compares *both final public pictures*. Pick a drop under **Omit**. Which seat shows the first difference? Which one feels it a few ticks later?

For this local experiment we offer the first six minutes after the server declares a result. The winning decision from a timeout stays in the result screen. Only the simulated game is rewound. Replays assume the same version of the rules and never include the private seat tickets.

```checkpoint
Q: A return request arrives exactly at the seat deadline. Expiry cleanup is running late. Should the claim work?
L: m34/l15-a-seat-ticket
- [x] No, check the clock during the claim
- [ ] Yes, the record is still present
- [ ] Yes, if the display name matches
> A record can remain for cleanup after the window for returning has shut.
---
Q: An old retry fires after a fresh connection scheduled its own timer. What's the first thing the old callback should do?
L: m34/l17-try-once
- [x] Compare its captured generation with the current one
- [ ] Clear the newest timer
- [ ] Open a second socket to check
> Returning before any side effects keeps the new connection's work intact.
---
Q: A replay stores two commands at ticks 2 and 62. The match lasted 100 ticks. How many simulation steps should it run?
L: m34/l18-first-disagreement
- [x] 100
- [ ] 62
- [ ] Two
> Gravity, locks and incoming rows can change the board during every quiet tick, including the tail of the match.
```
