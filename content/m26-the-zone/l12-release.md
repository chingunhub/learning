---
title: "Release the bank exactly once"
minutes: 15
---

A piece locks. Two rows freeze. A new piece won't fit. At that same instant the player asks to release and the clock reaches zero.

How many attacks did we just earn?

One. Any of the three reasons can finish an activation. They should all lead to **one piece of code** that pays it out.

## Separate the request from the payment

The button handler can start a Zone or set a flag asking to end one. Let our two-pass battle frame handle the money. Otherwise a key press could slip an attack between the two seats' decisions.

Test the three exits. Try combining them. Press again after the release and watch what happens to the original bank.

```viz release
{}
```

## Three questions for a resolver

1. Is the Zone idle? Earn charge for cleared lines and use the normal attack.
2. Is it active, with room and time left? Freeze any clear and use zero attack for now. Incoming rows wait under shelter.
3. Is there a reason to release? Freeze the final clear **first**. Take a receipt and keep the coloured bank for the renderer. Restore the board, empty the bank and submit one attack to the ordinary cancellation rules.

The last step reuses `settle`. The damage may be spectacular. The queue doesn't need to know how you earned it.

### Save the evidence

The attack arrives, the score changes, but the animator sees no rows. What happened?

```js trace
const bank = ["blue", "red", "green"];
const receipt = { frozen: bank };
bank.length = 0;
console.log(receipt.frozen);
```

Try saving `bank.slice()`. The colours here are strings. If the renderer later tints individual cells in arrays, how deep will the copy need to go?

## A turn without a placement

A timer can finish while the piece is still in the air. We'll submit a turn with `note: null`. It can release an attack without consuming a piece, locking the current one or causing incoming garbage to rise.

The match loop checks expired timers before accepting fresh input. If the game is already resolving one lock and sees two reasons to release, the same function can still handle it.

```quiz
Q: A release has total power 17 and nine lines are queued, including three still in flight. What goes to the opponent?
- [ ] 17 because the Zone can't be interrupted
- [ ] 11 because only six are ready
- [x] 8 after cancelling all nine
> Shelter prevents a rise. Cancellation still sees all pending packets.
```

In the next part a rival will have to decide when to make this trade. You might want to watch the bot's board as closely as your own.

```checkpoint
Q: A player activates with 17 lines of charge and freezes another four. What charge survives when the Zone ends?
L: m26/l9-quarter
- [x] Five lines
- [ ] Nine lines
- [ ] None
> Spend two full quarters. Frozen rows go into this release and never fill the next meter.
---
Q: The bank grows from six rows to seven. What changes on the playable board?
L: m26/l10-ice-shelf
- [x] The live height falls from 20 to 19
- [ ] The live height stays at 20 for the entire Zone
- [ ] The live height falls from 14 to 13
> Six rows of extra space are used up first. The seventh row must take a slot from the live well.
---
Q: The final lock clears two rows and forces a release. Which receipt should contain the two rows?
L: m26/l12-release
- [x] The bank receipt, once
- [ ] A regular attack and the bank receipt
- [ ] Only a new empty bank after release
> Freeze the final clear before calculating the burst. Send the burst through the usual cancellation step once.
```
