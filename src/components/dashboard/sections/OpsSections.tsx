import { Head, Daily, Allocation, Empty } from "../Visuals";
import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiGet, getErrorMessage } from "../../../lib/api";
import {
  PIPELINE_STAGES,
  STAGE_LABELS,
  fmtDate,
  fmtInt,
  fmtMoney,
  toneForStatus,
} from "../../../lib/dashboard";
import { SectionSkeleton } from "../Skeletons";
import TanStackTable, { type DashboardColumnDef } from "../TanStackTable";
import type { DashboardFilterParams } from "../types";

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

export function PeringatanSection(f: DashboardFilterParams) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"ACTIVE" | "RESOLVED" | "ALL">("ACTIVE");

  const alertsQ = useQuery({
    queryKey: ["alerts", f.accountId],
    queryFn: () =>
      apiGet<{ items: any[] }>("/api/alerts/", { accountId: f.accountId }),
  });

  const resolveMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.patch(
        `/api/alerts/${id}/resolve`,
        {},
        { params: { accountId: f.accountId } },
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["alerts"] });
      qc.invalidateQueries({ queryKey: ["insights"] });
      f.onNotify("Peringatan ditandai selesai");
    },
    onError: (err) => {
      f.onNotify(getErrorMessage(err, "Gagal menyelesaikan peringatan"));
    },
  });

  if (alertsQ.isLoading) return <SectionSkeleton variant="table" />;
  if (alertsQ.isError) return <ErrorBox err={alertsQ.error} />;

  const allItems = alertsQ.data?.items || [];
  const items =
    tab === "ALL"
      ? allItems
      : allItems.filter((a) => (a.status || "ACTIVE") === tab);

  const cols: DashboardColumnDef<any>[] = [
    {
      accessorKey: "level",
      header: "Level",
      cell: (c) => (
        <span className={`chip ${toneForStatus(c.getValue() as string)}`}>
          {String(c.getValue())}
        </span>
      ),
    },
    { accessorKey: "title", header: "Judul" },
    { accessorKey: "body", header: "Detail" },
    {
      accessorKey: "impactCaption",
      header: "Dampak",
      cell: (c) => c.getValue() || "—",
    },
    {
      accessorKey: "detectedAt",
      header: "Terdeteksi",
      cell: (c) => fmtDate(c.getValue() as string),
    },
    {
      id: "actions",
      header: "Aksi",
      cell: (c) =>
        c.row.original.status === "RESOLVED" ? (
          <span className="chip green">Selesai</span>
        ) : (
          <button
            type="button"
            className="button"
            disabled={resolveMutation.isPending}
            onClick={(e) => {
              e.stopPropagation();
              resolveMutation.mutate(c.row.original.id);
            }}
          >
            Selesaikan
          </button>
        ),
    },
  ];

  return (
    <div className="vi-widget">
      <section className="vi-box">
        <Head
          title="Peringatan sistem"
          note={items.length + " peringatan pada akun ini"}
        >
          <div className="vi-tabs">
            {(["ACTIVE", "RESOLVED", "ALL"] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tab === t}
                onClick={() => setTab(t)}
              >
                {t === "ACTIVE"
                  ? "Aktif"
                  : t === "RESOLVED"
                    ? "Selesai"
                    : "Semua"}
              </button>
            ))}
          </div>
        </Head>
      </section>
      {!items.length && <Empty>Tidak ada peringatan dalam kategori ini.</Empty>}
      <div className="vi-grid">
        {items.map((item) => (
          <article className="vi-box" key={item.id}>
            <div className="vi-row">
              <span className={"chip " + toneForStatus(item.level)}>
                {item.level}
              </span>
              <small>{fmtDate(item.detectedAt)}</small>
            </div>
            <Head title={item.title} note={item.body} />
            <div className="vi-row">
              <small>{item.impactCaption}</small>
              {item.status === "RESOLVED" ? (
                <span className="chip green">Selesai</span>
              ) : (
                <button
                  className="button"
                  disabled={resolveMutation.isPending}
                  onClick={() => resolveMutation.mutate(item.id)}
                >
                  Tandai selesai
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
      <details className="vi-box">
        <summary>Rincian peringatan</summary>
        <TanStackTable
          data={items}
          columns={cols}
          pageSize={12}
          searchPlaceholder="Cari peringatan..."
          searchKeys={["title", "body", "level", "ruleKey"]}
        />
      </details>
    </div>
  );
}
export function LaporanSection(f: DashboardFilterParams) {
  const summaryQ = useQuery({
    queryKey: ["summary-report", f.accountId, f.days, f.campaignId],
    queryFn: () => {
      const p: Record<string, any> = { accountId: f.accountId, days: f.days };
      if (f.campaignId && f.campaignId !== "all") p.campaignId = f.campaignId;
      return apiGet<any>("/api/analytics/summary", p);
    },
  });

  const exportMutation = useMutation({
    mutationFn: async (opts: { temperature: string; stage: string }) => {
      const p: Record<string, any> = { accountId: f.accountId, page_size: 100 };
      if (opts.temperature !== "ALL") p.temperature = opts.temperature;
      if (opts.stage !== "ALL") p.stage = opts.stage;
      const res = await apiGet<{ items: any[] }>("/api/leads/", p);
      const rows = res?.items || [];
      const headers = [
        "id",
        "name",
        "phoneMasked",
        "temperature",
        "stage",
        "campaignName",
        "createdAt",
      ];
      const csv = [
        headers.join(","),
        ...rows.map((r) =>
          headers.map((h) => JSON.stringify(r[h] ?? "")).join(","),
        ),
      ].join("\n");
      return new Blob([csv], { type: "text/csv;charset=utf-8;" });
    },
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `funnellens-leads-${f.accountId}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      f.onNotify("File CSV laporan berhasil diunduh");
    },
    onError: (err) => {
      f.onNotify(getErrorMessage(err, "Ekspor CSV gagal"));
    },
  });

  const form = useForm({
    defaultValues: { temperature: "ALL", stage: "ALL" },
    onSubmit: async ({ value }) => {
      await exportMutation.mutateAsync(value).catch(() => {});
    },
  });

  if (summaryQ.isLoading) return <SectionSkeleton variant="analytics" />;
  if (summaryQ.isError) return <ErrorBox err={summaryQ.error} />;

  const s = summaryQ.data || {};
  return (
    <div className="vi-widget">
      <section className="vi-results fl-export">
        <div className="vi-head">
          <div>
            <h2>Ekspor data lead (CSV)</h2>
            <p>Unduh hingga 100 lead sesuai filter ekspor.</p>
          </div>
        </div>
        <form
          className="fl-form"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
        >
          <form.Field name="temperature">
            {(field) => (
              <label>
                Filter suhu
                <select
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                >
                  <option value="ALL">Semua suhu</option>
                  <option value="HOT">HOT</option>
                  <option value="WARM">WARM</option>
                  <option value="COLD">COLD</option>
                </select>
              </label>
            )}
          </form.Field>

          <form.Field name="stage">
            {(field) => (
              <label>
                Filter tahap
                <select
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                >
                  <option value="ALL">Semua tahap</option>
                  {PIPELINE_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {STAGE_LABELS[st] || st}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </form.Field>

          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(isSubmitting) => (
              <button
                type="submit"
                className="button primary"
                disabled={isSubmitting || exportMutation.isPending}
              >
                {exportMutation.isPending ? "Menyiapkan CSV..." : "Unduh CSV"}
              </button>
            )}
          </form.Subscribe>
        </form>
      </section>
      <div className="vi-duo vi-even">
        <Daily summary={s} f={f} />
        <Allocation rows={s.campaigns || []} f={f} />
      </div>
      <div className="kpi-grid">
        <article className="kpi">
          <span>Periode laporan</span>
          <strong>{s.period?.label || `${f.days} hari`}</strong>
          <small className="kpi-foot">
            Pembanding: {s.previousPeriod?.label || "—"}
          </small>
        </article>
        <article className="kpi">
          <span>Total belanja iklan</span>
          <strong>
            {fmtMoney(s.cards?.spend?.value, f.currency, f.currencyOffset)}
          </strong>
          <small className="kpi-foot">Mata uang {f.currency}</small>
        </article>
        <article className="kpi">
          <span>Total lead / hasil</span>
          <strong>{fmtInt(s.cards?.leads?.value)}</strong>
          <small className="kpi-foot">
            Klik tautan: {fmtInt(s.cards?.clicks?.value)}
          </small>
        </article>
      </div>
    </div>
  );
}

export function PengaturanSection(f: DashboardFilterParams) {
  const qc = useQueryClient();
  const settingsQ = useQuery({
    queryKey: ["settings", f.accountId],
    queryFn: () => apiGet<any>("/api/settings/", { accountId: f.accountId }),
  });

  const syncMutation = useMutation({
    mutationFn: async (days: number) => {
      const until = new Date().toISOString().slice(0, 10);
      const since = new Date(Date.now() - Math.max(1, days) * 86400_000)
        .toISOString()
        .slice(0, 10);
      const res = await api.post("/api/meta/sync/insights", {
        accountId: f.accountId,
        since,
        until,
        includeBreakdowns: true,
      });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings"] });
      f.onNotify("Sinkronisasi data dipicu");
    },
    onError: (err) => {
      f.onNotify(
        getErrorMessage(err, "Sinkronisasi tidak tersedia pada mode ini"),
      );
    },
  });

  const form = useForm({
    defaultValues: { syncDays: String(f.days) },
    onSubmit: async ({ value }) => {
      await syncMutation
        .mutateAsync(Number(value.syncDays) || 30)
        .catch(() => {});
    },
  });

  if (settingsQ.isLoading) return <SectionSkeleton variant="settings" />;
  if (settingsQ.isError) return <ErrorBox err={settingsQ.error} />;

  const d = settingsQ.data || {};
  const ws = d.workspace || {};
  const sources = (d.sources || []) as Array<any>;

  return (
    <div className="vi-widget">
      <section className="vi-box">
        <div className="vi-head">
          <div>
            <h2>Sumber data terhubung</h2>
            <p>Status integrasi Meta Ads &amp; WhatsApp</p>
          </div>
        </div>
        <div className="vi-grid vi-two">
          {sources.map((src) => (
            <details key={src.key} className="vi-tile vi-source">
              <summary>
                <strong>{src.label}</strong>
                <span className={"chip " + toneForStatus(src.status)}>
                  {src.status}
                </span>
                ⌄
              </summary>
              <small>Sinkronisasi terakhir: {fmtDate(src.lastSyncAt)}</small>
              {src.lastError && (
                <small style={{ color: "var(--orange)" }}>
                  {src.lastError}
                </small>
              )}
            </details>
          ))}
        </div>
      </section>

      <section className="vi-box">
        <div className="vi-head">
          <div>
            <h2>Profil Workspace</h2>
            <p>
              {d.mode?.readOnly
                ? `Mode: ${d.mode.reason || "Read-only"}`
                : "Mode aktif"}
            </p>
          </div>
        </div>
        <div className="vi-stats">
          <div>
            <small>Nama Workspace</small>
            <strong>{ws.name || "—"}</strong>
          </div>
          <div>
            <small>Lokasi</small>
            <strong>{ws.address || "—"}</strong>
          </div>
          <div>
            <small>Zona waktu</small>
            <strong>{ws.timezone || "Asia/Jakarta"}</strong>
          </div>
          <div>
            <small>Mata uang</small>
            <strong>{ws.currency || "IDR"}</strong>
          </div>
        </div>
      </section>

      <section className="vi-results">
        <div className="vi-head">
          <div>
            <h2>Sinkronisasi manual</h2>
            <p>
              {d.mode?.readOnly
                ? "Workspace demo berjalan pada mode analytics-only."
                : "Jalankan ulang sinkronisasi data untuk rentang hari terpilih."}
            </p>
          </div>
        </div>
        <form
          className="fl-form"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
        >
          <form.Field name="syncDays">
            {(field) => (
              <label>
                Rentang sinkronisasi (hari)
                <select
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                >
                  {(d.limits?.periodDays || [7, 14, 30]).map((n: number) => (
                    <option key={n} value={String(n)}>
                      {n} hari terakhir
                    </option>
                  ))}
                </select>
              </label>
            )}
          </form.Field>

          <button
            type="submit"
            className="button primary"
            disabled={Boolean(d.mode?.readOnly) || syncMutation.isPending}
          >
            {syncMutation.isPending
              ? "Menyinkronkan..."
              : "Sinkronkan sekarang"}
          </button>
        </form>
      </section>
    </div>
  );
}
