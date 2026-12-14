---
title: 'Drill: deal the pieces'
kind: forge
workspace: blockfall
env: node
summary: Write a fair shuffle, keep a queue of upcoming pieces topped up with bags, and deal every piece of your game from it.
focus: ['src/bag.js', 'src/game.js']
parts:
  - { title: "Shuffle a bag", file: src/bag.js, symbol: shuffle }
  - { title: "Refill the queue", file: src/bag.js, symbol: fillQueue }
  - { title: "Deal a piece", file: src/bag.js, symbol: takeNext }
  - { title: "Start with a queue", file: src/game.js, symbol: createGame }
  - { title: "Deal after landing", file: src/game.js, symbol: landPiece }
readonly: ['src/config.js', 'src/random.js', 'preview.js']
preview: preview.js
needs: [m04/l8-bag-and-queue, m03/l7-kicks]
---

Your game rolls a die for every piece. In this drill it deals them from shuffled bags, through a queue the player can see.

There's a new file, `src/bag.js`, with three small functions. Then two places in your `src/game.js` change to use them.

```viz-flow
{
  colWidth: 190,
  rowHeight: 96,
  nodes: [
    { id: 'shuffle', label: 'shuffle', sub: 'seven letters, mixed', col: 0, row: 0, color: '#b388eb' },
    { id: 'fill', label: 'fillQueue', sub: 'adds whole bags', col: 1, row: 0, color: '#f2a65a' },
    { id: 'take', label: 'takeNext', sub: 'the front of the queue', col: 2, row: 0, color: '#7bd389' },
    { id: 'game', label: 'your game', sub: 'createGame, landPiece', col: 3, row: 0, color: '#5aa9e6' },
  ],
  edges: [
    { from: 'shuffle', to: 'fill', label: 'a bag' },
    { from: 'fill', to: 'take', label: 'a full queue' },
    { from: 'take', to: 'game', label: 'a letter' },
  ],
  steps: [
    { focus: ['shuffle'], caption: '**1.** `shuffle(items, random)` returns the items in a random order.' },
    { focus: ['shuffle>fill', 'fill'], caption: '**2.** `fillQueue(queue, random)` adds shuffled bags to the back of the queue until it holds at least seven.' },
    { focus: ['fill>take', 'take'], caption: '**3.** `takeNext(queue, random)` tops the queue up, then takes the letter at the front.' },
    { focus: ['take>game', 'game'], caption: '**4.** `createGame` and `landPiece` get every piece from `takeNext`.' },
  ],
}
```

The preview has a side panel that shows the next five pieces in your queue. Under the well it lists the letters dealt so far in groups of seven: once your game uses the bag, every full group has one of each. **Same game again** restarts with the same seed, and should deal exactly the same pieces.

`src/random.js` has changed. It now exports `TYPES`, the seven letters, and `createRandom(seed)`. It's read-only, and short: have a look.

## Your task

In all of these, `random` is a function like `Math.random`: each call returns a number from 0 up to, not including, 1. Use the `random` you're given. Never call `Math.random` in `src/bag.js`.

### 1. `shuffle(items, random)` in `src/bag.js`

| Rule | Details |
| --- | --- |
| Returns | A new array with the same items, in a random order |
| `items` | Not changed |
| Fair | Every order is as likely as every other. Use the walk from the lesson: from the last position back, swap with a random position **at or before** it |
| Its only source of luck | The `random` it was given |

### 2. `fillQueue(queue, random)` in `src/bag.js`

`queue` is an array of piece letters, the next piece first. `fillQueue` changes it.

| Rule | Details |
| --- | --- |
| The queue holds fewer than seven letters | Add a shuffled bag of all seven `TYPES` at the back, and check again |
| The queue holds seven or more | Do nothing |
| What's already in the queue | Stays, in the same order, at the front |

### 3. `takeNext(queue, random)` in `src/bag.js`

| Rule | Details |
| --- | --- |
| First | Top the queue up with `fillQueue` |
| Then | Remove the letter at the front of the queue and return it |

```js
const queue = [];
takeNext(queue, random); // 'S', say. The queue now holds the other six of that bag
takeNext(queue, random); // the queue was short, so a second bag joined before this one left
```

### 4. `createGame(random)` in `src/game.js`

| Rule | Details |
| --- | --- |
| Parameter | `createGame` takes a `random` function. Called with nothing, it uses `Math.random` |
| `game.random` | The random function, kept for later |
| `game.queue` | An array of upcoming letters |
| `game.piece` | No longer always a T: `createPiece` of a letter from `takeNext` |

A parameter can have a default value, used when the caller leaves it out:

```js
function greet(name = 'you') {
  return 'Hello, ' + name;
}
greet();      // 'Hello, you'
greet('Ada'); // 'Hello, Ada'
```

### 5. `landPiece` deals from the queue

The new piece is `createPiece` of a letter from `takeNext`, with the game's own queue and random. `randomType` isn't used any more: take its import out.

## Try it in play

Choose **Same game again** twice and compare the first five previews. If just the first letter agrees, check every place that consumes randomness. A single extra draw shifts all the later bags.

## Hints

### Starting the shuffle
The function mustn't change `items`. What could you make first, so that all the swapping happens somewhere else?

### Which positions does the loop visit?
The lesson walked from the last position back towards the first. What's the index of the last position? Is there any point visiting position 0, where the only choice is to swap with itself?

### Picking the position to swap with
You need a whole number from 0 to `i`, including `i`. The lesson has the line. Why is it `i + 1` and not `i`?

### My shuffle fails the fairness test
Where does your swap partner come from: the positions at or before `i`, or the whole list? And is the shuffle built on `sort`? Sorting with a random answer isn't fair either.

### How long does fillQueue keep adding?
It's "while the queue is short". What's short? What does the queue's length become after one bag is added to an empty queue, and after one is added to a queue of six?

### The queue has an array inside it
`queue.push(bag)` adds one item. What did the lesson put in front of `bag` to add its seven letters one by one?

### Taking from the front
Which array method removes the **first** item and hands it to you?

### The first piece of a game
Inside `createGame`, the queue and the piece depend on each other: the piece comes out of the queue. Could you make the queue in a variable first, and build the object after?

### Same seed, different pieces
Is every bit of luck in your game coming from `game.random`? Search `src/bag.js` and `src/game.js` for `Math.random`: it should appear once, as the default in `createGame`.
