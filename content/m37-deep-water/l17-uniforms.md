---
title: "How JavaScript talks to a shader"
minutes: 16
---

The light works. It's also completely still.

Open the little tank below and stop time. Raise the heat while the bell stays in the same place. Then keep the colour and move the clock. Two changes you can make to a picture are often worth keeping separate in the code.

```viz uniform-light
{}
```

## What changes between pictures?

There are two kinds of values in our scene. The palette you chose when you designed it may stay the same all evening. The clock changes on almost every draw.

For a design choice, it's fine to generate a new line of GLSL **once**, before compilation. A colour picker might give you red, green and blue as integers from 0 to 255. Our shader expects fractions from 0.0 to 1.0.

```js trace
const gold = [255, 163, 51];
const units = gold.map(value => value / 255);
const text = units.map(value => value.toFixed(3));
console.log(units);
console.log(text.join(', '));
```

Notice the quotation marks when you inspect `text`. `toFixed` gives you **strings**. This is the rare occasion when that's exactly what we want. Even zero comes out looking like a decimal, `0.000`. We'll put these three values inside a `vec3(...)` in the shader text.

But we shouldn't need to compile a new program every time the player clears a row.

## Values shared for a draw

A **uniform** is a value we can set from JavaScript that all the invocations of a shader can read for the draw. The following fragment is a whole program for the fragment stage.

```glsl
#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uTime;
out vec4 colour;
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uSize) / uSize.y;
  float radius = 0.2 + 0.04 * sin(uTime);
  float edge = length(p) - radius;
  float ink = 1.0 - smoothstep(-0.02, 0.02, edge);
  colour = vec4(ink, ink, ink, 1.0);
}
```

- `gl_FragCoord.xy` is the sample position. This time the origin is already at the bottom left.
- `length(p)` is the distance from the centre. That's what `Math.hypot(x, y)` gave you in JavaScript.
- `smoothstep` is the eased transition you made in [the pixel drill](/learn/m37/l15-the-centre-of-a-pixel). Taking one minus it lights the inside.

The position formula is easier to see when you [trace one fragment across a larger picture](https://webgl2fundamentals.org/webgl/lessons/webgl-shadertoy.html). Which number changes from pixel to pixel? Which two stay the same throughout the draw?

## Keep the addresses

You can ask WebGL where a named uniform lives. The address belongs to **one linked program**. Look it up once. A function that does this work up front and returns a function to draw each frame gives us a useful closure.

```js
function makeDimmer(gl, program) {
  const where = gl.getUniformLocation(program, 'brightness');
  return function dim(value) {
    gl.useProgram(program);
    gl.uniform1f(where, value);
  };
}
```

The `1f` tells you we're sending one floating point number. `2f` sends two. Our lamp needs the size of the picture, time in **seconds**, and the energy that follows a chain. We'll set all three immediately before drawing.

```quiz
Q: We make a second program for a different tank. Can it use the first one's address for uTime?
- [ ] Yes, the uniform names match
- [x] No, ask for the address on the newly linked program
- [ ] Yes, if both shaders came from the same source file
> Linking creates a distinct program. Look up a location on the program you plan to use.
```

## Two sizes again

A canvas has a size on the page and a grid of pixels in its drawing buffer. For the shader's calculations, use the **drawing buffer**. The two sizes can differ when the display has lots of pixels per CSS unit or when we deliberately use a smaller buffer to save work.

Every time you draw, tell WebGL how much of that buffer to fill with `viewport`. [MDN's canvas size example](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/By_example/Canvas_size_and_WebGL) shows why changing the CSS alone can be surprising.

One useful check after you finish is to pull the edge of the preview slowly. The bell should stay round, and its light should reach the new edges.
