---
title: "A specialist who can change plans"
minutes: 11
---

You're halfway through a pretty opening. The opponent sends garbage. One of your rehearsed pieces now hits a block instead of falling into place.

Should you play the next six commands anyway?

## A forecast expires when the board changes

Keep your old plan for the replay. Choose the next **move** on the live board. That way an opening is something the bot recognises each turn. It never assumes that an unrelated piece of board still belongs to yesterday's picture.

Start with the cheapest certain win. Look at every offer you already have. A perfect clear that needs a kick may be right there, even though the cheap search in the next step couldn't find it.

```viz specialist
{}
```

## A policy is an order of questions

| First question that succeeds | Decision |
| --- | --- |
| Does a legal offer clear everything now? | Take it |
| Can I prove a finish in the next four turns? | Lead with its first move |
| Can I still build an opening from the book? | Continue that pattern |
| Otherwise | Keep a low, useful board |

You'll see two kinds of search working together. The short search uses straight drops and a limit. It can see a solution without needing a matching book entry. The opening search reaches further but restricts itself to a handful of marks.

When nothing is proven, play well. Give the board a little more credit for being low. Let Master notice a great spin. A specialist can have a personality without missing an opportunity.

### Two good suggestions

Both the solver and the book have an answer. Does the bot need both? `find` calls a function on successive entries until it gets its first truthy result. Follow the last call it actually makes.

```js trace
const checks = [
  { name: 'clear now', proved: false },
  { name: 'finish soon', proved: true },
  { name: 'opening', proved: true },
];
const choice = checks.find(test => test.proved);
console.log(choice?.name ?? 'fallback');
```

The array above stores completed results for clarity. In the real game, doing an expensive search **before** asking whether you need it would still spend time. In the drill, call each search only after cheaper questions have failed.

## Follow one run

In the drill, try **Bag 4**. Its first bag is `T Z S I J O L`. The first six placements can make an opening while saving the I. After that, your solver can find four moves for a perfect clear. Turn the finish budget down to one. Which label changes first?

A reproducible run is useful for understanding a bug. It is terrible evidence for the claim “my bot is better”. Compare both policies on the **same** list of seeds before making that claim.

```quiz
Q: A legal kick empties the well immediately. A cheap forecast recommends a four-turn finish by straight drops. Which should Perfect choose?
- [x] The immediate clear
- [ ] The longer forecast
- [ ] Whichever answer used more nodes
> The legal offers include movement the straight-drop search cannot see. An immediate success takes priority.
```

```checkpoint
Q: Twelve cells occupy four rows. Could two more pieces empty the well?
L: m21/l6-count-before-search
- [ ] Yes, because twenty cells is a multiple of ten
- [x] No. Two rows worth of blocks can't retire four different occupied rows
- [ ] No, because the well needs an even number of pieces
> The occupancy test adds a second necessary condition to the area test.
---
Q: You hit the budget on an unfinished branch. What can you safely remember as impossible?
L: m21/l7-proof
- [ ] The root and every child
- [x] Only positions already proved impossible for their remaining turns
- [ ] Every position that was on the stack
> A limit is an unanswered question.
---
Q: A diagram matches the cells but you have no legal route for the next marked letter. What should the bot do?
L: m21/l9-opening-book
- [ ] Place the letter directly on the target
- [x] Try another pattern or choose a legal fallback
- [ ] Remove the obstructing cell
> The game accepts inputs. A pattern can only narrow the search.
```
