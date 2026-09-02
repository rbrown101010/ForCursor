import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { metricFormat, metricGroup } from "./schema";
import { actorArg, compact, logActivity, resolveActor } from "./lib/helpers";
import { metricDoc } from "./lib/docs";

export const list = query({
  args: {},
  returns: v.array(metricDoc),
  handler: async (ctx) => {
    const metrics = await ctx.db.query("metrics").collect();
    return metrics.sort((a, b) => a.order - b.order);
  },
});

export const get = query({
  args: { key: v.string() },
  returns: v.union(metricDoc, v.null()),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("metrics")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();
  },
});

/** Create or update a metric by key. Only the fields you pass are changed. */
export const upsert = mutation({
  args: {
    key: v.string(),
    label: v.optional(v.string()),
    value: v.optional(v.number()),
    format: v.optional(metricFormat),
    group: v.optional(metricGroup),
    delta: v.optional(v.number()),
    deltaLabel: v.optional(v.string()),
    note: v.optional(v.string()),
    ...actorArg,
  },
  returns: v.id("metrics"),
  handler: async (ctx, args) => {
    const { key, actor: rawActor, ...rest } = args;
    const actor = resolveActor(rawActor);
    const now = Date.now();
    const existing = await ctx.db
      .query("metrics")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, { ...compact(rest), updatedBy: actor, updatedAt: now });
      await logActivity(ctx, {
        actor,
        action: "metric.update",
        summary:
          rest.value !== undefined
            ? `set ${rest.label ?? existing.label} to ${rest.value}`
            : `updated metric ${rest.label ?? existing.label}`,
        entity: "metrics",
        entityId: existing._id,
      });
      return existing._id;
    }

    if (rest.label === undefined || rest.value === undefined) {
      throw new Error(`Metric "${key}" does not exist yet — pass label, value, format and group to create it`);
    }
    const all = await ctx.db.query("metrics").collect();
    const id = await ctx.db.insert("metrics", {
      key,
      label: rest.label,
      value: rest.value,
      format: rest.format ?? "count",
      group: rest.group ?? "finance",
      order: all.length === 0 ? 0 : Math.max(...all.map((m) => m.order)) + 1,
      delta: rest.delta,
      deltaLabel: rest.deltaLabel,
      note: rest.note,
      updatedBy: actor,
      updatedAt: now,
    });
    await logActivity(ctx, {
      actor,
      action: "metric.create",
      summary: `added metric ${rest.label}`,
      entity: "metrics",
      entityId: id,
    });
    return id;
  },
});

export const remove = mutation({
  args: { key: v.string(), ...actorArg },
  returns: v.null(),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("metrics")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();
    if (!existing) return null;
    await ctx.db.delete(existing._id);
    await logActivity(ctx, {
      actor: resolveActor(args.actor),
      action: "metric.delete",
      summary: `removed metric ${existing.label}`,
      entity: "metrics",
      entityId: existing._id,
    });
    return null;
  },
});
