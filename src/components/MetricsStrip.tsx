import { useState, type KeyboardEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { ChevronDown, Pencil } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { HUMAN_ACTOR } from "../lib/actor";
import { formatDelta, formatMetric, formatNumber, formatPercentChange, relativeTime } from "../lib/format";
import { Pill } from "./ui";

export function MetricsStrip() {
  const metrics = useQuery(api.metrics.list);
  const signups = useQuery(api.signups.summary);
  const social = useQuery(api.social.summary);
  const watch = useQuery(api.watch.list, { status: "live" });
  const [open, setOpen] = useState(false);

  const byKey = new Map((metrics ?? []).map((m) => [m.key, m]));
  const headline: Array<{ label: string; value: string; sub?: string; tone?: "green" | "red" | "gray" }> = [
    stat(byKey.get("cash_on_hand")),
    stat(byKey.get("runway_months")),
    stat(byKey.get("open_invoices")),
    stat(byKey.get("pipeline_value")),
    {
      label: "Sign-ups (7d)",
      value: signups ? formatNumber(signups.last7) : "—",
      sub: signups ? formatPercentChange(signups.last7, signups.prior7) ?? undefined : undefined,
      tone: signups && signups.last7 >= signups.prior7 ? "green" : "red",
    },
    {
      label: "Views (7d)",
      value: social ? formatNumber(social.last7, "compact") : "—",
      sub: social ? formatPercentChange(social.last7, social.prior7) ?? undefined : undefined,
      tone: social && social.last7 >= social.prior7 ? "green" : "red",
    },
  ];

  return (
    <section aria-label="Numbers" className="card mb-5 overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="numbers-panel"
        className="focus-ring flex w-full items-stretch text-left"
        onClick={() => setOpen((o) => !o)}
      >
        <div className="grid flex-1 grid-cols-2 divide-line sm:grid-cols-3 lg:grid-cols-6 lg:divide-x">
          {headline.map((s) => (
            <div key={s.label} className="min-w-0 px-4 py-3">
              <p className="truncate text-xs text-fg-2">{s.label}</p>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="num text-lg font-semibold tracking-tight">{s.value}</span>
                {s.sub ? <span className={`num text-xs ${s.tone === "red" ? "text-red" : s.tone === "green" ? "text-green" : "text-fg-3"}`}>{s.sub}</span> : null}
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center border-l border-line px-3 text-fg-3">
          <ChevronDown size={16} aria-hidden="true" className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </div>
      </button>

      {open ? (
        <div id="numbers-panel" className="grid gap-6 border-t border-line p-4 lg:grid-cols-[1fr_1fr_320px]">
          <MetricGroup title="Finance" metrics={(metrics ?? []).filter((m) => m.group === "finance")} />
          <MetricGroup title="Pipeline" metrics={(metrics ?? []).filter((m) => m.group === "pipeline")} />
          <div>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-fg-2">Watching</h3>
            <ul className="space-y-1.5">
              {(watch ?? []).map((w) => (
                <WatchRow key={w._id} item={w} />
              ))}
              {watch && watch.length === 0 ? <li className="text-[13px] text-fg-3">Nothing live right now.</li> : null}
            </ul>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function stat(m: Doc<"metrics"> | undefined) {
  if (!m) return { label: "—", value: "—" };
  return {
    label: m.label,
    value: formatMetric(m.value, m.format, m.format === "currency" ? "compact" : "full"),
    sub: m.delta !== undefined ? formatDelta(m.delta, m.format) : m.note,
    tone: m.delta === undefined ? ("gray" as const) : (m.delta >= 0) === (m.key !== "monthly_burn") ? ("green" as const) : ("red" as const),
  };
}

function MetricGroup({ title, metrics }: { title: string; metrics: Doc<"metrics">[] }) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-fg-2">{title}</h3>
      <ul className="divide-y divide-line rounded-md border border-line">
        {metrics.map((m) => (
          <MetricRow key={m._id} metric={m} />
        ))}
      </ul>
    </div>
  );
}

function MetricRow({ metric }: { metric: Doc<"metrics"> }) {
  const upsert = useMutation(api.metrics.upsert);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(metric.value));

  const commit = () => {
    const n = Number(value);
    setEditing(false);
    if (!Number.isFinite(n) || n === metric.value) return;
    void upsert({ key: metric.key, value: n, actor: HUMAN_ACTOR });
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") commit();
    if (e.key === "Escape") {
      setValue(String(metric.value));
      setEditing(false);
    }
  };

  return (
    <li className="flex items-center justify-between gap-3 px-3 py-2">
      <div className="min-w-0">
        <p className="truncate text-[13px]">{metric.label}</p>
        <p className="truncate text-xs text-fg-3">
          {metric.delta !== undefined ? (
            <span className={metric.delta >= 0 ? "text-green" : "text-red"}>
              {formatDelta(metric.delta, metric.format)} {metric.deltaLabel}
            </span>
          ) : (
            metric.note ?? `by ${metric.updatedBy} · ${relativeTime(metric.updatedAt)}`
          )}
        </p>
      </div>
      {editing ? (
        <input
          className="input num w-32 text-right"
          type="number"
          inputMode="decimal"
          name={`metric-${metric.key}`}
          aria-label={`${metric.label} value`}
          autoFocus
          value={value}
          autoComplete="off"
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={onKey}
        />
      ) : (
        <button
          type="button"
          className="focus-ring group flex items-center gap-1.5 rounded-md px-1.5 py-0.5 hover:bg-fill"
          aria-label={`Edit ${metric.label}`}
          onClick={() => {
            setValue(String(metric.value));
            setEditing(true);
          }}
        >
          <span className="num text-sm font-medium">{formatMetric(metric.value, metric.format)}</span>
          <Pencil size={12} aria-hidden="true" className="text-fg-3 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
        </button>
      )}
    </li>
  );
}

function WatchRow({ item }: { item: Doc<"watch"> }) {
  const update = useMutation(api.watch.update);
  const tone = item.severity === "critical" ? "red" : item.severity === "attention" ? "amber" : "gray";
  return (
    <li className="flex items-start justify-between gap-2 rounded-md border border-line px-3 py-2">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <Pill tone={tone}>{item.kind}</Pill>
          <span className="num text-xs text-fg-3">{relativeTime(item.at)}</span>
        </div>
        <p className="mt-1 text-[13px] font-medium leading-snug">{item.title}</p>
        <p className="truncate text-xs text-fg-2">{item.detail}</p>
      </div>
      <button
        type="button"
        className="btn-ghost h-7 shrink-0 px-2 text-xs"
        onClick={() => void update({ watchId: item._id, status: "resolved", actor: HUMAN_ACTOR })}
      >
        Resolve
      </button>
    </li>
  );
}
