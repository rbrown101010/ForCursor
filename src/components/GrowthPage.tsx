import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { HUMAN_ACTOR } from "../lib/actor";
import { formatDay, formatNumber, formatPercentChange, todayString } from "../lib/format";
import { Field, SectionHeading } from "./ui";

const PLATFORM_LABEL: Record<string, string> = {
  youtube: "YouTube",
  x: "X",
  tiktok: "TikTok",
  instagram: "Instagram",
  linkedin: "LinkedIn",
};

export function GrowthPage() {
  return (
    <>
      <SectionHeading title="Growth" description="Agent Native sign-ups and social views. Feed logs these daily; you can correct any day by hand." />
      <div className="space-y-6">
        <Signups />
        <SocialViews />
      </div>
    </>
  );
}

function Signups() {
  const summary = useQuery(api.signups.summary);
  const rows = useQuery(api.signups.list, { days: 30 });
  const record = useMutation(api.signups.record);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const count = Number(data.get("count"));
    if (!Number.isFinite(count)) return;
    setBusy(true);
    try {
      await record({
        count,
        day: String(data.get("day") || todayString()),
        mode: data.get("mode") === "set" ? "set" : "add",
        actor: HUMAN_ACTOR,
      });
      form.reset();
    } finally {
      setBusy(false);
    }
  };

  const change = summary ? formatPercentChange(summary.last7, summary.prior7) : null;

  return (
    <section aria-labelledby="signups-heading" className="card">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <h2 id="signups-heading" className="text-sm font-semibold">
            Sign-ups
          </h2>
          <p className="text-[13px] text-fg-2">Agent Native accounts created per day.</p>
        </div>
        <dl className="flex gap-6">
          <Stat label="Total" value={summary ? formatNumber(summary.total) : "—"} />
          <Stat label="Last 7 days" value={summary ? formatNumber(summary.last7) : "—"} sub={change ?? undefined} up={summary ? summary.last7 >= summary.prior7 : true} />
          <Stat label="Last 30 days" value={summary ? formatNumber(summary.last30) : "—"} />
          <Stat label={summary?.latestDay ? formatDay(summary.latestDay) : "Latest"} value={summary ? formatNumber(summary.latestCount) : "—"} />
        </dl>
      </header>
      <div className="grid gap-6 p-5 lg:grid-cols-[1fr_280px]">
        <Bars data={(rows ?? []).map((r) => ({ label: formatDay(r.day), value: r.count }))} ariaLabel="Daily sign-ups, last 30 days" />
        <form className="space-y-3" onSubmit={submit}>
          <h3 className="text-[13px] font-medium">Log sign-ups</h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Count" htmlFor="su-count">
              <input id="su-count" name="count" className="input num" type="number" inputMode="numeric" required min={0} autoComplete="off" placeholder="42" />
            </Field>
            <Field label="Day" htmlFor="su-day">
              <input id="su-day" name="day" className="input num" type="date" defaultValue={todayString()} autoComplete="off" />
            </Field>
          </div>
          <Field label="Mode" htmlFor="su-mode">
            <select id="su-mode" name="mode" className="input" defaultValue="add">
              <option value="add">Add to the day’s total</option>
              <option value="set">Set the day’s total</option>
            </select>
          </Field>
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? "Saving…" : "Save Sign-ups"}
          </button>
        </form>
      </div>
    </section>
  );
}

