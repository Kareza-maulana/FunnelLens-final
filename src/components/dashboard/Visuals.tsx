import { useState, type ReactNode } from "react";
import { fmtInt, fmtMoney, fmtPct } from "../../lib/dashboard";
import type { DashboardFilterParams } from "./types";

export const colors = [
  "#2b6eb6",
  "#0e8487",
  "#7261af",
  "#d88d24",
  "#cb563d",
  "#5884a8",
];
export const moneyFor = (f: DashboardFilterParams) => (n: number | null) =>
  fmtMoney(n, f.currency, f.currencyOffset);
export function Head({
  title,
  note,
  children,
}: {
  title: string;
  note?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="vi-head">
      <div>
        <h2>{title}</h2>
        {note && <p>{note}</p>}
      </div>
      {children}
    </div>
  );
}
export function Tabs({
  options,
  active,
  choose,
  label,
}: {
  options: Record<string, string>;
  active: string;
  choose: (id: string) => void;
  label: string;
}) {
  return (
    <div className="vi-tabs" role="group" aria-label={label}>
      {Object.entries(options).map(([key, value]) => (
        <button
          type="button"
          key={key}
          aria-pressed={key === active}
          onClick={() => choose(key)}
        >
          {value}
        </button>
      ))}
    </div>
  );
}
export function Stats({ items }: { items: Record<string, ReactNode> }) {
  return (
    <div className="vi-stats">
      {Object.entries(items).map(([name, value]) => (
        <div key={name}>
          <small>{name}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
const percent = (v: number) => Math.min(100, Math.max(0, (v || 0) * 100)) + "%";
export function Rail({
  value,
  color = colors[0],
}: {
  value: number;
  color?: string;
}) {
  return (
    <span className="vi-rail" aria-hidden="true">
      <i style={{ width: percent(value), background: color }} />
    </span>
  );
}
export function Ring({
  value,
  label,
  caption,
  color = colors[0],
  paint,
}: {
  value?: number | null;
  label?: string;
  caption: string;
  color?: string;
  paint?: string;
}) {
  return (
    <div
      className="vi-ring"
      style={{
        background:
          paint ||
          "conic-gradient(" +
            color +
            " " +
            percent(value ?? 0) +
            ", #dfebf7 0)",
      }}
    >
      <div>
        <strong>{label ?? fmtPct(value, 1)}</strong>
        <small>{caption}</small>
      </div>
    </div>
  );
}
export function Empty({
  children = "Belum ada data untuk pilihan ini.",
}: {
  children?: ReactNode;
}) {
  return <p className="vi-note">{children}</p>;
}
type Bucket = { label: string; count: number; color?: string };
export function Distribution({
  rows,
  title,
  selected,
  choose,
  total,
  note,
}: {
  rows: Bucket[];
  title: string;
  selected?: string;
  choose?: (id: string) => void;
  total?: number;
  note?: string;
}) {
  const [local, setLocal] = useState("");
  const active = rows.find((r) => r.label === (selected ?? local));
  const sum = total ?? rows.reduce((s, r) => s + r.count, 0);
  let part = 0;
  const arcs = rows.map((r, i) => {
    const start = part;
    part += sum ? r.count / sum : 0;
    return (
      (r.color || colors[i % colors.length]) +
      " " +
      percent(start) +
      " " +
      percent(part)
    );
  });
  const paint =
    "conic-gradient(" + [...arcs, "#dfebf7 " + percent(part)].join(",") + ")";
  return (
    <section className="vi-box">
      <Head
        title={title}
        note={
          note ||
          (choose
            ? "Pilih kategori untuk menyaring daftar."
            : "Pilih kategori untuk melihat bagiannya.")
        }
      />
      {sum > 0 && rows.length ? (
        <div className="vi-distribution">
          <Ring
            paint={active ? undefined : paint}
            color={
              active
                ? active.color || colors[rows.indexOf(active) % colors.length]
                : colors[0]
            }
            value={active ? active.count / sum : 0}
            label={fmtInt(active?.count ?? sum)}
            caption={active ? fmtPct(active.count / sum, 1) : "lead"}
          />
          <div className="vi-legend">
            {rows.map((r, i) => (
              <button
                type="button"
                key={r.label}
                aria-pressed={active === r}
                onClick={() =>
                  (choose ?? setLocal)(active === r ? "" : r.label)
                }
              >
                <i
                  className="vi-dot"
                  style={{ background: r.color || colors[i % colors.length] }}
                />
                <span>{r.label}</span>
                <b>{fmtInt(r.count)}</b>
                <small>{fmtPct(r.count / sum, 1)}</small>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <Empty />
      )}
    </section>
  );
}

type Point = {
  label: string;
  value: number | null;
  previous?: number | null;
  priorLabel?: string;
};
export function Trend({
  points,
  format = fmtInt,
}: {
  points: Point[];
  format?: (v: number | null) => string;
}) {
  const [cursor, setCursor] = useState(-1);
  const index = points[cursor] ? cursor : points.length - 1;
  const point = points[index];
  if (!point || !points.some((p) => p.value != null)) return <Empty />;
  const max = Math.max(
    1,
    ...points.flatMap((p) => [p.value ?? 0, p.previous ?? 0]),
  );
  const x = (i: number) => ((i + 0.5) * 100) / points.length;
  const y = (value: number) => 94 - (value * 86) / max;
  // Keep missing observations as gaps in both lines.
  function segments(key: "value" | "previous") {
    const groups: string[][] = [];
    points.forEach((p, i) => {
      const v = p[key];
      if (v == null) return;
      if (points[i - 1]?.[key] == null) groups.push([]);
      groups.at(-1)!.push(x(i) + "," + y(v));
    });
    return groups;
  }
  return (
    <div className="vi-trend">
      <output>
        {point.label} · {format(point.value)}{" "}
        {point.previous != null &&
          " / " +
            (point.priorLabel || "Sebelumnya") +
            " · " +
            format(point.previous)}
      </output>
      <div className="vi-plot">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {[20, 45, 70, 94].map((n) => (
            <path
              key={n}
              d={"M0 " + n + "H100"}
              stroke="#dce8f5"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {segments("value").map((group, i) => (
            <g key={i}>
              <polygon
                points={
                  group[0]!.split(",")[0] +
                  ",94 " +
                  group.join(" ") +
                  " " +
                  group.at(-1)!.split(",")[0] +
                  ",94"
                }
                fill="#ddebfa"
              />
              <polyline
                points={group.join(" ")}
                fill="none"
                stroke="#266cb6"
                strokeWidth="2.4"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}
          {segments("previous").map((group, i) => (
            <polyline
              key={i}
              points={group.join(" ")}
              fill="none"
              stroke="#779dce"
              strokeDasharray="5 4"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        {points.map((p, i) => (
          <button
            type="button"
            key={i}
            aria-label={p.label + " · " + format(p.value)}
            onPointerEnter={() => setCursor(i)}
            onClick={() => setCursor(i)}
            onFocus={() => setCursor(i)}
            className={i === index ? "on" : ""}
            style={{ width: 100 / points.length + "%", left: x(i) + "%" }}
          >
            {p.value != null && <i style={{ top: y(p.value) + "%" }} />}
          </button>
        ))}
      </div>
      <div className="vi-dates">
        <span>{points[0]?.label}</span>
        <span>{points.at(-1)?.label}</span>
      </div>
    </div>
  );
}
const shortDate = (date: string) =>
  date
    ? new Date(date.slice(0, 10) + "T00:00:00").toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
      })
    : "";
export function Daily({
  summary,
  f,
}: {
  summary: any;
  f: DashboardFilterParams;
}) {
  const [metric, setMetric] = useState("clicks");
  const today = summary.series?.current || [];
  const prev = summary.series?.previous || [];
  const options: Record<string, string> = {
    clicks: "Klik",
    spendMinor: "Belanja",
    leads: "Lead",
  };
  if (today.some((d: any) => d.impressions != null))
    options.impressions = "Tayangan";
  const format = metric === "spendMinor" ? moneyFor(f) : fmtInt;
  return (
    <section className="vi-box">
      <Head
        title="Tren harian"
        note={
          prev.length
            ? "Garis putus-putus menunjukkan periode lalu."
            : summary.period?.label
        }
      >
        <Tabs
          options={options}
          label="Metrik harian"
          active={metric}
          choose={setMetric}
        />
      </Head>
      {today.length > 0 && (
        <strong className="vi-total">
          {format(
            summary.cards?.[metric === "spendMinor" ? "spend" : metric]
              ?.value ??
              (today.some((d: any) => d[metric] != null)
                ? today.reduce((s: number, d: any) => s + (d[metric] ?? 0), 0)
                : null),
          )}
        </strong>
      )}
      <Trend
        key={metric}
        points={today.map((d: any, i: number) => ({
          label: shortDate(d.date),
          value: d[metric],
          previous: prev[i]?.[metric],
          priorLabel: shortDate(prev[i]?.date),
        }))}
        format={format}
      />
    </section>
  );
}
export function Allocation({
  rows,
  f,
  previewLimit,
}: {
  rows: any[];
  f: DashboardFilterParams;
  previewLimit?: number;
}) {
  const [metric, setMetric] = useState("spendMinor");
  const [selected, setSelected] = useState("");
  const [showAll, setShowAll] = useState(false);
  const total = rows.reduce((s, d) => s + (d[metric] ?? 0), 0);
  const visibleRows =
    previewLimit != null && !showAll ? rows.slice(0, previewLimit) : rows;
  const money = moneyFor(f);
  return (
    <section className="vi-box">
      <Head
        title="Distribusi campaign"
        note="Pilih campaign untuk melihat rincian."
      >
        <Tabs
          options={{
            spendMinor: "Belanja",
            leads: "Lead",
            ...(rows.some((r) => r.clicks != null) ? { clicks: "Klik" } : {}),
          }}
          active={metric}
          choose={setMetric}
          label="Distribusi campaign"
        />
      </Head>
      {!rows.length ? (
        <Empty />
      ) : (
        <>
          {total > 0 && (
            <div className="vi-stackbar">
              {rows.map((r, i) => (
                <i
                  key={i}
                  style={{
                    width: percent(r[metric] / total),
                    background: colors[i % colors.length],
                  }}
                />
              ))}
            </div>
          )}
          <div className="vi-campaigns">
            {visibleRows.map((r, i) => {
              const key = r.campaignId || r.name;
              return (
                <button
                  className="vi-campaign"
                  key={key}
                  aria-pressed={selected === key}
                  onClick={() => setSelected(selected === key ? "" : key)}
                >
                  <i
                    className="vi-dot"
                    style={{ background: colors[i % colors.length] }}
                  />
                  <span>
                    <strong>{r.name}</strong>
                    <small>
                      {metric === "spendMinor"
                        ? fmtInt(r.leads) + " lead"
                        : money(r.spendMinor)}
                      {r.clicks != null && metric !== "clicks"
                        ? " · " + fmtInt(r.clicks) + " klik"
                        : ""}
                    </small>
                    {selected === key && (
                      <small>
                        Biaya / lead {money(r.costPerLeadMinor)} · ROAS{" "}
                        {r.roas ?? "—"} · {r.status}
                      </small>
                    )}
                  </span>
                  <span>
                    <strong>
                      {metric === "spendMinor"
                        ? money(r[metric])
                        : fmtInt(r[metric])}
                    </strong>
                    <small>{total ? fmtPct(r[metric] / total, 1) : "—"}</small>
                  </span>
                  ›
                </button>
              );
            })}
          </div>
          {previewLimit != null && rows.length > previewLimit && (
            <button
              type="button"
              className="button"
              aria-expanded={showAll}
              onClick={() => setShowAll((expanded) => !expanded)}
            >
              {showAll ? "Tampilkan lebih sedikit" : `Tampilkan semua (${rows.length})`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
