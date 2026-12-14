---
title: "The circle becomes an egg"
kind: bughunt
scene: m37/d15-the-centre-of-a-pixel
summary: "The light looks round in a square preview. Pull the pane wider and the bell stretches sideways. Making the preview taller has the opposite effect."
---

The light looks round in a square preview. Pull the pane wider and the bell stretches sideways. Making the preview taller has the opposite effect.

## Reproduce it

Drag the preview edge and compare **Pixels** with **Smooth**. In **Trace**, the sample sits two pixels to the right of centre and two pixels above it. What should happen to those distances when the image gets wider?

## Prove the fix

Two equal distances should still be equal in the units the shader uses. Compare 9 × 5, 5 × 5 and 5 × 9. The centre and the sign of the vertical coordinate must stay correct.

## Hints

### 1

Try the same two-pixel step along each axis.

### 2

The origin can be right while the units disagree. One vertical unit still represents one image height.

### 3

Use each dimension to find its centre. Then express both distances in heights.
