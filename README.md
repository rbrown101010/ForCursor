# Agent Native HQ

Operator dashboard for Agent Native. One screen the CEO leaves open all day, and the same tables every agent (Grok Bot, Dealflow, Ledger, Feed, Cursor…) reads and writes.

- **Board** — weekly kanban (Later · This Week · Waiting On · Done). Drag cards, click to edit.
- **Numbers** — collapsible strip: cash, runway, invoices, pipeline, sign-ups, views. Click a value to edit. Live "Watching" list.
- **Partnerships** — pipeline with stages Closed → Concept Approved → Script Approved → Filmed → Edited → Ready to Post → Posted. Cards carry brand, amount, owner, next step.
- **Whiteboard** — a single Markdown page you hand to an agent (`whiteboard:get` / `append` / `set`).
- **Growth** — Agent Native sign-ups and social views per platform, 30-day charts, manual entry.
- **Inbox** — Slack / e-mail / agent threads, readable and replyable.
- **Projects** — every workstream with owner, progress, next milestone.
- **Agents** — copy-paste agent prompt, `SKILL.md`, function reference, live activity log.

Everything is stored in [Convex](https://convex.dev) and updates live. All demo data (brands, people, amounts) is fictional and seeds itself on first load.

## Stack

Vite · React 19 · TypeScript · Tailwind v4 · Convex · dnd-kit · Geist.

## Run locally

```bash
npm install
npx convex dev        # creates/links a deployment and writes VITE_CONVEX_URL to .env.local
npm run dev           # http://localhost:5173
```

No Convex account handy? `CONVEX_AGENT_MODE=anonymous npx convex dev` runs a local backend.

## Deploy (no terminal needed)

The Vercel build runs `scripts/vercel-build.mjs`, which deploys the Convex functions and injects the deployment URL automatically when a Convex deploy key is present.

1. Import this repo at [vercel.com/new](https://vercel.com/new). Framework preset: **Vite** (settings come from `vercel.json`).
2. Give the project a Convex production deploy key as the environment variable `CONVEX_DEPLOY_KEY`, either way:
   - **Integration:** Vercel project → Integrations → add **Convex** → it creates the project and sets the key for you.
   - **By hand:** [dashboard.convex.dev](https://dashboard.convex.dev) → your project → Settings → *Production* deploy key → paste it into Vercel as `CONVEX_DEPLOY_KEY`.
3. Deploy. The first build pushes the schema and functions, the app seeds its demo data on first load.

Already have a deployment? Set `VITE_CONVEX_URL=https://<name>.convex.cloud` instead and the build skips the Convex step.

CLI equivalent: `npx convex deploy` then `vercel --prod`. Use `npx convex dev` while developing; `npx convex deploy` is production only.

## Let agents operate it

Open the **Agents** tab, pick the agent, click **Copy Prompt**, paste it into the agent. The prompt includes the deployment URL, table names and every query/mutation. The same instructions live in [`SKILL.md`](./SKILL.md) for skill-based agents.

Agents call the public Convex HTTP API — no auth for this demo:

```bash
curl -s "$CONVEX_URL/api/query"    -H 'content-type: application/json' -d '{"path":"agent:snapshot","args":{},"format":"json"}'
curl -s "$CONVEX_URL/api/mutation" -H 'content-type: application/json' \
  -d '{"path":"boards:moveCard","args":{"cardId":"<id>","toColumnKey":"filmed","actor":"Grok Bot"},"format":"json"}'
```

Every mutation takes an optional `actor` and writes to the activity log, so the UI shows who changed what.

## Reset the demo

Click **Reset Demo** in the header, or run `npx convex run seed:reset '{}'`.

## Convex functions

| Module | Queries | Mutations |
|---|---|---|
| `agent` | `snapshot` | — |
| `boards` | `listColumns`, `listCards`, `getCard`, `getBoard` | `createColumn`, `updateColumn`, `createCard`, `updateCard`, `moveCard`, `deleteCard` |
| `whiteboard` | `get`, `list` | `set`, `append` |
| `metrics` | `list`, `get` | `upsert`, `remove` |
| `signups` | `list`, `summary` | `record` |
| `social` | `list`, `summary` | `record` |
| `conversations` | `list`, `get` | `create`, `addMessage`, `update`, `remove` |
| `projects` | `list`, `get` | `create`, `update`, `remove` |
| `watch` | `list` | `create`, `update` |
| `activity` | `recent` | — |
| `seed` | `status` | `run`, `reset` |
