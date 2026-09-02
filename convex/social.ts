import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { platform } from "./schema";
import { actorArg, logActivity, resolveActor } from "./lib/helpers";
import { socialViewDoc } from "./lib/docs";

export const PLATFORMS = ["youtube", "x", "tiktok", "instagram", "linkedin"] as const;

/** Daily views per platform for the last N days (default 30), oldest → newest. */
export const list = query({
  args: { days: v.optional(v.number()), platform: v.optional(platform) },
  returns: v.array(socialViewDoc),
  handler: async (ctx, args) => {
    const days = args.days ?? 30;
    const rows = args.platform
      ? await ctx.db
          .query("socialViews")
          .withIndex("by_platform_day", (q) => q.eq("platform", args.platform!))
          .order("desc")
          .take(days)
      : await ctx.db
          .query("socialViews")
          .withIndex("by_day")
          .order("desc")
          .take(days * PLATFORMS.length);
    return rows.sort((a, b) => a.day.localeCompare(b.day));
  },
});

export const summary = query({
  args: {},
  returns: v.object({
    last7: v.number(),
    prior7: v.number(),
    last30: v.number(),
    byPlatform: v.array(v.object({ platform: platform, last7: v.number(), last30: v.number() })),
    daily: v.array(v.object({ day: v.string(), views: v.number() })),
  }),
  handler: async (ctx) => {
    const rows = await ctx.db.query("socialViews").withIndex("by_day").collect();
    const days = [...new Set(rows.map((r) => r.day))].sort();
    const last30Days = days.slice(-30);
    const last7Days = new Set(days.slice(-7));
    const prior7Days = new Set(days.slice(-14, -7));
    const last30Set = new Set(last30Days);

    let last7 = 0;
    let prior7 = 0;
    let last30 = 0;
    const perPlatform = new Map<string, { last7: number; last30: number }>();
    const perDay = new Map<string, number>();
    for (const r of rows) {
      if (last7Days.has(r.day)) last7 += r.views;
      if (prior7Days.has(r.day)) prior7 += r.views;
      if (last30Set.has(r.day)) {
        last30 += r.views;
        perDay.set(r.day, (perDay.get(r.day) ?? 0) + r.views);
        const p = perPlatform.get(r.platform) ?? { last7: 0, last30: 0 };
        p.last30 += r.views;
        if (last7Days.has(r.day)) p.last7 += r.views;
        perPlatform.set(r.platform, p);
      }
    }
    return {
      last7,
      prior7,
      last30,
      byPlatform: PLATFORMS.filter((p) => perPlatform.has(p)).map((p) => ({ platform: p, ...perPlatform.get(p)! })),
      daily: last30Days.map((day) => ({ day, views: perDay.get(day) ?? 0 })),
    };
  },
});

/** Record views for a platform on a day. Default mode "set" overwrites; "add" increments. */
export const record = mutation({
  args: {
    platform: platform,
    views: v.number(),
    day: v.optional(v.string()),
    mode: v.optional(v.union(v.literal("add"), v.literal("set"))),
    ...actorArg,
  },
  returns: v.id("socialViews"),
  handler: async (ctx, args) => {
    const actor = resolveActor(args.actor);
    const now = Date.now();
    const day = args.day ?? new Date(now).toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error(`day must be YYYY-MM-DD, got "${day}"`);
    const existing = await ctx.db
      .query("socialViews")
      .withIndex("by_platform_day", (q) => q.eq("platform", args.platform).eq("day", day))
      .unique();
    const mode = args.mode ?? "set";
    let id;
    let views;
    if (existing) {
      views = mode === "add" ? existing.views + args.views : args.views;
      await ctx.db.patch(existing._id, { views, updatedBy: actor, updatedAt: now });
      id = existing._id;
    } else {
      views = args.views;
      id = await ctx.db.insert("socialViews", { day, platform: args.platform, views, updatedBy: actor, updatedAt: now });
    }
    await logActivity(ctx, {
      actor,
      action: "social.record",
      summary: `${args.platform} views for ${day}: ${views.toLocaleString("en-US")}`,
      entity: "socialViews",
      entityId: id,
    });
    return id;
  },
});
