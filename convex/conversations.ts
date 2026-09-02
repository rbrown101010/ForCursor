import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { conversationSource, conversationStatus, priority } from "./schema";
import { actorArg, compact, logActivity, resolveActor } from "./lib/helpers";
import { conversationDoc } from "./lib/docs";

export const list = query({
  args: { status: v.optional(conversationStatus) },
  returns: v.array(conversationDoc),
  handler: async (ctx, args) => {
    const rows = args.status
      ? await ctx.db
          .query("conversations")
          .withIndex("by_status", (q) => q.eq("status", args.status!))
          .collect()
      : await ctx.db.query("conversations").collect();
    return rows.sort((a, b) => {
      if ((b.pinned ? 1 : 0) !== (a.pinned ? 1 : 0)) return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
      return b.updatedAt - a.updatedAt;
    });
  },
});

export const get = query({
  args: { conversationId: v.id("conversations") },
  returns: v.union(conversationDoc, v.null()),
  handler: async (ctx, args) => await ctx.db.get(args.conversationId),
});

export const create = mutation({
  args: {
    source: conversationSource,
    title: v.string(),
    channel: v.optional(v.string()),
    participants: v.array(v.string()),
    /** First message body. `from` defaults to the first participant. */
    text: v.string(),
    from: v.optional(v.string()),
    priority: v.optional(priority),
    status: v.optional(conversationStatus),
    tags: v.optional(v.array(v.string())),
    projectKey: v.optional(v.string()),
    pinned: v.optional(v.boolean()),
    ...actorArg,
  },
  returns: v.id("conversations"),
  handler: async (ctx, args) => {
    const actor = resolveActor(args.actor);
    const now = Date.now();
    const from = args.from ?? args.participants[0] ?? actor;
    const id = await ctx.db.insert("conversations", {
      source: args.source,
      title: args.title,
      channel: args.channel,
      participants: args.participants,
      preview: args.text.slice(0, 140),
      messages: [{ from, text: args.text, at: now }],
      priority: args.priority ?? "normal",
      status: args.status ?? "open",
      tags: args.tags,
      projectKey: args.projectKey,
      pinned: args.pinned,
      updatedAt: now,
    });
    await logActivity(ctx, {
      actor,
      action: "conversation.create",
      summary: `logged ${args.source} thread "${args.title}"`,
      entity: "conversations",
      entityId: id,
    });
    return id;
  },
});

export const addMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    from: v.string(),
    text: v.string(),
    ...actorArg,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const convo = await ctx.db.get(args.conversationId);
    if (!convo) throw new Error("Conversation not found");
    const now = Date.now();
    await ctx.db.patch(args.conversationId, {
      messages: [...convo.messages, { from: args.from, text: args.text, at: now }],
      preview: args.text.slice(0, 140),
      updatedAt: now,
      status: convo.status === "resolved" ? "open" : convo.status,
    });
    await logActivity(ctx, {
      actor: resolveActor(args.actor),
      action: "conversation.reply",
      summary: `replied in "${convo.title}"`,
      entity: "conversations",
      entityId: args.conversationId,
    });
    return null;
  },
});

export const update = mutation({
  args: {
    conversationId: v.id("conversations"),
    title: v.optional(v.string()),
    status: v.optional(conversationStatus),
    priority: v.optional(priority),
    pinned: v.optional(v.boolean()),
    tags: v.optional(v.array(v.string())),
    projectKey: v.optional(v.string()),
    ...actorArg,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { conversationId, actor: rawActor, ...rest } = args;
    const convo = await ctx.db.get(conversationId);
    if (!convo) throw new Error("Conversation not found");
    await ctx.db.patch(conversationId, compact(rest));
    await logActivity(ctx, {
      actor: resolveActor(rawActor),
      action: "conversation.update",
      summary: rest.status ? `marked "${convo.title}" ${rest.status}` : `updated "${convo.title}"`,
      entity: "conversations",
      entityId: conversationId,
    });
    return null;
  },
});

export const remove = mutation({
  args: { conversationId: v.id("conversations"), ...actorArg },
  returns: v.null(),
  handler: async (ctx, args) => {
    const convo = await ctx.db.get(args.conversationId);
    if (!convo) return null;
    await ctx.db.delete(args.conversationId);
    await logActivity(ctx, {
      actor: resolveActor(args.actor),
      action: "conversation.delete",
      summary: `archived "${convo.title}"`,
      entity: "conversations",
      entityId: args.conversationId,
    });
    return null;
  },
});
