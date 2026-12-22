import {
  Head,
  Stats,
  Tabs,
  Rail,
  Ring,
  Empty,
  colors,
  moneyFor,
} from "../Visuals";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet, getErrorMessage } from "../../../lib/api";
import {
  fmtInt,
  fmtMoney,
  fmtPct,
  toneForStatus,
} from "../../../lib/dashboard";
import { SectionSkeleton } from "../Skeletons";
import TanStackTable, { type DashboardColumnDef } from "../TanStackTable";
import type { DashboardFilterParams } from "../types";

function useParams(f: DashboardFilterParams) {
  return useMemo(() => {
    const p: Record<string, any> = { accountId: f.accountId, days: f.days };
    if (f.campaignId && f.campaignId !== "all") p.campaignId = f.campaignId;
    return p;
  }, [f.accountId, f.days, f.campaignId]);
}

function ErrorBox({ err }: { err: unknown }) {
  return (
    <div className="vi-tip orange" role="alert">
      <div>
        <strong>Gagal memuat data</strong>
        <p>{getErrorMessage(err)}</p>
      </div>
    </div>
  );
}

function Title({ c }: { c: any }) {
  return (
    <Head
      title={c.name}
      note={
        c.objectiveGroup === "wa"
          ? "WhatsApp"
          : c.objectiveGroup === "web"
            ? "Website"
            : c.objectiveGroup
      }
    >
      {c.status && (
        <span className={"chip " + toneForStatus(c.status)}>{c.status}</span>
      )}
    </Head>
  );
}
const freq = (v: number) =>
  v != null ? Number(v).toFixed(2).replace(".", ",") + "×" : "—";
