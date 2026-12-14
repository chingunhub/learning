---
title: "Make a melody out of clears"
minutes: 10
---

Imagine a fast player clearing every other piece. If you give each clear a three-second victory tune, the fourth tune will start while the first is still going. You already have a musician. It's the player.

Keep the contact short. Add a little pitch when something special happens. Let the **sequence of decisions** make the music.

## A score is a list

Put on headphones if you like. Before you switch on sound, look at the numbers below.

```js trace
const notes = [
  { at: 0,   hz: 110, ms: 70,  peak: .06, type: 'triangle' },
  { at: 30,  hz: 440, ms: 190, peak: .05, type: 'sine' },
  { at: 100, hz: 660, ms: 190, peak: .05, type: 'sine' },
];
for (const tone of notes) {
  console.log(tone.hz, tone.at + tone.ms);
}
```

No speakers needed for this part. Use the printed end times to decide whether all three sounds ever overlap. What happens if the second note starts 60 ms later?

`at` is a delay, in milliseconds from this landing. `hz` is cycles per second. `ms` is how long to play. `peak` is the highest gain we'll ask for. `type` picks the oscillator. The triangle has a little edge to it. The two sines give you a cleaner ringing sound.

All three records describe one action. It's possible to test the music before the first speaker makes a sound.

## How far apart should the pitches be?

Doubling a frequency gives you the note an octave higher. In equal temperament that doubling takes twelve equal **multiplications**. A move of `k` semitones therefore multiplies the frequency by `2 ** (k / 12)`. A negative step goes down.

We'll use just five notes of a major pentatonic scale, numbered in semitones from a 330 Hz starting pitch. Take `[0, 2, 4, 7, 9]`. Successive clears can walk along that list. Keep the index inside it. Avoid climbing forever as a bot sets a record.

```quiz
Q: Your contact sound has a frequency of 110 Hz. What's one octave below that?
- [x] 55 Hz
- [ ] 98 Hz
- [ ] 220 Hz
> Twelve semitones down gives a factor of 2 to the power −1, or one half.
```

## Make a break feel different

A long chain already has tension. Release it with a descending figure. When a player breaks a big chain, you can spend some of that pressure on the three notes instead of stacking three extra sounds on top.

A perfect clear earns its own little ascending chord. Even if it was a spin, let the empty well win. That's the same priority decision you made for the flying fragments.

Choose a clear. Read the steps from the bars, then listen. Slide Spacing to zero. Which part of the signal is hard to pick out now?

```viz motif
{}
```

Choose **Perfect**, set **Spacing** to 0 and move **Probe** to 30 ms. How many oscillators have started? How many will still be running at 100 ms? Choose **Step through** to run a loop over your current notes. Its clock comes from the probe. The small extra 8 ms at the end lets the sound fade to zero.

Select the orange **Hit** bar. The contact starts before any of the pitches. Check **Solo** and listen to just that sound. Uncheck it and try the **Quad** and **Spin** shapes. Which pitch changes?

**Save WAV** gives you a small audio file with your current timing. Save a version at 0 ms spacing and another at 64 ms. Play them back without the picture. Which one would you use for a rare clear?

Try **Hear last** after each position in the drill. This first audition gives each pitch the same short, quiet tone. The next drill will let you hear the envelopes you asked for.
