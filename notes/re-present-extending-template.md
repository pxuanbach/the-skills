# re-present: extending the template (maintainers)

Moved out of `skills/re-present/references/illustration-guide.md` (was section 10 and Sources) because it guides people who change the skill, not agents who build a page.

## Adding a diagram type

A new diagram type is a change to the skill, not to a page. Add it in `assets/template.html` and keep these properties, which every existing type has:

- **Declarative.** The page JSON describes content; the template computes layout. Agents do not hand-write SVG or HTML.
- **Self-contained.** Inline SVG or HTML with CSS transitions and the existing color tokens (`--accent`, `--good`, `--bad`, `--ink-*`), so dark mode, print, and forced colors work without extra code. No libraries and no network.
- **Frames.** A type converts its JSON into a list of frames `{ caption, refs, on }`; the shared controls (Next, Previous, Play, tabs, arrow keys, the "show as steps" list, print) work from that list.
- **One motion cue, reader-paced.** No autoplay and no looping animation. Under `prefers-reduced-motion`, no motion at all.
- **Narrow screens.** No horizontal overflow at 390 px: transpose the grid or wrap.
- **Text alternative.** The frame captions form the ordered list screen readers get.
- **Build checks.** Add id resolution, size warnings, and the type's visible text to the number and abbreviation checks in `scripts/build.mjs`.
- **Documented.** Add the type to `data-schema.md`, to sections 2 and 3 of this guide, and to the Changelog.
- **Meaningful motion.** A new motion cue gets a row in the motion vocabulary table (section 4a): what triggers it and what it tells the reader. A cue with no meaning is decoration.

Then test it in a browser: light, dark, 390 px wide, reduced motion, and print, with no console errors. `scripts/snapshot.mjs` covers the 390 px and laptop widths and must report no collisions; if the new type draws labels, add its label class to the `collisions` function there.

## Sources

- Tversky, Morrison and Betrancourt (2002), "Animation: can it facilitate?" https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf
- Mayer, "Research-Based Principles for Designing Multimedia Instruction". https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf
- Victor, "Explorable Explanations". https://worrydream.com/ExplorableExplanations/
- Case, "Explorable explanations: 4 more design patterns". https://blog.ncase.me/explorable-explanations-4-more-design-patterns/
- Alammar, "The Illustrated GPT-2" (step-by-step attention figures). https://jalammar.github.io/illustrated-gpt2/
- Lavery, `diagram-design` skill (MIT): semantic patterns before visual types, the complexity budget, verified label geometry, state never by color alone, the motion contract (no shake, bounce, or zoom; transitions within 600 ms). https://github.com/cathrynlavery/diagram-design, gallery https://cathrynlavery.github.io/diagram-design/
