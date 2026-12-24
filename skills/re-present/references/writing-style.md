# Writing style

The page is only as readable as its sentences. These rules apply to every field a reader sees: `tldr`, `decision`, stat labels, findings, insight titles and bodies, `so_what`, `next`, group summaries and items, caveats, and glossary definitions. They do not apply to tier 4, which stays verbatim.

Most rules below target the habits a language model falls into by default. A model writes the choice that fits the widest range of readers, so its prose stages importance instead of stating facts, applies rhythm by rule, and inflates ordinary claims. A re-presentation written that way is longer and harder to trust than the original, which defeats the purpose of the skill.

## The two tests

1. **Every sentence adds something the reader did not already have.** A sentence that only announces, repeats, or dramatizes a point is cut.
2. **Every sentence could be checked against the source.** If you cannot point to the passage behind a factual sentence, it is either an `inference` (mark it) or it goes.

## Explain to a newcomer

- **Problem first, then method.** "Old looped models got worse when run once" comes before the name of the fix.
- **Everyday word first, term second.** "The middle layers run again (a loop)". A term the page does not need stays in tier 3.
- **Titles are plain claims or questions.** A reader new to the field can understand every tier 1 and tier 2 title.
- **One running example**, reused. A new analogy in every paragraph makes the reader translate each one.
- **Formulas are math, not code:** `$s_{i-1}$`, never `s_{i-1}` in backticks.

## Sentence rules

- **One idea per sentence.** Aim for under 25 words in English and under 35 syllables in Vietnamese. Split a sentence that needs two commas and a "which".
- **Name who does what.** Prefer active voice with a real subject: "The method keeps heads whose scores separate", not "Heads are selected based on separation". In Vietnamese, use *được* or *bị* only when the actor is unknown or unimportant.
- **Use plain verbs.** Write *is*, *has*, *uses*, *needs*. In Vietnamese, write *là*, *có*, *dùng*, *cần*. Do not write *serves as*, *plays a role in*, *đóng vai trò*, *mang tính*, *tiến hành*.
- **Let numbers carry the claim.** "p95 rose from 287 ms to 412 ms" beats "latency rose significantly". If a sentence needs an adjective like *significant*, check whether a number from the source can replace it.
- **Vary length.** Real writing alternates short and long sentences. A run of same-length sentences reads as generated.
- **End on the last concrete fact.** Do not add a send-off sentence that sums up or looks ahead.

## Patterns to remove

Listed strongest first. The first five justify a rewrite on one sighting; the rest need company from other patterns in the same passage.

| # | Pattern | Looks like (EN / VI) | Do instead |
|---|---|---|---|
| 1 | Not X but Y | "It's not just X, it's Y"; "không chỉ... mà còn..."; "đây không phải X, mà là Y" | State Y. Keep a contrast only when X is a belief the reader actually holds |
| 2 | One-line closers and fragments | "That is the real win."; "Đó mới là điều quan trọng."; "Không cần huấn luyện. Không cần dữ liệu." | Cut the closer; merge fragments into one sentence with a specific claim |
| 3 | Sayings that sound deep | "At its core"; "the real question is"; "suy cho cùng"; "bản chất của vấn đề là" | Replace with the specific claim |
| 4 | Staged run-up | "Let's dive in"; "here's what you need to know"; "Hãy cùng tìm hiểu"; "Điều đáng chú ý là" | Start with the point |
| 5 | Arguing with no one | "To be clear"; "This isn't about"; "Cần nói rõ rằng"; "Không phải là... " | Remove the defense; state the claim if there is one |
| 6 | Forced triads | Three adjectives or three examples where the meaning has one or two | Keep only the items that add a distinct idea |
| 7 | Same opening, sentence after sentence | "Phương pháp này... Phương pháp này... Phương pháp này..." | Merge, or start with the action |
| 8 | Dashes as connectors | "The policy — announced without warning — ..." | Use a period, comma, colon, or parentheses. For ranges write "0.97 to 1.00" / "0,97 đến 1,00" |
| 9 | Stacked qualifiers | "could potentially possibly"; "có lẽ có thể phần nào" | One qualifier, and only when the source supports it |
| 10 | AI vocabulary | crucial, pivotal, robust (figurative), delve, landscape, showcase, underscore, foster, seamless; *then chốt, mấu chốt, vượt trội, toàn diện, đột phá, tối ưu hóa* (figurative) | The plain word, or the number behind it |
| 11 | Inflated significance | "marks a pivotal moment"; "paves the way"; "mở ra hướng đi mới"; "đánh dấu bước ngoặt" | Keep the fact, drop the significance |
| 12 | Vague association | "associated with"; "linked to"; "liên quan đến" (when the source says how) | Name the relationship the source gives |
| 13 | Shallow riders | "..., highlighting its importance"; "..., góp phần nâng cao..."; "..., nhằm đảm bảo..." | Cut the rider unless the source supports it |
| 14 | Sales language | groundbreaking, stunning, renowned; *ấn tượng, vượt trội, hàng đầu* | Say what the thing is or does |
| 15 | Borrowed authority | "experts agree"; "nhiều nghiên cứu cho thấy" | Name the source the text names, or cut |
| 16 | Nominal stacking (Vietnamese) | "việc thực hiện việc phát hiện"; "sự gia tăng của việc sử dụng" | Use the verb: "phát hiện", "dùng nhiều hơn" |
| 17 | Decorative bold | Every item starts with a bold label; several bold phrases per sentence | Bold at most the one or two terms the reader must catch in `tldr` or a body |
| 18 | Chat and draft leftovers | "I hope this helps"; "Dưới đây là..."; "Bài viết này phân tích..."; "as of my knowledge" | Remove; the page states content, not a conversation about it |

