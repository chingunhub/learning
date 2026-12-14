---
title: "The click that hit the picture"
minutes: 16
---

You add a little picture of a stopwatch to Sprint. Now clicking the word works, clicking the stopwatch does nothing, and switching shelves breaks both.

Press the picture in the diagram. Which element saw the click first? Follow the event up to the shelf.

```viz event-path
{}
```

## A click has a route

A browser event has a `target`, the element it was aimed at. A listener has a `currentTarget`, the element you put the listener on. They can be different.

```js
list.addEventListener('click', event => {
  console.log(event.target, event.currentTarget);
});
```

A normal button click **bubbles**. A listener on the parent can hear a click from a child. One listener on the shelf survives replacing all the buttons. This is **event delegation**.

## Find the owner

Start at the target. `closest('button[data-mode]')` checks the element itself, then walks up its ancestors until it finds a match. The answer might be `null`. It might also be **above** the shelf. Check `list.contains(button)` before using it. Disabled buttons are out too.

Call `button.focus()` on a valid click. If the player reaches for the arrow keys right after using the mouse, the keyboard should start on the button they just chose. You can test that by checking `document.activeElement`.

```js trace
// Stand in for the elements on one click's path, inside out.
const path = ['needle', 'clock', 'sprint', 'list', 'play'];
const buttons = ['sprint', 'play'];
const inside = path.slice(0, path.indexOf('list'));
console.log(inside.find(id => buttons.includes(id)));
```

Try clicking a decoration that belongs to no button. Set the path to `['decoration', 'list', 'play']`. What would you select if you forgot to stop at the list?

```quiz
Q: We replace all six buttons every time the shelf changes. Which element should own the click listener?
- [x] The list that stays on the page
- [ ] The first icon on each button
- [ ] Each old button that was removed
> The new buttons have a path through the original list, even though they never existed when we attached the listener.
```

## Keep the keyboard in the room

A button knows how to turn Enter and Space into a click. Let it. Adding your own second activation on keydown could start a game twice.

Use arrows to step through the list. For five choices, advancing from index 4 wraps to 0 with `(4 + 1) % 5`. Backing up is trickier. In JavaScript `-1 % 5` is negative. Add the length before taking the remainder.

Get the **current** enabled buttons at the time of the keydown. Read the focused button's index. For a recognised arrow, Home or End, call `event.preventDefault()` so the page stays still. Focus the new button and send its ID to the same selection callback.

## Take the listener back

You need the very same function object to remove a listener. Keep a named handler within your function and return a cleanup function that can still see it. That returned function is a closure. We'll need it when the menu gives way to a match.
