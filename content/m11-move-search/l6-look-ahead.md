---
title: "Spend a lookahead budget"
minutes: 16
---

Your bot can reach the pocket under a ledge and choose which piece to use. It still prices every landing as though this were its last turn. A tempting clear can leave a roof that the next visible piece fits badly. How much work would it take to see one move ahead?

## Spend the expensive search on the current piece

Gather every reachable root landing from keep and any legal hold. Rank all those roots together. Keep the best few immediate choices as a **beam**. Width three means three first moves survive, even if they all came from the same hold decision. Look at just one more piece for each survivor. On this second ply, straight drops give a cheaper estimate. A tuck on the next turn might do better than the estimate.

### Give the bar somewhere to land

Here’s the puzzle from the next drill. Put the teal L on the **Right edge** first. The following piece is an orange I. It can lie across four columns or stand in a single column. How many starting columns are there for each orientation?

Try to leave a smooth surface. Pick a starting column and choose **Score this**. The rings mark empty cells under a roof. Try a few more replies. Each little bar compares a score with the other replies to this **same** L. Taller is better. A line under a column number means it earns the highest score.

```viz replies
```

Choose **Show all 17**. There are three equally good replies at the right edge. Switch the L to **Middle** and try the horizontal bar starting in column 2. Which cells just below the orange bar did the teal L fill? Compare the two boards by switching the L back and forth with that same reply selected.

### Take one reply back to its parent

We use the best reply we found for each L. The first choice here wins on immediate score. Does it still win when you add half of each reply? Choose a position to see that branch of the search. A tie in the reply score goes to the first landing the CPU found.

```viz-tree
{ title: 'Two finalists, one reply each', root: { label: 'This turn', note:'The L is active and the I is next. Hold is disabled in this puzzle.', board: ['..........','..........','..........','..........','..........','#.........','##........','#.##....##'], children: [
  { id: 'a', label: 'L on the right · −14.25', note:'The right edge wins on its first score. Check the low gap to the left of the L.',
    board: ['..........','..........','..........','..........','..........','#.........','##.....LLL','#.##...L##'],
    children: [{ id: 'ar', label: 'Best I reply −17.65', note:'Three vertical placements tie. Column 0 comes first in the move list.',
      board: ['..........','I.........','I.........','I.........','I.........','#.........','##.....LLL','#.##...L##'] }] },
  { id: 'b', label: 'L near the middle · −14.60', note:'This L pays an extra 0.35 now. Four level cells will support the I.',
    board: ['..........','..........','..........','..........','..........','#.........','##....L...','#.##LLL.##'],
    children: [{ id: 'br', label: 'Best I reply −15.90', note:'The horizontal I adds no new holes. Its forecast gains 1.75 over the other branch.',
      board: ['..........','..........','..........','..........','..........','#.........','##IIIIL...','#.##LLL.##'] }] }
]}, steps: [
  { focus: ['a','b'], caption: 'With the starting weights, the greedy CPU puts the L on the right.' },
  { focus: ['ar','br'], caption: 'Forecast the best straight reply on each resulting board.' },
  { focus: ['b'], reveal: { a: '−23.075', b: '−22.550' }, caption: 'Add half the forecast. Making room for the bar recovers the immediate cost.' }
] }
```

The combination `immediate + 0.5 × forecast` is a policy choice. A discount makes a rough second-ply estimate count less than the immediate observation. A width-one search can price the future but cannot change its first choice. With width zero the drill specifies a greedy baseline that skips the forecast entirely.

### Put a price on another branch

For this L puzzle, each of the six immediate finalists has exactly 17 straight I replies. Use the discount to decide how much each reply is worth. The numbers are from the starting weights. Tied roots stay in the order you generated them.

Try width zero, then width one. Find the smallest width that changes the chosen move at the usual discount. After that, notice how much work another column of search buys you.

```viz beam
{}
```

### Hide a brilliant reply behind an ordinary move

The immediate scores are already in order. To isolate the effect of width, give each move a reply worth half its score. This is a small numerical model. The drill tells you the weights to use in your game.

```js trace
const now = [12, 11, 7];
const later = [0, 6, 40];
const width = 2;
const shortlist = now.slice(0, width);
const totals = shortlist.map((value, i) => value + 0.5 * later[i]);
console.log(totals);
```

At width 1 the first move wins by default. At width 2 the answer changes. Can you predict the winner at width 3? To go from two candidates to three, we've paid for one more search. Increasing width again buys nothing on this board.

That gives you two questions to ask about a stronger bot. How often did extra work change its decision, and what did it cost when the decision stayed the same?

## Losing and missing information

An empty pocket followed by a hold consumes one visible letter. Use the next letter left on **that branch** for its reply. If there is no visible letter, give the forecast zero. If the next letter is known and cannot spawn, that branch has a certain loss under the engine rules. Give it `-Infinity`. When all shortlisted moves have that value, the first one still supplies a playable root move.

```quiz
Q: Width is two. A third-ranked immediate move would have a spectacular reply. Can the search choose it?
- [ ] Yes, because all second pieces are visible
- [x] No, its root was pruned before any reply was scored
- [ ] It can choose it only when hold is occupied
> Beam width buys a bounded amount of exploration. A wider beam can recover an idea that a narrow one discards.
```

The drill opens on the same L and I puzzle as the diagram. At width one the two wells match. Widen to three and press **Show replies** to see where the bar would land on each root board. You can replay the puzzle or take the planner into a fresh seeded game.

## Trace a decision from memory

```checkpoint
Q: Why keep the rotation in the visited key even though the output merges landings with identical occupied cells?
L: m11/l4-reachable-drops
- [x] The next turn can have different legal kicks from different facings
- [ ] Every square rotation deserves its own final landing
- [ ] It makes a piece fall one row faster
> Exploration must preserve future legal moves. Reporting final board shapes has a different job.
---
Q: Your active S, empty pocket, and preview O, I produce an O root with a hold prefix. Which letter do you forecast on that root?
L: m11/l5-use-the-pocket
- [ ] S
- [ ] O
- [x] I
> The O became the root piece. Holding filled the pocket with S and consumed O from the preview.
---
Q: Both roots have a known next letter. One blocks its spawn. The other has a legal reply with value −40. Which forecast is better?
L: m11/l6-look-ahead
- [ ] The blocked spawn, with a neutral zero
- [x] The legal −40 reply, because a known top-out costs negative infinity
- [ ] The two are tied because neither earns points
> Zero is reserved for missing information. A known blocked spawn gives the planner a definite outcome.
```
