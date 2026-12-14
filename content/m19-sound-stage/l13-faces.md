---
title: "Seven faces, one landing"
minutes: 8
---

The square clears two lines. The score goes up. Speed Demon looks furious.

Is that a bug? It depends on what happened a moment ago. A plain double just ended a chain of twenty difficult clears. Counter might be relieved that it got away from the ceiling. Perfect might be looking at the one stray block that spoiled an empty well.

## Read a decision from a face

The same event can tell a different story about each character. We can give the face a small set of rules. The first matching one wins. More important events go earlier.

| Character | What catches their eye |
| --- | --- |
| Master | Turns that fit under a roof |
| Perfect | An empty well |
| Speed | Building or losing a long run |
| Wide | A long combo |
| Stacker | Four lines at once |
| Counter | Getting out of danger |
| Adaptive | A little bit of everything |

Imagine that a clutch clear also empties the well. What would Perfect do if we checked for danger first?

Change the order of the rules. Check the expression beside each name. Then seek to 700 ms during a spin. Who is still celebrating?

```viz act
{}
```

```quiz
Q: Every new landing sets a character to focus as its last line of code. Why do you never see a victory?
- [ ] The animation needs more colours
- [x] The fallback also runs after a match, replacing the choice
- [ ] The landing must have cleared zero lines
> Return from a matching branch or make the fallback the final else. Order and exclusivity are separate decisions.
```

### The first true thing

Imagine three cues arrived together. There is one face. Here's a way to rehearse the order using only names and Booleans. What wins if two cues are true?

```js trace
const facts = { spin: true, perfect: true, broke: false };
const order = ['perfect', 'broke', 'spin'];
const winner = order.find(key => facts[key]);
console.log(winner);
```

Reverse the list. Which input facts changed? None. Something that felt like a problem in the drawing code may turn out to be a decision about priority two functions earlier.

## A face needs a way home

A reaction is about the recent past. If the board has been quiet for two seconds, watching someone still look shocked is funny just once.

The stage passes `age` in milliseconds since the note. Use a short generic reaction for a quiet placement, longer for a major event. Drawing a frame at age 0 or 900 must never trigger an extra action. The artist animates each pose. You decide **which** pose and **when** to retire it.

Open the drill, choose **Perfect**, clear the well and pause. Change the mascot while the picture is frozen. The board doesn't change. Only the meaning of the event does.
