---
title: 'Between pieces'
minutes: 10
---

Watch closely what happens in your game when a piece locks. The next piece is in play in the very same instant, already falling, already taking keys. At speed, that feels breathless: there's no moment to look up at the queue.

Polished games put a short pause there, and then do something clever so the pause never feels like lag. This lesson covers both halves.

## The entry delay

The pause is called the **entry delay**. Players often call it **ARE**. It's a tenth of a second or so after a landing, during which the next piece hasn't **entered** yet: it doesn't fall, and it can't be moved.

With the beat from step 20, a landing now has up to three parts:

```viz-flow
{
  colWidth: 185,
  rowHeight: 100,
  nodes: [
    { id: 'lock', label: 'Lock', sub: 'the piece lands', col: 0, row: 0, color: '#5aa9e6' },
    { id: 'beat', label: 'Clearing', sub: 'only if rows are full', col: 1, row: 0, color: '#f7d06b' },
    { id: 'enter', label: 'Entering', sub: 'the entry delay', col: 2, row: 0, color: '#b388eb' },
    { id: 'play', label: 'Playing', sub: 'the next piece', col: 3, row: 0, color: '#7bd389' },
  ],
  edges: [
    { from: 'lock', to: 'beat' },
    { from: 'beat', to: 'enter' },
    { from: 'enter', to: 'play' },
  ],
  steps: [
    { focus: ['lock'], caption: 'A piece locks.' },
    { focus: ['lock>beat', 'beat'], caption: 'If it filled rows, the **beat** from step 20 plays first.' },
    { focus: ['beat>enter', 'enter'], caption: 'Then the next piece is chosen and placed at the top, and the **entry delay** runs. The piece is there, and it isn\'t in play yet.' },
    { focus: ['enter>play', 'play'], caption: 'When the delay is over, the piece **enters**: gravity and the keys take hold.' },
  ],
}
```

It's a sixth state, `'entering'`, and it's built exactly like the beat: a timer on the game that `update` adds `dt` to, and a check in `gameState`. A timer that's `null` means "not entering"; a number means "entering, for this long so far".

## The problem with a pause

Now imagine playing fast. You know the next piece is a T and you want it turned. You press the turn key a little early, during the entry delay.

Nothing happens. The key arrived while no piece was in play, so the gate in `handleKey` turned it away. A tenth of a second later the piece enters, unturned. To the player, the game **dropped an input**. That's the worst thing a game can do, and the pause you added for comfort caused it.

```quiz
Q: A player presses the turn key 50 ms before the next piece enters. With a plain entry delay and no other change, what happens to that key press?
- [ ] It turns the piece when the piece enters
- [x] It's thrown away, because no piece is in play
- [ ] It turns the piece that just locked
> `handleKey` only lets the playing keys through while the state is `'playing'`. During the entry delay it isn't, so the press is lost. The player pressed in good time and the game ignored them.
```

## Buffering: remember what was asked

The fix is to stop throwing those presses away. If a key arrives between pieces, **write down what was asked for**, and do it the moment the piece enters.

That's called **buffering** an input. Two things are worth buffering:

| The player presses, between pieces | The game remembers | When the piece enters |
| --- | --- | --- |
| A turn key | Which turn: `1`, `-1` or `2` | The piece is turned at once |
| The hold key | That a hold was asked for | The piece is held at once |

Players have names for these as well: a buffered turn is the **initial rotation system**, or IRS, and a buffered hold is the **initial hold system**, or IHS. You don't need the names to build them. They're both the same small idea.

The memory is one small object on the game:

```js trace
const game = {};
game.buffer = { turn: 0, hold: false };
game.buffer.turn = 1;
game.buffer.hold = true;
game.buffer.turn = -1;
console.log(game.buffer);
```

Follow each property separately. One place to store a turn means two turns can overwrite one another. Holding a piece can coexist with either request.

`0` for the turn means "none", so the same field can hold `1`, `-1` or `2`. If the player presses two different turn keys before the piece arrives, the **last** one wins: it's the most recent thing they asked for.

## Use it once

A buffer has to be **emptied** when it's used. Otherwise one early press would turn every piece for the rest of the game.

So entering a piece goes like this:

1. Take a copy of what's in the buffer.
2. Empty the buffer.
3. If a hold was asked for: hold.
4. If a turn was asked for: turn.

Hold comes before the turn, because of what the player meant. "Hold, and turn" means "swap this piece away, and turn the one I get". Turning first would turn the piece that's about to go into the pocket, where it's stored as a letter and the turn is forgotten.

```quiz
Q: During the entry delay a player presses hold, then turn clockwise. The entering piece is an S and the pocket holds a T. What's in play after the delay?
- [ ] An S, turned clockwise
- [ ] A T, unturned
- [x] A T, turned clockwise
> Hold is applied first: the S goes into the pocket and the T comes out. Then the turn is applied to the piece that is now in play.
```

## Held keys shouldn't be dropped either

The arrow keys need the same care, in a different way. They aren't one-off requests. They're **held**, and your game tracks that in `game.moveDir` and `game.softDrop`.

If the player presses left during the entry delay and keeps it down, the piece should run left as soon as it enters. For that, pressing a direction between pieces has to do the "remember" half of its job and skip the "move" half:

| Between pieces, the player presses | The game does | It doesn't |
| --- | --- | --- |
| Left or right | Records the held direction, and starts its timer from 0 | Move anything |
| Down | Switches soft drop on | Move anything |
| Space | Nothing | |

And the timer for a held direction keeps **charging** through the gap, up to the delay and no further. A player who holds a direction through the lock gets a piece that sets off the moment it enters, with no second wait. With an instant repeat, it's at the wall in its first frame.

Stopping the charge at the delay matters. Without the cap, a long gap would save up enough time for several repeats, and the piece would leap sideways when it entered.

Here is a trace from lock to the exact moment of entry. Select a key on the timeline to pause there. Predict **which piece will turn** and **which turn will win**. Then run it with the buffer turned off.

```viz entry
{}
```

## Every state has neighbours

Step 20 said that a new state means visiting everyone who asks what state the game is in. Here's the list for this one, and for the beat, which has the same problem with early keys:

| Who asks | Between pieces: `'clearing'` or `'entering'` |
| --- | --- |
| `update` | Runs that state's timer, and charges a held direction |
| `handleKey` | Buffers turns and holds, records held keys, ignores the hard drop |
| `togglePause` | Should pause. A player who presses P in the gap means it |
| `drawOverlay` | Nothing to draw: neither state has a message |

The third row fixes something that has been slightly wrong since step 20: P has been ignored during the beat.

```quiz
Q: A player holds right through a lock, a 250 ms beat and a 100 ms entry delay. The repeat delay is 170 ms. With the charge capped at the delay, what does the timer hold when the piece enters, and what happens next?
- [x] 170 ms: the piece makes its first repeat move on the next update, then one per interval
- [ ] 350 ms: the piece jumps several columns at once
- [ ] 0 ms: the wait starts again
> The timer charges through both gaps and stops at the delay. On the first update of play it has reached the delay, so one repeat fires, and the usual rhythm carries on from there.
```

Next you'll add the entry delay, the buffer, and the between-pieces rules for the keys. The preview can lengthen the delay, which makes buffering easy to feel.