## Vietnamese conventions

- **English terms.** Keep the English term when it is the field's standard name and the reader will meet it again elsewhere (*prompt injection*, *attention head*, *AUROC*). Explain it on first use through `glossary`. Translate when an everyday Vietnamese word exists (*dataset* → *bộ dữ liệu*, *threshold* → *ngưỡng*, *benchmark* → *bộ thử nghiệm*). Do not switch between the English and Vietnamese term for the same thing on one page.
- **Do not mix languages inside a phrase** unless the term has no translation: write "chọn head quan trọng", not "select các important heads".
- **Numbers in prose** use the Vietnamese decimal comma (0,97) and the dot for thousands (18.400). Numbers inside tables and quotes stay as in the source.
- **Sino-Vietnamese padding.** Words like *tiến hành*, *thực hiện*, *mang tính*, *một cách* + adjective usually add length, not meaning. Remove them when the sentence still says the same thing.
- **Quotation marks.** Use one style throughout the page.

## Other languages

The rules above are about the habits behind the patterns, so they hold in every language: one idea per sentence, plain verbs, numbers instead of adjectives, no staged run-ups, closers, or inflated words. The tables list English and Vietnamese examples; for another language, look for the same habits in its own idiom and write the plain version.

- **A translation follows the first-language page, not the source's wording.** Translate the audited sentence; do not rewrite the point. Keep the number, the hedge, and the name.
- **Write for a native reader.** Do not carry over the first language's word order or idioms, and do not fall back on translation-ese (a noun pile where the language would use a verb).
- **Terms.** Use one term for one thing across the page. Keep a name or standard term in its original form when readers of that language meet it that way, and let `glossary` explain it.
- **Numbers in prose** follow the language's convention (0,97 in Vietnamese, 0.97 in English and Japanese). Numbers in tables and quotes stay as in the source.
- **Politeness level and quotation marks:** pick one and use it throughout.

## What not to change

- **The author's hedges.** Rule 9 removes qualifiers you stacked, not the source's own uncertainty. If the text says "estimated" or "có thể", the re-presentation keeps it.
- **Quotes and names.** Leave quoted phrases, product names, and titles as written, even if they contain a pattern above.
- **The author's voice in opinion pieces.** For an opinion or essay, the thesis may stay pointed. Neutralize your own sentences, not the author's position.

## Self-check before building

Read every visible field once, aloud if possible, and ask what still sounds generated. Then search for the five patterns that most often survive a rewrite: a not-X-but-Y contrast, a one-line closer, a dash, a triad, and a bold label. Fix the sentence around its main point rather than swapping single words.

## Source

Patterns 1 to 15, 17, and 18 are adapted from the `humanizer` skill by Siqi Chen (MIT License), which draws on Wikipedia's ["Signs of AI writing"](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) maintained by WikiProject AI Cleanup. The Vietnamese equivalents, pattern 16, and the Vietnamese conventions are specific to this skill.
