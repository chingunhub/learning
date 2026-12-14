---
title: "Schedule sound on its own clock"
minutes: 12
---

A perfect clear leaves you five ringing notes and a short thump. Try calling a drawing function five times in a loop. All five marks appear together. Sound needs a way to say **when**.

## Give the list to the audio clock

The stage supplies an `AudioContext` after the player asks for sound. Its `currentTime` is in **seconds**. Read it once at the start of the phrase and use that same starting point for every note. A start time in the future is fine.

```js trace
const audio = { currentTime: 3.5 };
const origin = audio.currentTime;
const start = origin + 64 / 1000;   // 64 milliseconds later
const end = start + 200 / 1000;     // lasts 200 milliseconds
console.log(start, end);
```

Schedule that same note at audio time 30. The start and end should both move, while their difference stays about 0.2 seconds. Tiny extra digits can appear when JavaScript stores decimal fractions in binary.

To make a tone you need an oscillator, a gain node and an output. Connect them in that order. The oscillator supplies a wave. The gain multiplies it.

```viz-flow
{
  nodes: [
    {id:'a',col:0,row:0,label:'Oscillator',sub:'pitch and shape'},
    {id:'b',col:1,row:0,label:'Gain',sub:'loudness over time'},
    {id:'c',col:2,row:0,label:'Destination',sub:'the speaker'}
  ],
  edges:[{from:'a',to:'b'},{from:'b',to:'c'}]
}
```

An oscillator can be started once. Make a fresh pair for each note. They share the context and the clock. Each has its **own** volume curve.

## Smooth out the joins

Turning a signal on or off abruptly can make an unwanted click. Start silently and spend a few milliseconds reaching the peak. Then ease back down to a tiny positive value. Leave a little room to reach exactly zero before stopping.

```js
const level = gain.gain; // an AudioParam
level.setValueAtTime(0, start);
level.linearRampToValueAtTime(peak, start + .006);
level.exponentialRampToValueAtTime(.0001, end);
level.linearRampToValueAtTime(0, end + .008);
```

The methods schedule changes at particular instants. We can ask for the whole envelope before the first sound comes out. The exponential stage starts and ends with positive values. A final straight line takes care of the zero.

Compare both curves at 50 ms. They have exactly the same pitch, peak and end time. Predict which one will sound louder before you press Listen.

```viz envelope
{}
```

### The curve and the sound are different things

Choose **Inspect waveform**. The first picture is the gain we asked for. The second shows 12 milliseconds of the actual signal, rendered silently by your browser. This little copy uses 48 samples per millisecond. On browsers without offline audio you'll see **Calculated sine**. That's the sine formula multiplied by your gain curve.

Set **Pitch** to 220 Hz. Then double it. Count how many times the lower line crosses the middle, heading up. Did the upper line move?

Try 440 Hz and a **Probe** of 50 ms. The gain is still positive, yet sample 2400 is close to zero. By this instant the sine wave has made 22 complete trips and is passing through zero. A single sample can't tell you how loud a whole note sounds.

```quiz
Q: Two notes share one gain node. The first is halfway through its tail when the second sets the gain to zero. What else goes quiet?
- [ ] Only the second oscillator
- [x] The first note too
- [ ] Only the picture
> A gain node multiplies all the signals that pass through it. Separate envelopes need separate gains.
```

## Listen for a bug that happens during a slow frame

The stage never schedules sound from its drawing function. Why? Pause, drag the time cursor back and forth over a clear and count how many times the same picture gets drawn. A drawing function can run many times for a single landing. Schedule the phrase when you receive the note. Let the player request an encore explicitly.

A browser can suspend audio until the user interacts. The stage creates or resumes the context when you choose **Sound** or **Hear last**. Grading uses a tiny recording stand-in. It never plays a sound.
