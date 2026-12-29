---
title: "How would you make a custom combobox work with a keyboard and a screen reader?"
tags: [a11y, html]
difficulty: hard
---

# Question

Design needs a text input with a filtered list of options, styled in a way `<select>` and `<datalist>` can't do. Which roles, attributes and key handling does it need?

# Answer

First check whether you need it. A native `<select>` works everywhere and uses the phone's own picker. If filtering is required, follow the ARIA combobox pattern, or use a library that has been tested with screen readers.

```html
<label for="city">City</label>
<input id="city" type="text" role="combobox" autocomplete="off"
       aria-autocomplete="list" aria-expanded="true"
       aria-controls="city-list" aria-activedescendant="city-2" />

<ul id="city-list" role="listbox" aria-label="Cities">
  <li id="city-1" role="option" aria-selected="false">Lisbon</li>
  <li id="city-2" role="option" aria-selected="true">Lisburn</li>
</ul>

<div role="status">2 results</div>
```

**The central idea: DOM focus never leaves the input.** The user has to keep typing while moving through options, so you move a *virtual* focus. `aria-activedescendant` holds the id of the highlighted option, and the screen reader announces it as if it were focused.

**Attributes to keep in sync:**

- `aria-expanded` with whether the list is visible
- `aria-activedescendant` with the highlighted option, removed when nothing is highlighted
- `aria-selected="true"` on the option that is highlighted

**Keys:**

| Key | Does |
|---|---|
| Down / Up | Opens the list if needed and moves the highlight |
| Enter | Accepts the highlighted option and closes the list |
| Escape | Closes the list, and may clear the input if it was already closed |
| Left / Right, typing | Edits the text as usual |
| Tab | Moves on. Options aren't tab stops. |

Call `preventDefault()` on Up and Down, or the text cursor jumps to the start or end. When Enter accepts an option, prevent the form from submitting.

**Easy to miss:**

- **Clicking an option blurs the input first,** which closes the list before the click arrives. Call `preventDefault()` on the option's `mousedown`.
- **Scrolling.** The browser doesn't scroll to a virtual focus. Call `scrollIntoView({ block: 'nearest' })` on the highlighted option.
- **Input methods.** While someone composes Japanese or Chinese text, Enter confirms the characters. Ignore key events where `event.isComposing` is true.
- **Result counts.** A sighted user sees the list shrink. Announce "2 results" or "No results" through a live region, after a short delay so that it doesn't speak on every key.
- **Virtualized lists.** The element in `aria-activedescendant` must exist in the DOM. Set `aria-setsize` and `aria-posinset` on the options, because the screen reader can't count what isn't rendered.

**Testing:** automated tools catch missing names and invalid attributes, and can't tell you whether it's usable. Try it with the keyboard only, then with VoiceOver in Safari and NVDA in Firefox or Chrome, because support for this pattern differs between them.
