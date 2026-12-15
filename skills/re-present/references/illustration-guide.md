# Illustration guide: turning key points into motion diagrams

This guide covers how to decide which key points of a text get a diagram, which diagram type fits, how to write its steps, and how to keep it faithful to the source. The JSON fields are defined in `data-schema.md` (section Diagram). The template renders and animates the diagram, so your work is choosing and writing, not drawing.

## Contents

1. When a key point deserves a diagram
1b. Design process: plan, design, build, verify
2. Choosing the type
3. Recipes by type
4. Writing the steps (4a. Motion vocabulary)
5. Technical documents (5b. Other kinds of document)
6. Fidelity rules
7. Principles behind the design (7b. Verify checklist)
8. Anti-patterns
9. Content the template cannot draw yet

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

Budget: **1 to 3 diagrams per page**, at most one per key point. For a technical document (section 5) the budget is **2 to 5**, still at most one per key point. Put a diagram in tier 1 (top-level `diagram`) only when the gist itself is a mechanism ("how X works"). Otherwise attach it to the insight that explains that point, or to a group in tier 3 for a secondary process.

A diagram costs the reader more attention than a paragraph. It pays off only when seeing where things are and how they connect is the point. If a key point reads clearly as two sentences, leave it as two sentences.

## 1b. Design process: plan, design, build, verify

Motion-design practice (short design-led motion graphics) works in four passes, and a diagram goes better the same way. Do not jump to the JSON.

**Plan: write a one-paragraph brief per diagram before any field.**

| Brief item | Question it answers | Example |
|---|---|---|
| Question | What does the reader ask that this diagram answers? | "Why do payment confirmations time out?" |
| Dominant idea | The one thing the reader must see. A diagram has one; if you have two, make two diagrams | "The gateway waits on a call that has no timeout" |
| Hero frame | What the finished picture looks like with everything lit | Five boxes, the gateway-to-bank arrow red |
| Entry point and outcome | Where the eye starts and where it ends | Customer request, then the timeout |
| Type | By section 2 | `sequence` |

**Design: build the hero frame first, then decide the journey.**

- Lay out the whole picture before you write steps: columns, rows, which parts are grouped (`lanes`), which are special (`store`, `external`). The steps only reveal what the hero frame already contains. A diagram that needs the steps to make sense of the layout has the wrong layout.
- **Reuse-first.** Pick the closest recipe (section 3 and 5) and adapt it. Do not invent a new arrangement when "client, gateway, services, storage" already fits.
- **One dominant motif.** Everything neutral except the dominant idea. Give it `tone`, a `pulse`, and a caption that says why it matters. If more than one part carries color, nothing does.
- **Pattern interrupt, one change at a time.** When two consecutive steps look alike, the reader stops reading. Change one thing between steps: the part that lights, the tone, or the direction of the arrow, not all three.
- **Value, then meaning.** The part appears first and the caption lands after it (the template delays the caption slightly). Write the caption to explain what the reader just saw, not to name it.
- **Ground it in the source.** Every part is a real component, party, or status the text names, using the text's own word for it. Put a section ref on every step that rests on one passage.

**Build: JSON only.** Colors, shapes, and motion come from the template. Do not look for a way to add your own styling; ask whether the structure (`shape`, `tone`, `lanes`, `style`) says it.

**Verify: look at the page.** Run `node <skill-dir>/scripts/snapshot.mjs <page.html>` and open the PNGs at both widths (see section 7b).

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

## 4a. Motion vocabulary

The template's motion is fixed and reader-paced. You steer it only through structure. A step that shows an edge draws it on, a `tone: "bad"` node nudges once, and `pulse: ["id"]` on a `flow` step swells a part once (at most 2 per step, and a diagram needs few). Settling, caption timing, `weight` thickness, and strip shading follow from `show`, `weight`, and segment weights.

Nothing loops and nothing autoplays, and under reduced motion only the highlight remains. Motion that marks everything marks nothing.

## 4. Writing the steps

- **One change per step.** If a caption needs "and then", split it.
- **3 to 8 steps; 3 to 6 reads best.** Fewer is a picture, not a process. Above 8 (the limit `build.mjs` warns at, and the sequence limit in section 3) the reader loses the thread; split into two diagrams.
- **Captions are 1 or 2 sentences** that say what happens and why. The diagram shows where. Follow `writing-style.md`: plain verbs, the subject doing the action, no "Let's see how".
- **Captions name what is lit.** The reader should find the highlighted box from the caption's words alone.
- **The first step is the entry point** (the input, the first message, the normal state). The last is the outcome or the failure.
- **Refs go on the step** that rests on a specific section, so the reader can check that step.
- **`title` states what the diagram answers** ("Why payment confirmations time out"), not its type ("Sequence diagram").
- **Structure carries meaning.** Use `shape`, `style: "dashed"`, `tone`, and `lanes` only where the text distinguishes things that way; a cylinder on every box, or a lane around one node, leaves no signal. The page draws a key for the shapes it uses.
- **Lanes group, they do not decorate.** Add `lanes` when the text names layers, zones, or owners ("client side", "the payment domain"), labeled in the author's words.
- **Numbers only for order.** Step badges say "this comes first". For a static map (an architecture overview) use one step that lights the whole system, then one step per path the text describes.
- **Read order.** Entry at column 0, outcome in the last column, the main path on row 0, and branches (errors, retries, async) below it.
- **Glossary terms work in captions:** a term in a caption gets its hover tooltip like the rest of the page.

## 5. Technical documents

