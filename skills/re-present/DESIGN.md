---
name: re-present reading page
description: A long text re-presented as four cream leaves squared on a deep oltremare ground, set in one Garamond, marked in vermilion.
colors:
  oltremare-ground: "#13295c"
  oltremare-night: "#070d22"
  cream-leaf: "#f1e9d8"
  cream-leaf-shade: "#e8dec6"
  ink: "#1b1814"
  ink-soft: "#4a4337"
  ink-faint: "#695f50"
  vermilion: "#b3331a"
  vermilion-display: "#d6401f"
  vermilion-lit: "#ee5232"
  ground-ink: "#f1e9d8"
  ground-ink-soft: "#b4bfd9"
  rule: "#b3a583"
  ground-scrollbar: "#566ca3"
  ground-lamp: "rgba(122, 156, 238, 0.2)"
  hairline: "#d8ccb1"
  night-leaf: "#221e18"
  night-ink: "#efe6d2"
  night-vermilion: "#f26b4c"
typography:
  display:
    fontFamily: "EB Garamond, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "3.7rem"
    fontWeight: 400
    lineHeight: 1.06
    letterSpacing: "-0.012em"
  answer:
    fontFamily: "EB Garamond, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "2.05rem"
    fontWeight: 400
    lineHeight: 1.28
  headline:
    fontFamily: "EB Garamond, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "1.6rem"
    fontWeight: 500
    lineHeight: 1.2
  body:
    fontFamily: "EB Garamond, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "EB Garamond, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "0.95rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.1em"
    fontFeature: "\"smcp\", \"c2sc\""
rounded:
  none: "0"
  rule: "2px"
spacing:
  sm: "0.5rem"
  md: "1rem"
  leaf: "3rem"
  gap: "3.5rem"
components:
  leaf:
    backgroundColor: "{colors.cream-leaf}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "2.5rem 3rem 3.25rem"
  leaf-night:
    backgroundColor: "{colors.night-leaf}"
    textColor: "{colors.night-ink}"
  button-primary:
    backgroundColor: "{colors.vermilion}"
    textColor: "{colors.cream-leaf}"
    rounded: "{rounded.none}"
    padding: "0.3rem 0.8rem"
  button-quiet:
    backgroundColor: "{colors.cream-leaf}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.3rem 0.8rem"
  margin-nav-item:
    textColor: "{colors.ground-ink}"
    typography: "{typography.label}"
  ref-chip:
    textColor: "{colors.vermilion}"
    rounded: "{rounded.none}"
    padding: "0 0.4em"
---

# Design System: re-present reading page

## Overview

**Creative north star: "The Quarterly Interior."** A literary quarterly's plain interior, taken off the press and laid on a lit desk: four cream leaves, squared to the frame, on a deep oltremare ground. Each leaf is one reading depth (the gist, insights, details, source), so the page itself shows how deep the reader is. Nothing else is decoration.

The reader skims leaf one, then verifies downward. The world owns the frame (ground, margin navigation, title, the numeral printed on the ground); the reading column inside each leaf stays calm: one reading face, real contrast, a 65 to 72 character measure, ruled hairlines only.

**Key characteristics:**
- Four colours: oltremare ground, cream leaf, near-black ink, vermilion apparatus. Nothing else is introduced; charts and diagrams are drawn from tints of the same four.
- One face, EB Garamond (standing in for Bembo), embedded as base64 so the file works offline. Small caps carry titling, navigation and labels.
- Square, plain leaves with one long soft raking shadow. No cards inside leaves.
- A vermilion numeral of the current depth, about 40 times body size, printed on the ground and cropped by the frame.
- Fact solid, inference dashed, assumption dotted: printers' marginal rules that carry provenance.

## Colors

