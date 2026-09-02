/** Every write from the UI is attributed to the human operator. Agents pass their own name. */
export const HUMAN_ACTOR = "Riley";

export const AGENTS = [
  { name: "Grok Bot", role: "Whiteboard & weekly board" },
  { name: "Dealflow", role: "Partnerships pipeline" },
  { name: "MTS", role: "Todos & follow-ups" },
  { name: "Ledger", role: "Cash, invoices, payments" },
  { name: "Feed", role: "Social, sign-ups, posting" },
  { name: "Cursor", role: "Product & code" },
] as const;

export function isAgent(actor: string): boolean {
  return AGENTS.some((a) => a.name.toLowerCase() === actor.toLowerCase());
}
