---
title: "Work backwards from the spin"
minutes: 11
---

The nicest surprise in the last part was how little Speed Demon needed to borrow from Master. Let's send something the other way. Perfect can read an opening diagram. Can that help Master set up the very first spin?

Instead of asking what to put down next, start with the picture **after** a double has been prepared. Remove the four cells where the T will arrive. Use the remainder as the target.

```viz roof
{}
```

## Two completely different searches

In one variation on the [TKI opener](https://four.lol/openers/tki/), an early horizontal I gives the other pieces a shelf. The pattern leaves room for the T. The first part of our plan is to build a particular arrangement under our own holding and movement rules.

Our opening search uses straight drops. That's perfectly reasonable for its limited job. But try dropping a T **straight down** at the end. The very overhang you built to make a spin also stops the drop.

Hand the resulting grid to your full movement search. Use a fresh T, turn off hold for this question, and keep only full spins clearing at least two lines. Now the plan has a reason to exist.

## Where did the T go?

The diagrams in `src/roofs.js` never spend a T. If a visible T has already passed through the queue, it must be waiting in hold. When there is still an `after` view, read the next active piece and the pocket. Reject a T that's farther away than that.

A special case comes up when the last diagram piece exhausts the forecast. A T you saw has to be in the pocket. The next active letter is unknown, but on a low, open well we can still plan to swap it out. We'll look at the board again before actually doing so.

```quiz
Q: The search can build a roof with five legal drops. Why look for a T route separately?
- [ ] The game forgets which rows are occupied
- [x] A nice-looking space can be unreachable, or its final movement might earn no spin
- [ ] Every T can kick through every roof
> First prove the construction. Then prove that its intended use really works.
```

### Where does the first turn end?

A plan can include commands for several pieces. The pilot wants one piece at a time. Count the commands in this plan and the number of **locks**. Why are they different?

```js trace
const tape = ['hold', 'left', 'drop', 'cw', 'drop'];
const boundary = tape.indexOf('drop');
const first = tape.slice(0, boundary + 1);
const remaining = tape.slice(boundary + 1);
console.log(first, remaining);
```

A hold changes who is on screen without ending the turn. This example uses a plan we already trust. For an unknown tape, decide what you should do with a boundary of −1 before relying on that slice.

## Plans and commands

A complete route is wonderful for explaining a choice. The game still receives just the first move. If a new row of garbage interrupts the opening, the next decision will get another chance.
