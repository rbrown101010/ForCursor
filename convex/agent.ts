import { v } from "convex/values";
import { query } from "./_generated/server";
import {
  activityDoc,
  cardDoc,
  columnDoc,
  conversationDoc,
  metricDoc,
  projectDoc,
  signupDoc,
  socialViewDoc,
  watchDoc,
  whiteboardDoc,
} from "./lib/docs";

/**
 * One call that returns the entire HQ state. Built for agents (Grok Bot, Cursor, …)
 * so they can read everything before deciding what to change.
 *
 *   npx convex run agent:snapshot '{}'
 */
export const snapshot = query({
  args: {},
  returns: v.object({
    boards: v.object({
      week: v.object({ columns: v.array(columnDoc), cards: v.array(cardDoc) }),
      partnerships: v.object({ columns: v.array(columnDoc), cards: v.array(cardDoc) }),
    }),
    metrics: v.array(metricDoc),
    signups: v.array(signupDoc),
    socialViews: v.array(socialViewDoc),
    whiteboard: v.union(whiteboardDoc, v.null()),
    conversations: v.array(conversationDoc),
    projects: v.array(projectDoc),
    watch: v.array(watchDoc),
    recentActivity: v.array(activityDoc),
  }),
  handler: async (ctx) => {
    const columns = await ctx.db.query("columns").collect();
    const cards = (await ctx.db.query("cards").collect()).sort((a, b) => a.order - b.order);
    const byBoard = (board: "week" | "partnerships") => ({
      columns: columns.filter((c) => c.board === board).sort((a, b) => a.order - b.order),
      cards: cards.filter((c) => c.board === board),
    });
    return {
      boards: { week: byBoard("week"), partnerships: byBoard("partnerships") },
      metrics: (await ctx.db.query("metrics").collect()).sort((a, b) => a.order - b.order),
      signups: (await ctx.db.query("signups").withIndex("by_day").order("desc").take(30)).reverse(),
      socialViews: (await ctx.db.query("socialViews").withIndex("by_day").order("desc").take(70)).reverse(),
      whiteboard: await ctx.db
        .query("whiteboards")
        .withIndex("by_key", (q) => q.eq("key", "main"))
        .unique(),
      conversations: (await ctx.db.query("conversations").collect()).sort(
        (a, b) => b.updatedAt - a.updatedAt,
      ),
      projects: (await ctx.db.query("projects").collect()).sort((a, b) => b.updatedAt - a.updatedAt),
      watch: await ctx.db
        .query("watch")
        .withIndex("by_status", (q) => q.eq("status", "live"))
        .collect(),
      recentActivity: await ctx.db.query("activity").withIndex("by_at").order("desc").take(25),
    };
  },
});
