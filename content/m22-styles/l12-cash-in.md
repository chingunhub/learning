---
title: "When should the first clear happen?"
minutes: 16
---

Take the same position twice. In the first game you have eleven ready rows. In the second the opponent is about to send five rows.

Should 4-Wide wait for a twelfth?

## A policy can have phases

A move has a completely different purpose during a combo. Yesterday we charged the bot for clearing. Today we ask it to clear on every turn. We can use **two different scoring functions** and decide which one to call.

Try changing the situation. Take one turn even when you disagree with the bot's plan. Does the next decision remember the new situation?

```viz spend
{}
```

Notice that we didn't have to store a `building` flag and worry about resetting it on a restart. The grid, our goal and the current combo already contain enough evidence. A human can hand over the controls halfway through a match and the bot can use the same rule.

### Pass a rule as a value

Here's a tiny version of a phase change. Both moves are already legal. The only thing we're going to change is the function handed to `map`.

```js trace
const choices = [
  { name: 'left', height: 3, clears: 0 },
  { name: 'right', height: 1, clears: 1 },
];
const building = true;
const grade = building ? m => m.height : m => m.clears;
console.log(choices.map(grade));
```

Flip `building` without changing a single move. Which option wins? You can keep the cost of generating candidates separate from the cost of changing your mind.

## See the choice after the choice

Two placements both clear one row. Both leave three cells. Which one helps the next piece?

Run `offers` on the next view using straight drops. Count the moves that also clear one row and preserve three lane cells. A choice that leaves three ways forward is often safer than one that leaves just one. The number is a **proxy**. These are distinct routes in your generator, not a probability that a random bag can be played.

Go one step further. Give the best few children a chance to look at their own replies. Return the **best** continuation. You control the next piece and only need one good path.

```quiz
Q: Four promising moves each have ten follow-ups. A two-step forecast checks only the first four follow-ups per move. Why bother with the cap?
- [x] It bounds the work spent predicting a single decision
- [ ] It proves the fourth follow-up is always best
- [ ] Clearing a fifth piece would break the combo
> Work grows quickly when every branch asks for another list. A budget makes the trade visible.
```

## Think about the shape you'll leave

A placement can make a lovely wall now and leave nowhere for the next Z. While building, keep six candidates with a good immediate wall grade. For each one try the next known piece. Add a little of today's quality to the best grade you can get tomorrow.

When the ceiling gets close, fall back to a different question. Which available placement will give me room **right now**?
