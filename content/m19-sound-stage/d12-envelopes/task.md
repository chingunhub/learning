---
title: "Drill: play the phrase without clicks"
kind: forge
workspace: studio
env: node
summary: "Schedule oscillator starts and gain envelopes from one audio timestamp, then retire each voice cleanly."
focus: ["src/synth.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m19/l12-envelopes"]
---

In `src/synth.js` implement `play(audio, notes, muted)`. The input list comes from your last drill. The tones have positive peaks and last at least 70 ms.

Return **0** and do no work when muted, when the context is missing or when the list is empty. Otherwise read `audio.currentTime` **once** for the whole phrase.

For every note:

1. Make a fresh `audio.createOscillator()` and `audio.createGain()`. Set the oscillator's `type` and `frequency.value` from the record.
2. Connect oscillator to gain and gain to `audio.destination`.
3. Compute `start` and `end` from `at` and `ms`. Both inputs are milliseconds.
4. Set `gain.gain` to 0 at the start, ramp linearly to `peak` after .006 seconds, exponentially to .0001 at the end and linearly to zero .008 seconds later.
5. Schedule `osc.start(start)` and `osc.stop(end + .008)`.

Return the number of oscillators scheduled. Try **Hear last** after a drop. Move the time slider. It should stay quiet until you ask for a replay.

## Hints

### Muted notes still create sound nodes

Put every reason to stay quiet at the top. Read the clock once just below that return.

### Delays throw off the rhythm

Use `start = origin + note.at / 1000` and `end = start + note.ms / 1000`. A delay and a duration are different parts of the timeline.

### I hear a click at the end

Write the four scheduled gain changes in time order on `gain.gain`. The end of the last ramp and the stop time should agree.
