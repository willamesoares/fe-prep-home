# Design

fe-prep should look like a study index someone has gone over with a highlighter:
black text on a plain page, ruled lists grouped by topic, and yellow where the
reader has marked something. Use that one reference to settle new decisions.

## Rules

- **Yellow means "marked".** It is for the logo, hover, a selected filter or tag,
  and quiz cards to go over again. It is never a section background or decoration.
- **Orange and green belong to review status.** Unreviewed is orange, reviewed is
  green, always with the word. Green also marks an answer you knew. This is the
  most important information on the site, so nothing else should compete with it.
- **Difficulty is a word,** not a traffic light.
- **Lists use rules, not cards.** A tinted box is for something that interrupts
  reading: the review banner, sign-in, an error, or code.
- **One typeface family.** Atkinson Hyperlegible Next for text, and its Mono for
  code and keys only. It was drawn to keep `l`, `1`, `I`, `0` and `O` apart. Both
  are self-hosted through Fontsource.
- **Left-aligned,** with reading text no wider than `--measure`.
- **Corners are 3px at most,** with no shadows, gradients or blur.
- **Motion only as feedback** to something the reader did.

## Writing

Say what the page does in the words you would use to a friend. Avoid slogans,
arrows in button labels, and emoji. Don't use em dashes, in the interface or in
questions and answers. Topics are shown
by name (`tagLabel` in `src/lib/constants.ts`), not by slug.

## Checking a change

Look at every page in light and dark, at phone and desktop width. As a second
opinion, build and run `npx impeccable detect dist/`, which flags common
AI-generated patterns and low contrast. It can't tell you whether a design has a
point of view, so don't treat a clean run as approval.
