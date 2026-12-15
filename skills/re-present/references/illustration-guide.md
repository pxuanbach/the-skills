# Illustration guide: turning key points into motion diagrams

This guide covers how to decide which key points of a text get a diagram, which diagram type fits, how to write its steps, and how to keep it faithful to the source. The JSON fields are defined in `data-schema.md` (section Diagram). The template renders and animates the diagram, so your work is choosing and writing, not drawing.

## Contents

1. When a key point deserves a diagram
2. Choosing the type
3. Recipes by type
4. Writing the steps
5. Examples by kind of document
6. Fidelity rules
7. Principles behind the design
8. Anti-patterns
9. Content the template cannot draw yet
10. Extending the template (for skill maintainers)

## 1. When a key point deserves a diagram

Go through the key points from step 2 of the workflow and ask one question of each: **does something move?**

| The key point is... | Diagram? |
|---|---|
| A mechanism: something goes in, passes through stages, comes out | Yes |
| An interaction: two or more parties act on each other in order | Yes |
| A change of state: the same system behaves differently in two cases | Yes |
| A concrete example where the point is which part matters | Yes |
| A definition, a list of features, a single result, an opinion | No: write it as text |
| Numbers compared across items or over time | No: use a chart (`representation-guide.md`) |

Budget: **1 to 3 diagrams per page**, at most one per key point. Put a diagram in tier 1 (top-level `diagram`) only when the gist itself is a mechanism ("how X works"). Otherwise attach it to the insight that explains that point, or to a group in tier 3 for a secondary process.

A diagram costs the reader more attention than a paragraph. It pays off only when seeing where things are and how they connect is the point. If a key point reads clearly as two sentences, leave it as two sentences.

## 2. Choosing the type

| Signals in the text | Type | What the reader sees |
|---|---|---|
| "first... then... finally", stages, a pipeline, inputs and outputs, a check with pass or fail | `flow` | Boxes in layers, left to right (top to bottom on phones); each step lights up its boxes and arrows |
| Named parties (user, app, server, attacker, team, agency) sending requests, data, or approvals to each other | `sequence` | One column per party, messages in time order downward; each step is one message |
| "normally... but when...", before and after a change, with and without a fix, healthy vs. failing | `compare` | The same boxes; tabs switch the state and the arrows change thickness, direction, or color |
| A quoted example (a prompt, an HTTP request, a sentence, a form, a budget line) and a claim about which part of it matters | `strip` | The example itself, split into labeled segments, shaded by weight per state, with an optional score bar against a threshold |

When two types fit, prefer the more concrete one:

1. `strip` if the text quotes a real example.
2. `sequence` if the parties are named.
3. `compare` if the point is the difference between two cases.
4. `flow` otherwise.

Two small diagrams of different types beat one diagram that tries to show everything.

## 3. Recipes by type

### flow

- **Layout is a grid you choose.** `col` is the stage (0, 1, 2, ...), `row` stacks alternatives inside a stage. Use `row: 0.5` to center a node between a branch at rows 0 and 1.
- **At most 5 columns and 9 nodes.** More shrinks the text on a laptop. Merge minor stages ("parse + validate" becomes one box) rather than drop them.
- **Labels:** 2 to 5 words in `label`; a short qualifier in `sub` ("one-time", "no extra call", "p95 1840 ms").
- **Decisions:** a check node gets `shape: "pill"`; its outcomes get `tone: "good"` and `tone: "bad"`.
- **Steps:** each lists what it lights in `show`. Edge ids are `"from>to"`. A step usually shows one new node and the arrow into it. Earlier steps stay visible.

```json
{ "type": "flow", "title": "How a refund request is handled", "kind": "fact", "refs": ["s4"],
  "nodes": [
    { "id": "req", "label": "Customer request", "sub": "within 30 days", "col": 0, "row": 0.5 },
    { "id": "check", "label": "Policy check", "col": 1, "row": 0.5, "shape": "pill" },
    { "id": "ok", "label": "Refund issued", "sub": "5 working days", "col": 2, "row": 0, "tone": "good" },
    { "id": "no", "label": "Rejected", "sub": "reason sent", "col": 2, "row": 1, "tone": "bad" } ],
  "edges": [ { "from": "req", "to": "check" }, { "from": "check", "to": "ok", "label": "eligible" }, { "from": "check", "to": "no", "label": "not eligible" } ],
  "steps": [
    { "caption": "The customer files a request within 30 days of delivery.", "show": ["req"], "refs": ["s4"] },
    { "caption": "Support checks it against the refund policy.", "show": ["req>check", "check"] },
    { "caption": "Eligible requests are refunded within 5 working days.", "show": ["check>ok", "ok"] },
    { "caption": "Other requests are rejected, and the customer gets the reason.", "show": ["check>no", "no"] } ] }
```

