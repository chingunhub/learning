---
title: 'The bag and the queue'
minutes: 14
---

Your game picks each new piece with `Math.random()`. Play it for a while and you'll notice it has moods. Sometimes the long piece doesn't show up for ages. Sometimes you get the same awkward piece three times running.

That isn't a bug in your code. It's what real randomness looks like, and it's not much fun. This lesson replaces it with something that still surprises the player and never cheats them.

## What's wrong with rolling a die

Picking one of seven pieces at random, every time, is like rolling a seven-sided die. Each roll has no memory of the one before.

| What can happen | How often |
| --- | --- |
| The same piece twice in a row | 1 time in 7 |
| No long piece in the next 20 pieces | About 1 game in 22 |
| No long piece in the next 40 pieces | Rare, and it will happen to somebody |

```viz-grid
{
  title: 'Twenty-one pieces, dealt two ways',
  size: 22,
  boards: [
    { title: 'A die', rows: ['SZSSOTZ', 'LZTTSOZ', 'SJZOLSS'], note: 'no long piece at all' },
    { title: 'Bags', rows: ['TSOZILJ', 'JOTLSZI', 'IZLTJOS'], note: 'one of each, three times' },
  ],
}
```

A player who loses because the game withheld a piece for forty turns didn't lose to their own mistakes. A good game makes the **order** unpredictable and the **supply** dependable.

## The bag

The fix is simple enough to do with real objects. Put one of each piece in a bag. Shake it. Deal them out one at a time. When the bag is empty, put all seven back in and shake again.

That gives the player three promises:

| Promise | Why it holds |
| --- | --- |
| Every piece arrives once in each run of seven | A bag holds exactly one of each |
| You never wait more than 12 pieces for the one you need | Worst case: first out of one bag, last out of the next |
| Never the same piece three times in a row | Twice can happen, across the join between two bags |

"Shake the bag" in code is: take the seven letters, and put them in a random order. That's called a **shuffle**.

```quiz
Q: With bags, you've just been dealt an S, and it was the last piece of its bag. Can the very next piece be an S too?
- [x] Yes. A new bag starts, and its S might come out first
- [ ] No. The bag system never repeats a piece
- [ ] Only if the bag was shuffled badly
> Each bag is shuffled without looking at the last one, so the join between two bags can repeat a piece. What can't happen is a third: the new bag only has one S in it.
```

## Shuffling properly

There's a well-known way to shuffle a list fairly, and it's the same thing you'd do with a hand of cards: pick one at random to be last, then pick one of the **rest** to be second to last, and so on.

In code, walk from the last position back towards the first. At each position, pick a random position **at or before it**, and swap the two.

```viz-grid
{
  title: 'Shuffling five pieces, from the back',
  labels: 'index',
  size: 34,
  rows: ['IOTSZ'],
  steps: [
    { caption: 'Start at the last position, `i = 4`. Pick a random position from 0 to 4. Say it comes out as **1**.', rows: ['IOTSZ'], mark: [[0, 4], [0, 1]] },
    { caption: 'Swap positions 4 and 1. Position 4 is now **settled**: it won\'t be touched again.', rows: ['IZTSO'], mark: [[0, 4]] },
    { caption: '`i = 3`. Pick from 0 to 3. Say **3**: it swaps with itself, which is allowed, and stays where it is.', rows: ['IZTSO'], mark: [[0, 3]] },
    { caption: '`i = 2`. Pick from 0 to 2. Say **0**. Swap positions 2 and 0.', rows: ['TZISO'], mark: [[0, 2], [0, 0]] },
    { caption: '`i = 1`. Pick from 0 to 1. Say **0**. Swap. Position 0 is the only one left, so the shuffle is done.', rows: ['ZTISO'], mark: [[0, 1], [0, 0]] },
  ],
}
```

"A random position from 0 to `i`" is the same trick you saw in `randomType`:

```js
const j = Math.floor(random() * (i + 1)); // a whole number from 0 to i
```

`random()` gives a number from 0 up to, but not including, 1. Times `i + 1` and rounded down, that's one of `i + 1` whole numbers: 0, 1, … `i`.

And swapping two items of an array takes one line:

```js trace
const list = ['S', 'L', 'I'];
const i = 2;
const j = 0;
[list[i], list[j]] = [list[j], list[i]];
console.log(list);
```

Why does this keep the S? JavaScript reads both entries on the right before writing either entry on the left. Try doing it with two assignments, `list[i] = list[j]` followed by `list[j] = list[i]`. Find the instant the I disappears.

