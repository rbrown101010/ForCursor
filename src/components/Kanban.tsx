import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Maximize2, Plus } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { HUMAN_ACTOR } from "../lib/actor";
import { dueState, formatCurrency, formatDay } from "../lib/format";
import { Avatar, Pill } from "./ui";
import { CardSheet } from "./CardSheet";

type Board = "week" | "partnerships";
type Card = Doc<"cards">;
type Column = Doc<"columns">;

/**
 * Keyboard alternative to mouse drag: Space picks a card up, ←/→ jump to the
 * neighbouring column, ↑/↓ reorder inside a column, Space drops.
 */
const columnAwareKeyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  if (event.code !== "ArrowLeft" && event.code !== "ArrowRight") {
    return sortableKeyboardCoordinates(event, args);
  }
  event.preventDefault();
  const { collisionRect, droppableContainers, droppableRects } = args.context;
  if (!collisionRect) return undefined;
  const columns = droppableContainers
    .getEnabled()
    .filter((c) => String(c.id).startsWith("col:"))
    .map((c) => droppableRects.get(c.id))
    .filter((rect): rect is NonNullable<typeof rect> => rect !== undefined)
    .sort((a, b) => a.left - b.left);
  const forward = event.code === "ArrowRight";
  const candidates = columns.filter((rect) =>
    forward ? rect.left > collisionRect.left + 20 : rect.right < collisionRect.left - 20,
  );
  const target = forward ? candidates[0] : candidates[candidates.length - 1];
  if (!target) return undefined;
  return { x: target.left + 8, y: target.top + 48 };
};

export function Kanban({ board }: { board: Board }) {
  const columns = useQuery(api.boards.listColumns, { board });
  const serverCards = useQuery(api.boards.listCards, { board });
  const moveCard = useMutation(api.boards.moveCard);

  const [draft, setDraft] = useState<Card[] | null>(null);
  const [activeId, setActiveId] = useState<Id<"cards"> | null>(null);
  const [openCard, setOpenCard] = useState<Id<"cards"> | null>(null);

  useEffect(() => {
    if (!activeId) setDraft(null);
  }, [serverCards, activeId]);

  const cards = draft ?? serverCards ?? [];
  const byColumn = useMemo(() => {
    const map = new Map<string, Card[]>();
    for (const c of columns ?? []) map.set(c.key, []);
    for (const card of cards) {
      if (!map.has(card.columnKey)) map.set(card.columnKey, []);
      map.get(card.columnKey)!.push(card);
    }
    for (const list of map.values()) list.sort((a, b) => a.order - b.order);
    return map;
  }, [cards, columns]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: columnAwareKeyboardCoordinates }),
  );

  const findColumnKey = (id: string): string | null => {
    if (id.startsWith("col:")) return id.slice(4);
    return cards.find((c) => c._id === id)?.columnKey ?? null;
  };

  const onDragStart = ({ active }: DragStartEvent) => {
    setActiveId(active.id as Id<"cards">);
    setDraft(serverCards ? [...serverCards] : []);
    document.body.classList.add("dragging");
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    const from = findColumnKey(String(active.id));
    const to = findColumnKey(String(over.id));
    if (!from || !to || from === to) return;
    setDraft((prev) => {
      const list = prev ?? [];
      const moving = list.find((c) => c._id === active.id);
      if (!moving) return prev;
      const target = list.filter((c) => c.columnKey === to && c._id !== active.id).sort((a, b) => a.order - b.order);
      const overIndex = target.findIndex((c) => c._id === over.id);
      const insertAt = overIndex === -1 ? target.length : overIndex;
      target.splice(insertAt, 0, { ...moving, columnKey: to });
      const renumbered = new Map(target.map((c, i) => [c._id, { ...c, order: i }]));
      return list.map((c) => renumbered.get(c._id) ?? c);
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    document.body.classList.remove("dragging");
    const id = active.id as Id<"cards">;
    const current = draft ?? serverCards ?? [];
    const moving = current.find((c) => c._id === id);
    setActiveId(null);
    if (!moving || !over) return;

    const toColumn = findColumnKey(String(over.id)) ?? moving.columnKey;
    const target = current.filter((c) => c.columnKey === toColumn && c._id !== id).sort((a, b) => a.order - b.order);
    const overIndex = target.findIndex((c) => c._id === over.id);
    const toIndex = overIndex === -1 ? target.length : overIndex;

    // Apply locally so there is no flicker while the mutation round-trips.
    setDraft(() => {
      target.splice(toIndex, 0, { ...moving, columnKey: toColumn });
      const renumbered = new Map(target.map((c, i) => [c._id, { ...c, order: i }]));
      return current.map((c) => renumbered.get(c._id) ?? c);
    });
    const original = serverCards?.find((c) => c._id === id);
    const originalIndex = serverCards
      ?.filter((c) => c.columnKey === original?.columnKey)
      .sort((a, b) => a.order - b.order)
      .findIndex((c) => c._id === id);
    if (original?.columnKey === toColumn && originalIndex === toIndex) return;
    void moveCard({ cardId: id, toColumnKey: toColumn, toIndex, actor: HUMAN_ACTOR });
  };

  if (!columns || !serverCards) {
    return <p className="text-fg-3">Loading board…</p>;
  }

  const activeCard = activeId ? cards.find((c) => c._id === activeId) : null;

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          document.body.classList.remove("dragging");
          setActiveId(null);
          setDraft(null);
        }}
      >
        <div className="flex gap-3 overflow-x-auto pb-4" style={{ scrollbarWidth: "thin" }}>
          {columns.map((column) => (
            <KanbanColumn
              key={column._id}
              board={board}
              column={column}
              cards={byColumn.get(column.key) ?? []}
              onOpen={setOpenCard}
            />
          ))}
        </div>
        <DragOverlay dropAnimation={null}>
          {activeCard ? (
            <div className="rotate-1 shadow-lg">
              <CardBody card={activeCard} board={board} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      <CardSheet cardId={openCard} columns={columns} onClose={() => setOpenCard(null)} />
    </>
  );
}

