export const convexUrl = (import.meta.env.VITE_CONVEX_URL as string | undefined) ?? "https://YOUR-DEPLOYMENT.convex.cloud";

export const FUNCTIONS: Array<{ group: string; items: Array<{ name: string; kind: "query" | "mutation"; about: string }> }> = [
  {
    group: "Everything",
    items: [{ name: "agent:snapshot", kind: "query", about: "Full HQ state in one call: both boards, metrics, sign-ups, views, whiteboard, inbox, projects, watch list, recent activity." }],
  },
  {
    group: "Boards (tables: columns, cards) — board is \"week\" or \"partnerships\"",
    items: [
      { name: "boards:getBoard", kind: "query", about: "{ board } → columns + cards" },
      { name: "boards:createCard", kind: "mutation", about: "{ board, columnKey, title, notes?, owner?, tags?, amount?, brand?, nextStep?, dueDate?, priority?, position? }" },
      { name: "boards:updateCard", kind: "mutation", about: "{ cardId, ...any card field }" },
      { name: "boards:moveCard", kind: "mutation", about: "{ cardId, toColumnKey, toIndex? }" },
      { name: "boards:deleteCard", kind: "mutation", about: "{ cardId }" },
      { name: "boards:createColumn", kind: "mutation", about: "{ board, key, title, hint? }" },
    ],
  },
  {
    group: "Whiteboard (table: whiteboards)",
    items: [
      { name: "whiteboard:get", kind: "query", about: "{} → { title, content (Markdown), updatedBy, updatedAt }" },
      { name: "whiteboard:append", kind: "mutation", about: "{ content } — adds to the bottom" },
      { name: "whiteboard:set", kind: "mutation", about: "{ content, title? } — replaces the page" },
    ],
  },
  {
    group: "Numbers (tables: metrics, signups, socialViews)",
    items: [
      { name: "metrics:list", kind: "query", about: "{} → all metrics (key, label, value, format, group, delta)" },
      { name: "metrics:upsert", kind: "mutation", about: "{ key, value?, label?, format?, group?, delta?, deltaLabel?, note? }" },
      { name: "signups:summary", kind: "query", about: "{} → total, last7, prior7, last30" },
      { name: "signups:record", kind: "mutation", about: "{ count, day?: YYYY-MM-DD, mode?: \"add\" | \"set\", note? }" },
      { name: "social:summary", kind: "query", about: "{} → last7, prior7, byPlatform, daily" },
      { name: "social:record", kind: "mutation", about: "{ platform: youtube|x|tiktok|instagram|linkedin, views, day?, mode?: \"set\" | \"add\" }" },
    ],
  },
  {
    group: "Inbox (table: conversations)",
    items: [
      { name: "conversations:list", kind: "query", about: "{ status? }" },
      { name: "conversations:create", kind: "mutation", about: "{ source: slack|email|internal, title, participants[], text, channel?, priority?, tags?, projectKey? }" },
      { name: "conversations:addMessage", kind: "mutation", about: "{ conversationId, from, text }" },
      { name: "conversations:update", kind: "mutation", about: "{ conversationId, status?: open|waiting|resolved, priority?, pinned? }" },
    ],
  },
  {
    group: "Projects (table: projects)",
    items: [
      { name: "projects:list", kind: "query", about: "{ workstream? }" },
      { name: "projects:create", kind: "mutation", about: "{ key, name, workstream, owner, summary, nextMilestone, status?, progress?, dueDate? }" },
      { name: "projects:update", kind: "mutation", about: "{ key, ...any project field }" },
    ],
  },
  {
    group: "Watch list + activity (tables: watch, activity)",
    items: [
      { name: "watch:list", kind: "query", about: "{ status?: live|resolved }" },
      { name: "watch:create", kind: "mutation", about: "{ kind: deal|payment|banking|agent|content, title, detail, severity?: info|attention|critical }" },
      { name: "watch:update", kind: "mutation", about: "{ watchId, status?: resolved, ... }" },
      { name: "activity:recent", kind: "query", about: "{ limit? } — who changed what" },
    ],
  },
];

export function buildAgentPrompt(agentName = "<your agent name>"): string {
  const fnLines = FUNCTIONS.map(
    (g) => `### ${g.group}\n${g.items.map((i) => `- \`${i.name}\` (${i.kind}) — ${i.about}`).join("\n")}`,
  ).join("\n\n");

  return `You are operating the Agent Native HQ dashboard. It is a Convex deployment; every read is a query and every write is a mutation. The UI updates live, so anything you change appears on screen immediately.

Deployment URL: ${convexUrl}
Your actor name: "${agentName}" — pass it as \`actor\` on every mutation so the activity log credits you.

## How to call functions

HTTP (works from anywhere, no auth for this demo):

curl -s ${convexUrl}/api/query \\
  -H 'content-type: application/json' \\
  -d '{"path":"agent:snapshot","args":{},"format":"json"}'

curl -s ${convexUrl}/api/mutation \\
  -H 'content-type: application/json' \\
  -d '{"path":"boards:createCard","args":{"board":"week","columnKey":"this_week","title":"Draft the recap","owner":"${agentName}","actor":"${agentName}"},"format":"json"}'

From inside the repo (Cursor): \`npx convex run boards:moveCard '{"cardId":"<id>","toColumnKey":"done","actor":"${agentName}"}'\`

Responses look like {"status":"success","value":...}. Document ids come back from queries as \`_id\`; use them for \`cardId\`, \`conversationId\`, \`watchId\`.

## Boards
- Board "week" columns: later, this_week, waiting, done.
- Board "partnerships" stages (in order): closed, concept_approved, script_approved, filmed, edited, ready_to_post, posted. Partnership cards carry brand, amount (USD), owner, nextStep, dueDate.
- Read the board before moving cards. Do not delete cards you did not create unless asked.

## Rules of the road
1. Start with \`agent:snapshot\` so you know the current state.
2. Make the smallest change that does the job. Prefer \`update\`/\`move\` over delete + create.
3. Keep titles short (under 80 chars). Put detail in \`notes\` or \`nextStep\`.
4. Days are YYYY-MM-DD. Money is a plain number in USD.
5. When you finish, append a 1–3 line summary to the whiteboard with \`whiteboard:append\` so the human sees what you did.

## Functions

${fnLines}
`;
}

export const whiteboardHandoff = `Update the Agent Native whiteboard.

Deployment: ${convexUrl}
1. Read it:
   curl -s ${convexUrl}/api/query -H 'content-type: application/json' \\
     -d '{"path":"whiteboard:get","args":{},"format":"json"}'
2. Do the work you were asked to do (check boards with agent:snapshot if needed).
3. Add your notes under "## Agent notes" by appending Markdown:
   curl -s ${convexUrl}/api/mutation -H 'content-type: application/json' \\
     -d '{"path":"whiteboard:append","args":{"content":"- **<your name>** (<time>): <what changed>","actor":"<your name>"},"format":"json"}'
   Or rewrite the whole page with whiteboard:set {"content": "<full markdown>", "actor": "<your name>"}.
Keep the existing sections (Top 3, Decisions needed, Waiting on, Agent notes, Parking lot). Markdown only.`;
