---
title: "Why is animating `transform` smoother than animating `left`?"
tags: [performance, css]
difficulty: hard
---

# Question

A side panel slides in using `left` and stutters on phones. Explain what the browser does for each frame, and rewrite the animation.

# Answer

To show a change, the browser goes through these steps:

1. **Style:** which rules apply
2. **Layout:** size and position of every affected box
3. **Paint:** drawing commands for text, colours and shadows
4. **Composite:** putting the painted layers together on the GPU

| You animate | Steps repeated each frame |
|---|---|
| `left`, `width`, `height`, `margin` | Layout, paint, composite |
| `background-color`, `box-shadow` | Paint, composite |
| `transform`, `opacity` | Composite only |

At 60 Hz there are about 16.7 ms per frame, and at 120 Hz about 8.3 ms. Layout on a large page can use all of that on a phone.

The second advantage is **which thread does it**. Layout and paint preparation happen on the main thread, so a long JavaScript task freezes the animation. CSS animations and transitions of `transform` and `opacity` can run on the **compositor thread** and stay smooth while the main thread is busy.

```css
.panel {
  position: fixed;
  inset: 0 auto 0 0;
  width: 20rem;
  transform: translateX(-100%);
  visibility: hidden;
  transition: transform 250ms ease-out, visibility 250ms;
}

.panel.open {
  transform: none;
  visibility: visible;
}

@media (prefers-reduced-motion: reduce) {
  .panel { transition: none; }
}
```

`visibility` keeps the closed panel's links out of the tab order. Setting `transform` from JavaScript in `requestAnimationFrame` avoids layout, but still needs the main thread every frame.

**`will-change: transform`** asks the browser to give the element its own layer ahead of time. Each layer costs memory, roughly width × height × 4 bytes at device resolution, so a full-screen layer on a phone is around 10 MB or more. Add it shortly before an animation and remove it after. Putting it on everything makes things slower.

**When size really has to change:**

- **FLIP:** measure the first and last positions, apply the last one, then animate from the difference with `transform`. Layout runs once.
- **View transitions** do something similar for you with snapshots of the old and new state.
- For a small isolated element, animating `height` may be fine. Measure before making the code more complex.

**Another cause of stutter to check is forced layout:** writing a style and then reading `offsetHeight` in a loop makes the browser do layout on each iteration. Do all the reads first, then the writes.

**Proving it:** record in the Performance panel with CPU slowdown on. Purple blocks in every frame are layout, green ones are paint. The Rendering tab's "Paint flashing" shows what is being repainted.