function SocialViews() {
  const summary = useQuery(api.social.summary);
  const record = useMutation(api.social.record);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const views = Number(data.get("views"));
    if (!Number.isFinite(views)) return;
    setBusy(true);
    try {
      await record({
        platform: String(data.get("platform")) as "youtube" | "x" | "tiktok" | "instagram" | "linkedin",
        views,
        day: String(data.get("day") || todayString()),
        mode: data.get("mode") === "add" ? "add" : "set",
        actor: HUMAN_ACTOR,
      });
      form.reset();
    } finally {
      setBusy(false);
    }
  };

  const change = summary ? formatPercentChange(summary.last7, summary.prior7) : null;
  const total30 = summary?.last30 ?? 0;

  return (
    <section aria-labelledby="views-heading" className="card">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <h2 id="views-heading" className="text-sm font-semibold">
            Social views
          </h2>
          <p className="text-[13px] text-fg-2">Daily views across every platform.</p>
        </div>
        <dl className="flex gap-6">
          <Stat label="Last 7 days" value={summary ? formatNumber(summary.last7, "compact") : "—"} sub={change ?? undefined} up={summary ? summary.last7 >= summary.prior7 : true} />
          <Stat label="Last 30 days" value={summary ? formatNumber(summary.last30, "compact") : "—"} />
          <Stat label="Daily avg (30d)" value={summary && summary.daily.length ? formatNumber(summary.last30 / summary.daily.length, "compact") : "—"} />
        </dl>
      </header>
      <div className="grid gap-6 p-5 lg:grid-cols-[1fr_280px]">
        <div className="space-y-5">
          <Bars data={(summary?.daily ?? []).map((d) => ({ label: formatDay(d.day), value: d.views }))} ariaLabel="Daily views, last 30 days" />
          <table className="w-full text-[13px]">
            <thead className="text-left text-xs text-fg-2">
              <tr className="border-b border-line">
                <th className="py-1.5 font-medium">Platform</th>
                <th className="num py-1.5 text-right font-medium">7d</th>
                <th className="num py-1.5 text-right font-medium">30d</th>
                <th className="py-1.5 pl-6 font-medium">Share</th>
              </tr>
            </thead>
            <tbody>
              {(summary?.byPlatform ?? []).map((p) => {
                const share = total30 ? (p.last30 / total30) * 100 : 0;
                return (
                  <tr key={p.platform} className="border-b border-line last:border-0">
                    <td className="py-2 font-medium" translate="no">
                      {PLATFORM_LABEL[p.platform] ?? p.platform}
                    </td>
                    <td className="num py-2 text-right">{formatNumber(p.last7)}</td>
                    <td className="num py-2 text-right">{formatNumber(p.last30)}</td>
                    <td className="py-2 pl-6">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-full max-w-40 overflow-hidden rounded-full bg-fill">
                          <div className="h-full rounded-full bg-fg" style={{ width: `${share}%` }} />
                        </div>
                        <span className="num w-10 text-right text-xs text-fg-2">{share.toFixed(0)}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <form className="space-y-3" onSubmit={submit}>
          <h3 className="text-[13px] font-medium">Record views</h3>
          <Field label="Platform" htmlFor="sv-platform">
            <select id="sv-platform" name="platform" className="input" defaultValue="youtube">
              {Object.entries(PLATFORM_LABEL).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Views" htmlFor="sv-views">
              <input id="sv-views" name="views" className="input num" type="number" inputMode="numeric" required min={0} autoComplete="off" placeholder="120000" />
            </Field>
            <Field label="Day" htmlFor="sv-day">
              <input id="sv-day" name="day" className="input num" type="date" defaultValue={todayString()} autoComplete="off" />
            </Field>
          </div>
          <Field label="Mode" htmlFor="sv-mode">
            <select id="sv-mode" name="mode" className="input" defaultValue="set">
              <option value="set">Set the day’s total</option>
              <option value="add">Add to the day’s total</option>
            </select>
          </Field>
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? "Saving…" : "Save Views"}
          </button>
        </form>
      </div>
    </section>
  );
}

function Stat({ label, value, sub, up = true }: { label: string; value: string; sub?: string; up?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-fg-2">{label}</dt>
      <dd className="flex items-baseline gap-1.5">
        <span className="num text-lg font-semibold tracking-tight">{value}</span>
        {sub ? <span className={`num text-xs ${up ? "text-green" : "text-red"}`}>{sub}</span> : null}
      </dd>
    </div>
  );
}

export function Bars({ data, ariaLabel, height = 140 }: { data: Array<{ label: string; value: number }>; ariaLabel: string; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const [hover, setHover] = useState<number | null>(null);
  const active = hover !== null ? data[hover] : null;
  return (
    <figure aria-label={ariaLabel} className="min-w-0">
      <div className="mb-1 flex h-4 items-center justify-between text-xs text-fg-3">
        <span className="num">{active ? `${active.label} · ${formatNumber(active.value)}` : data.length ? `${data[0].label} – ${data[data.length - 1].label}` : ""}</span>
        <span className="num">max {formatNumber(max, "compact")}</span>
      </div>
      <div className="flex items-end gap-[3px] rounded-md border border-line bg-fill/60 px-2 pt-2" style={{ height }} onMouseLeave={() => setHover(null)}>
        {data.map((d, i) => (
          <div
            key={i}
            className="flex h-full min-w-0 flex-1 items-end"
            onMouseEnter={() => setHover(i)}
            title={`${d.label}: ${formatNumber(d.value)}`}
          >
            <div
              className={`w-full rounded-t-[2px] transition-colors duration-150 ${hover === i ? "bg-blue" : "bg-fg"}`}
              style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }}
            />
          </div>
        ))}
        {data.length === 0 ? <p className="w-full pb-4 text-center text-xs text-fg-3">No data yet.</p> : null}
      </div>
    </figure>
  );
}
