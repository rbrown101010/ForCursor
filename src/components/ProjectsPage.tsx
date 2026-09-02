import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { Plus } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { HUMAN_ACTOR } from "../lib/actor";
import { dueState, formatDay, relativeTime, titleCase } from "../lib/format";
import { Avatar, ConfirmButton, Field, Pill, SectionHeading, Sheet } from "./ui";

type Project = Doc<"projects">;
type Workstream = Project["workstream"];
type Status = Project["status"];

const WORKSTREAMS: Array<{ key: Workstream; label: string }> = [
  { key: "short_form", label: "Short form" },
  { key: "long_form", label: "Long form" },
  { key: "social", label: "Social" },
  { key: "product", label: "Product" },
  { key: "partnerships", label: "Partnerships" },
  { key: "ops", label: "Ops" },
];

const STATUS_TONE: Record<Status, "green" | "amber" | "red" | "blue"> = {
  on_track: "green",
  at_risk: "amber",
  blocked: "red",
  shipped: "blue",
};

export function ProjectsPage() {
  const projects = useQuery(api.projects.list, {});
  const [editing, setEditing] = useState<Project | null | "new">(null);

  const groups = WORKSTREAMS.map((w) => ({ ...w, items: (projects ?? []).filter((p) => p.workstream === w.key) })).filter(
    (g) => g.items.length > 0,
  );

  return (
    <>
      <SectionHeading
        title="Projects"
        description="Every workstream in one list. Click a row to edit; agents update progress through projects:update."
        action={
          <button type="button" className="btn-primary" onClick={() => setEditing("new")}>
            <Plus size={14} aria-hidden="true" />
            New Project
          </button>
        }
      />
      <div className="space-y-5">
        {groups.map((g) => (
          <section key={g.key} aria-labelledby={`ws-${g.key}`} className="card overflow-hidden">
            <header className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <h2 id={`ws-${g.key}`} className="text-[13px] font-semibold">
                {g.label}
              </h2>
              <span className="num text-xs text-fg-3">{g.items.length}</span>
            </header>
            <ul className="divide-y divide-line">
              {g.items.map((p) => (
                <li key={p._id}>
                  <button
                    type="button"
                    className="focus-ring grid w-full grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 px-4 py-3 text-left transition-colors duration-150 hover:bg-fill/70 md:grid-cols-[minmax(0,2fr)_130px_minmax(0,1.5fr)_140px_90px]"
                    onClick={() => setEditing(p)}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium">{p.name}</p>
                      <p className="truncate text-xs text-fg-2">{p.summary}</p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-fg-2">
                      <Avatar name={p.owner} size={16} />
                      <span className="truncate">{p.owner}</span>
                    </div>
                    <div className="hidden min-w-0 md:block">
                      <p className="truncate text-xs text-fg-2">
                        <span className="text-fg-3">Next:</span> {p.nextMilestone}
                      </p>
                      {p.dueDate ? (
                        <p className={`num text-xs ${dueState(p.dueDate) === "overdue" ? "text-red" : "text-fg-3"}`}>{formatDay(p.dueDate)}</p>
                      ) : null}
                    </div>
                    <div className="hidden items-center gap-2 md:flex">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-fill" role="progressbar" aria-valuenow={p.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${p.name} progress`}>
                        <div className="h-full rounded-full bg-fg transition-[width] duration-300" style={{ width: `${p.progress}%` }} />
                      </div>
                      <span className="num w-8 text-right text-xs text-fg-2">{p.progress}%</span>
                    </div>
                    <div className="justify-self-end">
                      <Pill tone={STATUS_TONE[p.status]}>{titleCase(p.status)}</Pill>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <ProjectSheet project={editing} onClose={() => setEditing(null)} />
    </>
  );
}

function ProjectSheet({ project, onClose }: { project: Project | null | "new"; onClose: () => void }) {
  const create = useMutation(api.projects.create);
  const update = useMutation(api.projects.update);
  const remove = useMutation(api.projects.remove);
  const [busy, setBusy] = useState(false);
  const isNew = project === "new";
  const p = project && project !== "new" ? project : null;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const common = {
      name: String(data.get("name")).trim(),
      workstream: String(data.get("workstream")) as Workstream,
      status: String(data.get("status")) as Status,
      owner: String(data.get("owner")).trim(),
      progress: Number(data.get("progress")),
      summary: String(data.get("summary")).trim(),
      nextMilestone: String(data.get("nextMilestone")).trim(),
      dueDate: String(data.get("dueDate") ?? "") || undefined,
      actor: HUMAN_ACTOR,
    };
    setBusy(true);
    try {
      if (isNew) {
        const key = String(data.get("key")).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
        await create({ key, ...common });
      } else if (p) {
        await update({ key: p.key, ...common });
      }
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={project !== null} onClose={onClose} title={isNew ? "New Project" : p?.name ?? "Project"}>
      <form key={p?._id ?? "new"} className="space-y-4" onSubmit={submit}>
        {isNew ? (
          <Field label="Key" htmlFor="pr-key" hint="Short id agents use, e.g. oct-workshop">
            <input id="pr-key" name="key" className="input font-mono" required autoComplete="off" spellCheck={false} placeholder="oct-workshop" />
          </Field>
        ) : null}
        <Field label="Name" htmlFor="pr-name">
          <input id="pr-name" name="name" className="input" required defaultValue={p?.name} autoComplete="off" placeholder="October creator workshop…" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Workstream" htmlFor="pr-ws">
            <select id="pr-ws" name="workstream" className="input" defaultValue={p?.workstream ?? "product"}>
              {WORKSTREAMS.map((w) => (
                <option key={w.key} value={w.key}>
                  {w.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status" htmlFor="pr-status">
            <select id="pr-status" name="status" className="input" defaultValue={p?.status ?? "on_track"}>
              <option value="on_track">On track</option>
              <option value="at_risk">At risk</option>
              <option value="blocked">Blocked</option>
              <option value="shipped">Shipped</option>
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Owner" htmlFor="pr-owner">
            <input id="pr-owner" name="owner" className="input" required defaultValue={p?.owner} autoComplete="off" placeholder="Cursor…" />
          </Field>
          <Field label="Progress %" htmlFor="pr-progress">
            <input id="pr-progress" name="progress" className="input num" type="number" inputMode="numeric" min={0} max={100} defaultValue={p?.progress ?? 0} autoComplete="off" />
          </Field>
        </div>
        <Field label="Summary" htmlFor="pr-summary">
          <textarea id="pr-summary" name="summary" className="textarea min-h-20" required defaultValue={p?.summary} placeholder="What this is and where it stands…" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Next milestone" htmlFor="pr-next">
            <input id="pr-next" name="nextMilestone" className="input" required defaultValue={p?.nextMilestone} autoComplete="off" placeholder="Rough cut…" />
          </Field>
          <Field label="Due" htmlFor="pr-due">
            <input id="pr-due" name="dueDate" className="input num" type="date" defaultValue={p?.dueDate ?? ""} autoComplete="off" />
          </Field>
        </div>
        <div className="flex items-center justify-between border-t border-line pt-4">
          {p ? (
            <>
              <span className="text-xs text-fg-3">
                Updated {relativeTime(p.updatedAt)} by {p.updatedBy}
              </span>
              <ConfirmButton
                label="Archive"
                confirmLabel="Confirm Archive"
                onConfirm={async () => {
                  await remove({ key: p.key, actor: HUMAN_ACTOR });
                  onClose();
                }}
              />
            </>
          ) : (
            <span />
          )}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? "Saving…" : isNew ? "Create Project" : "Save Project"}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
