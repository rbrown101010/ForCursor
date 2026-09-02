import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { actorArg, logActivity, resolveActor } from "./lib/helpers";
import { signupDoc } from "./lib/docs";

/** Daily Agent Native sign-ups, oldest → newest. */
export const list = query({
  args: { days: v.optional(v.number()) },
  returns: v.array(signupDoc),
  handler: async (ctx, args) => {
    const rows = await ctx.db.query("signups").withIndex("by_day").order("desc").take(args.days ?? 30);
    return rows.reverse();
  },
});

export const summary = query({
  args: {},
  returns: v.object({
    total: v.number(),
    last7: v.number(),
    prior7: v.number(),
    last30: v.number(),
    latestDay: v.union(v.string(), v.null()),
    latestCount: v.number(),
  }),
  handler: async (ctx) => {
    const rows = (await ctx.db.query("signups").withIndex("by_day").collect()).sort((a, b) =>
      a.day.localeCompare(b.day),
    );
    const total = rows.reduce((sum, r) => sum + r.count, 0);
    const recent = rows.slice(-30);
    const last7 = rows.slice(-7).reduce((s, r) => s + r.count, 0);
    const prior7 = rows.slice(-14, -7).reduce((s, r) => s + r.count, 0);
    const last30 = recent.reduce((s, r) => s + r.count, 0);
    const latest = rows[rows.length - 1];
    return {
      total,
      last7,
      prior7,
      last30,
      latestDay: latest?.day ?? null,
      latestCount: latest?.count ?? 0,
    };
  },
});

/**
 * Record sign-ups for a day. `mode: "add"` (default) increments the day's count,
 * `mode: "set"` overwrites it. Day defaults to today (UTC) when omitted.
 */
export const record = mutation({
  args: {
    count: v.number(),
    day: v.optional(v.string()),
    mode: v.optional(v.union(v.literal("add"), v.literal("set"))),
    note: v.optional(v.string()),
    ...actorArg,
  },
  returns: v.id("signups"),
  handler: async (ctx, args) => {
    const actor = resolveActor(args.actor);
    const now = Date.now();
    const day = args.day ?? new Date(now).toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error(`day must be YYYY-MM-DD, got "${day}"`);
    const existing = await ctx.db
      .query("signups")
      .withIndex("by_day", (q) => q.eq("day", day))
      .unique();
    const mode = args.mode ?? "add";
    let id;
    let count;
    if (existing) {
      count = mode === "set" ? args.count : existing.count + args.count;
      await ctx.db.patch(existing._id, {
        count,
        note: args.note ?? existing.note,
        updatedBy: actor,
        updatedAt: now,
      });
      id = existing._id;
    } else {
      count = args.count;
      id = await ctx.db.insert("signups", { day, count, note: args.note, updatedBy: actor, updatedAt: now });
    }
    await logActivity(ctx, {
      actor,
      action: "signups.record",
      summary: mode === "set" ? `set sign-ups for ${day} to ${count}` : `logged ${args.count} sign-ups for ${day}`,
      entity: "signups",
      entityId: id,
    });
    return id;
  },
});
