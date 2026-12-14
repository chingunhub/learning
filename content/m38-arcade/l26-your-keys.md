---
title: "My hard drop is on C"
minutes: 15
---

You want C to drop the piece. C already means Hold. Give both actions the same key and the winner might depend on which property your loop sees first.

Take the two actions for a spin. Try a key that's already taken, then a key that nobody owns.

```viz swap-input
{}
```

## Put a name between input and physics

The browser says you pressed `'c'`. The player means **drop**. Our existing engine expects a space character. Those are three different facts.

We already have a vocabulary for telling the engine what to do. Keep it. Teach one small adapter to translate the new layout to that vocabulary. The touch strip, bot routes and saved games can keep using the old signals.

```js trace
const normal = { hold: 'c', drop: ' ' };
const custom = { hold: ' ', drop: 'c' };
const key = 'c';
const action = Object.keys(custom).find(name => custom[name] === key);
console.log(action, JSON.stringify(normal[action]));
```

`JSON.stringify` makes the single space visible. `Object.keys` gives the object's own enumerable property names. For nine controls a linear search is plenty.

## One key, one action

Call the existing layout `before`. Make a copy. If someone already owns the requested key, put your **old** key on that other action. Now assign your new key.

Read both originals from `before`. Reading from the half-updated copy is like overwriting the contents of one cup before you have a chance to swap them.

```quiz
Q: Drop uses Space. Hold uses C. You give C to Drop and then set Hold to the current value of Drop in the updated copy. What is the bug?
- [x] Both end up using C
- [ ] Neither action has a key
- [ ] The old object is automatically frozen
> Capture Space before changing anything or read it from the untouched original.
```

## Which keys are we willing to take?

Our desktop game keeps P for Pause and R for Restart. Arrows and the space character are fine. We'll accept a single lower-case letter too, except for those two reserved ones. A key named `'Enter'` contains lower-case letters. That doesn't make it a single letter.

In a regular expression `^[a-z]$` asks for a letter from the beginning to the end of the string. Test the type before using it. A surprising number of JavaScript operations can turn other values into text for you.

## Remember a release

When the player holds Left, walk through both ends of the press. If **keydown** goes through the adapter and **keyup** takes a shortcut, the game can keep moving forever.

In the arcade we release every held command when opening Setup, losing focus or leaving the game. Only the menu edits the layout. If you allow changes mid-press, remember the translated command at keydown and release **that command** on keyup. Try drawing the two routes for a touch press and a physical key that mean the same thing.
