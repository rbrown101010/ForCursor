import { v } from "convex/values";
import { query } from "./_generated/server";
import { activityDoc } from "./lib/docs";

/** Most recent edits, newest first. Written automatically by every mutation. */
export const recent = query({
  args: { limit: v.optional(v.number()) },
  returns: v.array(activityDoc),
  handler: async (ctx, args) => {
    const limit = Math.max(1, Math.min(200, args.limit ?? 40));
    return await ctx.db.query("activity").withIndex("by_at").order("desc").take(limit);
  },
});
