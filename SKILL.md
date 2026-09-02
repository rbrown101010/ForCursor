---
name: agent-native-hq
description: Read and update the Agent Native HQ dashboard (weekly board, partnerships pipeline, whiteboard, numbers, inbox, projects) through its Convex backend. Use when asked to move cards, log a partnership stage change, update the whiteboard, record sign-ups or views, or file a conversation.
---

# Agent Native HQ — operating skill

The HQ dashboard is a Convex app. Everything on screen is a document in a Convex table, and every table has public queries (read) and mutations (write). The UI is live, so your writes show up for the human instantly.

You need one value from the human: the deployment URL. It looks like `https://<name>.convex.cloud`. Call it `$CONVEX_URL` below. No secrets are required for this demo deployment.

## 1. Read before you write

```bash
curl -s "$CONVEX_URL/api/query" -H 'content-type: application/json' \
  -d '{"path":"agent:snapshot","args":{},"format":"json"}'
```

`agent:snapshot` returns both boards (columns + cards), metrics, sign-ups, social views, the whiteboard, inbox threads, projects, the watch list and recent activity. Read it once, then act.

## 2. Calling a mutation

```bash
curl -s "$CONVEX_URL/api/mutation" -H 'content-type: application/json' \
  -d '{"path":"<module>:<function>","args":{...,"actor":"<your name>"},"format":"json"}'
```

- Always pass `"actor": "<your name>"` (for example `"Grok Bot"`). The activity log credits you.
- A success looks like `{"status":"success","value":...}`. An error returns `{"status":"error","errorMessage":"..."}` — read the message, it usually lists valid options.
- Ids (`cardId`, `conversationId`, `watchId`) are the `_id` values from a query.
- From inside the repository you can also run `npx convex run <module>:<function> '<json args>'`.

## 3. Boards

Two boards live in the `columns` and `cards` tables.

| board | columnKey values, in order |
|---|---|
| `week` | `later`, `this_week`, `waiting`, `done` |
| `partnerships` | `closed`, `concept_approved`, `script_approved`, `filmed`, `edited`, `ready_to_post`, `posted` |

Common operations:

| Goal | Function | Args |
|---|---|---|
| Read one board | `boards:getBoard` (query) | `{ "board": "week" }` |
| Add a card | `boards:createCard` | `{ "board", "columnKey", "title", "owner?", "notes?", "tags?", "dueDate?", "priority?": "low|normal|high", "position?": "top|bottom" }` |
| Add a partnership | `boards:createCard` | same, plus `"brand"`, `"amount"` (USD number), `"nextStep"` |
| Move a card / advance a stage | `boards:moveCard` | `{ "cardId", "toColumnKey", "toIndex?" }` |
| Edit a card | `boards:updateCard` | `{ "cardId", ...fields to change }` |
| Remove a card | `boards:deleteCard` | `{ "cardId" }` |

Rules: keep titles under 80 characters; put detail in `notes` or `nextStep`; when a partnership advances, also update `nextStep` so the human knows what happens next.

## 4. Whiteboard

A single Markdown page (`whiteboards` table, key `main`) with sections *Top 3*, *Decisions needed*, *Waiting on*, *Agent notes*, *Parking lot*.

- Read: `whiteboard:get` `{}`
- Add a note: `whiteboard:append` `{ "content": "- **Grok Bot** (Mon 9:10am): moved Kestrel to Filmed" }`
- Rewrite the page: `whiteboard:set` `{ "content": "<full markdown>" }` — keep the section headings.

End every session by appending 1–3 lines under *Agent notes* describing what you changed.

## 5. Numbers

| Data | Read | Write |
|---|---|---|
| Finance / pipeline metrics (`metrics`) | `metrics:list` | `metrics:upsert` `{ "key", "value", "delta?", "deltaLabel?", "note?" }` — existing keys: `cash_on_hand`, `runway_months`, `monthly_burn`, `open_invoices`, `expected_inbound_30d`, `product_mrr`, `partnerships_in_flight`, `pipeline_value`, `posted_this_quarter`, `avg_deal` |
| Sign-ups (`signups`) | `signups:summary`, `signups:list` | `signups:record` `{ "count", "day?": "YYYY-MM-DD", "mode?": "add|set" }` |
| Social views (`socialViews`) | `social:summary`, `social:list` | `social:record` `{ "platform": "youtube|x|tiktok|instagram|linkedin", "views", "day?", "mode?": "set|add" }` |

Money is a plain number in USD. Days are `YYYY-MM-DD` (UTC).

## 6. Inbox, projects, watch list

- Conversations (`conversations`): `conversations:list`, `conversations:create` `{ "source": "slack|email|internal", "title", "participants": [], "text", "channel?", "priority?" }`, `conversations:addMessage` `{ "conversationId", "from", "text" }`, `conversations:update` `{ "conversationId", "status?": "open|waiting|resolved", "pinned?" }`.
- Projects (`projects`): `projects:list`, `projects:create` `{ "key", "name", "workstream": "short_form|long_form|social|product|partnerships|ops", "owner", "summary", "nextMilestone", "status?", "progress?" }`, `projects:update` `{ "key", ...fields }`.
- Watch list (`watch`): `watch:list`, `watch:create` `{ "kind": "deal|payment|banking|agent|content", "title", "detail", "severity?": "info|attention|critical" }`, `watch:update` `{ "watchId", "status": "resolved" }`.
- Activity (`activity`): `activity:recent` `{ "limit?" }`.

## 7. Worked example — Grok Bot advances a partnership

1. `agent:snapshot` → find the card whose `brand` is "Kestrel VPN" on board `partnerships`; note its `_id`.
2. `boards:moveCard` `{ "cardId": "<id>", "toColumnKey": "filmed", "actor": "Grok Bot" }`
3. `boards:updateCard` `{ "cardId": "<id>", "nextStep": "Jonah cutting v1, due Friday", "actor": "Grok Bot" }`
4. `whiteboard:append` `{ "content": "- **Grok Bot**: Kestrel VPN filmed, moved to Filmed. Edit due Friday.", "actor": "Grok Bot" }`

## 8. Don'ts

- Don't delete cards, threads or projects you didn't create unless the human asked.
- Don't invent numbers. If you don't have a figure, leave the metric alone and say so on the whiteboard.
- Don't create new columns unless asked; use the stage keys above.
- Never put secrets, tokens or private e-mail addresses into cards or the whiteboard.
