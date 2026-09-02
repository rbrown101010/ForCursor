import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { projectStatus, workstream } from "./schema";
import { actorArg, compact, logActivity, resolveActor } from "./lib/helpers";
import { projectDoc } from "./lib/docs";

export const list = query({
  args: { workstream: v.optional(workstream) },
  returns: v.array(projectDoc),
  handler: async (ctx, args) => {
    const rows = args.workstream
      ? await ctx.db
          .query("projects")
          .withIndex("by_workstream", (q) => q.eq("workstream", args.workstream!))
          .collect()
      : await ctx.db.query("projects").collect();
    return rows.sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

export const get = query({
  args: { key: v.string() },
  returns: v.union(projectDoc, v.null()),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("projects")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();
  },
});

export const create = mutation({
  args: {
    key: v.string(),
    name: v.string(),
    workstream: workstream,
    owner: v.string(),
    summary: v.string(),
    nextMilestone: v.string(),
    status: v.optional(projectStatus),
    progress: v.optional(v.number()),
    dueDate: v.optional(v.string()),
    ...actorArg,
  },
  returns: v.id("projects"),
  handler: async (ctx, args) => {
    const actor = resolveActor(args.actor);
    const existing = await ctx.db
      .query("projects")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();
    if (existing) throw new Error(`Project "${args.key}" already exists — use projects:update`);
    const id = await ctx.db.insert("projects", {
      key: args.key,
      name: args.name,
      workstream: args.workstream,
      status: args.status ?? "on_track",
      owner: args.owner,
      progress: Math.max(0, Math.min(100, args.progress ?? 0)),
      summary: args.summary,
      nextMilestone: args.nextMilestone,
      dueDate: args.dueDate,
      updatedBy: actor,
      updatedAt: Date.now(),
    });
    await logActivity(ctx, {
      actor,
      action: "project.create",
      summary: `started project "${args.name}"`,
      entity: "projects",
      entityId: id,
    });
    return id;
  },
});

export const update = mutation({
  args: {
    key: v.string(),
    name: v.optional(v.string()),
    workstream: v.optional(workstream),
    status: v.optional(projectStatus),
    owner: v.optional(v.string()),
    progress: v.optional(v.number()),
    summary: v.optional(v.string()),
    nextMilestone: v.optional(v.string()),
    dueDate: v.optional(v.string()),
    ...actorArg,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { key, actor: rawActor, ...rest } = args;
    const actor = resolveActor(rawActor);
    const project = await ctx.db
      .query("projects")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    if (!project) throw new Error(`Project "${key}" not found`);
    const patch = compact(rest);
    if (patch.progress !== undefined) patch.progress = Math.max(0, Math.min(100, patch.progress));
    await ctx.db.patch(project._id, { ...patch, updatedBy: actor, updatedAt: Date.now() });
    const what =
      rest.status !== undefined
        ? `set "${project.name}" to ${rest.status.replace("_", " ")}`
        : rest.progress !== undefined
          ? `moved "${project.name}" to ${patch.progress}%`
          : `updated "${project.name}"`;
    await logActivity(ctx, {
      actor,
      action: "project.update",
      summary: what,
      entity: "projects",
      entityId: project._id,
    });
    return null;
  },
});

export const remove = mutation({
  args: { key: v.string(), ...actorArg },
  returns: v.null(),
  handler: async (ctx, args) => {
    const project = await ctx.db
      .query("projects")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();
    if (!project) return null;
    await ctx.db.delete(project._id);
    await logActivity(ctx, {
      actor: resolveActor(args.actor),
      action: "project.delete",
      summary: `archived project "${project.name}"`,
      entity: "projects",
      entityId: project._id,
    });
    return null;
  },
});
