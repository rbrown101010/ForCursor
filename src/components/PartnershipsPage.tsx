import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { Plus } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { HUMAN_ACTOR } from "../lib/actor";
import { formatCurrency } from "../lib/format";
import { Kanban } from "./Kanban";
import { Field, SectionHeading, Sheet } from "./ui";

export function PartnershipsPage() {
  const board = useQuery(api.boards.getBoard, { board: "partnerships" });
  const [creating, setCreating] = useState(false);

  const inFlight = board?.cards.filter((c) => c.columnKey !== "posted") ?? [];
  const posted = board?.cards.filter((c) => c.columnKey === "posted") ?? [];
  const sum = (list: typeof inFlight) => list.reduce((s, c) => s + (c.amount ?? 0), 0);

  return (
    <>
      <SectionHeading
        title="Partnerships"
        description={
          board
            ? `${inFlight.length} in flight worth ${formatCurrency(sum(inFlight))} · ${posted.length} posted (${formatCurrency(sum(posted))}). Closed → Concept → Script → Filmed → Edited → Ready → Posted.`
            : "Loading…"
        }
        action={
          <button type="button" className="btn-primary" onClick={() => setCreating(true)}>
            <Plus size={14} aria-hidden="true" />
            New Partnership
          </button>
        }
      />
      <Kanban board="partnerships" />
      <NewPartnershipSheet open={creating} onClose={() => setCreating(false)} stages={board?.columns ?? []} />
    </>
  );
}

function NewPartnershipSheet({
  open,
  onClose,
  stages,
}: {
  open: boolean;
  onClose: () => void;
  stages: Array<{ key: string; title: string }>;
}) {
  const createCard = useMutation(api.boards.createCard);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const brand = String(form.get("brand") ?? "").trim();
    const title = String(form.get("title") ?? "").trim();
    if (!brand || !title) return;
    setBusy(true);
    try {
      await createCard({
        board: "partnerships",
        columnKey: String(form.get("stage") ?? "closed"),
        brand,
        title,
        amount: form.get("amount") ? Number(form.get("amount")) : undefined,
        owner: String(form.get("owner") ?? "").trim() || undefined,
        nextStep: String(form.get("nextStep") ?? "").trim() || undefined,
        dueDate: String(form.get("dueDate") ?? "") || undefined,
        actor: HUMAN_ACTOR,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="New Partnership">
      <form id="new-partnership" className="space-y-4" onSubmit={submit}>
        <Field label="Brand" htmlFor="np-brand">
          <input id="np-brand" name="brand" className="input" required autoComplete="off" spellCheck={false} placeholder="Northwind Labs…" />
        </Field>
        <Field label="Deliverable" htmlFor="np-title">
          <input id="np-title" name="title" className="input" required autoComplete="off" placeholder="Long-form integration + 1 short…" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount (USD)" htmlFor="np-amount">
            <input id="np-amount" name="amount" className="input num" type="number" inputMode="numeric" min={0} step={500} autoComplete="off" placeholder="25000" />
          </Field>
          <Field label="Stage" htmlFor="np-stage">
            <select id="np-stage" name="stage" className="input" defaultValue="closed">
              {stages.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.title}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Owner" htmlFor="np-owner">
            <input id="np-owner" name="owner" className="input" autoComplete="off" placeholder="Dealflow…" />
          </Field>
          <Field label="Due" htmlFor="np-due">
            <input id="np-due" name="dueDate" className="input num" type="date" autoComplete="off" />
          </Field>
        </div>
        <Field label="Next step" htmlFor="np-next">
          <input id="np-next" name="nextStep" className="input" autoComplete="off" placeholder="Kickoff call Tuesday…" />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? "Adding…" : "Add Partnership"}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
