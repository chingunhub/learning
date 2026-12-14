---
title: "The day the water disappears"
minutes: 13
---

Imagine you've just built a long chain. One more spin will beat your record. Suddenly the graphics processor resets.

You might lose a few frames. **Should you lose the match?**

The score, grid, bag and input queue live in JavaScript. A texture lives in a different place. We can lose one of those places while the other carries on.

## Break it on purpose

Try the little simulation below. Drop a piece. Lose the context. Drop two more. Before you restore it, predict the score and the number printed on the texture.

```viz resurface
{}
```

We have two jobs. Keep the game running and make the background work again. If you only do the first job you'll have a game with a simpler background. If you only do the second, you can have exquisite water and a very angry player.

## Two canvases

When the browser gives you a WebGL context, the canvas is committed to that kind of drawing. You can't decide halfway through to get a 2D context from the **same** canvas.

Our stage stacks a transparent game above the water. The water has two surfaces of its own. The WebGL one runs your program. The spare 2D one draws a small school of swimmers with ordinary paths, gradients and the very same wave samples. Show one surface at a time.

We can express the entire handoff as a question about a frame.

```js
if (!scene.draw(ms, heat, still)) {
  backup.draw(ms, heat, still);
}
```

Nobody asks the board to wait. Nobody asks a player to reload.

## A lifetime you can hold in a closure

When the browser fires `webglcontextlost`, we need to call `event.preventDefault()` to tell it we'd like to allow restoration. Then forget the old drawing resources. Anything we acquired before the loss is unusable, including our uniform locations.

The browser might later fire [webglcontextrestored](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextrestored_event). There is no promise about **when**. Rebuild from the sources and ordinary data you kept. The context object can be the same one. Its contents have gone.

Here is the shape of the problem in plain JavaScript. Before pressing Run, predict how many times we call `make`. Then step through again and watch which values change during `drop`.

```js trace
let generation = 0;
let score = 0;
function make() {
  generation += 1;
  return { texture: generation };
}
let scene = make();
function drop() {
  score += 40;
  console.log(score, scene ? scene.texture : 'backup');
}
drop();
scene = null;
drop();
drop();
scene = make();
drop();
```

Why don't we call `make` when `drop` sees an empty scene? We could ask for a program sixty times a second while the device is unavailable. Waiting for the event gives us exactly the moment we need.

## Finishing the job

A student can switch from water to sky with the graphics processor working perfectly. In that case we **do** have live resources and we should release them. Remove our listeners too. Otherwise a late restoration could rebuild a background nobody can see.

```js
function lost(event) {
  event.preventDefault();
  // Forget the resources.
}
canvas.addEventListener('webglcontextlost', lost);
// Later, on shutdown
canvas.removeEventListener('webglcontextlost', lost);
```

The function itself matters. Two identical looking arrow functions are two different objects. Keep the same one for both calls.

```quiz
Q: A laptop has WebGL switched off. What's the first visible sign that our fallback works?
- [ ] A loading spinner while the browser looks for a device
- [x] The player can move immediately and the simpler scene appears
- [ ] The water comes back after the first clear
> The browser might never provide a context. The game can run independently all the same.
```

## Back to the game

In the drill, use **Test loss** if your browser offers it. The preview asks for a real context loss with [WEBGL_lose_context](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_lose_context). It only affects that canvas. Drop a piece before you press **Restore**. Listen carefully. Did the sound play twice?

This whole part began with one clear and a picture of the cells that used to be there. It ends with a world you can replace in the middle of a drop. The same design holds both together. The game decides what happened. Each effect gets a chance to show it.

```checkpoint
Q: Both shaders compile. The types of the data they pass between them disagree. Which check catches it?
L: m37/l16-light-program
- [ ] The fragment compiler status
- [x] The program's link status
- [ ] The width of the drawing buffer
> Linking checks the two stages together.
---
Q: You packed four samples. A linear filter reads at 0.25. Which values contribute?
L: m37/l19-texture
- [x] Half each of the first two
- [ ] The second sample alone
- [ ] The first and last
> Centres are at 0.125 and 0.375. We're halfway between them.
---
Q: After restoration, which of these can we safely reuse directly?
L: m37/l20-resurface
- [ ] The old texture handle
- [ ] An old uniform location
- [x] The JavaScript byte array for the wave
> A normal typed array belongs to our code. The new GPU resources need another upload.
```
