---
title: "Nine games, one front door"
minutes: 18
---

You've built a small arcade. You can sprint, dig, stretch a Zone past twenty lines and watch seven minds fight over one finish. How many games should still be running after a player goes home?

Follow the **visits** in the experiment. Keep an old Exit button. See if it can throw you out of a later game.

```viz arcade-route
{}
```

## What the menu needs to know

The menu knows names and IDs. The match knows how to handle input and when to draw. The bit in the middle decides **which screen is alive**.

Use an object as a directory of functions. `screens.dig` is the opening function. `screens.dig()` calls it right now. Store the first form until you actually need to play. Check `Object.hasOwn` before accepting an ID. Ordinary objects inherit properties such as `toString` and we don't have a game by that name.

## Each visit gets a return address

A menu visit gets two arguments, the scene lifetime you just wrote and a callback to start a named game. A game visit gets a lifetime and a callback to go home. They can each request only the transition that makes sense.

Consider this smaller version.

```js trace
let current = null;
function visit(id) {
  const here = { id };
  current = here;
  return () => console.log(id, here === current);
}
const first = visit('dig');
const again = visit('dig');
first();
again();
```

Change the comparison to `here.id === current.id`. That gives two old buttons the same authority. You've seen this before with two worker requests about the very same board. The identity of a **visit** tells us more than the name of a mode.

```quiz
Q: Your first Dig match was closed. The menu opened and started Dig again. Both have the same seed. Can a callback from match one still leave match two?
- [x] No, the captured scene is no longer current
- [ ] Yes, the seeds match
- [ ] Yes, as long as the title is unchanged
> The exact lifetime that owned the callback must still be in control.
```

## The order of a handoff

1. Remove the outgoing visit's authority. Set the active reference to `null`.
2. Call `end` on the old lifetime. Even an exit request made during cleanup now has no effect.
3. Create a new lifetime and make it current.
4. Mount one screen. Give its callback a way to compare this particular lifetime with the current one.

If a screen fails while starting, it might already have listeners or a scene behind it. Release its lifetime before you let the error reach Play. Don't quietly turn a broken launch into a blank screen.

## A game you can keep

Finish the drill. In Play, open Battle royale. Start it, take over, leave through Menu, then run Sprint. Return again. The selection and your controls should stay with you.

From **My builds**, open **Play & save**. If you've finished the other courses, choose **Sources** and try your engine, game feel and bot decisions together. Download the project, open `index.html` and start whichever game you like. The JavaScript you wrote is beside it.

The next course changes one assumption. In a local arcade we can stop the world to read the scoreboard. What happens if the other person is playing in a different browser and never pressed Pause?

```checkpoint
Q: A player clicks an icon inside a mode button after you replaced every button on the page. Where can one listener still catch the click?
L: m38/l24-menu-input
- [x] On the unchanged shelf, checking the closest enabled button
- [ ] On the old button we removed
- [ ] On the text of the new title only
> A click bubbles through the new button to its parent. The shelf's lifetime covers every redraw of its choices.
---
Q: The saved style is valid but two actions both use C. Which part has to recover together?
L: m38/l27-remember-me
- [x] All the key assignments
- [ ] Only the name of the scene
- [ ] Every field including the valid style
> A one-to-one mapping is a property of the whole layout. The board colour has no part in that constraint.
---
Q: You started a second Duel and a callback from the first one finally fires. Both visits have the same ID. What should the callback compare?
L: m38/l29-the-arcade
- [x] The lifetime it captured and the active lifetime
- [ ] The game title and the current title
- [ ] The elapsed seconds at both visits
> Each opening has a fresh lifetime. An old closure cannot act for the new one even when the same mode opens twice.
```
