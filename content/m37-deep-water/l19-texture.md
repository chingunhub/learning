---
title: "An image the player never sees"
minutes: 15
---

We've packed three waves at one instant into a row of bytes. What happens between the points? A tentacle can be longer than the strip is wide.

Try moving the probe below from left to right. **Nearest** asks for the closest sample. **Linear** asks the neighbouring samples for a weighted average. Stop exactly halfway between the first two. Can you get the same answer with a pencil?

```viz filter-waves
{}
```

## Where is a sample?

A texture is an array of samples on the graphics processor. We call one sample a **texel**. Its position is often expressed using fractions, with 0 at the start of the texture and 1 at the end.

If you store four samples, their centres are .125, .375, .625 and .875. To turn a fraction back into a fractional array index, multiply by the length and **subtract half a sample**.

```js trace
const samples = [20, 80, 40, 10];
const u = 0.25;
const address = u * samples.length - 0.5;
const left = Math.floor(address);
const blend = address - left;
const a = samples[left];
const b = samples[left + 1];
console.log(a + (b - a) * blend);
```

Change `u` to 0. Now the address is negative. What should we use when there's no neighbour?

A repeating texture takes the last sample as the neighbour of the first. That's useful for wallpaper. A tentacle has two different ends. Bending the top with the value at the bottom would make the joint wobble. We'll use **clamp to edge**, which repeats the closest edge sample.

## Make the storage

A WebGL context has a surprising amount of memory about previous calls. One thing it remembers is which texture is **bound**. First choose a texture unit with `activeTexture`. Then bind the handle that later calls should change.

```js
gl.activeTexture(gl.TEXTURE0);
gl.bindTexture(gl.TEXTURE_2D, texture);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
```

Notice the third line. We didn't pass in `texture`. The function sees the last binding on that unit. If another part of the game binds a different texture, how do we make sure we still write to ours?

We'll keep one row, one level of detail, with four unsigned bytes per texel. [WebGL's filter and wrap settings](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/texParameter) also let you choose filters that need smaller copies of the same picture. Those extra copies are called mipmaps. We'll use simple linear filtering in both directions of scale, so one level is enough.

## Fill it again

Call [texImage2D](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/texImage2D) once to define the image. A final argument of `null` asks for storage without supplying the first wave. Afterwards use [texSubImage2D](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/texSubImage2D) to change the contents. Even replacing the entire row still counts as updating existing storage.

```quiz
Q: The first few frames are perfect. Opening a second effect makes the water overwrite the mascot. Both effects upload a texture on unit 0. What should you check?
- [x] Which texture is bound at the instant each upload happens
- [ ] The width of the browser window
- [ ] The start position of the next piece
> Binding is shared state. Select the unit and bind your own handle just before you need it.
```

## Read it in the water

In `water.js` the sampler `uCurrent` reads unit zero, its initial value. The shader uses `vec2(u, 0.5)` to read the middle of our one row and requests level zero. With this texture format, a stored byte of 255 comes back as 1.0. The red, green and blue readings become three different currents.

Pause playback. Follow one strand and its curve in the chart as you advance by tenths of a second. It should bend with its neighbours. If the current looks jagged, ask **two** questions. Did the strip have enough samples? How were they joined together?
