import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { Hash, Mail, Bot, Pin, Plus } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { HUMAN_ACTOR } from "../lib/actor";
import { formatDateTime, relativeTime } from "../lib/format";
import { Avatar, Field, Pill, SectionHeading, Sheet } from "./ui";

type Conversation = Doc<"conversations">;
type Filter = "all" | "open" | "waiting" | "resolved";

const SOURCE_ICON = { slack: Hash, email: Mail, internal: Bot } as const;

export function InboxPage() {
  const conversations = useQuery(api.conversations.list, {});
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<Id<"conversations"> | null>(null);
  const [creating, setCreating] = useState(false);

  const visible = (conversations ?? []).filter((c) => filter === "all" || c.status === filter);
  useEffect(() => {
    if (!selected && visible.length) setSelected(visible[0]._id);
  }, [visible, selected]);
  const current = visible.find((c) => c._id === selected) ?? visible[0];

  return (
    <>
      <SectionHeading
        title="Inbox"
        description="Important threads from Slack, e-mail and the agents. Open one to read it or reply."
        action={
          <button type="button" className="btn-primary" onClick={() => setCreating(true)}>
            <Plus size={14} aria-hidden="true" />
            Log Thread
          </button>
        }
      />
      <div className="card grid min-h-[600px] overflow-hidden lg:grid-cols-[380px_1fr]">
        <div className="flex flex-col border-b border-line lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-1 border-b border-line px-2 py-2" role="tablist" aria-label="Filter threads">
            {(["all", "open", "waiting", "resolved"] as Filter[]).map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filter === f}
                className={`focus-ring rounded-md px-2.5 py-1 text-xs capitalize transition-colors duration-150 hover:bg-fill ${filter === f ? "bg-fill font-medium text-fg" : "text-fg-2"}`}
                onClick={() => setFilter(f)}
              >
                {f}
                <span className="num ml-1 text-fg-3">{(conversations ?? []).filter((c) => f === "all" || c.status === f).length}</span>
              </button>
            ))}
          </div>
          <ul className="max-h-[70vh] flex-1 overflow-y-auto">
            {visible.map((c) => {
              const Icon = SOURCE_ICON[c.source];
              const active = current?._id === c._id;
              return (
                <li key={c._id}>
                  <button
                    type="button"
                    aria-current={active ? "true" : undefined}
                    className={`focus-ring flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left transition-colors duration-150 hover:bg-fill/70 ${active ? "bg-fill" : ""}`}
                    onClick={() => setSelected(c._id)}
                  >
                    <Icon size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-fg-3" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`truncate text-[13px] ${c.status === "resolved" ? "text-fg-2" : "font-medium"}`}>{c.title}</p>
                        <span className="num shrink-0 text-xs text-fg-3">{relativeTime(c.updatedAt)}</span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-fg-2">
                        {c.messages[c.messages.length - 1]?.from}: {c.preview}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        {c.pinned ? <Pin size={11} aria-label="Pinned" className="text-fg-3" /> : null}
                        {c.priority === "high" ? <Pill tone="red">High</Pill> : null}
                        <Pill tone={c.status === "waiting" ? "amber" : c.status === "resolved" ? "green" : "gray"}>{c.status}</Pill>
                        {c.channel ? (
                          <span className="truncate text-[11px] text-fg-3" translate="no">
                            {c.channel}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
            {conversations && visible.length === 0 ? <li className="px-4 py-8 text-center text-[13px] text-fg-3">No threads here.</li> : null}
          </ul>
        </div>
        <div className="min-w-0">{current ? <Thread key={current._id} convo={current} /> : <p className="p-6 text-fg-3">Select a thread.</p>}</div>
      </div>
      <NewThreadSheet open={creating} onClose={() => setCreating(false)} />
    </>
  );
}

function Thread({ convo }: { convo: Conversation }) {
  const addMessage = useMutation(api.conversations.addMessage);
  const update = useMutation(api.conversations.update);
  const [text, setText] = useState("");
  const Icon = SOURCE_ICON[convo.source];

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText("");
    await addMessage({ conversationId: convo._id, from: HUMAN_ACTOR, text: t, actor: HUMAN_ACTOR });
  };

  return (
    <div className="flex h-full flex-col">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-fg-2">
            <Icon size={13} aria-hidden="true" />
            <span className="capitalize">{convo.source}</span>
            {convo.channel ? (
              <span className="truncate" translate="no">
                · {convo.channel}
              </span>
            ) : null}
          </div>
          <h2 className="mt-1 text-base font-semibold tracking-tight break-words">{convo.title}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-fg-2">
            {convo.participants.map((p) => (
              <span key={p} className="inline-flex items-center gap-1">
                <Avatar name={p} size={16} /> {p}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="thread-status">
            Status
          </label>
          <select
            id="thread-status"
            name="status"
            className="input w-32"
            value={convo.status}
            onChange={(e) => void update({ conversationId: convo._id, status: e.target.value as Conversation["status"], actor: HUMAN_ACTOR })}
          >
            <option value="open">Open</option>
            <option value="waiting">Waiting</option>
            <option value="resolved">Resolved</option>
          </select>
          <button
            type="button"
            className={`btn-icon ${convo.pinned ? "text-fg" : ""}`}
            aria-label={convo.pinned ? "Unpin thread" : "Pin thread"}
            aria-pressed={convo.pinned ?? false}
            onClick={() => void update({ conversationId: convo._id, pinned: !convo.pinned, actor: HUMAN_ACTOR })}
          >
            <Pin size={15} aria-hidden="true" />
          </button>
        </div>
      </header>

      <ol className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {convo.messages.map((m, i) => (
          <li key={i} className="flex gap-3">
            <Avatar name={m.from} size={26} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="text-[13px] font-medium">{m.from}</span>
                <time className="num text-xs text-fg-3" dateTime={new Date(m.at).toISOString()}>
                  {formatDateTime(m.at)}
                </time>
              </div>
              <p className="mt-0.5 text-[13px] leading-relaxed break-words">{m.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <form className="flex gap-2 border-t border-line px-5 py-3" onSubmit={send}>
        <label className="sr-only" htmlFor="reply">
          Reply
        </label>
        <input
          id="reply"
          name="reply"
          className="input"
          placeholder="Reply as Riley…"
          value={text}
          autoComplete="off"
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="btn-primary" disabled={!text.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}

function NewThreadSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useMutation(api.conversations.create);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const participants = String(data.get("participants") ?? "")
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    setBusy(true);
    try {
      await create({
        source: String(data.get("source")) as Conversation["source"],
        title: String(data.get("title")).trim(),
        channel: String(data.get("channel") ?? "").trim() || undefined,
        participants: participants.length ? participants : [HUMAN_ACTOR],
        text: String(data.get("text")).trim(),
        from: participants[0] ?? HUMAN_ACTOR,
        priority: String(data.get("priority")) as Conversation["priority"],
        actor: HUMAN_ACTOR,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet open={open} onClose={onClose} title="Log a Thread">
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Source" htmlFor="nt-source">
            <select id="nt-source" name="source" className="input" defaultValue="slack">
              <option value="slack">Slack</option>
              <option value="email">E-mail</option>
              <option value="internal">Internal / agent</option>
            </select>
          </Field>
          <Field label="Priority" htmlFor="nt-priority">
            <select id="nt-priority" name="priority" className="input" defaultValue="normal">
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
            </select>
          </Field>
        </div>
        <Field label="Title" htmlFor="nt-title">
          <input id="nt-title" name="title" className="input" required autoComplete="off" placeholder="Re: script timing…" />
        </Field>
        <Field label="Channel or address" htmlFor="nt-channel">
          <input id="nt-channel" name="channel" className="input" autoComplete="off" spellCheck={false} placeholder="#partnerships or name@brand.example…" />
        </Field>
        <Field label="Participants" htmlFor="nt-participants" hint="Comma-separated. First one is the sender.">
          <input id="nt-participants" name="participants" className="input" autoComplete="off" placeholder="Dana Whitlock, Riley…" />
        </Field>
        <Field label="Message" htmlFor="nt-text">
          <textarea id="nt-text" name="text" className="textarea" required placeholder="What was said…" />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? "Saving…" : "Log Thread"}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