### sequence

- **2 to 5 parties**, ordered left to right by who starts the exchange.
- **One message per step**, at most 8. `label` is short and sits on the arrow ("POST /login", "approval"); `note` is the full caption.
- **A party acting on itself** (`from` equals `to`) draws a loop: use it for "validates", "retries", "cannot compute".
- **`tone: "bad"`** marks the failing or hostile message, such as the timeout or the attacker's request.

### compare

- **The same nodes in every state.** Each state has its own `edges`; an edge missing from a state fades out.
- **`weight` (0 to 1) sets thickness.** Use it for "more" and "less", and say in `note` that it is qualitative unless the author gives numbers.
- **2 states is the usual case.** Three works for "before, during, after".
- **`highlight`** names the nodes the caption talks about in that state.

### strip

- **Segments are the example itself,** quoted, in the order they appear. Give each a `role` ("Instruction", "User data", "Injected text", "Header", "Body"). Add `translation` when the page language differs from the example's.
- **States are the cases being compared.** A segment absent from a state's `weights` folds away, so "the attacker adds this part" reads as the part appearing.
- **`meter`** turns the consequence into a bar against a threshold with a verdict ("Accepted" or "Rejected", "Within budget" or "Over budget"). Use it only when the text has a threshold or decision rule.
- **`note` is required in practice.** It says whether shading and meter values are the author's numbers or a qualitative illustration; the build warns without one.

## 4. Writing the steps

- **One change per step.** If a caption needs "and then", split it.
- **3 to 6 steps.** Fewer is a picture, not a process. More loses the thread; split into two diagrams.
- **Captions are 1 or 2 sentences** that say what happens and why. The diagram shows where. Follow `writing-style.md`: plain verbs, the subject doing the action, no "Let's see how".
- **Captions name what is lit.** The reader should find the highlighted box from the caption's words alone.
- **The first step is the entry point** (the input, the first message, the normal state). The last is the outcome or the failure.
- **Refs go on the step** that rests on a specific section, so the reader can check that step.
- **`title` states what the diagram answers** ("Why payment confirmations time out"), not its type ("Sequence diagram").
- **Glossary terms work in captions:** a term in a caption gets its hover tooltip like the rest of the page.

## 5. Examples by kind of document

| Document | Typical key point that moves | Diagram |
|---|---|---|
| Research paper | How the method works; what an attack does to the model | `flow` for the method; `strip` on the paper's own example input |
| Technical or incident report | Why requests fail; how a fault spread | `sequence` for the call chain with the timeout; `flow` for cause to effect |
| News article | How an event unfolded; why a system went down | `timeline` chart for the hours; `flow` for the chain of causes |
| Policy or regulation | How to apply; what changed | `flow` with an approve or reject branch; `compare` for old vs. new rule; `strip` for a worked example in the text |
| Product or API documentation | Login or payment flow; what a valid request looks like | `sequence` for the protocol; `strip` on a sample request with the required fields shaded |
| Business report or proposal | How revenue or cost moves; before and after a change | `compare` for the two operating models; charts for the numbers |
| Meeting notes | Decisions and owners | Usually none. Write it as text; a diagram here is decoration |
| Opinion or essay | The argument's chain | Rarely. A `flow` of premises to conclusion only when the essay itself argues step by step |

## 6. Fidelity rules

- **Every node, party, arrow, and segment comes from the text.** Do not add a component the author does not mention, even an obvious one.
- **Examples are quoted.** `strip` segments and quoted labels are copied from the source; translate in `translation`, not in `text`.
- **Numbers in labels and captions are checked** against the source by the build like any other number. A computed number needs a `derivation` on the diagram.
- **`kind`** is `fact` when the author describes this mechanism, and `inference` when you assembled it from scattered statements. Set it honestly, because the reader sees the label.
- **Shading, thickness, and meter values are illustrations** unless the author gives the numbers. Say so in `note`.

## 7. Principles behind the design

The template applies these for you; the JSON you write decides whether they work.