function KanbanColumn({
  board,
  column,
  cards,
  onOpen,
}: {
  board: Board;
  column: Column;
  cards: Card[];
  onOpen: (id: Id<"cards">) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `col:${column.key}` });
  const createCard = useMutation(api.boards.createCard);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const total = cards.reduce((sum, c) => sum + (c.amount ?? 0), 0);

  const submit = async () => {
    const t = title.trim();
    if (!t) {
      setAdding(false);
      return;
    }
    await createCard({ board, columnKey: column.key, title: t, actor: HUMAN_ACTOR, position: "top" });
    setTitle("");
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") void submit();
    if (e.key === "Escape") {
      setAdding(false);
      setTitle("");
    }
  };

  return (
    <section
      aria-label={column.title}
      className={`flex w-[272px] shrink-0 flex-col rounded-lg border transition-colors duration-150 ${
        isOver ? "border-line-strong bg-fill" : "border-line bg-fill/60"
      }`}
    >
      <header className="flex items-center justify-between gap-2 px-3 pt-2.5 pb-1.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-[13px] font-medium">{column.title}</h3>
            <span className="num text-xs text-fg-3">{cards.length}</span>
          </div>
          {board === "partnerships" && total > 0 ? (
            <p className="num text-xs text-fg-3">{formatCurrency(total)}</p>
          ) : column.hint ? (
            <p className="truncate text-xs text-fg-3">{column.hint}</p>
          ) : null}
        </div>
        <button
          type="button"
          className="btn-icon"
          aria-label={`Add card to ${column.title}`}
          onClick={() => setAdding(true)}
        >
          <Plus size={15} aria-hidden="true" />
        </button>
      </header>

      <div ref={setNodeRef} className="flex min-h-[80px] flex-1 flex-col gap-2 px-2 pb-2">
        {adding ? (
          <input
            className="input"
            autoFocus
            name="new-card-title"
            aria-label={`New card title for ${column.title}`}
            placeholder="Card title…"
            value={title}
            autoComplete="off"
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={onKey}
            onBlur={() => void submit()}
          />
        ) : null}
        <SortableContext items={cards.map((c) => c._id)} strategy={verticalListSortingStrategy}>
          {cards.map((card) => (
            <SortableCard key={card._id} card={card} board={board} onOpen={onOpen} />
          ))}
        </SortableContext>
      </div>
    </section>
  );
}

function SortableCard({ card, board, onOpen }: { card: Card; board: Board; onOpen: (id: Id<"cards">) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card._id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`focus-ring rounded-lg ${isDragging ? "opacity-30" : ""}`}
      {...attributes}
      {...listeners}
    >
      <CardBody card={card} board={board} onOpen={() => onOpen(card._id)} />
    </div>
  );
}

export function CardBody({ card, board, onOpen }: { card: Card; board: Board; onOpen?: () => void }) {
  const due = dueState(card.dueDate);
  const dueTone = due === "overdue" ? "text-red" : due === "today" ? "text-amber" : "text-fg-3";
  const agentMade = card.createdBy !== HUMAN_ACTOR;

  return (
    <article
      className="card group relative cursor-grab p-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors duration-150 hover:border-line-strong active:cursor-grabbing"
      onClick={onOpen}
    >
      {onOpen ? (
        <button
          type="button"
          aria-label={`Open ${card.title}`}
          className="btn-icon absolute top-1.5 right-1.5 size-6 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100"
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
        >
          <Maximize2 size={12} aria-hidden="true" />
        </button>
      ) : null}
      {board === "partnerships" && card.brand ? (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="truncate text-[13px] font-semibold" translate="no">
            {card.brand}
          </span>
          {card.amount !== undefined ? <span className="num shrink-0 text-xs text-fg-2">{formatCurrency(card.amount)}</span> : null}
        </div>
      ) : null}

      <p className={`text-[13px] leading-snug break-words ${board === "partnerships" && card.brand ? "text-fg-2" : "font-medium"}`}>
        {card.title}
      </p>

      {card.nextStep ? (
        <p className="mt-1.5 truncate text-xs text-fg-3">
          <span className="text-fg-2">Next:</span> {card.nextStep}
        </p>
      ) : null}

      {(card.tags?.length ?? 0) > 0 || card.priority === "high" ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {card.priority === "high" ? <Pill tone="red">High</Pill> : null}
          {card.tags?.map((t) => (
            <Pill key={t}>{t.replace(/_/g, " ")}</Pill>
          ))}
        </div>
      ) : null}

      {card.owner || card.dueDate || agentMade ? (
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="flex min-w-0 items-center gap-1.5 text-fg-2">
            {card.owner ? (
              <>
                <Avatar name={card.owner} size={16} />
                <span className="truncate">{card.owner}</span>
              </>
            ) : null}
          </span>
          <span className={`num shrink-0 ${dueTone}`}>
            {card.dueDate ? (due === "today" ? "Today" : formatDay(card.dueDate)) : agentMade ? `by ${card.createdBy}` : ""}
          </span>
        </div>
      ) : null}
    </article>
  );
}