Design docs, architecture write-ups, API and protocol docs, RFCs, runbooks, and incident reports usually describe systems, so most of their key points move. Before writing the JSON, scan the text for these and draw the ones the author describes:

| The text describes... | Draw | How |
|---|---|---|
| Data moving between components, services, queues, databases | Data flow: `flow` | `store` nodes for databases, queues, caches, files; `external` nodes for users and third-party systems; plain boxes for processes; edge `label` names the data ("order JSON", "JWT"); `dashed` edges for async or optional paths |
| A call chain, a protocol, an auth or payment handshake, a request through layers | `sequence` | One actor per service; `dashed` messages for replies; a self-message for "validates" or "retries"; `tone: "bad"` on the timeout or the rejected call |
| Lifecycle of an object (order, job, connection, deployment): statuses and transitions | State machine: `flow` | One plain node per status (keep `pill` for a check the text describes), edges labeled with the trigger; a back edge for retry or rollback; `tone: "good"` and `"bad"` on terminal states |
| Layers or components and what depends on what | Architecture: `flow` | One column per layer (client, gateway, services, storage); edges labeled with the protocol; keep it to what the text names |
| Normal path vs. failure path, old design vs. new design | `compare` | Same components in both states; the changed edges differ in weight or tone |
| A sample request, config, log line, query | `strip` | Segments are the quoted parts; shade the one that matters |
| Tables, entities, and their relations (ER) | Not drawable yet | Table of entities and keys, or `flow` with `store` nodes when only the relations matter; say so in the handover |

Pick the diagram kinds that match what the text says, not all of them: a design doc with no database has no data store, and a library reference with no runtime flow may need none. If the document covers several subsystems, give each key point its own small diagram instead of one map of everything. Put the diagram that explains the whole system in tier 1 and the rest next to the insight each one supports. Component names, data names, and status names are copied from the source.

## 5b. Kinds of document the sections above do not cover

| Document | Typical key point that moves | Diagram |
|---|---|---|
| News article | How an event unfolded; why a system went down | `timeline` chart for the hours; `flow` for the chain of causes |
| Policy or regulation | How to apply; what changed | `flow` with an approve or reject branch; `compare` for old vs. new rule; `strip` for a worked example in the text |
| Meeting notes | Decisions and owners | Usually none. Write it as text; a diagram here is decoration |
| Opinion or essay | The argument's chain | Rarely. A `flow` of premises to conclusion only when the essay itself argues step by step |

Research papers, technical reports, design docs, API documentation, and business reports follow sections 2 and 5.

## 6. Fidelity rules

- **Every node, party, arrow, and segment comes from the text.** Do not add a component the author does not mention, even an obvious one.
- **Examples are quoted.** `strip` segments and quoted labels are copied from the source; translate in `translation`, not in `text`.
- **Numbers in labels and captions are checked** against the source by the build like any other number. A computed number needs a `derivation` on the diagram.
- **`kind`** is `fact` when the author describes this mechanism, and `inference` when you assembled it from scattered statements. Set it honestly, because the reader sees the label.
- **Shading, thickness, and meter values are illustrations** unless the author gives the numbers. Say so in `note`.

## 7. Principles behind the design

The template applies research on explanatory animation (Tversky and others; Mayer's multimedia principles; Victor on concrete examples). What that asks of your JSON:

- Use the source's own example when it has one (`strip`), and put specifics in `sub`.
- Stay within 9 nodes and 5 columns, so the whole picture reads before any step.
- Keep captions to 1 or 2 sentences, and split a step that needs more.
- Use `tone` only for the part that is good or bad.
- Point arrows the way things actually flow, and change between states only what the text says changes.

Research on animation is mixed: animated graphics often teach no better than static ones of equal content, and motion pulls attention to whatever moves. The diagrams here therefore move only to mark the current step, and the reader controls every step.

## 7b. Verify checklist

After `snapshot.mjs`, open the `whole` and a middle and last `step` image at each width and check:

- The first frame (whole picture) tells the structure without any step: boxes are readable and no label overlaps another.
- The dominant idea is the only colored part by the last step.
- Text is at least legible at 390 px; nothing is cut off or overflows sideways.
- The caption callout does not cover the part it explains.
- Steps read in order with no gap: each caption follows from the one before.

If a check fails, change the JSON (merge nodes, shorten labels, split the diagram) and rebuild. Do not stretch the diagram to fit.

## 8. Anti-patterns

| Anti-pattern | Why it fails | Do instead |
|---|---|---|
| Boxes that restate the paragraph above them | The reader learns nothing new from the picture | Show the example, the parties, or the difference between states |
| Captions that only name the box ("This is the gateway") | The reader can see that; the step explains nothing | Say what happens there and why it matters |

## 9. Content the template cannot draw yet

Fall back, and say so in your handover if the content would clearly benefit from a picture:

| Content | Fallback today |
|---|---|
| Entity-relationship model (tables, keys, cardinality) | Table of entities and fields; or `flow` with `store` nodes for the main relations |
| Hierarchy (org chart, folder tree, taxonomy) | Group `items` with titles per level, or a table |
| Decision tree deeper than one branch | `flow` for the first decision; the rest as group items |
| Matrix (many options by many criteria) | Table with search and sort |
| Cycle or feedback loop | `flow` with a back edge (an arrow to an earlier column), plus a caption that names the loop. A status lifecycle with a few transitions is a state machine and is drawn directly (section 5) |
| Map or geography | Table by region; a `bar` chart if there is one measure |
