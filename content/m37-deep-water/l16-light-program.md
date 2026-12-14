---
title: "A program for the graphics processor"
minutes: 14
---

The bell you just painted is tiny. A full HD picture has over two million pixels. Try putting a single `console.log` inside the loop that paints each one and you'll see why we want a different way to work. **Predict the number of lines instead of actually printing them.**

WebGL gives JavaScript a way to hand work to the graphics processor. JavaScript will set up the scene. A short program called a **shader** will answer a question about one vertex or one fragment. In this chapter we'll use WebGL 2 and write the shader text in GLSL ES 3.00.

## Two jobs

Imagine a sheet of glass in front of the whole game. We want a new colour at every point on that sheet. How do we get the browser to call a function all over the surface?

1. A **vertex shader** supplies the corners of a triangle. We'll use a single triangle so large that it covers the entire view.
2. The graphics pipeline figures out which samples the triangle covers. This step is called rasterization.
3. A **fragment shader** supplies a colour at those positions.

A vertex position of `(-1, -1)` is the bottom left corner once we set the fourth position component, `w`, to 1. Put two more vertices at `(3, -1)` and `(-1, 3)`. Much of that triangle hangs offscreen. Which edge passes through the top right corner?

```viz program-pair
{}
```

## Start with a string

Here is a tiny fragment shader. The first line chooses the language version. We give the result a name and put it in an `out` variable.

```glsl
#version 300 es
precision highp float;
out vec4 colour;
void main() {
  colour = vec4(0.08, 0.47, 0.67, 1.0);
}
```

`vec4` holds four numbers. The first three are red, green and blue. The fourth is opacity. This shader paints the **same turquoise** everywhere. In JavaScript we can keep the whole thing in a template literal. The browser doesn't try to understand GLSL when it reads our JavaScript file.

## Three ways to get stuck

**Allocation.** Ask `gl.createShader(kind)` for a handle. A handle is a small object that identifies something held by the graphics system. We can pass it back to WebGL. If the call returns `null`, stop here.

**Compilation.** Hand over the text with `shaderSource`, call `compileShader` and ask for `COMPILE_STATUS`. Even a single misspelt name in the shader can fail this check. A compiler failure here is reported through the status and the shader's information log. It doesn't automatically throw a JavaScript error for our preview to catch.

**Linking.** Attach the two compiled shaders to one program and link them. Two valid shaders can disagree on the type of a value they pass between them. This time we want `LINK_STATUS` and the **program's** information log.

Look at MDN's lists of [shader queries](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/getShaderParameter) and [program queries](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/getProgramParameter). They ask different objects for different facts.

## Who cleans up?

Suppose the first shader worked but the second one failed. Who still knows about the first handle? Give that responsibility to a single function. Keep the handles in a list from the moment you receive them.

```js trace
const events = [];
function openLamp(broken) {
  try {
    events.push('socket');
    if (broken) throw new Error('Bad wire');
    return 'light';
  } finally {
    events.push('put tools away');
  }
}
try {
  events.push(openLamp(false));
} catch (error) {
  events.push(error.message);
}
console.log(events);
```

Change `false` to `true`. Follow the order of the messages. A `finally` block runs when control leaves the `try`, including a return or a throw. Avoid a return inside `finally` because it can replace the result you meant to send to the caller.

```quiz
Q: Both shaders compiled. The last check says their outputs and inputs don't agree. Which message do you show?
- [ ] The first shader's source
- [x] The program information log
- [ ] The number of vertices
> Linking checks the pair. Ask the object that owns the failed operation.
```

The next drill lets you put an error into one shader on purpose. When the real compiler is unavailable the controls use a small practice device to exercise the same JavaScript paths. You'll see which one is running.
