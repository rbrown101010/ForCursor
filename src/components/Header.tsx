import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { relativeTime } from "../lib/format";
import { ConfirmButton } from "./ui";

export const TABS = [
  { id: "board", label: "Board" },
  { id: "partnerships", label: "Partnerships" },
  { id: "whiteboard", label: "Whiteboard" },
  { id: "growth", label: "Growth" },
  { id: "inbox", label: "Inbox" },
  { id: "projects", label: "Projects" },
  { id: "agents", label: "Agents" },
] as const;

export type Tab = (typeof TABS)[number]["id"];

export function Header({ tab, onTabChange }: { tab: Tab; onTabChange: (t: Tab) => void }) {
  const activity = useQuery(api.activity.recent, { limit: 1 });
  const reset = useMutation(api.seed.reset);
  const last = activity?.[0];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-12 w-full max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <a href="/" className="focus-ring flex items-center gap-2.5 rounded-md" aria-label="Agent Native HQ home">
            <svg width="20" height="20" viewBox="0 0 32 32" aria-hidden="true">
              <path d="M6 25 L16 6 L26 25 Z" fill="#171717" />
            </svg>
          </a>
          <span className="text-fg-3" aria-hidden="true">
            /
          </span>
          <span className="truncate text-sm font-medium" translate="no">
            agent-native
          </span>
          <span className="text-fg-3" aria-hidden="true">
            /
          </span>
          <span className="truncate text-sm font-medium">HQ</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 text-xs text-fg-2 sm:inline-flex" aria-live="polite">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-green opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-green" />
            </span>
            Live
            {last ? (
              <span className="text-fg-3">
                · {last.actor} {last.summary.length > 44 ? last.summary.slice(0, 44) + "…" : last.summary}{" "}
                {relativeTime(last.at)}
              </span>
            ) : null}
          </span>
          <ConfirmButton
            label="Reset Demo"
            confirmLabel="Confirm Reset"
            className="btn-ghost"
            onConfirm={() => reset({})}
          />
          <a
            href="https://github.com/rbrown101010/agent-native-dashboard"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary hidden sm:inline-flex"
          >
            GitHub
          </a>
        </div>
      </div>

      <nav aria-label="Sections" className="mx-auto w-full max-w-[1400px] overflow-x-auto px-2 sm:px-4">
        <ul className="flex items-center">
          {TABS.map((t) => {
            const active = t.id === tab;
            return (
              <li key={t.id} className="relative">
                <button
                  type="button"
                  aria-current={active ? "page" : undefined}
                  className={`focus-ring relative m-1 rounded-md px-3 py-1.5 text-[13px] transition-colors duration-150 hover:bg-fill hover:text-fg ${
                    active ? "text-fg" : "text-fg-2"
                  }`}
                  onClick={() => onTabChange(t.id)}
                >
                  {t.label}
                </button>
                {active ? <span className="absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-fg" aria-hidden="true" /> : null}
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