- **Oltremare ground** (`#13295c`, night `#070d22`): the desk. Carries the margin navigation, the title and the footer, all in ground ink. A faint lit corner (top left) is the only light; there is no texture, so nothing performs behind the text.
- **Cream leaf** (`#f1e9d8`, shade `#e8dec6`; night leaf `#221e18`): the paper. Every reading surface.
- **Ink** (`#1b1814`; soft `#4a4337`, faint `#695f50`): text and rules on leaves. Faint ink is the floor for secondary text (4.7:1 on the shade).
- **Vermilion** (`#b3331a` on leaves, `#f26b4c` on night leaves, `#ee5232` for marks on the ground, `#d6401f` only for the display numeral): apparatus. Reference chips, inference rules, the open section's top rule, links, the live state of the rail.
- Chart series are tints of the four: oltremare, vermilion, ink-soft, pale oltremare, pale vermilion. Good is oltremare, bad is vermilion, caution is ink; every status also carries a word.

### Named rules
**The Four Colours Rule.** No fifth hue, no green for success, no yellow for caution.
**The Display Vermilion Rule.** `#d6401f` is the numeral only; small text uses the darker or lighter variants that pass 4.5:1.

## Typography

One family. Weight 400 for reading, 500 for headings, 600 for emphasis and labels. Lining numerals with tabular figures in tables, statistics and chart values.

- **Display** (title, 2.4 to 3.7rem, tight): cream on the ground, wraps to three or four lines, never above 21ch.
- **Answer** (1.55 to 2.05rem): the one-sentence gist on leaf one.
- **Headline** (1.4 to 1.7rem): tier names in small caps, insight and group headings.
- **Body** (1.125rem, 1.5): measure capped at 32rem.
- **Label** (0.95rem, small caps, 0.1em tracking): navigation, kinds, chips, table actions. Table headers stay in ordinary case so units such as "ms" are not turned into "MS".
- Root size is 112.5% because Garamond runs small. Monospace appears only for code and the verbatim strip. The template uses about twenty small steps between 0.875rem and 3rem for labels, captions and chart text; the five roles above are the ones to reuse, and new text should snap to them.

## Layout

A two-column shell: an 11.5rem margin on the ground (language, the four depths with minutes, tools), then the leaves, left-aligned so the numeral shows on the right. Leaves are at most 50rem wide with 3rem side padding; text is capped at 32rem and figures at 44rem. On widths under 920px the margin becomes a sticky running head of four tabs and the leaves go near full-bleed with 0.7rem of ground.

The numeral is fixed to the lower right, behind the leaves, and changes with the depth being read.

## Elevation & Depth

Elevation is declared once: a leaf lifts off the ground with one long soft shadow (`12px 16px 30px` at 50% navy-black; deeper at night). Inside a leaf there is no shadow and no nested card: hairline rules, double rules and a faint shade for examples only. Floating things borrow the leaf: the tooltip takes a shadow and no edge; the diagram callout takes a vermilion edge and no shadow.

## Shapes

Square. Radius is 0 everywhere; SVG nodes use 2 to 3px so strokes stay clean, pills stay pills. Rules do the work of boxes: 1px ink under a tier head, 3px double above and below the next step, a 2px vermilion rule above the open section.

## Components

- **Leaf** (`.tier`): plain cream paper, shadow, a tier head with name in small caps, minutes in vermilion and an italic lead.
- **Margin navigation** (`.rail`): small caps on the ground; a hairline spine with a vermilion fill that follows the scroll; the current depth is underlined in vermilion with a ringed diamond. On phones: four tabs.
- **Next step** (`.decision`): double rules above and below, no fill.
- **Reference chip** (`.ref`): a vermilion hairline box with small caps; fills on hover.
- **Kind mark** (`.kind`): a short rule (solid, dashed, dotted) and a small-caps word.
- **Charts and diagrams**: ink-and-tint, italic labels, nodes with 2px corners; the active node and edge turn vermilion.
- **Disclosure** (`.group`, `.src`): ink hairline above; open state turns the rule vermilion and flips the chevron.

## Do's and Don'ts

**Do**
- Keep leaves square and let the ground show between them.
- Put every label in the margin or in small caps; keep sentences in ordinary case.
- Keep numbers lining and tabular in data.
- Mark a status with a word as well as a colour.

**Don't**
- Don't add a fifth colour, a gradient on text, or a hard offset shadow.
- Don't put a kicker above a heading; the dateline sits under the title.
- Don't nest cards inside a leaf.
- Don't let the numeral or the ground texture reach behind reading text; both stay plain.
- Don't set long labels in small caps; the style is for names of two or three words.
