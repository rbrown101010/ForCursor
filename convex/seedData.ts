/**
 * Demo data for Agent Native HQ. Every brand, person, e-mail, invoice number and
 * dollar amount here is invented for the video demo.
 */
import type {
  SeedActivity,
  SeedCard,
  SeedColumn,
  SeedConversation,
  SeedMetric,
  SeedProject,
  SeedSignup,
  SeedSocialView,
  SeedWatch,
  SeedWhiteboard,
} from "./seed";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const PARTNERSHIP_STAGES: Array<{ key: string; title: string; hint: string }> = [
  { key: "closed", title: "Closed", hint: "Signed. Nothing produced yet." },
  { key: "concept_approved", title: "Concept Approved", hint: "Brand signed off on the idea." },
  { key: "script_approved", title: "Script Approved", hint: "Locked script, ready to film." },
  { key: "filmed", title: "Filmed", hint: "Footage is in." },
  { key: "edited", title: "Edited", hint: "Cut is done, in brand review." },
  { key: "ready_to_post", title: "Ready to Post", hint: "Approved and scheduled." },
  { key: "posted", title: "Posted", hint: "Live. Send recap, invoice." },
];

function dayString(now: number, daysAgo: number): string {
  return new Date(now - daysAgo * DAY).toISOString().slice(0, 10);
}

