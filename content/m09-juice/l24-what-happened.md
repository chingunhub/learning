---
title: 'What just happened?'
minutes: 10
---

Your game scores a spin, a back-to-back chain and a combo correctly, and then says nothing. The number in the corner goes up by 950 and the player is left to guess why.

Game makers have a word for the feedback that fixes this: **juice**. A call-out that floats up, a counter that shakes, a short sound. None of it changes the rules. All of it changes how the rules feel. This part of the course adds it, in four light steps.

Juice needs something to go on first. Before anything can be drawn or played, the game has to **say what happened**, in a form other code can read.

## The rules leave a note

Who should draw a call-out when a piece lands? Not `landPiece`. Your rules have never drawn anything, and they've never touched the browser. That's what has let you test every one of them with plain values.

So the rules do the one thing they're able to do: they write down what happened and leave it somewhere.

```js
game.events.push({ kind: 'landing', type: 'T', rows: 2, spin: 'full', combo: 1, chain: 2 /* … */ });
```

`game.events` is a list of notes. Whoever is in charge of the screen and the speakers picks the notes up, once a frame, and decides what to do about them.

| Layer | Knows | Does |
| --- | --- | --- |
| The rules | That a T locked, spun, and cleared two rows | Push a note |
| The edge | How to draw and how to make a sound | Take the notes, and react |

The rules don't know whether anyone is listening. In a test, nobody draws anything, and the notes are simply read and checked.

Picking the notes up has one rule of its own: **each note is handed over once**. So the function that takes them also empties the list:

```js
const events = takeEvents(game); // everything since last time. The list is now empty
```

```quiz
Q: Why does the game push a note into a list, when it could call a `drawCallout` function directly?
- [ ] Because a list is faster than a function call
- [x] Because the rules would then depend on drawing, and couldn't be run or tested without a screen
- [ ] Because a function can only be called once per frame
> It's the same split as the loop and `update`, and as storage in the last part. The rules say what is true. Something at the edge decides what to show.
```

## Two kinds of spin

Step 15 gave you one kind of spin: the last action was a turn, and the piece can't move left, right or up. Players of games like this know a second, lesser kind, a **mini** spin: a turn that was **kicked** into a snug fit, where the fit isn't sealed from above.

Three questions about the piece, and one new fact about the turn, tell them apart:

| Snug: blocked on both sides? | Blocked above? | Was the turn kicked? | Kind |
| --- | --- | --- | --- |
| No | | | Not a spin: it has room to slide |
| Yes | Yes | Either | A **full** spin: the turn was the only way in |
| Yes | No | Yes | A **mini** spin |
| Yes | No | No | Not a spin: it turned on the spot, and could have been dropped in |

And, as before, none of it counts unless the last thing that moved the piece was a turn.

```viz-grid
{
  title: 'Two kicked turns. One ends sealed in, the other open above.',
  size: 22,
  boards: [
    { title: 'Full: before', rows: ['.S......', '.SS.....', '##S.####', '#..#####'], note: 'an S, standing' },
    { title: 'Full: after', rows: ['........', '........', '##SS####', '#SS#####'], mark: [[2, 1]], note: 'hooked under the stack' },
    { title: 'Mini: before', rows: ['........', '...S....', '###SS###', '####S###'], note: 'an S, standing' },
    { title: 'Mini: after', rows: ['........', '....SS..', '###SS###', '####.###'], note: 'snug, and open above' },
  ],
}
```

The new fact needs remembering, the same way "the last action was a turn" did. `tryRotate` knows it at the moment the turn works: was the place the piece ended up different from the place it was tried first?

Notice something about a landing that clears a row. For the row to be complete, the cells on both sides of the piece must already be filled, so the piece is always snug. That makes the two questions that matter very simple for a clear: is there something above it, and was it kicked?

A value that used to be yes-or-no now has three possible answers. A boolean can't hold three, so the answer becomes a **word**: `'none'`, `'mini'` or `'full'`.

There's a trap in that change, and it's worth seeing before you fall in it. Old code that says `if (spin)` meant "if it was a spin". The word `'none'` is a non-empty string, and in JavaScript every non-empty string counts as true. So `if (spin)` is now true for `'none'` as well. Every place that asked the old question has to ask the new one: `spin !== 'none'`.

Why bother with minis? Because of what they're worth. A mini spin that clears a row counts as a **difficult** clear, the same as a full spin or four rows. It scores less, and it keeps a back-to-back chain alive. That gives a player in trouble a way to hold on to a chain they've built.

```quiz
Q: After this change, a piece lands with `spin` equal to `'none'`. What does `if (spin) { … }` do?
- [ ] It skips the block, as it did when spin was `false`
- [x] It runs the block: `'none'` is a non-empty string, which counts as true
- [ ] It throws an error
> Changing a value's type quietly changes the meaning of every `if` that tested it. Search for the old tests and rewrite each one as a comparison with `'none'`.
```

Revisit the escape test from the spins lesson with one new bit of history. Keep the board fixed and compare an in-place turn with a kick.

```viz mini
{}
```

## From yes-or-no to how-many

The back-to-back memory has the same growing pain. It's been a yes-or-no: was the last clear a difficult one? To show a chain getting longer, the game needs to know **how long** it is.

So the flag becomes a count:

| A landing… | The count |
| --- | --- |
| Makes a difficult clear | Goes up by one |
| Makes an easy clear | Back to `0`. Note how long the chain **was**: something will want to shatter |
| Clears nothing | Unchanged |

This change is kinder than the last one. `0` counts as false and every other number as true, so a test like `if (game.backToBack)` goes on meaning what it meant. It's still worth making such tests say what they mean, with `> 0`.

## Putting it into words

The last piece is a small function that turns a note into the lines a player would recognise:

```js
describeLanding(landing);
// ['T-SPIN DOUBLE', 'BACK-TO-BACK x3', '4 COMBO']
```

It's pure text: no drawing, no state. That's deliberate. Given the same note it always returns the same lines, so you can check every case without playing a single game, and three different things can use it: a call-out on screen, a log, a test.

| The note says | The line |
| --- | --- |
| A spin, with the piece's letter and the rows it cleared | `T-SPIN DOUBLE`, `MINI S-SPIN SINGLE`, `L-SPIN` |
| No spin, some rows | `SINGLE`, `DOUBLE`, `TRIPLE`, `QUAD` |
| A chain of 2 or more | `BACK-TO-BACK x3` |
| A combo of 2 or more | `4 COMBO` |
| The well was emptied | `PERFECT CLEAR` |

Building a line out of parts that may be missing is a small job with a neat trick: put the parts in an array, drop the empty ones, and join what's left with spaces.

```js trace
const words = ['MINI', 'T-SPIN', ''];
const kept = words.filter(word => word !== '');
const title = kept.join(' ');
console.log(title);
```

```quiz
Q: A T locks with a full spin and clears nothing, in the middle of nothing special. What does `describeLanding` return?
- [ ] An empty list: nothing was cleared
- [x] `['T-SPIN']`
- [ ] `['T-SPIN SINGLE']`
> The spin happened, so it's named. No rows were cleared, so there's no row word to add: the empty part is dropped before joining.
```

Next you'll add the notes, the two kinds of spin, the chain count, and the words. Nothing new will appear in the well yet. The preview prints the lines under it, so you can see your game describing itself.