| Principle (source) | What the template does | What you do |
|---|---|---|
| Concrete before abstract (Victor, "Up and Down the Ladder of Abstraction"; Alammar's illustrated attention) | Renders `strip` from real text | Use the source's example when it has one; put specifics in `sub` |
| See the whole first: apprehension (Tversky, Morrison and Betrancourt 2002) | Opens on the full picture with numbered steps; inactive parts fade only partly | Stay within 9 nodes and 5 columns |
| Words next to the picture: spatial contiguity (Mayer) | Puts the caption in a callout under the active node | Keep captions to 1 or 2 sentences |
| Cue only what matters: signaling and coherence (Mayer) | One highlight and one short dot run per step | Use `tone` only for the part that is good or bad |
| The reader sets the pace: segmenting (Mayer) | Nothing autoplays; Play waits long enough to read each caption | Split steps that need more than 2 sentences |
| Motion matches the process: congruence (Tversky et al.) | Arrows animate in their direction | Point arrows the way things actually flow; change between states only what the text says changes |

Research on animation is mixed: animated graphics often teach no better than static ones of equal content, and motion pulls attention to whatever moves. The diagrams here therefore move only to mark the current step, and the reader controls every step.

## 8. Anti-patterns

| Anti-pattern | Why it fails | Do instead |
|---|---|---|
| A diagram for every insight | Attention runs out; the important diagram drowns | 1 to 3 per page, for key points that move |
| Boxes that restate the paragraph above them | The reader learns nothing new from the picture | Show the example, the parties, or the difference between states |
| Ten nodes in one row | Text shrinks below reading size | Merge stages, or split into two diagrams |
| Captions that only name the box ("This is the gateway") | The reader can see that; the step explains nothing | Say what happens there and why it matters |
| Inventing a component to make the flow complete | Breaks fidelity; the reader cannot find it in the source | Leave the gap, and note it in `caveats` if it matters |
| Precise-looking weights with no source | Reads as measured data | Say "qualitative illustration" in `note`, or use the author's numbers |
| Red and green on everything | Color stops signaling anything | `tone` only on the good and bad outcomes |

## 9. Content the template cannot draw yet

Fall back, and say so in your handover if the content would clearly benefit from a picture:

| Content | Fallback today |
|---|---|
| Hierarchy (org chart, folder tree, taxonomy) | Group `items` with titles per level, or a table |
| Decision tree deeper than one branch | `flow` for the first decision; the rest as group items |
| Matrix (many options by many criteria) | Table with search and sort |
| Cycle or feedback loop | `flow` with a back edge (an arrow to an earlier column), plus a caption that names the loop |
| Map or geography | Table by region; a `bar` chart if there is one measure |

## 10. Extending the template (for skill maintainers)

A new diagram type is a change to the skill, not to a page. Add it in `assets/template.html` and keep these properties, which every existing type has:

- **Declarative.** The page JSON describes content; the template computes layout. Agents do not hand-write SVG or HTML.
- **Self-contained.** Inline SVG or HTML with CSS transitions and the existing color tokens (`--accent`, `--good`, `--bad`, `--ink-*`), so dark mode, print, and forced colors work without extra code. No libraries and no network.
- **Frames.** A type converts its JSON into a list of frames `{ caption, refs, on }`; the shared controls (Next, Previous, Play, tabs, arrow keys, the "show as steps" list, print) work from that list.
- **One motion cue, reader-paced.** No autoplay and no looping animation. Under `prefers-reduced-motion`, no motion at all.
- **Narrow screens.** No horizontal overflow at 390 px: transpose the grid or wrap.
- **Text alternative.** The frame captions form the ordered list screen readers get.
- **Build checks.** Add id resolution, size warnings, and the type's visible text to the number and abbreviation checks in `scripts/build.mjs`.
- **Documented.** Add the type to `data-schema.md`, to sections 2 and 3 of this guide, and to the Changelog.

Then test it in a browser: light, dark, 390 px wide, reduced motion, and print, with no console errors.

## Sources

- Tversky, Morrison and Betrancourt (2002), "Animation: can it facilitate?" https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf
- Mayer, "Research-Based Principles for Designing Multimedia Instruction". https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf
- Victor, "Explorable Explanations". https://worrydream.com/ExplorableExplanations/
- Case, "Explorable explanations: 4 more design patterns". https://blog.ncase.me/explorable-explanations-4-more-design-patterns/
- Alammar, "The Illustrated GPT-2" (step-by-step attention figures). https://jalammar.github.io/illustrated-gpt2/