/** Deterministic pseudo-random in [0, 1) so the demo looks the same on every reseed. */
function noise(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function seedData(now: number) {
  const by = (actor: string, hoursAgo: number) => ({ updatedBy: actor, updatedAt: now - hoursAgo * HOUR });

  const columns: SeedColumn[] = [
    { board: "week", key: "later", title: "Later", order: 0, hint: "Not this week." },
    { board: "week", key: "this_week", title: "This Week", order: 1, hint: "Commitments for the week." },
    { board: "week", key: "waiting", title: "Waiting On", order: 2, hint: "Blocked on someone else." },
    { board: "week", key: "done", title: "Done", order: 3, hint: "Shipped this week." },
    ...PARTNERSHIP_STAGES.map((stage, i) => ({ board: "partnerships" as const, order: i, ...stage })),
  ];

  const week = (columnKey: string, order: number, card: Partial<SeedCard> & { title: string }): SeedCard => ({
    board: "week",
    columnKey,
    order,
    createdBy: card.createdBy ?? "Riley",
    updatedBy: card.updatedBy ?? card.createdBy ?? "Riley",
    updatedAt: now - (order + 1) * 3 * HOUR,
    ...card,
  });

  const deal = (
    columnKey: string,
    order: number,
    card: Partial<SeedCard> & { title: string; brand: string; amount: number },
  ): SeedCard => ({
    board: "partnerships",
    columnKey,
    order,
    createdBy: "Dealflow",
    updatedBy: card.updatedBy ?? "Dealflow",
    updatedAt: now - (order + 2) * 5 * HOUR,
    ...card,
  });

  const cards: SeedCard[] = [
    // ---- Weekly whiteboard board ----
    week("this_week", 0, {
      title: "Approve Northwind Labs concept doc",
      notes: "Theo wants the integration in the first 90 seconds. Decide: cold open or after the hook?",
      owner: "Riley",
      tags: ["partnerships"],
      priority: "high",
      dueDate: dayString(now, -1),
    }),
    week("this_week", 1, {
      title: "Record 4 shorts on the agent swarm",
      notes: "Topics: Grok Bot whiteboard, Ledger invoice chase, Dealflow pipeline, Cursor shipping HQ.",
      owner: "Riley",
      tags: ["short_form"],
      dueDate: dayString(now, -2),
    }),
    week("this_week", 2, {
      title: "Film Kestrel VPN integration (script approved)",
      owner: "Riley",
      tags: ["partnerships", "long_form"],
      priority: "high",
      dueDate: dayString(now, -2),
    }),
    week("this_week", 3, {
      title: "Ship Feed v0.3 digest e-mail",
      notes: "Convex cron at 7am PT. Needs the unsubscribe link before launch.",
      owner: "Cursor",
      tags: ["product"],
      createdBy: "Cursor",
    }),
    week("this_week", 4, {
      title: "Review Q3 cash plan from Ledger",
      owner: "Riley",
      tags: ["finance"],
      createdBy: "Ledger",
    }),
    week("waiting", 0, {
      title: "Harbor & Co — script v1 from Sam",
      notes: "Sam Oriel drafting. Brand wants a product moment in the first 30s.",
      owner: "Sam Oriel",
      tags: ["partnerships"],
      dueDate: dayString(now, -3),
    }),
    week("waiting", 1, {
      title: "Invoice AN-2041 ($24,000) — Pixelforge AP",
      notes: "Marcus Bell says it is in their Friday run. Ledger following up Thursday if not received.",
      owner: "Ledger",
      tags: ["finance"],
      priority: "high",
      createdBy: "Ledger",
    }),
    week("waiting", 2, {
      title: "Kai — thumbnail set for “6 agents run my company”",
      owner: "Kai Tanaka",
      tags: ["long_form"],
    }),
    week("waiting", 3, {
      title: "Pixelforge brand review of edit v2",
      owner: "Priya Nunez",
      tags: ["partnerships"],
    }),
    week("later", 0, {
      title: "Plan October creator workshop",
      notes: "Venue options: studio or the loft. 40 seats.",
      owner: "Riley",
      tags: ["ops"],
    }),
    week("later", 1, {
      title: "Hire second short-form editor",
      owner: "Priya Nunez",
      tags: ["ops"],
    }),
    week("later", 2, {
      title: "Mobile layout for HQ",
      owner: "Cursor",
      tags: ["product"],
      createdBy: "Cursor",
    }),
    week("done", 0, {
      title: "Posted “Grok Bot runs my whiteboard” short",
      owner: "Feed",
      tags: ["short_form"],
      createdBy: "Feed",
    }),
    week("done", 1, {
      title: "Paid Priya — August producer invoice",
      owner: "Ledger",
      tags: ["finance"],
      createdBy: "Ledger",
    }),
    week("done", 2, {
      title: "Moved the whiteboard to Convex",
      owner: "Cursor",
      tags: ["product"],
      createdBy: "Cursor",
    }),

    // ---- Partnerships pipeline ----
    deal("closed", 0, {
      title: "Long-form integration + 1 short",
      brand: "Northwind Labs",
      amount: 52000,
      owner: "Dealflow",
      nextStep: "Concept doc to Theo Marchetti by Thursday",
      notes: "Two-video package. Exclusivity limited to 30 days after posting.",
      tags: ["long_form", "short_form"],
      dueDate: dayString(now, -9),
      priority: "high",
    }),
    deal("closed", 1, {
      title: "Dedicated 60s segment",
      brand: "Orbit Desk",
      amount: 32000,
      owner: "Dealflow",
      nextStep: "Kickoff call Tuesday 10am PT",
      tags: ["long_form"],
      dueDate: dayString(now, -14),
    }),
    deal("concept_approved", 0, {
      title: "2 shorts + long-form mention",
      brand: "Harbor & Co",
      amount: 45000,
      owner: "Sam Oriel",
      nextStep: "Script v1 due Friday",
      notes: "Brand wants a product moment inside the first 30 seconds.",
      tags: ["short_form", "long_form"],
      dueDate: dayString(now, -3),
    }),
    deal("script_approved", 0, {
      title: "60s integration",
      brand: "Kestrel VPN",
      amount: 27500,
      owner: "Riley",
      nextStep: "Film Wednesday in studio",
      tags: ["long_form"],
      dueDate: dayString(now, -2),
      priority: "high",
    }),
    deal("filmed", 0, {
      title: "Wireless mic integration short",
      brand: "Bluefin Audio",
      amount: 18000,
      owner: "Jonah Reyes",
      nextStep: "Jonah cutting v1, due Thursday",
      tags: ["short_form"],
      dueDate: dayString(now, -4),
    }),
    deal("edited", 0, {
      title: "Long-form integration",
      brand: "Pixelforge",
      amount: 24000,
      owner: "Priya Nunez",
      nextStep: "Brand review of v2 (sent Monday)",
      notes: "Invoice AN-2041 already out — 50% on delivery.",
      tags: ["long_form"],
      dueDate: dayString(now, -6),
    }),
    deal("ready_to_post", 0, {
      title: "Newsletter sponsorship + short",
      brand: "Loomcraft",
      amount: 9500,
      owner: "Feed",
      nextStep: "Scheduled Thursday 9am PT",
      tags: ["short_form", "newsletter"],
      dueDate: dayString(now, -2),
    }),
    deal("posted", 0, {
      title: "Long-form integration",
      brand: "Glasswing Labs",
      amount: 21000,
      owner: "Feed",
      nextStep: "Send 7-day performance recap",
      tags: ["long_form"],
      dueDate: dayString(now, 5),
    }),
    deal("posted", 1, {
      title: "3 shorts",
      brand: "Sable Finance",
      amount: 15000,
      owner: "Ledger",
      nextStep: "Paid. Close out.",
      tags: ["short_form"],
      dueDate: dayString(now, 21),
    }),
  ];

  const metrics: SeedMetric[] = [
    { key: "cash_on_hand", label: "Cash on hand", value: 428400, format: "currency", group: "finance", order: 0, delta: 31200, deltaLabel: "vs 30d ago", ...by("Ledger", 3) },
    { key: "runway_months", label: "Runway", value: 11, format: "months", group: "finance", order: 1, note: "At current burn", ...by("Ledger", 3) },
    { key: "monthly_burn", label: "Monthly burn", value: 38900, format: "currency", group: "finance", order: 2, delta: -2100, deltaLabel: "vs last month", ...by("Ledger", 3) },
    { key: "open_invoices", label: "Open invoices", value: 86500, format: "currency", group: "finance", order: 3, note: "4 invoices · 1 overdue", ...by("Ledger", 3) },
    { key: "expected_inbound_30d", label: "Expected inbound (30d)", value: 142000, format: "currency", group: "finance", order: 4, ...by("Ledger", 3) },
    { key: "product_mrr", label: "Product MRR", value: 12400, format: "currency", group: "finance", order: 5, delta: 1800, deltaLabel: "vs last month", ...by("Ledger", 26) },
    { key: "partnerships_in_flight", label: "Partnerships in flight", value: 7, format: "count", group: "pipeline", order: 6, note: "Closed → Ready to post", ...by("Dealflow", 5) },
    { key: "pipeline_value", label: "Pipeline value", value: 208000, format: "currency", group: "pipeline", order: 7, note: "Not yet posted", ...by("Dealflow", 5) },
    { key: "posted_this_quarter", label: "Posted this quarter", value: 36000, format: "currency", group: "pipeline", order: 8, delta: 21000, deltaLabel: "this month", ...by("Dealflow", 5) },
    { key: "avg_deal", label: "Avg deal size", value: 26800, format: "currency", group: "pipeline", order: 9, ...by("Dealflow", 5) },
  ];

  const convo = (
    hoursAgo: number,
    c: Omit<SeedConversation, "updatedAt" | "preview" | "messages"> & {
      messages: Array<{ from: string; text: string; hoursAgo: number }>;
    },
  ): SeedConversation => {
    const messages = c.messages.map((m) => ({ from: m.from, text: m.text, at: now - m.hoursAgo * HOUR }));
    const last = messages[messages.length - 1];
    return { ...c, messages, preview: last.text.slice(0, 140), updatedAt: now - hoursAgo * HOUR };
  };

  const conversations: SeedConversation[] = [
    convo(1, {
      source: "slack",
      channel: "#partnerships",
      title: "Northwind Labs concept doc — cold open or after hook?",
      participants: ["Theo Marchetti", "Dealflow", "Riley"],
      priority: "high",
      status: "open",
      tags: ["Northwind Labs"],
      projectKey: "q3-pipeline",
      pinned: true,
      messages: [
        { from: "Dealflow", text: "Theo sent the concept doc. They want the integration inside the first 90 seconds.", hoursAgo: 6 },
        { from: "Theo Marchetti", text: "Ideally the product shows up before the hook lands. Open to your call on placement.", hoursAgo: 4 },
        { from: "Riley", text: "Leaning after the hook — 0:45. Dealflow, draft the reply and I’ll approve.", hoursAgo: 1 },
      ],
    }),
    convo(3, {
      source: "email",
      channel: "dana.whitlock@harborandco.example",
      title: "Re: Harbor & Co — script timing after Thursday’s call",
      participants: ["Dana Whitlock", "Riley"],
      priority: "normal",
      status: "waiting",
      tags: ["Harbor & Co"],
      projectKey: "q3-pipeline",
      messages: [
        { from: "Dana Whitlock", text: "Thanks for Thursday. Can we see script v1 by Friday so legal has the weekend?", hoursAgo: 20 },
        { from: "Riley", text: "Yes — Sam is drafting now. You’ll have it Friday morning.", hoursAgo: 3 },
      ],
    }),
    convo(5, {
      source: "email",
      channel: "ap@pixelforge.example",
      title: "Invoice AN-2041 — payment status",
      participants: ["Ledger", "Marcus Bell"],
      priority: "high",
      status: "waiting",
      tags: ["Pixelforge", "invoice"],
      messages: [
        { from: "Ledger", text: "Following up on invoice AN-2041 ($24,000), due Aug 24. Could you confirm the payment date?", hoursAgo: 30 },
        { from: "Marcus Bell", text: "Apologies — it’s in Friday’s payment run. You’ll see it by Monday.", hoursAgo: 5 },
      ],
    }),
    convo(8, {
      source: "slack",
      channel: "#content",
      title: "Script share: “I let 6 agents run my company for a week”",
      participants: ["Sam Oriel", "Priya Nunez", "Riley"],
      priority: "normal",
      status: "open",
      tags: ["long_form"],
      projectKey: "six-agents-ep3",
      messages: [
        { from: "Sam Oriel", text: "Script v3 is in the shared doc. Trimmed the middle act by 90 seconds.", hoursAgo: 12 },
        { from: "Priya Nunez", text: "Read it. The Ledger chase scene is the best beat — move it earlier?", hoursAgo: 9 },
        { from: "Riley", text: "Agree. Let’s open with the invoice chase, then the whiteboard.", hoursAgo: 8 },
      ],
    }),
    convo(10, {
      source: "slack",
      channel: "#product",
      title: "Feed plugin: Slack → Convex integration notes",
      participants: ["Cursor", "Riley"],
      priority: "normal",
      status: "open",
      tags: ["product", "feed"],
      projectKey: "feed-v03",
      messages: [
        { from: "Cursor", text: "Slack events now land in Convex via an HTTP action. Digest cron is next.", hoursAgo: 14 },
        { from: "Riley", text: "Make sure agents can post to the whiteboard from Slack too.", hoursAgo: 10 },
      ],
    }),
    convo(14, {
      source: "internal",
      channel: "Ledger",
      title: "Q3 cash plan — draft for review",
      participants: ["Ledger", "Riley"],
      priority: "high",
      status: "open",
      tags: ["finance"],
      messages: [
        { from: "Ledger", text: "Draft plan attached. Runway holds at 11 months if Northwind and Harbor pay on schedule. Two hiring scenarios inside.", hoursAgo: 14 },
      ],
    }),
    convo(18, {
      source: "email",
      channel: "intro via Theo Marchetti",
      title: "Bluefin Audio — v1 cut timeline",
      participants: ["Dealflow", "Ana Ferreira"],
      priority: "normal",
      status: "open",
      tags: ["Bluefin Audio"],
      messages: [
        { from: "Ana Ferreira", text: "Footage looked great on the monitor. When can we expect the first cut?", hoursAgo: 22 },
        { from: "Dealflow", text: "Jonah is cutting v1 now — you’ll have it Thursday.", hoursAgo: 18 },
      ],
    }),
    convo(26, {
      source: "internal",
      channel: "Grok Bot",
      title: "Whiteboard sync — Monday",
      participants: ["Grok Bot"],
      priority: "low",
      status: "resolved",
      tags: ["ops"],
      messages: [
        { from: "Grok Bot", text: "Moved 3 cards to Done, added the Kestrel film day to This Week, flagged Pixelforge invoice as overdue.", hoursAgo: 26 },
      ],
    }),
    convo(40, {
      source: "slack",
      channel: "#ops",
      title: "Bank: new payee added — Sable Finance refund?",
      participants: ["Ledger", "Riley"],
      priority: "normal",
      status: "resolved",
      tags: ["banking"],
      messages: [
        { from: "Ledger", text: "A new payee “Sable Finance” was added to the operating account. Expected?", hoursAgo: 44 },
        { from: "Riley", text: "Yes — refunding their overpayment. All good.", hoursAgo: 40 },
      ],
    }),
  ];

  const projects: SeedProject[] = [
    { key: "q3-pipeline", name: "Q3 brand partnerships", workstream: "partnerships", status: "on_track", owner: "Dealflow", progress: 55, summary: "7 partnerships in flight worth $208k. Northwind Labs and Harbor & Co are the big two.", nextMilestone: "Northwind concept approved", dueDate: dayString(now, -9), ...by("Dealflow", 2) },
    { key: "six-agents-ep3", name: "“6 agents run my company” — Ep. 3", workstream: "long_form", status: "on_track", owner: "Priya Nunez", progress: 45, summary: "Flagship long-form. Script v3 locked, filming Wednesday and Thursday.", nextMilestone: "Rough cut", dueDate: dayString(now, -8), ...by("Priya Nunez", 7) },
    { key: "swarm-shorts", name: "Agent swarm shorts series", workstream: "short_form", status: "at_risk", owner: "Sam Oriel", progress: 60, summary: "Daily shorts, one agent per episode. Two days behind after the studio move.", nextMilestone: "4 shorts recorded", dueDate: dayString(now, -2), ...by("Sam Oriel", 5) },
    { key: "daily-logs", name: "Daily agent logs on X and LinkedIn", workstream: "social", status: "on_track", owner: "Feed", progress: 80, summary: "Feed posts a daily log of what the agents did. Best-performing format this month.", nextMilestone: "Add TikTok cross-post", ...by("Feed", 9) },
    { key: "hq-dashboard", name: "Agent Native HQ", workstream: "product", status: "on_track", owner: "Cursor", progress: 70, summary: "This dashboard. Convex backend, editable by humans and agents.", nextMilestone: "Production on Vercel", dueDate: dayString(now, -1), ...by("Cursor", 1) },
    { key: "feed-v03", name: "Feed v0.3 — digest e-mail", workstream: "product", status: "at_risk", owner: "Cursor", progress: 35, summary: "Morning digest of Slack, e-mail and agent activity. Cron and unsubscribe still open.", nextMilestone: "Convex cron for digests", dueDate: dayString(now, -6), ...by("Cursor", 15) },
    { key: "finance-ops", name: "Finance ops → Ledger", workstream: "ops", status: "on_track", owner: "Ledger", progress: 90, summary: "Ledger owns invoicing, follow-ups and the weekly cash report.", nextMilestone: "Auto-reconcile bank feed", ...by("Ledger", 3) },
    { key: "oct-workshop", name: "October creator workshop", workstream: "ops", status: "blocked", owner: "Riley", progress: 10, summary: "In-person workshop for 40 creators. Blocked on venue.", nextMilestone: "Pick venue", dueDate: dayString(now, -30), ...by("Riley", 60) },
  ];

  const watch: SeedWatch[] = [
    { kind: "deal", title: "Northwind Labs — concept doc waiting on Riley", detail: "$52,000 · reply due today", severity: "critical", status: "live", actor: "Dealflow", at: now - 1 * HOUR },
    { kind: "payment", title: "Invoice AN-2041 is 9 days late", detail: "Pixelforge · $24,000 · promised Friday", severity: "attention", status: "live", actor: "Ledger", at: now - 5 * HOUR },
    { kind: "deal", title: "Kestrel VPN films Wednesday", detail: "Script approved · studio booked 10am–2pm", severity: "attention", status: "live", actor: "Dealflow", at: now - 7 * HOUR },
    { kind: "banking", title: "Payroll runs Friday", detail: "Operating account $428,400 · payroll $31,200", severity: "info", status: "live", actor: "Ledger", at: now - 3 * HOUR },
    { kind: "content", title: "Loomcraft short scheduled", detail: "Thursday 9am PT · Feed", severity: "info", status: "live", actor: "Feed", at: now - 12 * HOUR },
    { kind: "agent", title: "Grok Bot synced the whiteboard", detail: "3 cards moved · 1 added", severity: "info", status: "live", actor: "Grok Bot", at: now - 0.2 * HOUR },
  ];

  // 30 days of sign-ups with a spike on the day the last long-form went live.
  const signups: SeedSignup[] = [];
  for (let d = 29; d >= 0; d--) {
    const trend = 46 + (29 - d) * 1.6;
    const spike = d === 5 ? 210 : d === 4 ? 95 : d === 12 ? 70 : 0;
    const count = Math.round(trend + noise(d, 1) * 28 + spike);
    signups.push({ day: dayString(now, d), count, updatedBy: "Feed", updatedAt: now - d * DAY });
  }

  const socialViews: SeedSocialView[] = [];
  const base: Record<SeedSocialView["platform"], number> = { youtube: 92000, x: 54000, tiktok: 138000, instagram: 33000, linkedin: 9800 };
  const salt: Record<SeedSocialView["platform"], number> = { youtube: 2, x: 3, tiktok: 4, instagram: 5, linkedin: 6 };
  for (let d = 29; d >= 0; d--) {
    for (const p of Object.keys(base) as Array<SeedSocialView["platform"]>) {
      const growth = 1 + (29 - d) * 0.012;
      const spike = d === 5 ? 2.4 : d === 4 ? 1.6 : d === 12 ? 1.35 : 1;
      const views = Math.round(base[p] * growth * spike * (0.72 + noise(d, salt[p]) * 0.56));
      socialViews.push({ day: dayString(now, d), platform: p, views, updatedBy: "Feed", updatedAt: now - d * DAY });
    }
  }

  const weekOf = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(now));
  const whiteboards: SeedWhiteboard[] = [
    {
      key: "main",
      title: "Whiteboard",
      content: `# Week of ${weekOf}

## Top 3
1. Approve the Northwind Labs concept doc (Dealflow has the reply drafted).
2. Film Kestrel VPN on Wednesday. Script is locked.
3. Ship Feed v0.3 digest before Friday.

## Decisions needed
- Northwind placement: cold open vs. 0:45 after the hook → leaning 0:45.
- Second short-form editor: post the role now or after Q3 closes?

## Waiting on
- Harbor & Co script v1 (Sam, Friday)
- Pixelforge invoice AN-2041 ($24,000, promised Friday)
- Kai — thumbnails for Ep. 3

## Agent notes
- **Grok Bot** (Mon 8:05am): moved 3 cards to Done, added Kestrel film day, flagged AN-2041 overdue.
- **Ledger** (Mon 7:40am): runway holds at 11 months if Northwind and Harbor pay on time.
- **Feed** (Sun): sign-ups spiked to 210 the day Ep. 2 went live. Daily logs format keeps winning on X.

## Parking lot
- October workshop venue
- Mobile layout for HQ
`,
      updatedBy: "Grok Bot",
      updatedAt: now - 0.2 * HOUR,
    },
  ];

  const activity: SeedActivity[] = [
    { actor: "Grok Bot", action: "whiteboard.append", summary: "added Monday sync notes to the whiteboard", entity: "whiteboards", at: now - 0.2 * HOUR },
    { actor: "Grok Bot", action: "card.move", summary: "moved “Posted “Grok Bot runs my whiteboard” short” → Done", entity: "cards", at: now - 0.3 * HOUR },
    { actor: "Dealflow", action: "card.update", summary: "edited “Long-form integration + 1 short” (Northwind Labs)", entity: "cards", at: now - 1 * HOUR },
    { actor: "Feed", action: "social.record", summary: "tiktok views for yesterday: 171,300", entity: "socialViews", at: now - 2 * HOUR },
    { actor: "Feed", action: "signups.record", summary: "logged 68 sign-ups for yesterday", entity: "signups", at: now - 2.1 * HOUR },
    { actor: "Ledger", action: "metric.update", summary: "set Cash on hand to 428400", entity: "metrics", at: now - 3 * HOUR },
    { actor: "Ledger", action: "watch.create", summary: "flagged “Invoice AN-2041 is 9 days late”", entity: "watch", at: now - 5 * HOUR },
    { actor: "Cursor", action: "project.update", summary: "moved “Agent Native HQ” to 70%", entity: "projects", at: now - 6 * HOUR },
    { actor: "Riley", action: "conversation.reply", summary: "replied in “Script share: “I let 6 agents run my company for a week””", entity: "conversations", at: now - 8 * HOUR },
    { actor: "Dealflow", action: "card.move", summary: "moved “Newsletter sponsorship + short” → Ready to Post", entity: "cards", at: now - 12 * HOUR },
  ];

  return { columns, cards, metrics, conversations, projects, watch, signups, socialViews, whiteboards, activity };
}
