import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { boardKey, priority } from "./schema";
import { actorArg, compact, logActivity, resolveActor } from "./lib/helpers";
import { cardDoc, columnDoc } from "./lib/docs";

// ---------- Queries ----------

export const listColumns = query({
  args: { board: boardKey },
  returns: v.array(columnDoc),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("columns")
      .withIndex("by_board", (q) => q.eq("board", args.board))
      .collect();
  },
});

export const listCards = query({
  args: { board: boardKey },
  returns: v.array(cardDoc),
  handler: async (ctx, args) => {
    const cards = await ctx.db
      .query("cards")
      .withIndex("by_board", (q) => q.eq("board", args.board))
      .collect();
    return cards.sort((a, b) => a.order - b.order);
  },
});

export const getCard = query({
  args: { cardId: v.id("cards") },
  returns: v.union(cardDoc, v.null()),
  handler: async (ctx, args) => await ctx.db.get(args.cardId),
});

/** Whole board in one call — handy for agents. */
export const getBoard = query({
  args: { board: boardKey },
  returns: v.object({ columns: v.array(columnDoc), cards: v.array(cardDoc) }),
  handler: async (ctx, args) => {
    const columns = await ctx.db
      .query("columns")
      .withIndex("by_board", (q) => q.eq("board", args.board))
      .collect();
    const cards = await ctx.db
      .query("cards")
      .withIndex("by_board", (q) => q.eq("board", args.board))
      .collect();
    return { columns, cards: cards.sort((a, b) => a.order - b.order) };
  },
});

// ---------- Column mutations ----------

export const createColumn = mutation({
  args: {
    board: boardKey,
    key: v.string(),
    title: v.string(),
    accent: v.optional(v.string()),
    hint: v.optional(v.string()),
    ...actorArg,
  },
  returns: v.id("columns"),
  handler: async (ctx, args) => {
    const actor = resolveActor(args.actor);
    const existing = await ctx.db
      .query("columns")
      .withIndex("by_board", (q) => q.eq("board", args.board))
      .collect();
    if (existing.some((c) => c.key === args.key)) {
      throw new Error(`Column "${args.key}" already exists on board "${args.board}"`);
    }
    const order = existing.length === 0 ? 0 : Math.max(...existing.map((c) => c.order)) + 1;
    const id = await ctx.db.insert("columns", {
      board: args.board,
      key: args.key,
      title: args.title,
      order,
      accent: args.accent,
      hint: args.hint,
    });
    await logActivity(ctx, {
      actor,
      action: "column.create",
      summary: `added column "${args.title}" to ${args.board}`,
      entity: "columns",
      entityId: id,
    });
    return id;
  },
});

export const updateColumn = mutation({
  args: {
    columnId: v.id("columns"),
    title: v.optional(v.string()),
    accent: v.optional(v.string()),
    hint: v.optional(v.string()),
    order: v.optional(v.number()),
    ...actorArg,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { columnId, actor: rawActor, ...rest } = args;
    const column = await ctx.db.get(columnId);
    if (!column) throw new Error("Column not found");
    await ctx.db.patch(columnId, compact(rest));
    await logActivity(ctx, {
      actor: resolveActor(rawActor),
      action: "column.update",
      summary: `updated column "${rest.title ?? column.title}"`,
      entity: "columns",
      entityId: columnId,
    });
    return null;
  },
});

// ---------- Card mutations ----------

async function cardsInColumn(ctx: MutationCtx, board: Doc<"cards">["board"], columnKey: string) {
  const cards = await ctx.db
    .query("cards")
    .withIndex("by_board_column", (q) => q.eq("board", board).eq("columnKey", columnKey))
    .collect();
  return cards.sort((a, b) => a.order - b.order);
}

async function requireColumn(ctx: MutationCtx, board: Doc<"cards">["board"], columnKey: string) {
  const columns = await ctx.db
    .query("columns")
    .withIndex("by_board", (q) => q.eq("board", board))
    .collect();
  const column = columns.find((c) => c.key === columnKey);
  if (!column) {
    const keys = columns.map((c) => c.key).join(", ");
    throw new Error(`Unknown column "${columnKey}" on board "${board}". Valid columns: ${keys}`);
  }
  return column;
}

