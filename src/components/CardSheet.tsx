import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { HUMAN_ACTOR } from "../lib/actor";
import { relativeTime } from "../lib/format";
import { ConfirmButton, Field, Sheet } from "./ui";

type Card = Doc<"cards">;
type Priority = NonNullable<Card["priority"]>;

export function CardSheet({
  cardId,
  columns,
  onClose,
}: {
  cardId: Id<"cards"> | null;
  columns: Doc<"columns">[];
  onClose: () => void;
}) {
  const card = useQuery(api.boards.getCard, cardId ? { cardId } : "skip");
  return (
    <Sheet open={cardId !== null} onClose={onClose} title={card?.board === "partnerships" ? "Partnership" : "Card"}>
      {card ? <CardForm key={card._id} card={card} columns={columns} onClose={onClose} /> : <p className="text-fg-3">Loading…</p>}
    </Sheet>
  );
}

function CardForm({ card, columns, onClose }: { card: Card; columns: Doc<"columns">[]; onClose: () => void }) {
  const updateCard = useMutation(api.boards.updateCard);
  const moveCard = useMutation(api.boards.moveCard);
  const deleteCard = useMutation(api.boards.deleteCard);

  const [title, setTitle] = useState(card.title);
  const [brand, setBrand] = useState(card.brand ?? "");
  const [amount, setAmount] = useState(card.amount?.toString() ?? "");
  const [owner, setOwner] = useState(card.owner ?? "");
  const [nextStep, setNextStep] = useState(card.nextStep ?? "");
  const [dueDate, setDueDate] = useState(card.dueDate ?? "");
  const [priority, setPriority] = useState<Priority>(card.priority ?? "normal");
  const [tags, setTags] = useState(card.tags?.join(", ") ?? "");
  const [notes, setNotes] = useState(card.notes ?? "");

  // Keep the form in sync when an agent edits the same card while it is open.
  useEffect(() => {
    setTitle(card.title);
    setBrand(card.brand ?? "");
    setAmount(card.amount?.toString() ?? "");
    setOwner(card.owner ?? "");
    setNextStep(card.nextStep ?? "");
    setDueDate(card.dueDate ?? "");
    setPriority(card.priority ?? "normal");
    setTags(card.tags?.join(", ") ?? "");
    setNotes(card.notes ?? "");
  }, [card]);

  const save = (patch: Parameters<typeof updateCard>[0]) => {
    const { cardId: _ignored, ...rest } = patch;
    void _ignored;
    const changed = Object.entries(rest).some(([k, val]) => JSON.stringify(card[k as keyof Card]) !== JSON.stringify(val));
    if (changed) void updateCard({ ...patch, actor: HUMAN_ACTOR });
  };

  const isPartnership = card.board === "partnerships";
  const idBase = `card-${card._id}`;

  return (
    <div className="space-y-4">
      <Field label="Title" htmlFor={`${idBase}-title`}>
        <input
          id={`${idBase}-title`}
          name="title"
          className="input"
          value={title}
          autoComplete="off"
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => title.trim() && save({ cardId: card._id, title: title.trim() })}
        />
      </Field>

      <Field label="Column" htmlFor={`${idBase}-column`}>
        <select
          id={`${idBase}-column`}
          name="column"
          className="input"
          value={card.columnKey}
          onChange={(e) => void moveCard({ cardId: card._id, toColumnKey: e.target.value, toIndex: 0, actor: HUMAN_ACTOR })}
        >
          {columns.map((c) => (
            <option key={c.key} value={c.key}>
              {c.title}
            </option>
          ))}
        </select>
      </Field>

      {isPartnership ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Brand" htmlFor={`${idBase}-brand`}>
            <input
              id={`${idBase}-brand`}
              name="brand"
              className="input"
              value={brand}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setBrand(e.target.value)}
              onBlur={() => save({ cardId: card._id, brand: brand.trim() || undefined })}
            />
          </Field>
          <Field label="Amount (USD)" htmlFor={`${idBase}-amount`}>
            <input
              id={`${idBase}-amount`}
              name="amount"
              className="input num"
              type="number"
              inputMode="numeric"
              min={0}
              step={500}
              value={amount}
              autoComplete="off"
              onChange={(e) => setAmount(e.target.value)}
              onBlur={() => save({ cardId: card._id, amount: amount === "" ? undefined : Number(amount) })}
            />
          </Field>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <Field label="Owner" htmlFor={`${idBase}-owner`}>
          <input
            id={`${idBase}-owner`}
            name="owner"
            className="input"
            value={owner}
            autoComplete="off"
            placeholder="Person or agent…"
            onChange={(e) => setOwner(e.target.value)}
            onBlur={() => save({ cardId: card._id, owner: owner.trim() || undefined })}
          />
        </Field>
        <Field label="Due" htmlFor={`${idBase}-due`}>
          <input
            id={`${idBase}-due`}
            name="dueDate"
            className="input num"
            type="date"
            value={dueDate}
            autoComplete="off"
            onChange={(e) => setDueDate(e.target.value)}
            onBlur={() => save({ cardId: card._id, dueDate: dueDate || undefined })}
          />
        </Field>
      </div>

      <Field label="Next step" htmlFor={`${idBase}-next`}>
        <input
          id={`${idBase}-next`}
          name="nextStep"
          className="input"
          value={nextStep}
          autoComplete="off"
          placeholder="What has to happen next…"
          onChange={(e) => setNextStep(e.target.value)}
          onBlur={() => save({ cardId: card._id, nextStep: nextStep.trim() || undefined })}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Priority" htmlFor={`${idBase}-priority`}>
          <select
            id={`${idBase}-priority`}
            name="priority"
            className="input"
            value={priority}
            onChange={(e) => {
              const p = e.target.value as Priority;
              setPriority(p);
              save({ cardId: card._id, priority: p });
            }}
          >
            <option value="low">Low</option>
            <option value="normal">Normal</option>
            <option value="high">High</option>
          </select>
        </Field>
        <Field label="Tags" htmlFor={`${idBase}-tags`} hint="Comma-separated">
          <input
            id={`${idBase}-tags`}
            name="tags"
            className="input"
            value={tags}
            autoComplete="off"
            placeholder="short_form, finance…"
            onChange={(e) => setTags(e.target.value)}
            onBlur={() =>
              save({
                cardId: card._id,
                tags: tags
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean),
              })
            }
          />
        </Field>
      </div>

      <Field label="Notes" htmlFor={`${idBase}-notes`}>
        <textarea
          id={`${idBase}-notes`}
          name="notes"
          className="textarea"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => save({ cardId: card._id, notes: notes.trim() || undefined })}
        />
      </Field>

      <div className="flex items-center justify-between border-t border-line pt-4 text-xs text-fg-3">
        <span>
          Updated {relativeTime(card.updatedAt)} by {card.updatedBy} · created by {card.createdBy}
        </span>
        <ConfirmButton
          label="Delete"
          confirmLabel="Confirm Delete"
          onConfirm={async () => {
            await deleteCard({ cardId: card._id, actor: HUMAN_ACTOR });
            onClose();
          }}
        />
      </div>
    </div>
  );
}
