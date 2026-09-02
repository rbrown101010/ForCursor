import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { AGENTS, isAgent } from "../lib/actor";
import { buildAgentPrompt, convexUrl, FUNCTIONS } from "../lib/agentPrompt";
import { relativeTime } from "../lib/format";
import skillMarkdown from "../../SKILL.md?raw";
import { Markdown } from "./Markdown";
import { Avatar, CopyButton, Pill, SectionHeading } from "./ui";

type View = "prompt" | "skill" | "functions";

export function AgentsPage() {
  const [agent, setAgent] = useState<string>(AGENTS[0].name);
  const [view, setView] = useState<View>("prompt");
  const activity = useQuery(api.activity.recent, { limit: 60 });
  const prompt = buildAgentPrompt(agent);

  return (
    <>
      <SectionHeading
        title="Agents"
        description="Every agent edits the same Convex tables as the UI. Copy the prompt, paste it into the agent, and watch the board change."
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <section className="card overflow-hidden">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-2.5">
            <div className="flex items-center gap-1" role="tablist" aria-label="Agent docs">
              {(
                [
                  ["prompt", "Agent Prompt"],
                  ["skill", "SKILL.md"],
                  ["functions", "Functions"],
                ] as Array<[View, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={view === id}
                  className={`focus-ring rounded-md px-2.5 py-1 text-[13px] transition-colors duration-150 hover:bg-fill ${view === id ? "bg-fill font-medium text-fg" : "text-fg-2"}`}
                  onClick={() => setView(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            {view === "prompt" ? (
              <div className="flex items-center gap-2">
                <label className="sr-only" htmlFor="agent-name">
                  Agent
                </label>
                <select id="agent-name" name="agent" className="input w-36" value={agent} onChange={(e) => setAgent(e.target.value)}>
                  {AGENTS.map((a) => (
                    <option key={a.name} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <CopyButton text={prompt} label="Copy Prompt" />
              </div>
            ) : view === "skill" ? (
              <CopyButton text={skillMarkdown} label="Copy SKILL.md" />
            ) : null}
          </header>

          {view === "prompt" ? (
            <pre className="max-h-[70vh] overflow-auto p-4 font-mono text-[12px] leading-relaxed whitespace-pre-wrap break-words">{prompt}</pre>
          ) : view === "skill" ? (
            <div className="max-h-[70vh] overflow-auto p-6">
              <Markdown source={skillMarkdown.replace(/^---[\s\S]*?---\s*/, "")} />
            </div>
          ) : (
            <div className="max-h-[70vh] overflow-auto p-4">
              <p className="mb-3 text-[13px] text-fg-2">
                Deployment <code className="rounded border border-line bg-fill px-1 font-mono text-xs" translate="no">{convexUrl}</code>. Call queries at{" "}
                <code className="font-mono text-xs">/api/query</code> and mutations at <code className="font-mono text-xs">/api/mutation</code>.
              </p>
              {FUNCTIONS.map((g) => (
                <div key={g.group} className="mb-4">
                  <h3 className="mb-1.5 text-xs font-medium uppercase tracking-wide text-fg-2">{g.group}</h3>
                  <ul className="divide-y divide-line rounded-md border border-line">
                    {g.items.map((f) => (
                      <li key={f.name} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-3 py-2">
                        <code className="font-mono text-[12.5px] font-medium" translate="no">
                          {f.name}
                        </code>
                        <Pill tone={f.kind === "query" ? "blue" : "purple"}>{f.kind}</Pill>
                        <span className="min-w-0 basis-full text-xs text-fg-2 break-words sm:basis-auto sm:flex-1">{f.about}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <section className="card p-4">
            <h2 className="text-sm font-semibold">The swarm</h2>
            <ul className="mt-2 divide-y divide-line">
              {AGENTS.map((a) => (
                <li key={a.name} className="flex items-center gap-2.5 py-2">
                  <Avatar name={a.name} size={22} />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium">{a.name}</p>
                    <p className="truncate text-xs text-fg-2">{a.role}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="card">
            <header className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <h2 className="text-sm font-semibold">Activity</h2>
              <span className="text-xs text-fg-3">live</span>
            </header>
            <ol className="max-h-[52vh] divide-y divide-line overflow-y-auto" aria-live="polite">
              {(activity ?? []).map((a) => (
                <li key={a._id} className="flex gap-2.5 px-4 py-2.5">
                  <Avatar name={a.actor} size={18} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] leading-snug break-words">
                      <span className={`font-medium ${isAgent(a.actor) ? "text-purple" : ""}`}>{a.actor}</span> {a.summary}
                    </p>
                    <p className="num mt-0.5 text-xs text-fg-3">
                      {a.action} · {relativeTime(a.at)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </>
  );
}
