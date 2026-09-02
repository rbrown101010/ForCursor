import { v } from "convex/values";
import type { MutationCtx } from "../_generated/server";

/** Every mutation accepts an optional `actor` so the activity log shows who did what. */
export const actorArg = { actor: v.optional(v.string()) };

export const DEFAULT_ACTOR = "Riley";

export function resolveActor(actor: string | undefined): string {
  const trimmed = actor?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : DEFAULT_ACTOR;
}

export async function logActivity(
  ctx: MutationCtx,
  entry: { actor: string; action: string; summary: string; entity?: string; entityId?: string },
): Promise<void> {
  await ctx.db.insert("activity", { ...entry, at: Date.now() });
}

/** Drop undefined keys so `patch` doesn't overwrite fields the caller didn't send. */
export function compact<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [k, val] of Object.entries(obj)) {
    if (val !== undefined) (out as Record<string, unknown>)[k] = val;
  }
  return out;
}