function Shift({
  name,
  base,
  now,
  format,
}: {
  name: string;
  base: number;
  now: number;
  format: (v: number) => string;
}) {
  const max = Math.max(0, base || 0, now || 0) || 1;
  return (
    <div className="vi-slope">
      <div>
        <small>{name}</small>
        <strong>
          {format(base)} → {format(now)}
        </strong>
      </div>
      <div>
        <Rail value={base / max} color="#aac7e8" />
        <Rail value={now / max} color={colors[4]} />
      </div>
    </div>
  );
}
export function KreatifSection(f: DashboardFilterParams) {
  const [metric, setMetric] = useState("ctr");
  const [channel, setChannel] = useState("all");
  const params = useParams(f);
  const creativesQ = useQuery({
    queryKey: ["creatives", params],
    queryFn: () => apiGet<any>("/api/analytics/creatives/", params),
  });

  if (creativesQ.isLoading) return <SectionSkeleton variant="analytics" />;
  if (creativesQ.isError) return <ErrorBox err={creativesQ.error} />;

  const list = ((creativesQ.data?.creatives || []) as any[]).filter(
    (c) => channel === "all" || c.objectiveGroup === channel,
  );
  const winners = list.filter((c) => c.status === "Winner").length;
  const watch = list.filter((c) => c.status === "Pantau").length;
  const fatigued = list.filter(
    (c) => c.fatigued || c.status === "Jenuh",
  ).length;

  const cols: DashboardColumnDef<any>[] = [
    { accessorKey: "name", header: "Nama Kreatif" },
    {
      accessorKey: "objectiveGroup",
      header: "Channel",
      cell: (c) => String(c.getValue() || "—").toUpperCase(),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: (c) => (
        <span className={`chip ${toneForStatus(c.getValue() as string)}`}>
          {String(c.getValue() || "—")}
        </span>
      ),
    },
    {
      accessorKey: "spendMinor",
      header: "Belanja",
      cell: (c) =>
        fmtMoney(c.getValue() as number, f.currency, f.currencyOffset),
    },
    {
      accessorKey: "results",
      header: "Hasil",
      cell: (c) => fmtInt(c.getValue() as number),
    },
    {
      accessorKey: "costPerResultMinor",
      header: "Biaya / Hasil",
      cell: (c) =>
        fmtMoney(c.getValue() as number, f.currency, f.currencyOffset),
    },
    {
      accessorKey: "ctr",
      header: "CTR",
      cell: (c) => fmtPct(c.getValue() as number),
    },
    {
      accessorKey: "frequency",
      header: "Frekuensi",
      cell: (c) =>
        c.getValue() != null ? Number(c.getValue()).toFixed(2) : "—",
    },
  ];

  const money = moneyFor(f);
  const ranked = [...list].sort(
    (a, b) => (b[metric] ?? -1) - (a[metric] ?? -1),
  );
  const max = Math.max(0, ...list.map((c) => c[metric] || 0)) || 1;
  const options: Record<string, string> = {
    ctr: "CTR",
    spendMinor: "Belanja",
    results: "Hasil",
  };
  return (
    <div className="vi-widget">
      <Tabs
        label="Jalur iklan"
        options={{ all: "Semua jalur", web: "Website", wa: "WhatsApp" }}
        active={channel}
        choose={setChannel}
      />
      <div className={"vi-tip " + (fatigued ? "orange" : "")}>
        <div>
          <strong>
            {fatigued
              ? fatigued + " materi terindikasi jenuh"
              : "Kinerja materi iklan"}
          </strong>
          <p>
            {list.length} materi · {winners} Winner · {watch} Pantau ·{" "}
            {creativesQ.data?.period?.label}
          </p>
        </div>
        <a className="vi-link" href="/dashboard/kejenuhan">
          Lihat kejenuhan ›
        </a>
      </div>
      <section className="vi-box">
        <Head
          title="Kinerja materi iklan"
          note="Panjang bar dibandingkan dengan nilai tertinggi pada pilihan ini."
        >
          <Tabs
            label="Urutkan materi"
            options={options}
            active={metric}
            choose={setMetric}
          />
        </Head>
      </section>
      {!ranked.length && <Empty />}
      <div className="vi-grid">
        {ranked.map((c) => (
          <article className="vi-box" key={c.creativeId || c.name}>
            <Title c={c} />
            <div className="vi-compare">
              <div className="vi-row">
                <small>{options[metric]}</small>
                <strong>
                  {metric === "ctr"
                    ? fmtPct(c.ctr, 1)
                    : metric === "results"
                      ? fmtInt(c.results)
                      : money(c.spendMinor)}
                </strong>
              </div>
              <Rail
                value={c[metric] / max}
                color={c[metric] === max ? colors[1] : colors[0]}
              />
            </div>
            <Stats
              items={{
                Belanja: money(c.spendMinor),
                Hasil: fmtInt(c.results),
                "Biaya / hasil": money(c.costPerResultMinor),
              }}
            />
            <details>
              <summary>Lihat rincian</summary>
              <Stats
                items={{
                  CTR: fmtPct(c.ctr),
                  Frekuensi: freq(c.frequency),
                  ROAS: c.roas == null ? "—" : c.roas + "×",
                }}
              />
              {c.note && <p className="vi-note">{c.note}</p>}
            </details>
          </article>
        ))}
      </div>
      <details className="vi-box">
        <summary>Daftar materi kreatif</summary>
        <TanStackTable
          data={list}
          columns={cols}
          pageSize={12}
          searchPlaceholder="Cari nama kreatif atau status..."
          searchKeys={["name", "status", "objectiveGroup"]}
        />
      </details>
    </div>
  );
}
export function KejenuhanSection(f: DashboardFilterParams) {
  const [status, setStatus] = useState("all");
  const params = useParams(f);
  const fatigueQ = useQuery({
    queryKey: ["fatigue", params],
    queryFn: () => apiGet<any>("/api/analytics/creatives/fatigue", params),
  });

  if (fatigueQ.isLoading) return <SectionSkeleton variant="analytics" />;
  if (fatigueQ.isError) return <ErrorBox err={fatigueQ.error} />;

  const list = (fatigueQ.data?.creatives || []) as Array<any>;

  const cols: DashboardColumnDef<any>[] = [
    { accessorKey: "name", header: "Kreatif" },
    {
      accessorKey: "status",
      header: "Status",
      cell: (c) => (
        <span className={`chip ${toneForStatus(c.getValue() as string)}`}>
          {String(c.getValue() || "—")}
        </span>
      ),
    },
    {
      accessorKey: "drop",
      header: "Penurunan CTR",
      cell: (c) => fmtPct(c.getValue() as number),
    },
    {
      id: "ctrShift",
      header: "CTR Awal → Kini",
      cell: (c) =>
        `${fmtPct(c.row.original.base?.ctr)} → ${fmtPct(c.row.original.now?.ctr)}`,
    },
    {
      id: "freqShift",
      header: "Frekuensi Awal → Kini",
      cell: (c) =>
        `${Number(c.row.original.frequency?.base || 0).toFixed(2)} → ${Number(
          c.row.original.frequency?.now || 0,
        ).toFixed(2)}`,
    },
    {
      accessorKey: "consecutiveDays",
      header: "Hari berturut",
      cell: (c) => `${fmtInt(c.getValue() as number)} hari`,
    },
  ];

  const options: Record<string, string> = { all: "Semua · " + list.length };
  for (const key of new Set(list.map((c) => c.status || "Belum dinilai"))) {
    options[key] =
      key +
      " · " +
      list.filter((c) => (c.status || "Belum dinilai") === key).length;
  }
  const filtered = list
    .filter((c) => status === "all" || (c.status || "Belum dinilai") === status)
    .sort((a, b) => (b.drop ?? -1) - (a.drop ?? -1));
  const first = filtered[0];
  return (
    <div className="vi-widget">
      {first?.drop > 0 && (
        <div className="vi-tip orange">
          <div>
            <strong>
              {first.name} · CTR turun {fmtPct(first.drop, 1)}
            </strong>
            <p>
              Bandingkan frekuensi dan biaya per hasil sebelum mengganti materi.
            </p>
          </div>
        </div>
      )}
      <section className="vi-box">
        <Head
          title="Kejenuhan kreatif"
          note="Bar muda menunjukkan periode awal. Bar pekat menunjukkan kondisi terkini."
        >
          <Tabs
            options={options}
            label="Status kejenuhan"
            active={status}
            choose={setStatus}
          />
        </Head>
      </section>
      {!filtered.length && <Empty />}
      <div className="vi-grid">
        {filtered.map((c) => (
          <article className="vi-box" key={c.creativeId || c.name}>
            <Title c={c} />
            <strong className="vi-total">
              {c.drop == null
                ? "CTR belum terukur"
                : c.drop === 0
                  ? "CTR tetap"
                  : (c.drop > 0 ? "CTR turun " : "CTR naik ") +
                    fmtPct(Math.abs(c.drop), 1)}
            </strong>
            <Shift
              name="CTR tautan"
              base={c.base?.ctr}
              now={c.now?.ctr}
              format={(v) => fmtPct(v, 1)}
            />
            <Shift
              name="Frekuensi"
              base={c.frequency?.base}
              now={c.frequency?.now}
              format={freq}
            />
            {(c.base?.costPerResultMinor != null ||
              c.now?.costPerResultMinor != null) && (
              <Shift
                name="Biaya / hasil"
                base={c.base?.costPerResultMinor}
                now={c.now?.costPerResultMinor}
                format={moneyFor(f)}
              />
            )}
            <details>
              <summary>Lihat rincian</summary>
              <p className="vi-note">
                {c.note} Durasi sinyal · {fmtInt(c.consecutiveDays)} hari
              </p>
            </details>
          </article>
        ))}
      </div>
      <details className="vi-box">
        <summary>Rincian kejenuhan kreatif</summary>
        <TanStackTable
          data={list}
          columns={cols}
          pageSize={12}
          searchPlaceholder="Cari kreatif atau status..."
          searchKeys={["name", "status"]}
        />
      </details>
    </div>
  );
}
export function KualitasSection(f: DashboardFilterParams) {
  const [order, setOrder] = useState("hotRate");
  const params = useParams(f);
  const qualityQ = useQuery({
    queryKey: ["creative-quality", params],
    queryFn: () => apiGet<any>("/api/analytics/creatives/lead-quality", params),
  });

  if (qualityQ.isLoading) return <SectionSkeleton variant="analytics" />;
  if (qualityQ.isError) return <ErrorBox err={qualityQ.error} />;

  const rows = (qualityQ.data?.rows || []) as Array<any>;

  const cols: DashboardColumnDef<any>[] = [
    { accessorKey: "name", header: "Kreatif" },
    {
      accessorKey: "costPerConversationMinor",
      header: "Biaya / Percakapan",
      cell: (c) =>
        fmtMoney(c.getValue() as number, f.currency, f.currencyOffset),
    },
    {
      accessorKey: "hotLeads",
      header: "Hot Lead",
      cell: (c) => fmtInt(c.getValue() as number),
    },
    {
      accessorKey: "assessedMatureLeads",
      header: "Lead Matang",
      cell: (c) => fmtInt(c.getValue() as number),
    },
    {
      accessorKey: "hotRate",
      header: "Hot Rate",
      cell: (c) => fmtPct(c.getValue() as number | null),
    },
    {
      accessorKey: "note",
      header: "Catatan",
      cell: (c) => c.getValue() || "—",
    },
  ];

  const money = moneyFor(f);
  return (
    <div className="vi-widget">
      <div className="vi-tip">
        <div>
          <strong>
            {rows.filter((r) => r.hotRate != null).length} materi dengan rasio
            Hot terukur
          </strong>
          <p>
            {qualityQ.data?.period?.label} · Rasio dihitung dari lead matang
            yang sudah dinilai.
          </p>
        </div>
        <a className="vi-link" href="/dashboard/lead">
          Lihat lead ›
        </a>
      </div>
      <Tabs
        label="Urutkan kualitas"
        options={{ hotRate: "Rasio Hot", hotLeads: "Jumlah Hot" }}
        active={order}
        choose={setOrder}
      />
      {!rows.length && <Empty />}
      <div className="vi-grid">
        {[...rows]
          .sort((a, b) => (b[order] ?? -1) - (a[order] ?? -1))
          .map((r) => (
            <article key={r.creativeId || r.name} className="vi-box">
              <Title c={r} />
              <div className="vi-focus">
                <Ring value={r.hotRate} color={colors[1]} caption="rasio Hot" />
                <div>
                  <strong>
                    {fmtInt(r.hotLeads)} Hot dari{" "}
                    {fmtInt(r.assessedMatureLeads)} lead matang
                  </strong>
                  <small>{r.note}</small>
                </div>
              </div>
              <Stats
                items={{
                  "Biaya / chat": money(r.costPerConversationMinor),
                  ...(r.costPerHotLeadMinor != null
                    ? { "Biaya / Hot": money(r.costPerHotLeadMinor) }
                    : {}),
                }}
              />
            </article>
          ))}
      </div>
      <details className="vi-box">
        <summary>Rincian kualitas lead</summary>
        <TanStackTable
          data={rows}
          columns={cols}
          pageSize={12}
          searchPlaceholder="Cari kreatif..."
          searchKeys={["name", "note"]}
        />
      </details>
    </div>
  );
}
export function BandingkanSection(f: DashboardFilterParams) {
  const params = useParams(f);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [metric, setMetric] = useState<
    "results" | "ctr" | "costPerResultMinor"
  >("results");

  const creativesQ = useQuery({
    queryKey: ["creatives", params],
    queryFn: () => apiGet<any>("/api/analytics/creatives/", params),
  });

  if (creativesQ.isLoading) return <SectionSkeleton variant="analytics" />;
  if (creativesQ.isError) return <ErrorBox err={creativesQ.error} />;

  const list = (creativesQ.data?.creatives || []) as Array<any>;
  const query = searchQuery.trim().toLowerCase();
  const matchingCreatives = query
    ? list.filter((c) => String(c.name ?? "").toLowerCase().includes(query))
    : list;
  const activeIds =
    selectedIds.length > 0
      ? selectedIds
      : list.slice(0, 3).map((c) => c.creativeId);
  const compared = list.filter((c) => activeIds.includes(c.creativeId));

  function toggleId(id: string) {
    setSelectedIds((prev) => {
      const base = prev.length
        ? prev
        : list.slice(0, 3).map((c) => c.creativeId);
      if (base.includes(id)) {
        return base.length > 1 ? base.filter((x) => x !== id) : base;
      }
      if (base.length >= 5) {
        f.onNotify("Maksimal 5 kreatif untuk perbandingan");
        return base;
      }
      return [...base, id];
    });
  }

  const cols: DashboardColumnDef<any>[] = [
    { accessorKey: "name", header: "Kreatif" },
    {
      accessorKey: "status",
      header: "Status",
      cell: (c) => (
        <span className={`chip ${toneForStatus(c.getValue() as string)}`}>
          {String(c.getValue() || "—")}
        </span>
      ),
    },
    {
      accessorKey: "spendMinor",
      header: "Belanja",
      cell: (c) =>
        fmtMoney(c.getValue() as number, f.currency, f.currencyOffset),
    },
    {
      accessorKey: "results",
      header: "Hasil",
      cell: (c) => fmtInt(c.getValue() as number),
    },
    {
      accessorKey: "costPerResultMinor",
      header: "Biaya / Hasil",
      cell: (c) =>
        fmtMoney(c.getValue() as number, f.currency, f.currencyOffset),
    },
    {
      accessorKey: "ctr",
      header: "CTR",
      cell: (c) => fmtPct(c.getValue() as number),
    },
    {
      accessorKey: "roas",
      header: "ROAS",
      cell: (c) =>
        c.getValue() != null ? Number(c.getValue()).toFixed(2) + "x" : "—",
    },
  ];

  const money = moneyFor(f);
  const metrics = [
    { key: "results", name: "Jumlah hasil", format: fmtInt },
    { key: "ctr", name: "CTR tautan", format: (v: number) => fmtPct(v, 1) },
    { key: "costPerResultMinor", name: "Biaya / hasil", format: money },
    { key: "spendMinor", name: "Belanja", format: money },
  ].sort((a, b) => Number(b.key === metric) - Number(a.key === metric));
  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section className="vi-box">
        <div className="vi-head">
          <div>
            <h2>Pilih hingga 5 materi kreatif</h2>
            <p>{compared.length} kreatif terpilih untuk dibandingkan</p>
          </div>
          <select
            className="select-control"
            value={metric}
            onChange={(e) => setMetric(e.target.value as any)}
            aria-label="Pilih metrik grafik perbandingan"
          >
            <option value="results">Jumlah hasil</option>
            <option value="ctr">CTR (%)</option>
            <option value="costPerResultMinor">
              Biaya per hasil ({f.currency})
            </option>
          </select>
        </div>

        <input
          type="search"
          className="search-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari materi kreatif…"
          aria-label="Cari materi kreatif"
          style={{
            width: "100%",
            boxSizing: "border-box",
            border: "1px solid var(--border)",
            borderRadius: 9,
            padding: "8px 12px",
            background: "#fff",
          }}
        />
        <div
          role="group"
          aria-label="Pilih materi kreatif untuk dibandingkan"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            maxHeight: 280,
            overflowY: "auto",
            padding: 2,
          }}
        >
          {matchingCreatives.length ? (
            matchingCreatives.map((c) => {
              const checked = activeIds.includes(c.creativeId);
              return (
                <button
                  key={c.creativeId}
                  type="button"
                  className={checked ? "button primary" : "button"}
                  aria-pressed={checked}
                  onClick={() => toggleId(c.creativeId)}
                >
                  {c.name}
                </button>
              );
            })
          ) : (
            <p role="status">
              {query
                ? "Tidak ada materi kreatif yang cocok."
                : "Tidak ada materi kreatif tersedia."}
            </p>
          )}
        </div>
      </section>
      {!compared.length ? (
        <Empty />
      ) : (
        <div className="vi-grid vi-two">
          {metrics.map((m) => {
            const max = Math.max(0, ...compared.map((c) => c[m.key] || 0)) || 1;
            const cheaper = m.key === "costPerResultMinor";
            return (
              <section key={m.key} className="vi-box">
                <Head
                  title={m.name}
                  note={
                    cheaper
                      ? "Makin rendah makin hemat."
                      : "Diurutkan dari nilai tertinggi."
                  }
                />
                {[...compared]
                  .sort((a, b) =>
                    a[m.key] == null
                      ? b[m.key] == null
                        ? 0
                        : 1
                      : b[m.key] == null
                        ? -1
                        : (a[m.key] - b[m.key]) * (cheaper ? 1 : -1),
                  )
                  .map((c) => (
                    <div key={c.creativeId} className="vi-compare">
                      <div className="vi-row">
                        <span>{c.name}</span>
                        <strong>{m.format(c[m.key])}</strong>
                      </div>
                      <Rail
                        value={c[m.key] / max}
                        color={colors[compared.indexOf(c)]}
                      />
                    </div>
                  ))}
              </section>
            );
          })}
        </div>
      )}
      <details className="vi-box">
        <summary>Rincian perbandingan</summary>
        <TanStackTable
          data={compared}
          columns={cols}
          pageSize={5}
          searchPlaceholder="Cari di daftar terpilih..."
          searchKeys={["name", "status"]}
        />
      </details>
    </div>
  );
}
