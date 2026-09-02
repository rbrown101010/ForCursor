import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const boardKey = v.union(v.literal("week"), v.literal("partnerships"));
export const platform = v.union(
  v.literal("youtube"),
  v.literal("x"),
  v.literal("tiktok"),
  v.literal("instagram"),
  v.literal("linkedin"),
);
export const priority = v.union(v.literal("low"), v.literal("normal"), v.literal("high"));
export const metricFormat = v.union(
  v.literal("currency"),
  v.literal("months"),
  v.literal("count"),
  v.literal("percent"),
);
export const metricGroup = v.union(v.literal("finance"), v.literal("pipeline"), v.literal("content"));
export const conversationSource = v.union(v.literal("slack"), v.literal("email"), v.literal("internal"));
export const conversationStatus = v.union(v.literal("open"), v.literal("waiting"), v.literal("resolved"));
export const workstream = v.union(
  v.literal("short_form"),
  v.literal("long_form"),
  v.literal("social"),
  v.literal("product"),
  v.literal("partnerships"),
  v.literal("ops"),
);
export const projectStatus = v.union(
  v.literal("on_track"),
  v.literal("at_risk"),
  v.literal("blocked"),
  v.literal("shipped"),
);
export const watchKind = v.union(
  v.literal("deal"),
  v.literal("payment"),
  v.literal("banking"),
  v.literal("agent"),
  v.literal("content"),
);
export const watchSeverity = v.union(v.literal("info"), v.literal("attention"), v.literal("critical"));
export const watchStatus = v.union(v.literal("live"), v.literal("resolved"));

export const message = v.object({
  from: v.string(),
  text: v.string(),
  at: v.number(),
});

export const columnFields = {
  board: boardKey,
  key: v.string(),
  title: v.string(),
  order: v.number(),
  accent: v.optional(v.string()),
  hint: v.optional(v.string()),
};

export const cardFields = {
  board: boardKey,
  columnKey: v.string(),
  order: v.number(),
  title: v.string(),
  notes: v.optional(v.string()),
  owner: v.optional(v.string()),
  tags: v.optional(v.array(v.string())),
  amount: v.optional(v.number()),
  brand: v.optional(v.string()),
  nextStep: v.optional(v.string()),
  dueDate: v.optional(v.string()),
  priority: v.optional(priority),
  createdBy: v.string(),
  updatedBy: v.string(),
  updatedAt: v.number(),
};

export const metricFields = {
  key: v.string(),
  label: v.string(),
  value: v.number(),
  format: metricFormat,
  group: metricGroup,
  order: v.number(),
  delta: v.optional(v.number()),
  deltaLabel: v.optional(v.string()),
  note: v.optional(v.string()),
  updatedBy: v.string(),
  updatedAt: v.number(),
};

export const conversationFields = {
  source: conversationSource,
  title: v.string(),
  channel: v.optional(v.string()),
  participants: v.array(v.string()),
  preview: v.string(),
  messages: v.array(message),
  priority: priority,
  status: conversationStatus,
  tags: v.optional(v.array(v.string())),
  projectKey: v.optional(v.string()),
  pinned: v.optional(v.boolean()),
  updatedAt: v.number(),
};

export const projectFields = {
  key: v.string(),
  name: v.string(),
  workstream: workstream,
  status: projectStatus,
  owner: v.string(),
  progress: v.number(),
  summary: v.string(),
  nextMilestone: v.string(),
  dueDate: v.optional(v.string()),
  updatedBy: v.string(),
  updatedAt: v.number(),
};

export const watchFields = {
  kind: watchKind,
  title: v.string(),
  detail: v.string(),
  severity: watchSeverity,
  status: watchStatus,
  actor: v.optional(v.string()),
  at: v.number(),
};

export const signupFields = {
  /** YYYY-MM-DD */
  day: v.string(),
  count: v.number(),
  note: v.optional(v.string()),
  updatedBy: v.string(),
  updatedAt: v.number(),
};

export const socialViewFields = {
  /** YYYY-MM-DD */
  day: v.string(),
  platform: platform,
  views: v.number(),
  updatedBy: v.string(),
  updatedAt: v.number(),
};

export const whiteboardFields = {
  key: v.string(),
  title: v.string(),
  content: v.string(),
  updatedBy: v.string(),
  updatedAt: v.number(),
};

export const activityFields = {
  actor: v.string(),
  action: v.string(),
  summary: v.string(),
  entity: v.optional(v.string()),
  entityId: v.optional(v.string()),
  at: v.number(),
};

export default defineSchema({
  columns: defineTable(columnFields).index("by_board", ["board", "order"]),
  cards: defineTable(cardFields)
    .index("by_board", ["board"])
    .index("by_board_column", ["board", "columnKey", "order"]),
  metrics: defineTable(metricFields).index("by_key", ["key"]).index("by_group", ["group", "order"]),
  conversations: defineTable(conversationFields).index("by_status", ["status", "updatedAt"]),
  projects: defineTable(projectFields).index("by_key", ["key"]).index("by_workstream", ["workstream"]),
  watch: defineTable(watchFields).index("by_status", ["status", "at"]),
  signups: defineTable(signupFields).index("by_day", ["day"]),
  socialViews: defineTable(socialViewFields)
    .index("by_day", ["day"])
    .index("by_platform_day", ["platform", "day"]),
  whiteboards: defineTable(whiteboardFields).index("by_key", ["key"]),
  activity: defineTable(activityFields).index("by_at", ["at"]),
  meta: defineTable({ key: v.string(), value: v.string() }).index("by_key", ["key"]),
});
