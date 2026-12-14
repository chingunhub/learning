---
title: 'A little sound, and no more'
minutes: 7
---

Sound is the cheapest feedback there is. The player doesn't have to look anywhere to get it: a soft thud says the piece locked, a brighter note says a row went. It's also the easiest feedback to overdo. This last step adds six short tones and stops there.

## Less is the whole skill

Your game is played at several pieces a second. Whatever sound a landing makes, the player will hear it hundreds of times in a few minutes.

| Choice | A sound that wears well | A sound that wears out |
| --- | --- | --- |
| Length | A tenth of a second or so | Long enough to overlap the next one |
| Volume | Quiet: under the play | As loud as the player's music |
| How often | The common event gets the plainest sound | Every event gets a fanfare |
| Off switch | One key | None |

So the rule in this step is: **one main sound for each landing**, chosen by the most special thing about it. A four-row clear that's also a perfect clear doesn't play two sounds on top of each other. It plays the rarer one.

```compare
--- Stacked
Lock sound, and clear sound, and quad sound, and perfect sound, all at once: a smear of noise, and the same smear every time.
--- One, by priority
Perfect clear? Play that. Otherwise a spin? Otherwise four rows? Otherwise any rows? Otherwise the plain lock. Each landing has one voice.
```

The one exception is a broken chain. That's a second fact about the landing, worth a second, low tone, and it's rare.

```quiz
Q: A piece spins into place and clears two rows. Which main sound plays?
- [ ] The clear sound, because rows were cleared
- [x] The spin sound, because a spin comes first in the order
- [ ] Both, one after the other
> The order runs from the rarest to the most common, and the first one that fits wins. A spin is rarer than a clear, so the spin sound is the landing's one voice.
```

## Deciding and doing are separate jobs

You've met this split in every part of the course: `describeLanding` turns a note into words, and `drawFx` paints them. Sound has the same two halves.

| Job | Function | Can be checked without speakers? |
| --- | --- | --- |
| **Decide** which sounds a landing makes | `soundsFor(landing)` returns names, like `['clear', 'break']` | Yes: it's a list of words |
| **Do** it | `beep(SOUNDS[name])` makes the browser play a tone | No |

Keeping the deciding in a function that only returns names means the interesting part, the rule, never touches the sound system at all.

The names lead into a table in `src/config.js`:

```js
export const SOUNDS = {
  lock: { freq: 160, ms: 45, wave: 'triangle' },
  clear: { freq: 520, ms: 90, wave: 'sine' },
  // …
};
```

`freq` sets the pitch. A bigger number gives a higher note. `ms` sets the length. `wave` gives the tone its character. A sine wave sounds soft, a triangle sounds a little brighter, and only the broken chain uses the harsh sawtooth. The drill supplies this table. In your own copy of the game you can edit these values to change the sounds.

Compare the same landing with every matching cue and with a single winner. Each band shows the volume over time. Press **Listen** to hear it once. The mix turns individual voices down when several play together.

```viz cues
{}
```

## The beep is handed in

The part that talks to the browser's sound system is supplied in `src/audio.js`. You never import it. The preview creates one `beep` function and **passes it to** your `playEvents`:

```js
playEvents(beep, events, muted);
```

This is the same move as `createGame(random)` in step 9 and `createFx(random)` in step 25. Code that's handed the thing it depends on can be handed a pretend one. The checks for this drill pass in a `beep` that makes no sound and just writes down what it was asked to play.

Two more things the supplied file takes care of, so you know they exist:

- Browsers refuse to play sound until the player has pressed a key or clicked. The sound system is only started at the first beep, by which time a key has been pressed.
- A tone that starts or stops dead makes a click. Each beep fades in over a few milliseconds and fades out again.

```quiz
Q: Why does `playEvents` take `beep` as a parameter instead of importing it from `src/audio.js`?
- [ ] Importing is slower
- [x] So it can be given a different beep: a silent one that records calls, for checking
- [ ] Because functions can't be imported
> Whatever is passed in is what gets called. In the game that's the real beeper. In the checks it's a stand-in that remembers what it was asked for. Your code is the same in both.
```

You can try this without making a sound. Watch `beep` inside `cue`. What name did that same function have outside it?

```js trace
const played = [];
function pretend(tone) {
  played.push(tone.freq);
}
function cue(beep) {
  beep({ freq: 330 });
  beep({ freq: 660 });
}
cue(pretend);
console.log(played);
```

The code asking for a sound only knows how to call a function. A test can inspect the list, while a player can listen to the same calls.

## Muting

A mute is one boolean, and the only question is where to check it. Checked once at the top of `playEvents`, it covers every sound there will ever be, including ones you add later.

```quiz
Q: The game is muted. What should `playEvents` do with a list of three landings?
- [x] Return 0 without calling `beep`
- [ ] Call `beep` three times with a volume of 0
- [ ] Remove the landings from the list
> Muted means nothing is played, so nothing is counted. The list isn't touched: the floating effects read the same events, and they should still appear.
```

That's the last piece. Next you'll write `soundsFor` and `playEvents`, then press **M** in the preview to hear the difference between a game with sound and one without.

```checkpoint
Q: An animator and a sound player both need the same landing. The first reader drains the queue. What should the loop do?
L: m09/l24-what-happened
- [x] Drain it once and hand the list to both
- [ ] Ask each reader to drain the queue independently
- [ ] Write the landing again for every frame
> The consumers can share one batch. Draining twice loses it and recreating it repeats the event.
---
Q: A fade has a life of 800 ms and uses `1 - age / life` for opacity. How much opacity remains 600 ms in?
L: m09/l25-floating-effects
- [x] A quarter
- [ ] Three quarters
- [ ] None
> Three quarters of the lifetime have passed. The remaining quarter keeps the effect barely visible.
---
Q: Muted play still needs a shatter and a score change. Where should the mute check live?
L: m09/l27-sound
- [x] In the path that plays sounds
- [ ] Before the landing note is created
- [ ] In the scoring function
> Only the listener that produces audio needs to stay quiet. The same event still has other jobs.
```
