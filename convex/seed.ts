import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { seedData } from "./seedData";

const TABLES = [
  "columns",
  "cards",
  "metrics",
  "conversations",
  "projects",
  "watch",
  "signups",
  "socialViews",
  "whiteboards",
  "activity",
  "meta",
] as const;

export const status = query({
  args: {},
  returns: v.object({ seeded: v.boolean(), seededAt: v.union(v.string(), v.null()) }),
  handler: async (ctx) => {
    const flag = await ctx.db
      .query("meta")
      .withIndex("by_key", (q) => q.eq("key", "seededAt"))
      .unique();
    return { seeded: flag !== null, seededAt: flag?.value ?? null };
  },
});

async function wipe(ctx: MutationCtx): Promise<void> {
  for (const table of TABLES) {
    const rows = await ctx.db.query(table).collect();
    for (const row of rows) await ctx.db.delete(row._id);
  }
}

async function insertSeed(ctx: MutationCtx): Promise<void> {
  const now = Date.now();
  const data = seedData(now);

  for (const column of data.columns) await ctx.db.insert("columns", column);
  for (const card of data.cards) await ctx.db.insert("cards", card);
  for (const metric of data.metrics) await ctx.db.insert("metrics", metric);
  for (const convo of data.conversations) await ctx.db.insert("conversations", convo);
  for (const project of data.projects) await ctx.db.insert("projects", project);
  for (const item of data.watch) await ctx.db.insert("watch", item);
  for (const row of data.signups) await ctx.db.insert("signups", row);
  for (const row of data.socialViews) await ctx.db.insert("socialViews", row);
  for (const board of data.whiteboards) await ctx.db.insert("whiteboards", board);
  for (const entry of data.activity) await ctx.db.insert("activity", entry);

  await ctx.db.insert("meta", { key: "seededAt", value: new Date(now).toISOString() });
}

/** Idempotent: fills the deployment with demo data the first time the app loads. */
export const run = mutation({
  args: {},
  returns: v.union(v.literal("seeded"), v.literal("already-seeded")),
  handler: async (ctx) => {
    const flag = await ctx.db
      .query("meta")
      .withIndex("by_key", (q) => q.eq("key", "seededAt"))
      .unique();
    if (flag) return "already-seeded" as const;
    await insertSeed(ctx);
    return "seeded" as const;
  },
});

/** Wipe everything and reseed. Handy before recording a take. */
export const reset = mutation({
  args: {},
  returns: v.literal("reset"),
  handler: async (ctx) => {
    await wipe(ctx);
    await insertSeed(ctx);
    return "reset" as const;
  },
});

export type SeedColumn = Omit<Doc<"columns">, "_id" | "_creationTime">;
export type SeedCard = Omit<Doc<"cards">, "_id" | "_creationTime">;
export type SeedMetric = Omit<Doc<"metrics">, "_id" | "_creationTime">;
export type SeedConversation = Omit<Doc<"conversations">, "_id" | "_creationTime">;
export type SeedProject = Omit<Doc<"projects">, "_id" | "_creationTime">;
export type SeedWatch = Omit<Doc<"watch">, "_id" | "_creationTime">;
export type SeedSignup = Omit<Doc<"signups">, "_id" | "_creationTime">;
export type SeedSocialView = Omit<Doc<"socialViews">, "_id" | "_creationTime">;
export type SeedWhiteboard = Omit<Doc<"whiteboards">, "_id" | "_creationTime">;
export type SeedActivity = Omit<Doc<"activity">, "_id" | "_creationTime">;
