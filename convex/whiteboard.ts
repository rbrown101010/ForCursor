import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { actorArg, logActivity, resolveActor } from "./lib/helpers";
import { whiteboardDoc } from "./lib/docs";

const DEFAULT_KEY = "main";

/**
 * The whiteboard is a single Markdown document that Riley hands to an agent.
 * Agents read it with `whiteboard:get`, then either replace it (`whiteboard:set`)
 * or add to the bottom (`whiteboard:append`).
 */
export const get = query({
  args: { key: v.optional(v.string()) },
  returns: v.union(whiteboardDoc, v.null()),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("whiteboards")
      .withIndex("by_key", (q) => q.eq("key", args.key ?? DEFAULT_KEY))
      .unique();
  },
});

export const list = query({
  args: {},
  returns: v.array(whiteboardDoc),
  handler: async (ctx) => await ctx.db.query("whiteboards").collect(),
});

export const set = mutation({
  args: {
    content: v.string(),
    key: v.optional(v.string()),
    title: v.optional(v.string()),
    ...actorArg,
  },
  returns: v.id("whiteboards"),
  handler: async (ctx, args) => {
    const actor = resolveActor(args.actor);
    const key = args.key ?? DEFAULT_KEY;
    const now = Date.now();
    const existing = await ctx.db
      .query("whiteboards")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    let id;
    if (existing) {
      await ctx.db.patch(existing._id, {
        content: args.content,
        title: args.title ?? existing.title,
        updatedBy: actor,
        updatedAt: now,
      });
      id = existing._id;
    } else {
      id = await ctx.db.insert("whiteboards", {
        key,
        title: args.title ?? "Whiteboard",
        content: args.content,
        updatedBy: actor,
        updatedAt: now,
      });
    }
    await logActivity(ctx, {
      actor,
      action: "whiteboard.set",
      summary: `rewrote the whiteboard`,
      entity: "whiteboards",
      entityId: id,
    });
    return id;
  },
});

export const append = mutation({
  args: { content: v.string(), key: v.optional(v.string()), ...actorArg },
  returns: v.id("whiteboards"),
  handler: async (ctx, args) => {
    const actor = resolveActor(args.actor);
    const key = args.key ?? DEFAULT_KEY;
    const now = Date.now();
    const existing = await ctx.db
      .query("whiteboards")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    if (!existing) {
      const id = await ctx.db.insert("whiteboards", {
        key,
        title: "Whiteboard",
        content: args.content,
        updatedBy: actor,
        updatedAt: now,
      });
      await logActivity(ctx, { actor, action: "whiteboard.set", summary: "started the whiteboard", entity: "whiteboards", entityId: id });
      return id;
    }
    const separator = existing.content.endsWith("\n") ? "\n" : "\n\n";
    await ctx.db.patch(existing._id, {
      content: existing.content + separator + args.content,
      updatedBy: actor,
      updatedAt: now,
    });
    await logActivity(ctx, {
      actor,
      action: "whiteboard.append",
      summary: `added to the whiteboard`,
      entity: "whiteboards",
      entityId: existing._id,
    });
    return existing._id;
  },
});
