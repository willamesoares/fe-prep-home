---
title: "What does `@layer` change about the cascade?"
tags: [css, architecture]
difficulty: medium
---

# Question

You want to override a component library's button, but its selector is `.lib-root .btn.btn-primary`. How do cascade layers fix this without raising specificity or adding `!important`?

# Answer

The cascade compares layers **before** specificity. A rule in a later layer beats any rule in an earlier one, however specific the earlier one is.

```css
@layer reset, library, components, utilities;

@import url('library.css') layer(library);

@layer components {
  .btn { background: rebeccapurple; } /* beats .lib-root .btn.btn-primary */
}
```

The first line sets the order, and the last name wins. Declare it once at the top, because otherwise the order is whatever loads first.

**Where layers sit in the cascade,** for author styles:

1. Importance
2. Inline styles
3. **Layer order**
4. Specificity
5. Scoping proximity (from `@scope`)
6. Order of appearance

Specificity still decides between rules *within* one layer.

**Two rules that surprise people:**

- **Unlayered styles beat all layers.** If you put your code in layers and import a library without one, the library wins everything. Put third-party CSS in a layer first. This also helps when adopting layers in an old codebase: whatever you haven't moved yet keeps working.
- **`!important` reverses the order.** Among important rules, the *earliest* layer wins, and layered ones beat unlayered ones. The idea is that a reset layer can protect something essential, such as `[hidden] { display: none !important; }`, from every later layer.

**`revert-layer`** rolls a property back to what the earlier layers say:

```css
@layer utilities {
  .unstyled { all: revert-layer; }
}
```

**Related tools:**

- `:where(.lib .btn)` has zero specificity. Library authors can use it to make their styles easy to override. Layers let you do it when you don't control the library.
- CSS Modules prevent name collisions and don't affect which rule wins.
- Tailwind v4 uses native layers (`theme`, `base`, `components`, `utilities`), so your own unlayered CSS beats its utilities. That is a frequent surprise after upgrading.

**Practical notes:** all major browsers have supported layers since March 2022. A browser without support ignores the whole block. Keep the list short. Four to six layers are easy to remember, and one layer per component brings back the problem you had.
