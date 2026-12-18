# Sample Session: Clarify and Prompt

This example demonstrates a complete clarification flow: framing the real problem, asking about a workspace scan, one round of framework-driven questions, and prompt generation at idea level. The scan grounds the questions; the final prompt carries the idea and the user's decisions, not what the scan found.

---

## Turn 1: User's Initial Request

> **User:** I want to add a webhook notification feature to our existing order system so we can notify a partner whenever an order status changes. Help me clarify the requirements and write a detailed prompt I can give to a coding agent.

---

## Turn 2: Agent Frames the Problem and Asks About Workspace Context

*(Agent names the domain as a backend integration and notes that "add a webhook" is a proposed solution. Before reading anything, it asks the consent question, separate from the clarification questions.)*

> **Agent:** Before I ask about the design, two things:
>
> 1. **The real problem I'm hearing:** the partner needs to learn about order status changes without your team polling or manually reporting, and without slowing down order updates. The webhook is one way to do that — is that the actual need, or is the trigger something else (for example, the partner's own SLA or reconciliation process)?
> 2. **Should I scan this project to ground the prompt** (stack, existing order flow, worker setup), or is the relevant context somewhere you'll paste in?

---

## Turn 3: User Replies

> **User:** Yes, the partner needs near-real-time status updates for fulfilment and wants to verify that each event came from us. Scan the repo — it's all there. Stack is FastAPI + SQLAlchemy async + PostgreSQL, and we already run an `arq` worker on Redis.

---

## Turn 4: Agent Clarifies (Phase 2)

*(Agent scans only the manifest and the order/worker modules, confirms the stack, then routes the request through JTBD, MECE/Socratic Quantification, and Pre-mortem Inversion. It asks 4 bounded questions with recommended defaults.)*

> **Agent:** Thanks — the repo confirms FastAPI + Async SQLAlchemy 2.0 + PostgreSQL + `arq`, with a single external partner. Four decisions and we can write the prompt (reply briefly like `1A, 2A, 3B...`):
>
> 1. **[Real Problem & Delivery] Delivery Mechanism & Retry Policy:**
>    - **A *(Recommended — keeps order updates unaffected)*:** Dispatch asynchronously via `arq` with exponential backoff retries (up to 5 attempts) on network timeout, `5xx`, or `429`.
>    - **B:** Send synchronously inside the order status update request.
>
> 2. **[MECE — Security] Payload Signing & Authentication:**
>    - **A *(Recommended — lets the partner verify origin and reject replays)*:** Sign each event with `HMAC-SHA256` and include a timestamp.
>    - **B:** Send a static Bearer token / API key header.
>
> 3. **[MECE — Scope] Endpoint Configuration & Audit Log:**
>    - **A *(Recommended for multiple partners)*:** Partners and their endpoints are managed as data, and every attempt is logged.
>    - **B *(Recommended for one partner)*:** The URL and secret come from the service's existing configuration, and every attempt is still logged for auditing.
>
> 4. **[Pre-mortem — Guardrails] Non-Goals:** Are there modules the agent must not touch, and what would make this delivery a failure in your eyes (for example, duplicate events, blocking order requests, or hidden secrets in logs)?

---

## Turn 5: User Replies

> **User:** 1A, 2A, 3B — one partner now, but keep the delivery log. Don't touch the payment service. Failure means: the partner gets duplicate events, or an order API request waits on the partner.

---

## Turn 6: Agent Synthesizes & Generates the Prompt (Phase 3 & Phase 4)

> **Agent:**
>
> ### Agreed Summary
> - **Situation & Real Problem:** The order system needs to tell one external partner about status changes without slowing order mutations or losing events during partner downtime.
> - **Core Objective:** When an order status commits, notify the partner in the background with a signed webhook and record every attempt.
> - **Key Decisions & Quantified Constraints:** Background delivery; `HMAC-SHA256` signature with timestamp; up to 5 attempts with growing delays; URL and secret from the existing configuration; every attempt logged.
> - **Guardrails & Non-Goals:** No multi-partner endpoint management; no waiting on the partner inside the order request; do not touch the payment service; no retry on `4xx` except `429`; no duplicate events.
> - **Left to the agent:** Table and field names, payload and header names, exact backoff timings, request timeout, how the background job is wired. (Tell me if you want any of these fixed.)
> - **Assumptions:** None beyond the defaults accepted above.
>
> Here is the complete prompt, ready to paste into your coding agent:
>
> ````markdown
> <context>
> **Background.** The order service is the system of record for order creation and status changes. One external partner runs its fulfilment from those orders.
>
> **Current state.** Status changes stay inside the service. Nothing tells the partner when an order moves state, and the partner has no way to confirm that an event really came from us.
>
> **The real problem.** The partner needs timely, verifiable notice of order status changes, without the order API depending on the partner's endpoint being up. Support also needs to answer "was the partner told, and when?".
>
> **Why now / what is at stake.** The partner is about to consume these events in production. Missed, duplicated, or unverifiable notifications would corrupt their fulfilment, and making order requests wait on the partner would slow every customer.
>
> The work is in the order service repository in the current workspace. Explore it to find how order status changes, background work, and configuration are handled today, and follow its existing conventions.
> </context>
>
> <task>
> When an order's status change is committed, notify the partner by webhook, signed so the partner can verify where it came from and reject replays, without making the order request wait on the partner. Keep a record of every delivery attempt.
>
> Requirements:
> 1. **Delivery:** Send in the background after the change commits. Retry on network failure, timeout, server error, or rate limiting, up to 5 attempts with growing delays. Do not retry other client errors.
> 2. **Authenticity:** Sign each event with `HMAC-SHA256` and include a timestamp, so the partner can check origin and freshness. Give each event a unique id so a retry is recognisable as the same event.
> 3. **Content:** The order, its old and new status, and when it changed.
> 4. **Audit:** Record every attempt and its outcome, so support can see whether and when the partner was notified.
> 5. **Configuration:** One partner. Its URL and secret come from the service's existing configuration mechanism.
> </task>
>
> <constraints>
> - **Latency:** Order status requests must not wait on the partner.
> - **Non-Goals (do NOT do):** no management of multiple partners or endpoints; do not touch the payment service; no synchronous call to the partner inside an order request.
> - **Failure modes to prevent:** the partner receiving duplicate events; an order request blocked by a slow partner.
> - Where details are not specified here (names, data layout, exact timings, request timeout), choose what fits the existing codebase and its conventions.
> </constraints>
>
> <acceptance_criteria>
> - [ ] The partner can verify each event's signature and timestamp.
> - [ ] A successful delivery is recorded as delivered after one attempt.
> - [ ] A server error or timeout is retried up to 5 attempts, then recorded as failed.
> - [ ] A non-retryable client error is recorded as failed immediately, with no retry.
> - [ ] Order status requests do not wait for the partner call.
> - [ ] The project's existing tests pass, and the new behaviour is covered by tests.
> </acceptance_criteria>
> ````
>
> The prompt leaves out, on purpose, what the scan found (stack, modules, worker setup) and the design details the user did not decide (table and field names, header names, timings). The agent finds or chooses those inside the repo.
>
> Would you like to adjust any section or save this prompt to a file (e.g., `.temp/webhook-prompt.md`)?
