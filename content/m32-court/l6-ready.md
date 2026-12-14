---
title: "What did both players agree to?"
minutes: 9
---

You're ready for a normal duel. The host switches to a Zone battle and immediately starts the round.

You pressed Ready. But **which game did you agree to?**

## Readiness belongs to the rules

Give each player one ready flag. Set it from a message containing the new value. If the player presses Ready twice by accident, the second message still means ready. A toggle would do the opposite.

When the host really changes a rule, clear **both** flags. From then on, only the newer confirmations count.

```viz roomConsent
{}
```

The room starts in `lobby`. As soon as both people are ready, it enters `live`. In this phase a request to change a rule has no effect. We don't want a delayed lobby message to rewrite the middle of a battle.

### A button press and its echo

Suppose the client repeats a confirmation while waiting for its reply. Stop on the second message. Are the two versions still showing the same lobby?

```js trace
let flip = false;
let ready = false;
for (const value of [true, true, false]) {
  flip = !flip;
  ready = value;
  console.log("Toggle", flip, "set", ready);
}
```

Repeating the same assignment has the same effect as doing it once. Programmers call that property **idempotence**. It will come back when we post chat messages.

## Return the moment it happens

There's a difference between “the game is running” and “this message started the game.” We'll have `ready` return true only for the second case.

That gives our caller a precise place to create a pair of boards. There's no window where a second ready request could reset the match by mistake. The updates within a single handler are synchronous.

```quiz
Q: The host requests the current rule again while the other player is ready. What changes?
- [ ] Both ready flags clear
- [x] Nothing changes
- [ ] Start a new game
> Treat a repeated value as a no-op. A player only needs to confirm a different set of rules.
```

## The three presets

**Duel** is an ordinary fight to the top. **Zone** adds the resource you can bank and release. **Crossfire** is a teaching preset. Both wells begin one drop away from a four-line clear, so it's easy to test the timing of an exchange.

Open player 2. Join both windows, confirm one seat and then change the rules as host. When both have confirmed the new rules the bench will say Live. The next drill builds what starts running at that moment.