> [!WARNING] The shuffle that looks right and isn't
> A tempting shortcut is to swap every position with a random position from the **whole** list. It mixes the list, and it looks random. It is unfair: some orders come up more often than others. With three items there are 27 equally likely ways that shuffle can run, and 6 possible orders. 27 doesn't divide by 6, so they can't come out evenly. Always pick from "at or before `i`", never from everywhere.

Here you can count every route. Select one order to see which random picks lead to it. This works even if the sample you just shuffled looked perfectly fair.

```viz shuffle
{}
```

## Don't reach for the dice: be handed them

Here's a habit worth forming. Look at two ways to write the shuffle:

```compare
--- ✘ Reaches for Math.random
function shuffle(items) {
  // … Math.random() …
}
// Different every run.
// How would you check it?
--- ✔ Is handed its randomness
function shuffle(items, random) {
  // … random() …
}
// shuffle(list, Math.random) in the game.
// shuffle(list, anythingElse) to test it.
```

The second one takes the source of randomness as a **parameter**: a function that returns a number from 0 to 1 each time it's called. In the game you pass `Math.random`. To check your work, you can pass a function whose answers you know.

You've done this twice already. `update` was handed `dt` so it never looked at a clock. `findKick` was handed its table. A function that's given what it needs can be run with anything.

## The same game twice

Being handed the randomness makes one more thing possible. A **seeded** random function gives numbers that look random and always come out in the same order for the same starting number, the **seed**.

```js
const random = createRandom(42);
random(); // 0.6011…
random(); // 0.4482…   the same two numbers, every time you start from 42
```

Start two games from the same seed and they deal exactly the same pieces. That's how a game can offer a "daily challenge", replay a match, or let two players race on identical pieces. `createRandom` is supplied for you in the drill; what matters is that your code accepts whatever random function it's given.

```quiz
Q: A function `shuffle(items, random)` is called twice with the same list and the same seeded `random`, freshly made from seed 7 each time. What do the two results look like?
- [ ] Different, because shuffles are random
- [x] The same order both times
- [ ] The second one is the first one reversed
> The shuffle's only source of surprise is the `random` it's handed. Two fresh functions from the same seed give the same numbers, so the same swaps happen.
```

## The queue

Players want to see what's coming. So the game doesn't deal a piece at the moment it's needed: it keeps a **queue** of upcoming pieces, and shows the front of it.

A queue is an array used in one particular way: things join at the **back** and leave from the **front**.

| Job | Method | Example |
| --- | --- | --- |
| Take the next piece | `queue.shift()` | Removes the first item and gives it to you |
| Add a bag | `queue.push(...bag)` | Adds all seven at the back, in order |

The three dots in `push(...bag)` spread the bag out into seven separate items. Without them you'd push one item that is itself an array.

The queue needs topping up, or it runs dry. The rule: **whenever it holds fewer than seven pieces, add a whole new bag.**

```viz-grid
{
  title: 'The queue, one row. The front is on the left.',
  size: 26,
  rows: ['TSOZILJ......'],
  steps: [
    { caption: 'A new game: one shuffled bag in the queue.', rows: ['TSOZILJ......'] },
    { caption: 'A piece is needed. It leaves from the **front**: `shift()` gives the T. Six are left.', rows: ['SOZILJ.......'], mark: [[0, 0]] },
    { caption: 'Six is fewer than seven, so a whole new bag joins at the **back**. Thirteen in the queue.', rows: ['SOZILJJOTLSZI'], mark: [[0, 6], [0, 7], [0, 8], [0, 9], [0, 10], [0, 11], [0, 12]] },
    { caption: 'The next six pieces leave without any topping up. The player can always see at least five ahead.', rows: ['JOTLSZI......'] },
  ],
}
```

Bags always go in whole and in order, so the stream that comes out is still bag after bag. The queue changes **when** the shuffling happens, not what the player gets.

```quiz
Q: The queue holds `['S', 'O']` and a new bag `['T', 'I', 'Z', 'L', 'J', 'S', 'O']` is added with `queue.push(bag)`, without the three dots. What is `queue.length` afterwards?
- [ ] 9
- [x] 3
- [ ] 7
> Without the dots, the whole bag goes in as a single item: `['S', 'O', [ … ]]`. The third "piece" would be an array, and the game would break when it reached the front. `queue.push(...bag)` adds seven items.
```

Next you'll write the shuffle, the queue, and wire them into your game. The preview grows a side panel that shows the next five pieces.