export const createCard = mutation({
  args: {
    board: boardKey,
    columnKey: v.string(),
    title: v.string(),
    notes: v.optional(v.string()),
    owner: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    amount: v.optional(v.number()),
    brand: v.optional(v.string()),
    nextStep: v.optional(v.string()),
    dueDate: v.optional(v.string()),
    priority: v.optional(priority),
    /** "top" puts the card first in the column; default appends to the bottom. */
    position: v.optional(v.union(v.literal("top"), v.literal("bottom"))),
    ...actorArg,
  },
  returns: v.id("cards"),
  handler: async (ctx, args) => {
    const actor = resolveActor(args.actor);
    const column = await requireColumn(ctx, args.board, args.columnKey);
    const siblings = await cardsInColumn(ctx, args.board, args.columnKey);
    const order =
      args.position === "top"
        ? (siblings[0]?.order ?? 0) - 1
        : (siblings[siblings.length - 1]?.order ?? -1) + 1;
    const now = Date.now();
    const id = await ctx.db.insert("cards", {
      board: args.board,
      columnKey: args.columnKey,
      order,
      title: args.title,
      notes: args.notes,
      owner: args.owner,
      tags: args.tags,
      amount: args.amount,
      brand: args.brand,
      nextStep: args.nextStep,
      dueDate: args.dueDate,
      priority: args.priority,
      createdBy: actor,
      updatedBy: actor,
      updatedAt: now,
    });
    await logActivity(ctx, {
      actor,
      action: "card.create",
      summary: `added "${args.title}" to ${column.title}`,
      entity: "cards",
      entityId: id,
    });
    return id;
  },
});

export const updateCard = mutation({
  args: {
    cardId: v.id("cards"),
    title: v.optional(v.string()),
    notes: v.optional(v.string()),
    owner: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    amount: v.optional(v.number()),
    brand: v.optional(v.string()),
    nextStep: v.optional(v.string()),
    dueDate: v.optional(v.string()),
    priority: v.optional(priority),
    ...actorArg,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { cardId, actor: rawActor, ...rest } = args;
    const actor = resolveActor(rawActor);
    const card = await ctx.db.get(cardId);
    if (!card) throw new Error("Card not found");
    await ctx.db.patch(cardId, { ...compact(rest), updatedBy: actor, updatedAt: Date.now() });
    await logActivity(ctx, {
      actor,
      action: "card.update",
      summary: `edited "${rest.title ?? card.title}"`,
      entity: "cards",
      entityId: cardId,
    });
    return null;
  },
});

/**
 * Move a card to a column (and optionally a position inside it).
 * Re-numbers the destination column so orders stay dense.
 */
export const moveCard = mutation({
  args: {
    cardId: v.id("cards"),
    toColumnKey: v.string(),
    toIndex: v.optional(v.number()),
    ...actorArg,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const actor = resolveActor(args.actor);
    const card = await ctx.db.get(args.cardId);
    if (!card) throw new Error("Card not found");
    const column = await requireColumn(ctx, card.board, args.toColumnKey);

    const destination = (await cardsInColumn(ctx, card.board, args.toColumnKey)).filter(
      (c) => c._id !== card._id,
    );
    const index = Math.max(0, Math.min(args.toIndex ?? destination.length, destination.length));
    destination.splice(index, 0, card);

    for (let i = 0; i < destination.length; i++) {
      const c = destination[i];
      const patch: Partial<Doc<"cards">> = { order: i };
      if (c._id === card._id) {
        patch.columnKey = args.toColumnKey;
        patch.updatedBy = actor;
        patch.updatedAt = Date.now();
      }
      if (c.order !== i || c._id === card._id) await ctx.db.patch(c._id, patch);
    }

    if (card.columnKey !== args.toColumnKey) {
      await logActivity(ctx, {
        actor,
        action: "card.move",
        summary: `moved "${card.title}" → ${column.title}`,
        entity: "cards",
        entityId: card._id,
      });
    }
    return null;
  },
});

export const deleteCard = mutation({
  args: { cardId: v.id("cards"), ...actorArg },
  returns: v.null(),
  handler: async (ctx, args) => {
    const card = await ctx.db.get(args.cardId);
    if (!card) return null;
    await ctx.db.delete(args.cardId);
    await logActivity(ctx, {
      actor: resolveActor(args.actor),
      action: "card.delete",
      summary: `removed "${card.title}"`,
      entity: "cards",
      entityId: args.cardId as Id<"cards">,
    });
    return null;
  },
});
