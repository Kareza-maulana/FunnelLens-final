import {
  Head,
  Ring,
  Trend,
  Stats,
  Tabs,
  Daily,
  Allocation,
  Rail,
  Distribution,
  Empty,
  moneyFor,
  colors,
} from "../Visuals";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiGet, getErrorMessage } from "../../../lib/api";
import {
  STAGE_LABELS,
  fillCrossHistory,
  fillCrossStages,
  fmtDate,
  fmtDeltaPct,
  fmtDeltaPp,
  fmtDuration,
  fmtInt,
  fmtMoney,
  fmtPct,
  sectionHref,
  toneForStatus,
  toneForTemp,
  type FunnelHistoryResponse,
  type FunnelResponse,
  type LeadItem,
} from "../../../lib/dashboard";
import { SectionSkeleton } from "../Skeletons";
import TanStackChart from "../TanStackChart";
import TanStackTable, { type DashboardColumnDef } from "../TanStackTable";
import type { DashboardFilterParams } from "../types";

function useQueryArgs(f: DashboardFilterParams, includeChannel = false) {
  return useMemo(() => {
    const p: Record<string, any> = { accountId: f.accountId, days: f.days };
    if (f.campaignId && f.campaignId !== "all") p.campaignId = f.campaignId;
    if (includeChannel) p.objectiveGroup = f.channel;
    return p;
  }, [f.accountId, f.days, f.campaignId, f.channel, includeChannel]);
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

export function RingkasanSection(f: DashboardFilterParams) {
  const qc = useQueryClient();
  const params = useQueryArgs(f, false);

  const summaryQ = useQuery({
    queryKey: ["summary", params],
    queryFn: () => apiGet<any>("/api/analytics/summary", params),
  });

  const funnelQ = useQuery({
    queryKey: ["funnel", { ...params, objectiveGroup: f.channel }],
    queryFn: async () => {
      const raw = await apiGet<FunnelResponse>("/api/analytics/funnel", {
        ...params,
        objectiveGroup: f.channel,
      });
      return fillCrossStages(raw);
    },
  });

  const insightsQ = useQuery({
    queryKey: ["insights", f.accountId],
    queryFn: () =>
      apiGet<{ items: any[] }>("/api/insights/", {
        accountId: f.accountId,
        tab: "active",
      }),
  });

  const leadsQ = useQuery({
    queryKey: ["leads-preview", f.accountId],
    queryFn: () =>
      apiGet<{ items: LeadItem[] }>("/api/leads/", {
        accountId: f.accountId,
        page_size: 5,
      }),
  });

  const reviewMutation = useMutation({
    mutationFn: async (key: string) => {
      await api.patch(
        `/api/insights/${encodeURIComponent(key)}/review`,
        { status: "ACKNOWLEDGED" },
        {
          params: { accountId: f.accountId },
          headers: { "Idempotency-Key": `review-${key}-${Date.now()}` },
        },
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["insights"] });
      f.onNotify("Insight ditandai sudah ditinjau");
    },
  });

  if (summaryQ.isLoading) return <SectionSkeleton variant="analytics" />;
  if (summaryQ.isError) return <ErrorBox err={summaryQ.error} />;

  const s = summaryQ.data || {};
  const cards = s.cards || {};
  const campaigns = (s.campaigns || []) as Array<any>;
  const stages = funnelQ.data?.stages || [];
  const insights = insightsQ.data?.items || [];
  const leads = leadsQ.data?.items || [];

  const campaignCols: DashboardColumnDef<any>[] = [
    { accessorKey: "name", header: "Campaign" },
    {
      accessorKey: "status",
      header: "Status",
      cell: (ctx) => (
        <span className={`chip ${toneForStatus(ctx.getValue() as string)}`}>
          {String(ctx.getValue() || "—")}
        </span>
      ),
    },
    {
      accessorKey: "spendMinor",
      header: "Belanja",
      cell: (ctx) =>
        fmtMoney(ctx.getValue() as number, f.currency, f.currencyOffset),
    },
    {
      accessorKey: "leads",
      header: "Lead / Hasil",
      cell: (ctx) => fmtInt(ctx.getValue() as number),
    },
    {
      accessorKey: "costPerLeadMinor",
      header: "CPL",
      cell: (ctx) =>
        fmtMoney(ctx.getValue() as number, f.currency, f.currencyOffset),
    },
    {
      accessorKey: "roas",
      header: "ROAS",
      cell: (ctx) =>
        ctx.getValue() != null ? Number(ctx.getValue()).toFixed(2) + "x" : "—",
    },
  ];

  return (
    <div className="vi-widget">
      <div className="kpi-grid fl-live-cards">
        <article className="kpi">
          <div className="kpi-head">
            <span>Belanja iklan</span>
            {cards.spend?.deltaPct != null && (
              <span
                className={`chip ${cards.spend.deltaPct >= 0 ? "blue" : "amber"}`}
              >
                {fmtDeltaPct(cards.spend.deltaPct)}
              </span>
            )}
          </div>
          <strong>
            {fmtMoney(cards.spend?.value, f.currency, f.currencyOffset)}
          </strong>
          <small className="kpi-foot">
            {s.period?.label || `${f.days} hari`}
          </small>
        </article>

        <article className="kpi">
          <div className="kpi-head">
            <span>Total lead / hasil</span>
            {cards.leads?.deltaPct != null && (
              <span
                className={`chip ${cards.leads.deltaPct >= 0 ? "green" : "orange"}`}
              >
                {fmtDeltaPct(cards.leads.deltaPct)}
              </span>
            )}
          </div>
          <strong>{fmtInt(cards.leads?.value)}</strong>
          <small className="kpi-foot">Periode aktif</small>
        </article>

        <article className="kpi">
          <div className="kpi-head">
            <span>Klik tautan</span>
            {cards.clicks?.deltaPct != null && (
              <span
                className={`chip ${cards.clicks.deltaPct >= 0 ? "green" : "amber"}`}
              >
                {fmtDeltaPct(cards.clicks.deltaPct)}
              </span>
            )}
          </div>
          <strong>{fmtInt(cards.clicks?.value)}</strong>
          <small className="kpi-foot">Trafik ke tujuan</small>
        </article>

        <article className="kpi">
          <div className="kpi-head">
            <span>ROAS</span>
            {cards.roas?.deltaPct != null && (
              <span
                className={`chip ${cards.roas.deltaPct >= 0 ? "green" : "orange"}`}
              >
                {fmtDeltaPct(cards.roas.deltaPct)}
              </span>
            )}
          </div>
          <strong>
            {cards.roas?.value != null
              ? `${Number(cards.roas.value).toFixed(2)}x`
              : "—"}
          </strong>
          <small className="kpi-foot">
            {cards.cplQualified?.note || "Return on ad spend"}
          </small>
        </article>

        <article className="kpi">
          <div className="kpi-head">
            <span>Kesehatan funnel</span>
            <span className={`chip ${toneForStatus(s.health?.label)}`}>
              {s.health?.label || "Terpantau"}
            </span>
          </div>
          <strong>
            {s.health?.score != null
              ? `${s.health.score}/100`
              : fmtInt(cards.funnelHealth?.value)}
          </strong>
          <small className="kpi-foot">
            <a href={sectionHref("funnel")} className="vi-link">
              Lihat detail funnel →
            </a>
          </small>
        </article>
      </div>

      <div className="vi-duo vi-wide">
        <Daily summary={s} f={f} />
        <section className="vi-box">
          <Head title="Insight prioritas">
            <a className="vi-link" href={sectionHref("peringatan")}>
              Peringatan ›
            </a>
          </Head>
          {!insights.length && (
            <Empty>
              {insightsQ.isLoading
                ? "Memuat insight…"
                : insightsQ.isError
                  ? "Insight belum tersedia."
                  : "Tidak ada peringatan aktif."}
            </Empty>
          )}
          <div className="fl-findings">
            {insights.slice(0, 4).map((item) => (
              <details key={item.id || item.key} className="fl-finding">
                <summary>
                  <i className={"vi-dot " + toneForStatus(item.level)} />
                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.impactCaption || item.level}</small>
                  </span>
                  ›
                </summary>
                <p>{item.body}</p>
                <button
                  className="vi-link"
                  disabled={reviewMutation.isPending}
                  onClick={() => reviewMutation.mutate(item.key)}
                >
                  Tandai ditinjau
                </button>
              </details>
            ))}
          </div>
        </section>
      </div>
      <div className="vi-duo vi-wide">
        <Allocation rows={campaigns} f={f} previewLimit={5} />
        <section className="vi-box">
          <Head title="Konversi" note="Rasio dari tahap sebelumnya.">
            {f.channelControl}
          </Head>
          <a href={sectionHref("funnel")} className="vi-link">
            Lihat funnel ›
          </a>
          {funnelQ.data?.pairs
            ?.filter((p) => p.note?.includes("Data contoh"))
            .map((p) => (
              <small key={p.to}>{p.note}</small>
            ))}
          {stages.length ? (
            <div className="vi-flow">
              {stages.map((stage) => {
                const pair = funnelQ.data?.pairs?.find(
                  (p) => p.to === stage.key,
                );
                return (
                  <div className="vi-row" key={stage.key}>
                    <span>{stage.label}</span>
                    <strong>
                      {fmtInt(stage.value)}{" "}
                      {pair && <small>· {fmtPct(pair.rate, 1)}</small>}
                    </strong>
                    {pair && <Rail value={pair.rate ?? 0} color={colors[1]} />}
                  </div>
                );
              })}
            </div>
          ) : (
            <Empty />
          )}
        </section>
      </div>
      {s.explanation?.text && (
        <div className="vi-tip">
          <div>
            <strong>Ringkasan analisis</strong>
            <p>{s.explanation.text}</p>
          </div>
        </div>
      )}
      <section className="vi-box">
        <div className="vi-head">
          <div>
            <h2>Lead terbaru</h2>
            <p>Klik lead untuk ubah tahap atau nilai deal</p>
          </div>
          <a href={sectionHref("lead")} className="vi-link">
            Semua lead →
          </a>
        </div>
        {leads.length === 0 ? (
          <p style={{ color: "var(--muted)" }}>Belum ada lead tercatat.</p>
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {leads.map((l) => (
              <button
                key={l.id}
                type="button"
                className="vi-campaign"
                onClick={() => f.onOpenLead(l)}
              >
                <span className={`chip ${toneForTemp(l.temperature)}`}>
                  {l.temperature}
                </span>
                <span>
                  <strong>{l.name}</strong>
                  <small>
                    {l.campaignName || "—"} · {STAGE_LABELS[l.stage] || l.stage}
                  </small>
                </span>
                <span>{fmtDuration(l.waitingMinutes)}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <details className="vi-box">
        <summary>Rincian performa campaign</summary>
        <TanStackTable
          data={campaigns}
          columns={campaignCols}
          pageSize={8}
          searchPlaceholder="Cari nama campaign..."
          searchKeys={["name", "status"]}
        />
      </details>
    </div>
  );
}

export function FunnelSection(f: DashboardFilterParams) {
  const params = useQueryArgs(f, true);
  const [selectedStage, setSelectedStage] = useState("");

  const funnelQ = useQuery({
    queryKey: ["funnel", params],
    queryFn: async () =>
      fillCrossStages(
        await apiGet<FunnelResponse>("/api/analytics/funnel", params),
      ),
  });

  const historyQ = useQuery({
    queryKey: ["funnel-history", params],
    queryFn: async () =>
      fillCrossHistory(
        await apiGet<FunnelHistoryResponse>(
          "/api/analytics/leaks/history",
          params,
        ),
      ),
  });

  if (funnelQ.isLoading) return <SectionSkeleton variant="analytics" />;
  if (funnelQ.isError) return <ErrorBox err={funnelQ.error} />;

  const data = funnelQ.data!;
  const stages = data.stages || [];
  const pairs = data.pairs || [];
  const histPeriods = historyQ.data?.periods || [];
  const histStages = historyQ.data?.stages || [];

  const pairCols: DashboardColumnDef<any>[] = [
    {
      accessorKey: "from",
      header: "Transisi tahap",
      cell: (ctx) => `${ctx.row.original.from} → ${ctx.row.original.to}`,
    },
    {
      accessorKey: "rate",
      header: "Rasio saat ini",
      cell: (ctx) => fmtPct(ctx.getValue() as number | null),
    },
    {
      accessorKey: "baseline",
      header: "Periode lalu",
      cell: (ctx) => fmtPct(ctx.getValue() as number | null),
    },
    {
      accessorKey: "deltaPp",
      header: "Selisih",
      cell: (ctx) => (
        <span
          className={`chip ${(ctx.getValue() as number) >= 0 ? "green" : "orange"}`}
        >
          {fmtDeltaPp(ctx.getValue() as number | null)}
        </span>
      ),
    },
    {
      accessorKey: "estimatedGap",
      header: "Estimasi selisih volume",
      cell: (ctx) => fmtInt(ctx.getValue() as number | null),
    },
  ];

  const focus = pairs
    .filter((p) => p.deltaPp != null && p.deltaPp < 0)
    .sort((a, b) => a.deltaPp! - b.deltaPp!)[0];
  const current =
    stages.find((s) => s.key === selectedStage) ??
    stages.find((s) => s.key === focus?.to) ??
    stages[1] ??
    stages[0];
  const pair = pairs.find((p) => p.to === current?.key);
  const activeHist = histStages.find((s) => s.key === current?.key);
  const label = (key: string) =>
    stages.find((s) => s.key === key)?.label || key;
  const sample = pairs.find((p) => p.note?.includes("Data contoh"))?.note;
  return (
    <div className="vi-widget">
      {sample && (
        <div className="vi-tip">
          <strong>{sample}</strong>
        </div>
      )}
      {focus && (
        <div className="vi-tip orange">
          <div>
            <strong>
              {label(focus.from)} → {label(focus.to)} turun{" "}
              {Math.abs(focus.deltaPp!).toLocaleString("id-ID", {
                maximumFractionDigits: 2,
              })}{" "}
              poin persentase
            </strong>
            <p>
              Dari {fmtPct(focus.baseline, 1)} menjadi {fmtPct(focus.rate, 1)}.{" "}
              {focus.note}
            </p>
          </div>
          <button
            className="vi-link"
            onClick={() => setSelectedStage(focus.to)}
          >
            Periksa tahap ›
          </button>
        </div>
      )}
      {current ? (
        <div className="vi-duo vi-even">
          <section className="vi-box">
            <Head
              title="Perjalanan menuju penjualan"
              note="Pilih tahap untuk melihat konversi dari tahap sebelumnya."
            />
            <div className="vi-flow">
              {stages.map((s, i) => {
                const p = pairs.find((p) => p.to === s.key);
                return (
                  <button
                    key={s.key}
                    className={"vi-step " + (focus?.to === s.key ? "warn" : "")}
                    aria-pressed={current === s}
                    onClick={() => setSelectedStage(s.key)}
                  >
                    <span className="vi-step-no">{i + 1}</span>
                    <span>
                      <strong>{s.label}</strong>
                      {p?.rate != null ? (
                        <Rail
                          value={p.rate}
                          color={p === focus ? colors[4] : colors[0]}
                        />
                      ) : (
                        <small>{s.source}</small>
                      )}
                    </span>
                    <span>
                      <b>{fmtInt(s.value)}</b>
                      <small>{i === 0 ? "Awal" : fmtPct(p?.rate, 1)}</small>
                    </span>
                    {p?.deltaPp != null && (
                      <span
                        className={
                          "chip " + (p.deltaPp < 0 ? "orange" : "green")
                        }
                      >
                        {fmtDeltaPp(p.deltaPp)}
                      </span>
                    )}
                    ›
                  </button>
                );
              })}
            </div>
          </section>
          <section className="vi-box">
            <Head
              title={
                pair ? label(pair.from) + " → " + current.label : current.label
              }
              note={data.period?.label}
            />
            <div className="vi-focus">
              {pair && (
                <Ring
                  value={pair.rate}
                  color={pair === focus ? colors[4] : colors[0]}
                  caption="konversi"
                />
              )}
              <div>
                <Stats
                  items={{
                    Sekarang: fmtInt(current.value),
                    Sebelumnya: fmtInt(current.previousValue),
                  }}
                />
                {pair && (
                  <p>
                    Konversi lalu <strong>{fmtPct(pair.baseline, 1)}</strong> ·{" "}
                    {fmtDeltaPp(pair.deltaPp)}
                  </p>
                )}
              </div>
            </div>
            {pair?.note && <p className="vi-note">{pair.note}</p>}
            {activeHist && (
              <>
                <Head
                  title={"Riwayat " + current.label}
                  note="Pilih titik untuk membaca jumlah."
                />
                <Trend
                  key={current.key}
                  points={histPeriods
                    .map((period, i) => ({
                      label: period.label,
                      value: activeHist.values[i] ?? null,
                    }))
                    .reverse()}
                />
              </>
            )}
            {f.channel === "wa" && (
              <a className="vi-link" href={sectionHref("kebocoran")}>
                Deteksi kebocoran ›
              </a>
            )}
          </section>
        </div>
      ) : (
        <Empty />
      )}
      <details className="vi-box">
        <summary>Konversi antar tahap</summary>
        <TanStackTable
          data={pairs}
          columns={pairCols}
          pageSize={10}
          searchPlaceholder="Cari transisi tahap..."
          searchKeys={["from", "to", "note"]}
        />
      </details>
    </div>
  );
}
export function KebocoranSection(f: DashboardFilterParams) {
  const params = useQueryArgs(f, false);
  const [target, setTarget] = useState("");

  const leakQ = useQuery({
    queryKey: ["leaks", params],
    queryFn: () => apiGet<any>("/api/analytics/leakage", params),
  });

  const histQ = useQuery({
    queryKey: ["leaks-history", params],
    queryFn: () =>
      apiGet<any>("/api/analytics/leaks/history", {
        ...params,
        objectiveGroup: "wa",
      }),
  });

  if (leakQ.isLoading) return <SectionSkeleton variant="analytics" />;
  if (leakQ.isError) return <ErrorBox err={leakQ.error} />;

  const d = leakQ.data || {};
  const campaigns = (d.campaigns || []) as Array<any>;
  const periods = (histQ.data?.periods || []) as Array<any>;

  const cols: DashboardColumnDef<any>[] = [
    { accessorKey: "name", header: "Campaign" },
    {
      accessorKey: "rate",
      header: "Rasio aktual",
      cell: (ctx) => fmtPct(ctx.getValue() as number),
    },
    {
      accessorKey: "baseline",
      header: "Baseline",
      cell: (ctx) => fmtPct(ctx.getValue() as number),
    },
    {
      accessorKey: "deltaPp",
      header: "Delta",
      cell: (ctx) => (
        <span
          className={`chip ${(ctx.getValue() as number) < 0 ? "orange" : "green"}`}
        >
          {fmtDeltaPp(ctx.getValue() as number)}
        </span>
      ),
    },
    {
      accessorKey: "estimatedGap",
      header: "Estimasi chat hilang",
      cell: (ctx) => fmtInt(ctx.getValue() as number),
    },
  ];

  const transitionLabel =
    d.transition === "link_clicks→messaging_started"
      ? "Klik tautan → Chat dimulai"
      : (d.transition || "Klik tautan → Chat dimulai")
          .replace("→", " → ")
          .replace(/_/g, " ");

  const active = campaigns.find((c) => (c.campaignId || c.name) === target);
  const detail = active || d;
  return (
    <div className="vi-widget">
      <div className={"vi-tip " + (d.deltaPp < 0 ? "orange" : "")}>
        <div>
          <strong>
            {transitionLabel} · {fmtPct(d.rate, 1)} ({fmtDeltaPp(d.deltaPp)})
          </strong>
          <p>
            {d.explanation?.text || d.impactCaption}{" "}
            {d.trackingState && "Tracking " + d.trackingState}
          </p>
        </div>
        <a className="vi-link" href={sectionHref("funnel")}>
          Periksa funnel ›
        </a>
      </div>
      <div className="vi-duo vi-even">
        <section className="vi-box">
          <Head
            title="Perubahan konversi"
            note="Pilih campaign untuk melihat rasio klik ke chat WhatsApp."
          />
          <div className="vi-flow">
            {[d, ...campaigns].map((c, i) => {
              const id = i ? c.campaignId || c.name : "";
              return (
                <button
                  key={id}
                  className={"vi-step " + (c.deltaPp < 0 ? "warn" : "")}
                  aria-pressed={detail === c}
                  onClick={() => setTarget(id)}
                >
                  <span className="vi-step-no">{i || "Σ"}</span>
                  <span>
                    <strong>{i ? c.name : "Ringkasan periode"}</strong>
                    <Rail
                      value={c.rate}
                      color={c.deltaPp < 0 ? colors[4] : colors[0]}
                    />
                  </span>
                  <b>{fmtPct(c.rate, 1)}</b>
                  <span
                    className={"chip " + (c.deltaPp < 0 ? "orange" : "green")}
                  >
                    {fmtDeltaPp(c.deltaPp)}
                  </span>
                  ›
                </button>
              );
            })}
          </div>
        </section>
        <section className="vi-box">
          <Head
            title={active?.name || transitionLabel}
            note="Konversi klik ke chat"
          />
          <div className="vi-focus">
            <Ring
              value={detail.rate}
              color={detail.deltaPp < 0 ? colors[4] : colors[0]}
              caption="periode ini"
            />
            <div>
              <Stats
                items={{
                  Sebelumnya: fmtPct(detail.baseline, 1),
                  "Estimasi chat hilang": fmtInt(detail.estimatedGap),
                }}
              />
              <p>Perubahan {fmtDeltaPp(detail.deltaPp)}</p>
            </div>
          </div>
          <Head
            title="Riwayat estimasi chat hilang"
            note="Sesuai filter halaman"
          />
          <Trend
            points={periods
              .map((p) => ({
                label: p.label || p.since,
                value: p.estimatedGap,
              }))
              .reverse()}
          />
        </section>
      </div>
      <details className="vi-box">
        <summary>Rincian campaign</summary>
        <TanStackTable
          data={campaigns}
          columns={cols}
          pageSize={10}
          searchPlaceholder="Cari campaign..."
          searchKeys={["name"]}
        />
      </details>
    </div>
  );
}
export function KecepatanSection(f: DashboardFilterParams) {
  const params = useQueryArgs(f, false);
  const speedQ = useQuery({
    queryKey: ["speed", params],
    queryFn: () => apiGet<any>("/api/analytics/audience/speed", params),
  });

  if (speedQ.isLoading) return <SectionSkeleton variant="analytics" />;
  if (speedQ.isError) return <ErrorBox err={speedQ.error} />;

  const d = speedQ.data || {};
  const buckets = (d.buckets || []) as Array<{ label: string; count: number }>;
  const totalMeasured = buckets.reduce((acc, b) => acc + (b.count || 0), 0);
  const heat = d.cohortHeatmap as
    | {
        levels: string[];
        buckets: string[];
        cells: Array<{
          level: string;
          bucket: string;
          leads: number;
          share: number;
        }>;
      }
    | null
    | undefined;
  const unmeasured = d.avgFirstReplySeconds == null;

  return (
    <div className="vi-widget">
      <div className="vi-duo vi-even">
        <Distribution
          title="Waktu balasan"
          rows={buckets}
          total={totalMeasured}
        />
        <section className="vi-box">
          <Head
            title="Dari chat pertama sampai CS membalas"
            note={d.period?.label}
          />
          <Stats
            items={{
              "Rata-rata": fmtDuration(d.avgFirstReplySeconds, "sec"),
              Terlama: fmtDuration(d.longestWaitMinutes),
              "Tertahan > 24 jam": fmtInt(d.stuckLeads),
            }}
          />
          <p className="vi-note">
            {d.explanation?.text ||
              d.note ||
              (unmeasured
                ? "Waktu balasan belum terukur"
                : fmtInt(totalMeasured) + " balasan terukur")}
          </p>
          <a className="vi-link" href={sectionHref("prioritas")}>
            Lihat prioritas ›
          </a>
        </section>
      </div>
      <section className="vi-box">
        <div className="vi-head">
          <div>
            <h2>Minat lead menurut kecepatan balasan</h2>
            <p>Peta panas muncul bila setiap bucket punya minimal 10 lead.</p>
          </div>
        </div>
        {heat?.levels?.length ? (
          <div className="vi-grid">
            {heat.levels.map((level) => {
              const cells = (heat.cells || []).filter((c) => c.level === level);
              return (
                <article key={level} className="vi-tile">
                  <strong>{level}</strong>
                  {(heat.buckets || []).map((bucket) => {
                    const cell = cells.find((c) => c.bucket === bucket);
                    return (
                      <div
                        key={bucket}
                        className="vi-row"
                        style={{ justifyContent: "space-between" }}
                      >
                        <span>{bucket}</span>
                        <Rail value={cell?.share ?? 0} color={colors[1]} />
                        <b>
                          {cell
                            ? `${fmtPct(cell.share)} (${fmtInt(cell.leads)})`
                            : "—"}
                        </b>
                      </div>
                    );
                  })}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="inline-info">
            <span>
              {d.heatmapNote || "Belum cukup data untuk peta panas kecepatan."}
            </span>
          </div>
        )}
      </section>
    </div>
  );
}

const PLATFORM_LABELS: Record<string, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  messenger: "Messenger",
  audience_network: "Audience Network",
  threads: "Threads",
};

const PLATFORM_SHORT: Record<string, string> = {
  facebook: "FB",
  instagram: "IG",
  messenger: "MSG",
  audience_network: "AN",
  threads: "TH",
};

function formatToken(raw?: string) {
  if (!raw) return "—";
  return raw.replace(/_/g, " ").replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

function formatPlatform(raw?: string) {
  const key = (raw || "").toLowerCase();
  return PLATFORM_LABELS[key] || formatToken(raw);
}

export function PenempatanSection(f: DashboardFilterParams) {
  const params = useQueryArgs(f, false);
  const [metric, setMetric] = useState("spendMinor");
  const [selected, setSelected] = useState("");
  const segQ = useQuery({
    queryKey: ["segments", params],
    queryFn: () => apiGet<any>("/api/analytics/audience/segments", params),
  });

  if (segQ.isLoading) return <SectionSkeleton variant="analytics" />;
  if (segQ.isError) return <ErrorBox err={segQ.error} />;

  const d = segQ.data || {};
  const placements = [...((d.placements || []) as Array<any>)].sort(
    (a, b) => (b.spendMinor || 0) - (a.spendMinor || 0),
  );
  const devices = (d.devices || []) as Array<{
    impressionDevice: string;
    spendMinor: number;
    leads: number;
  }>;
  const hours = (d.hours || []) as Array<{
    hour: number;
    spendMinor: number;
    leads: number;
  }>;

  if (!placements.length && !devices.length) {
    return (
      <div
        className="panel"
        style={{ padding: 24, display: "grid", gap: 12, justifyItems: "start" }}
      >
        <strong>Belum ada data penempatan</strong>
        <p>
          Sinkronkan rincian penempatan di akun Meta untuk melihat performa per
          platform dan posisi.
        </p>
        <a className="button primary" href={sectionHref("pengaturan")}>
          Lihat koneksi
        </a>
      </div>
    );
  }

  const totalSpend = placements.reduce(
    (acc, p) => acc + (p.spendMinor || 0),
    0,
  );
  const totalLeads = placements.reduce((acc, p) => acc + (p.leads || 0), 0);
  const top = placements[0];
  const topShare =
    totalSpend > 0 && top ? (top.spendMinor || 0) / totalSpend : 0;
  const hasHourData = hours.some(
    (h) => (h.spendMinor || 0) > 0 || (h.leads || 0) > 0,
  );
  const deviceTotalSpend =
    devices.reduce((acc, item) => acc + (item.spendMinor || 0), 0) ||
    totalSpend;

  const platformMap = new Map<
    string,
    { platform: string; spendMinor: number; leads: number; count: number }
  >();
  for (const p of placements) {
    const key = (p.publisherPlatform || "lainnya").toLowerCase();
    const cur = platformMap.get(key) || {
      platform: key,
      spendMinor: 0,
      leads: 0,
      count: 0,
    };
    cur.spendMinor += p.spendMinor || 0;
    cur.leads += p.leads || 0;
    cur.count += 1;
    platformMap.set(key, cur);
  }
  const byPlatform = [...platformMap.values()].sort(
    (a, b) => b.spendMinor - a.spendMinor,
  );

  const cols: DashboardColumnDef<any>[] = [
    {
      accessorKey: "publisherPlatform",
      header: "Platform & Posisi",
      cell: (ctx) => {
        const r = ctx.row.original;
        return `${formatPlatform(r.publisherPlatform)} · ${formatToken(r.platformPosition)}`;
      },
    },
    {
      accessorKey: "spendMinor",
      header: "Belanja iklan",
      cell: (ctx) =>
        fmtMoney(ctx.getValue() as number, f.currency, f.currencyOffset),
    },
    {
      id: "share",
      header: "Porsi belanja",
      cell: (ctx) => {
        const spend = ctx.row.original.spendMinor || 0;
        return totalSpend > 0 ? fmtPct(spend / totalSpend) : "—";
      },
    },
    {
      accessorKey: "leads",
      header: "Lead tercatat",
      cell: (ctx) => fmtInt(ctx.getValue() as number),
    },
    {
      accessorKey: "hotLeads",
      header: "Hot lead",
      cell: (ctx) => {
        const r = ctx.row.original;
        if (r.hotLeads == null) return "—";
        return r.hotRate != null
          ? `${fmtInt(r.hotLeads)} (${fmtPct(r.hotRate)})`
          : fmtInt(r.hotLeads);
      },
    },
    {
      accessorKey: "costPerHotLeadMinor",
      header: "Biaya / Hot",
      cell: (ctx) =>
        ctx.getValue() != null
          ? fmtMoney(ctx.getValue() as number, f.currency, f.currencyOffset)
          : "—",
    },
    {
      accessorKey: "note",
      header: "Catatan atribusi",
      cell: (ctx) => ctx.getValue() || "—",
    },
  ];

  const money = moneyFor(f);
  const ranked = [...placements].sort((a, b) =>
    a[metric] == null
      ? b[metric] == null
        ? 0
        : 1
      : b[metric] == null
        ? -1
        : metric === "costPerHotLeadMinor"
          ? a[metric] - b[metric]
          : b[metric] - a[metric],
  );
  const position = (p: any) =>
    formatPlatform(p.publisherPlatform) +
    " · " +
    formatToken(p.platformPosition);
  const focus = ranked.find((p) => position(p) === selected) ?? ranked[0];
  const max = Math.max(1, ...ranked.map((p) => p[metric] || 0));
  return (
    <div className="vi-widget">
      <div className={`vi-tip ${totalLeads === 0 ? "orange" : ""}`}>
        <div>
          <strong>
            {top
              ? `${formatPlatform(top.publisherPlatform)} · ${formatToken(top.platformPosition)} menyerap ${fmtPct(topShare)} belanja`
              : "Ringkasan penempatan iklan"}
          </strong>
          <p>
            {totalLeads === 0
              ? `Total ${fmtMoney(totalSpend, f.currency, f.currencyOffset)} tersebar di ${placements.length} posisi. ${top?.note ? `${top.note}.` : "Belum ada lead yang terhubung ke satu posisi tunggal."}`
              : `${fmtInt(totalLeads)} lead tercatat pada ${placements.length} posisi (${fmtInt(d.unattributedLeads)} belum teratribusi).`}
          </p>
        </div>
        <a href={sectionHref("pengaturan")} className="vi-link">
          Kelola sinkronisasi →
        </a>
      </div>

      {focus && (
        <div className="vi-duo vi-wide">
          <section className="vi-box">
            <Head
              title="Hasil menurut Meta"
              note={
                metric === "costPerHotLeadMinor"
                  ? "Makin rendah makin hemat."
                  : "Pilih posisi untuk melihat hasilnya."
              }
            >
              <Tabs
                options={{
                  spendMinor: "Belanja",
                  leads: "Lead",
                  hotLeads: "Hot",
                  costPerHotLeadMinor: "Biaya / Hot",
                }}
                active={metric}
                choose={(id) => {
                  setMetric(id);
                  setSelected("");
                }}
                label="Urutkan penempatan"
              />
            </Head>
            <div className="vi-ranks">
              {ranked.map((p) => {
                const id = position(p);
                const ig = p.publisherPlatform?.toLowerCase() === "instagram";
                return (
                  <button
                    key={id}
                    aria-pressed={focus === p}
                    onClick={() => setSelected(id)}
                  >
                    <span
                      className="vi-platform"
                      style={{
                        background: ig ? "#7654ac" : colors[0],
                        color: "white",
                      }}
                    >
                      {PLATFORM_SHORT[p.publisherPlatform?.toLowerCase()] ||
                        "·"}
                    </span>
                    <span>
                      <strong>{id}</strong>
                      <Rail
                        value={p[metric] / max}
                        color={p === focus ? colors[1] : colors[0]}
                      />
                    </span>
                    <b>
                      {metric.endsWith("Minor")
                        ? money(p[metric])
                        : fmtInt(p[metric])}
                    </b>
                    ›
                  </button>
                );
              })}
            </div>
          </section>
          <section className="vi-box">
            <Head title={position(focus)} note={d.period?.label} />
            <Stats
              items={{
                Belanja: money(focus.spendMinor),
                "Porsi belanja": fmtPct(
                  totalSpend ? focus.spendMinor / totalSpend : null,
                  1,
                ),
                Lead: fmtInt(focus.leads),
              }}
            />
            <Head title="Kualitas lead" />
            <Stats
              items={{
                Hot: fmtInt(focus.hotLeads),
                "Rasio Hot": fmtPct(focus.hotRate, 1),
                "Biaya / Hot": money(focus.costPerHotLeadMinor),
              }}
            />
            {focus.note && <p className="vi-note">{focus.note}</p>}
            <a className="vi-link" href={sectionHref("pipeline")}>
              Lihat pipeline ›
            </a>
          </section>
        </div>
      )}
      <div className="vi-duo vi-even">
        <section className="vi-box">
          <div className="vi-head">
            <div>
              <h2>Distribusi per platform &amp; perangkat</h2>
              <p>Agregasi belanja dari {placements.length} posisi aktif</p>
            </div>
          </div>
          <div style={{ display: "grid", gap: 10 }}>
            {byPlatform.map((pl) => {
              const share = totalSpend > 0 ? pl.spendMinor / totalSpend : 0;
              return (
                <div key={pl.platform} style={{ display: "grid", gap: 4 }}>
                  <div
                    className="vi-row"
                    style={{ justifyContent: "space-between" }}
                  >
                    <strong>
                      {formatPlatform(pl.platform)}{" "}
                      <small>({pl.count} posisi)</small>
                    </strong>
                    <span>
                      {fmtMoney(pl.spendMinor, f.currency, f.currencyOffset)} ·{" "}
                      <b>{fmtPct(share)}</b>
                    </span>
                  </div>
                  <div className="vi-rail">
                    <i
                      style={{
                        width: `${Math.max(2, Math.round(share * 100))}%`,
                        background: "#5938a5",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {devices.length > 0 && (
            <div
              style={{
                display: "grid",
                gap: 8,
                marginTop: 14,
                paddingTop: 12,
                borderTop: "1px solid var(--line)",
              }}
            >
              <strong>Perangkat penayangan</strong>
              {devices.map((dev) => {
                const share =
                  deviceTotalSpend > 0
                    ? (dev.spendMinor || 0) / deviceTotalSpend
                    : 0;
                const label =
                  dev.impressionDevice === "all"
                    ? "Semua perangkat"
                    : formatToken(dev.impressionDevice);
                return (
                  <div
                    key={dev.impressionDevice}
                    className="vi-row"
                    style={{ justifyContent: "space-between" }}
                  >
                    <span>{label}</span>
                    <small>
                      {fmtMoney(dev.spendMinor, f.currency, f.currencyOffset)} (
                      {fmtPct(share)}) · {fmtInt(dev.leads)} lead
                    </small>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        <section className="vi-box">
          <div className="vi-head">
            <div>
              <h2>Distribusi per jam (00:00–23:00)</h2>
              <p>Aktivitas belanja iklan dan lead menurut jam tayang</p>
            </div>
          </div>
          {hasHourData ? (
            <TanStackChart
              type="bar"
              ariaLabel="Belanja iklan per jam"
              data={hours.map((h) => ({
                label: `${String(h.hour).padStart(2, "0")}:00`,
                value: Math.round(
                  (h.spendMinor || 0) / (f.currencyOffset || 1),
                ),
              }))}
              color="#255ccb"
              yLabel={f.currency}
            />
          ) : (
            <div className="inline-info">
              <span>
                Belum ada rincian belanja atau lead per jam untuk periode ini.
              </span>
            </div>
          )}
        </section>
      </div>
      <details className="vi-box">
        <summary>
          Rincian penempatan · {money(totalSpend)}
          {d.sample?.n != null && " · " + fmtInt(d.sample.n) + " tayangan"}
        </summary>
        <TanStackTable
          data={placements}
          columns={cols}
          pageSize={10}
          searchPlaceholder="Cari platform atau posisi..."
          searchKeys={["publisherPlatform", "platformPosition", "note"]}
        />
      </details>
    </div>
  );
}

export function TrackingSection(f: DashboardFilterParams) {
  const trackQ = useQuery({
    queryKey: ["tracking-health", f.accountId],
    queryFn: () =>
      apiGet<any>("/api/tracking-health/", { accountId: f.accountId }),
  });

  if (trackQ.isLoading) return <SectionSkeleton variant="split" />;
  if (trackQ.isError) return <ErrorBox err={trackQ.error} />;

  const d = trackQ.data || {};
  const reconciliation = (d.reconciliation || []) as Array<any>;
  const freshness = (d.dataFreshness || []) as Array<any>;
  const eventsRaw = (d.events || []) as Array<any>;
  const warnings = (d.warnings || []) as Array<any>;
  const keyEvents = (d.emq?.keyEvents || []) as Array<{
    eventName: string;
    matchQuality: number;
  }>;

  const freshnessMap = new Map(freshness.map((item) => [item.eventName, item]));
  const mergedEvents = [
    ...eventsRaw.map((e) => ({
      ...e,
      ...(freshnessMap.get(e.eventName) || {}),
    })),
    ...freshness
      .filter((item) => !eventsRaw.some((e) => e.eventName === item.eventName))
      .map((item) => ({ ...item })),
  ];

  const eventCols: DashboardColumnDef<any>[] = [
    { accessorKey: "eventName", header: "Event" },
    {
      accessorKey: "browserCount",
      header: "Browser",
      cell: (c) =>
        c.getValue() != null ? fmtInt(c.getValue() as number) : "—",
    },
    {
      accessorKey: "serverCount",
      header: "Server",
      cell: (c) =>
        c.getValue() != null ? fmtInt(c.getValue() as number) : "—",
    },
    {
      accessorKey: "dedupRate",
      header: "Deduplikasi",
      cell: (c) => fmtPct(c.getValue() as number | null),
    },
    {
      accessorKey: "matchQuality",
      header: "EMQ",
      cell: (c) =>
        c.getValue() != null ? `${c.getValue()}/${d.emq?.scale || 10}` : "—",
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: (c) => {
        const row = c.row.original;
        const st = row.status || (row.stale ? "Data lama" : "Belum terukur");
        const tone =
          st === "Sehat" ? "green" : st === "Bermasalah" ? "red" : "orange";
        return (
          <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
            <span className={`chip ${tone}`}>{st}</span>
            {row.stale && (
              <span className="chip orange">
                Stale ({fmtInt(row.hoursOld)} jam)
              </span>
            )}
          </span>
        );
      },
    },
    {
      accessorKey: "lastSeenAt",
      header: "Terakhir terlihat",
      cell: (c) => (c.getValue() ? fmtDate(c.getValue() as string) : "—"),
    },
  ];

  const reconCols: DashboardColumnDef<any>[] = [
    {
      accessorKey: "date",
      header: "Tanggal",
      cell: (c) => fmtDate(c.getValue() as string),
    },
    {
      accessorKey: "metaPurchases",
      header: "Meta Purchases",
      cell: (c) => fmtInt(c.getValue() as number),
    },
    {
      accessorKey: "recordedOrders",
      header: "Order Tercatat",
      cell: (c) => fmtInt(c.getValue() as number),
    },
    {
      accessorKey: "difference",
      header: "Selisih",
      cell: (c) => fmtInt(c.getValue() as number),
    },
    {
      accessorKey: "reason",
      header: "Indikasi",
      cell: (c) => formatToken(c.getValue() as string),
    },
  ];

  return (
    <div className="vi-widget">
      <div className={`vi-tip ${warnings.length > 0 ? "orange" : ""}`}>
        <div>
          <strong>
            {warnings.length > 0
              ? `${warnings.length} pemeriksaan perlu perhatian`
              : "Tidak ada peringatan tracking"}
          </strong>
          <p>
            {d.explanation?.text ||
              (warnings.length > 0
                ? warnings.map((w) => w.message).join(" ")
                : "Periksa waktu event terbaru sebelum menilai konversi.")}
          </p>
        </div>
        <a href={sectionHref("pengaturan")} className="vi-link">
          Periksa koneksi →
        </a>
      </div>

      <div className="vi-grid">
        <article className="vi-box vi-focus">
          <Ring value={d.pixel?.browserShare} caption="browser" />
          <div>
            <h2>Pixel</h2>
            <small>
              {d.pixel?.connected
                ? d.pixel.name || d.pixel.pixelId
                : "Belum terhubung"}
            </small>
          </div>
        </article>
        <article className="vi-box vi-focus">
          <Ring value={d.capi?.dedupRate} caption="event" color={colors[1]} />
          <div>
            <h2>Deduplikasi CAPI</h2>
            <small>
              {d.capi?.connected ? "Terhubung" : "Tidak aktif"} · Target{" "}
              {fmtPct(d.capi?.target, 1)}
            </small>
          </div>
        </article>
        <article className="vi-box vi-focus">
          <Ring
            value={d.emq?.average / (d.emq?.scale || 10)}
            label={String(d.emq?.average ?? "—")}
            caption={"dari " + (d.emq?.scale || 10)}
            color={colors[2]}
          />
          <div>
            <h2>Kualitas pencocokan</h2>
            <small>
              {d.emq?.status}{" "}
              {keyEvents
                .map((k) => k.eventName + " " + k.matchQuality)
                .join(" · ")}
            </small>
          </div>
        </article>
      </div>
      {warnings.length > 0 && (
        <section className="vi-box" style={{ display: "grid", gap: 10 }}>
          <div className="vi-head">
            <div>
              <h2>Peringatan tracking aktif</h2>
              <p>
                {warnings.length} temuan dari pemeriksaan Pixel, CAPI, dan
                kesegaran data
              </p>
            </div>
          </div>
          {warnings.map((w, i) => (
            <div
              key={w.code || i}
              className={`vi-tip ${w.level === "CRITICAL" || w.level === "WARNING" ? "orange" : ""}`}
            >
              <div>
                <strong>
                  <span
                    className={`chip ${w.level === "CRITICAL" ? "red" : "orange"}`}
                    style={{ marginRight: 8 }}
                  >
                    {w.level}
                  </span>
                  {w.code}
                </strong>
                <p>{w.message}</p>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="vi-results">
        <div className="vi-head">
          <div>
            <h2>Event website (Browser vs Server)</h2>
            <p>
              Snapshot {d.date ? fmtDate(d.date) : "terbaru"} ·{" "}
              {mergedEvents.length} event terpantau
            </p>
          </div>
        </div>

        <div className="vi-grid">
          {mergedEvents.map((e) => (
            <details className="vi-tile vi-source" key={e.eventName}>
              <summary>
                <strong>{e.eventName}</strong>
                <span className={"chip " + toneForStatus(e.status)}>
                  {e.stale ? "Data lama" : e.status || "Belum terukur"}
                </span>
                ⌄
              </summary>
              <Stats
                items={{
                  Browser: fmtInt(e.browserCount),
                  Server: fmtInt(e.serverCount),
                  Deduplikasi: fmtPct(e.dedupRate, 1),
                }}
              />
              <small>
                {fmtDate(e.lastSeenAt)} · EMQ {e.matchQuality ?? "—"}
              </small>
            </details>
          ))}
        </div>
        <details className="fl-data">
          <summary>
            Rincian event
            {d.sample?.n != null && " · " + fmtInt(d.sample.n) + " sampel"}
          </summary>
          <TanStackTable
            data={mergedEvents}
            columns={eventCols}
            pageSize={10}
            searchPlaceholder="Cari nama event..."
            searchKeys={["eventName", "status"]}
          />
        </details>
      </section>

      <div className="vi-grid vi-two">
        <section className="vi-box">
          <div className="vi-head">
            <div>
              <h2>Selisih purchase Meta vs order tercatat</h2>
              <p>Rekonsiliasi harian ({reconciliation.length} hari terakhir)</p>
            </div>
          </div>
          <TanStackChart
            type="line"
            ariaLabel="Selisih rekonsiliasi harian"
            data={[...reconciliation]
              .reverse()
              .map((r) => ({
                label: r.date.slice(5),
                value: r.difference || 0,
              }))}
            color="#a13925"
          />
        </section>

        <section className="vi-results">
          <div className="vi-head">
            <div>
              <h2>Rekonsiliasi harian</h2>
              <p>Perbandingan Purchase Meta terhadap order tercatat</p>
            </div>
          </div>
          <TanStackTable
            data={reconciliation}
            columns={reconCols}
            pageSize={7}
            searchPlaceholder="Cari tanggal..."
            searchKeys={["date", "reason"]}
          />
        </section>
      </div>
    </div>
  );
}
