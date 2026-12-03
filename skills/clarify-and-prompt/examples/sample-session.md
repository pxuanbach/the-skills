# Sample Session: Clarify and Prompt

This example demonstrates a complete clarification flow: framings the real problem, asking about a workspace scan, one round of framework-driven questions, and prompt generation with a prose Context section.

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
>    - **A *(Recommended — lets the partner verify origin and reject replays)*:** Sign payloads with `HMAC-SHA256` in `X-Webhook-Signature` alongside `X-Webhook-Timestamp`.
>    - **B:** Send a static Bearer token / API key header.
>
> 3. **[MECE — Scope] Endpoint Configuration & Audit Log:**
>    - **A *(Recommended for multiple partners)*:** Store endpoints in a `webhook_endpoints` table and log every attempt in `webhook_deliveries`.
>    - **B *(Recommended for one partner)*:** Configure the URL/secret via `.env`, and keep only `webhook_deliveries` for auditing.
>
> 4. **[Pre-mortem — Guardrails] Non-Goals:** Are there modules the agent must not touch, and what would make this delivery a failure in your eyes (for example, duplicate events, blocking order requests, or hidden secrets in logs)?

---

## Turn 5: User Replies

> **User:** 1A, 2A, 3B — one partner now, but keep `webhook_deliveries`. Don't touch the payment service. Failure means: the partner gets duplicate events, or an order API request waits on the partner.

---

## Turn 6: Agent Synthesizes & Generates the Prompt (Phase 3 & Phase 4)

> **Agent:**
>
> ### Agreed Summary
> - **Situation & Complication:** The FastAPI order system needs to tell one external partner about status changes without slowing order mutations or losing events during partner downtime.
> - **Core Objective:** When an order status commits, asynchronously dispatch a signed webhook via `arq` and record every attempt in PostgreSQL.
> - **Key Decisions & Quantified Constraints:** FastAPI + Async SQLAlchemy 2.0 + PostgreSQL + `arq` (Redis); URL/secret from `.env`; `HMAC-SHA256` with timestamp; max 5 retries with exponential backoff; 10s timeout per attempt.
> - **Guardrails & Non-Goals:** No multi-tenant endpoint CRUD; no synchronous calls in the order request; do not touch the payment service; no retry on `4xx` except `429`.
> - **Assumptions:** Outbound HTTP uses `httpx.AsyncClient(timeout=10.0)`; backoff is `15s, 60s, 300s, 900s`.
>
> Here is the complete prompt, ready to paste into your coding agent:
>
> ````markdown
> <context>
> **Background.** The order service is a FastAPI application backed by PostgreSQL, with Async SQLAlchemy 2.0 for persistence and an `arq` worker on Redis for background jobs. It is the system of record for order creation and status transitions, and one external partner consumes those events.
>
> **Current state.** Status changes stay inside the application; nothing leaves the service when an order moves state. The partner cannot react in time and has no verifiable record that an event came from us. There is no endpoint-management layer and only one partner today.
>
> **The real problem.** The partner needs timely, authentic notification of order status changes without coupling the order API to an unreliable external endpoint. The design must survive partner downtime and let support answer "was the partner told, and when?". A signed asynchronous webhook with a recorded delivery attempt is the smallest thing that meets that need.
>
> **Why now / what is at stake.** The partner is preparing to consume these events in production. Silent, duplicated, or unverifiable notifications would corrupt their fulfilment workflow, while blocking order requests on the partner would hurt every customer.
>
> The repository is the order service in the current workspace. Explore it directly to find the order status flow, settings, and `arq` worker setup, and follow existing conventions.
> </context>
>
> <task>
> When an order status transition commits, asynchronously deliver a signed webhook to our single partner and persist every delivery attempt in PostgreSQL, so the partner receives reliable, verifiable notifications without changing order API latency.
>
> Requirements:
> 1. **Persistence (`webhook_deliveries`):** Async SQLAlchemy model plus Alembic migration with `id` (UUID PK), `event_id` (UUID, unique idempotency key), `order_id`, `event_type` (e.g. `order.status_changed`), `payload` (JSONB), `status` (`PENDING`/`SUCCESS`/`FAILED`), `attempt_count` (default `0`), `last_response_code` (nullable), `last_error` (nullable), `next_retry_at` (tz-aware, nullable), `created_at`, `updated_at` (tz-aware).
> 2. **Payload contract:** JSON body `{event_id, event_type, occurred_at, data: {order_id, old_status, new_status, updated_at}}` with ISO-8601 UTC timestamps. Headers: `Content-Type: application/json`, `X-Webhook-Id: <event_id>`, `X-Webhook-Timestamp: <unix_epoch_seconds>`, `X-Webhook-Signature: sha256=<hex>` computed as `HMAC-SHA256(WEBHOOK_SECRET, f"{timestamp}.{raw_json_body}")`.
> 3. **Delivery behavior:** After the status transition commits, record a `PENDING` delivery and enqueue an `arq` job that POSTs to `WEBHOOK_TARGET_URL` (both read from `.env` settings).
>    - HTTP `2xx`: mark `SUCCESS`, record the response code.
>    - Network error, timeout, `5xx`, or `429`: retry with backoff `15s, 60s, 300s, 900s` while `attempt_count < 5`, then mark `FAILED`.
>    - Any other `4xx`: mark `FAILED` immediately, no retry.
> </task>
>
> <constraints>
> - **Stack:** FastAPI, Async SQLAlchemy 2.0, PostgreSQL, `arq` on Redis, `httpx.AsyncClient(timeout=10.0)`; no new external packages.
> - **Latency:** Order status requests must not wait on the partner call.
> - **Non-Goals (do NOT do):** no `webhook_endpoints` table or CRUD endpoints; do not touch or refactor the payment module/service; no synchronous outbound HTTP inside the order request cycle.
> - **Failure modes to prevent:** never log or persist `WEBHOOK_SECRET` in plaintext; sign the exact serialized UTF-8 bytes sent over the wire so key ordering cannot break the signature; keep delivery idempotent per `event_id` so retries never create duplicate partner-side events.
> </constraints>
>
> <acceptance_criteria>
> - [ ] `X-Webhook-Signature` matches `HMAC-SHA256(secret, "{timestamp}.{raw_body}")`.
> - [ ] A `200` response sets `status = SUCCESS` with `attempt_count == 1`.
> - [ ] A `500` or timeout retries up to 5 attempts, then sets `FAILED`.
> - [ ] A `400` sets `FAILED` immediately with zero retries.
> - [ ] Order status requests do not wait for the webhook call.
> - [ ] All new and existing `pytest` suites pass with zero errors.
> </acceptance_criteria>
> ````
>
> Would you like to adjust any section or save this prompt to a file (e.g., `.temp/webhook-prompt.md`)?
