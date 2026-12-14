---
title: "Make the release worth hearing"
minutes: 13
---

We tried making every effect louder. We tried banners right over the playfield. It was hard to see the next piece and exhausting to listen to.

Let's give a giant release a recognisable sound without losing the small ones. A bigger bank will climb higher and put its notes closer together. The frozen rows themselves become the fragments. A single number beside the well can do the rest.

## Three inputs, three jobs

The **stored power** comes from actual locks. A spin and an ordinary clear can freeze the same number of rows and still be worth different amounts.

The **bonus** depends on how long you waited to activate and how many rows you kept. There is an extra incentive for pushing beyond 19, when just a few rows of the live well remain.

The **tier** controls the sound and light. It counts how many milestones you reached. It never changes the attack.

```viz crescendo
{}
```

## A curve you can reason about

With four quarters, each frozen row is worth one and a half bonus rows. Keep the fraction until after multiplying. With a single quarter the rate is three quarters of a row.

At 19 frozen rows the full start is worth 28 bonus rows. At 20 it's 30, plus another four for crossing into the steep part of the curve. Would you risk another piece?

```quiz
Q: The player froze 20 rows on a full start and stored 13 attack. What should a release send before cancellation?
- [x] 47
- [ ] 34
- [ ] 67
> 30 for the bank, 4 for the row past 19 and 13 already earned. The 20 frozen rows aren't themselves an extra attack.
```

## More motion in the same time

We can fit nine onsets into 352 ms. Start with a low triangle wave. Rise through fifths and octaves with the brighter notes fading behind the new piece.

The synthesis work from the sound course already schedules fading envelopes. Return descriptions of sounds. The renderer can mute them, delay them, or schedule them against the audio clock. There is no reason for a scoring function to open an audio device.

### Listen with a ruler

We want the first note at zero and the last at 352. This sketch leaves a gap at the end. Count the spaces between the notes, then fix the divisor.

```js trace
const onsets = 9;
const span = 352;
for (let i = 0; i < onsets; i++) {
  const at = i * span / onsets;
  console.log(i, Math.round(at));
}
```

Try three notes. It's easier to hear the arithmetic when the middle note should land exactly halfway. What special case would you need for a single note?
