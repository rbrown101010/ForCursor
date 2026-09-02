import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { watchKind, watchSeverity, watchStatus } from "./schema";
import { actorArg, logActivity, resolveActor } from "./lib/helpers";
import { watchDoc } from "./lib/docs";

/** "Live situations" — things Riley is watching right now (deals, payments, banking, agents). */
export const list = query({
  args: { status: v.optional(watchStatus) },
  returns: v.array(watchDoc),
  handler: async (ctx, args) => {
    const rows = args.status
      ? await ctx.db
          .query("watch")
          .withIndex("by_status", (q) => q.eq("status", args.status!))
          .collect()
      : await ctx.db.query("watch").collect();
    const rank = { critical: 0, attention: 1, info: 2 } as const;
    return rows.sort((a, b) => rank[a.severity] - rank[b.severity] || b.at - a.at);
  },
});

export const create = mutation({
  args: {
    kind: watchKind,
    title: v.string(),
    detail: v.string(),
    severity: v.optional(watchSeverity),
    ...actorArg,
  },
  returns: v.id("watch"),
  handler: async (ctx, args) => {
    const actor = resolveActor(args.actor);
    const id = await ctx.db.insert("watch", {
      kind: args.kind,
      title: args.title,
      detail: args.detail,
      severity: args.severity ?? "info",
      status: "live",
      actor,
      at: Date.now(),
    });
    await logActivity(ctx, {
      actor,
      action: "watch.create",
      summary: `flagged "${args.title}"`,
      entity: "watch",
      entityId: id,
    });
    return id;
  },
});

export const update = mutation({
  args: {
    watchId: v.id("watch"),
    title: v.optional(v.string()),
    detail: v.optional(v.string()),
    severity: v.optional(watchSeverity),
    status: v.optional(watchStatus),
    ...actorArg,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const item = await ctx.db.get(args.watchId);
    if (!item) throw new Error("Watch item not found");
    const actor = resolveActor(args.actor);
    await ctx.db.patch(args.watchId, {
      ...(args.title !== undefined ? { title: args.title } : {}),
      ...(args.detail !== undefined ? { detail: args.detail } : {}),
      ...(args.severity !== undefined ? { severity: args.severity } : {}),
      ...(args.status !== undefined ? { status: args.status } : {}),
      actor,
      at: Date.now(),
    });
    await logActivity(ctx, {
      actor,
      action: args.status === "resolved" ? "watch.resolve" : "watch.update",
      summary:
        args.status === "resolved" ? `resolved "${item.title}"` : `updated "${args.title ?? item.title}"`,
      entity: "watch",
      entityId: args.watchId,
    });
    return null;
  },
});
