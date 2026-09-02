import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Pencil } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { HUMAN_ACTOR } from "../lib/actor";
import { relativeTime } from "../lib/format";
import { convexUrl, whiteboardHandoff } from "../lib/agentPrompt";
import { Markdown } from "./Markdown";
import { CopyButton, SectionHeading } from "./ui";

export function WhiteboardPage() {
  const board = useQuery(api.whiteboard.get, {});
  const setBoard = useMutation(api.whiteboard.set);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing && board) setDraft(board.content);
  }, [board, editing]);

  const dirty = editing && board !== undefined && draft !== (board?.content ?? "");
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = async () => {
    setSaving(true);
    try {
      await setBoard({ content: draft, actor: HUMAN_ACTOR });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <SectionHeading
        title="Whiteboard"
        description="One Markdown page you hand to an agent. Agents read it, then rewrite or append."
        action={
          editing ? (
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setEditing(false);
                  setDraft(board?.content ?? "");
                }}
              >
                Cancel
              </button>
              <button type="button" className="btn-primary" disabled={saving || !dirty} onClick={() => void save()}>
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          ) : (
            <button type="button" className="btn-secondary" onClick={() => setEditing(true)}>
              <Pencil size={13} aria-hidden="true" />
              Edit
            </button>
          )
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <section className="card min-h-[520px] p-6">
          {board === undefined ? (
            <p className="text-fg-3">Loading…</p>
          ) : editing ? (
            <>
              <label className="sr-only" htmlFor="whiteboard-editor">
                Whiteboard Markdown
              </label>
              <textarea
                id="whiteboard-editor"
                name="whiteboard"
                className="textarea min-h-[480px] font-mono text-[12.5px]"
                value={draft}
                spellCheck={false}
                onChange={(e) => setDraft(e.target.value)}
              />
            </>
          ) : board ? (
            <Markdown source={board.content} />
          ) : (
            <p className="text-fg-3">The whiteboard is empty. Click Edit, or have an agent call `whiteboard:set`.</p>
          )}
          {board ? (
            <p className="mt-6 border-t border-line pt-3 text-xs text-fg-3">
              Last written by <span className="text-fg-2">{board.updatedBy}</span> {relativeTime(board.updatedAt)}
            </p>
          ) : null}
        </section>

        <aside className="space-y-4">
          <section className="card p-4">
            <h2 className="text-sm font-semibold">Hand this to an agent</h2>
            <p className="mt-1 text-[13px] text-fg-2">
              Paste this into Grok Bot, Cursor or any agent with shell access. It reads the whiteboard, then updates it through Convex.
            </p>
            <pre className="mt-3 max-h-72 overflow-auto rounded-md border border-line bg-fill p-3 font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap break-words">
              {whiteboardHandoff}
            </pre>
            <div className="mt-3 flex justify-end">
              <CopyButton text={whiteboardHandoff} label="Copy Handoff" />
            </div>
          </section>
          <section className="card p-4 text-[13px]">
            <h2 className="text-sm font-semibold">Functions</h2>
            <ul className="mt-2 space-y-1.5 font-mono text-[12px] text-fg-2">
              <li>
                <code className="text-fg">whiteboard:get</code> — read the page
              </li>
              <li>
                <code className="text-fg">whiteboard:append</code> — add a section at the bottom
              </li>
              <li>
                <code className="text-fg">whiteboard:set</code> — replace the whole page
              </li>
            </ul>
            <p className="mt-3 text-xs text-fg-3">
              Deployment: <code translate="no">{convexUrl}</code>
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
