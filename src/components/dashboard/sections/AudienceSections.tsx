import { Head, Stats, Distribution, Ring, Empty, colors } from "../Visuals";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { apiGet, getErrorMessage } from "../../../lib/api";
import {
  PIPELINE_STAGES,
  STAGE_LABELS,
  fetchSalesRows,
  fmtDate,
  fmtDuration,
  fmtInt,
  fmtMoney,
  fmtPct,
  sectionHref,
  toneForTemp,
  type LeadItem,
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

interface LeadsPageResponse {
  items: LeadItem[];
  counts?: { cold?: number; warm?: number; hot?: number; total?: number };
  total?: number;
  page?: number;
  pages?: number;
  pageSize?: number;
  meta?: { page?: number; page_size?: number; total?: number; pages?: number };
}

function temperatures(hot = 0, warm = 0, cold = 0) {
  return [
    { label: "Hot", count: hot, color: colors[4] },
    { label: "Warm", count: warm, color: colors[3] },
    { label: "Cold", count: cold, color: colors[0] },
  ];
}
function LeadCard({
  lead: l,
  f,
  compact = false,
}: {
  lead: LeadItem;
  f: DashboardFilterParams;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      className="vi-tile vi-contact"
      onClick={() => f.onOpenLead(l)}
    >
      <span className="vi-row">
        <strong>{l.name}</strong>
        <span className={"chip " + toneForTemp(l.temperature)}>
          {l.temperature}
        </span>
      </span>
      <small>
        {l.campaignName || "Tanpa campaign"}{" "}
        {l.phoneMasked && !compact && "· " + l.phoneMasked}
      </small>
      {l.topic && <span className="vi-quote">{l.topic}</span>}
      <span className="vi-row">
        <small>{l.responseType || STAGE_LABELS[l.stage] || l.stage}</small>
        {l.dealValueMinor != null && l.stage === "CLOSED" ? (
          <strong>
            {fmtMoney(l.dealValueMinor, f.currency, f.currencyOffset)}
          </strong>
        ) : (
          l.waitingMinutes != null && (
            <small>Menunggu {fmtDuration(l.waitingMinutes)}</small>
          )
        )}
      </span>
      {!compact && (
        <span className="vi-next">
          {l.responseType && (STAGE_LABELS[l.stage] || l.stage) + " · "}Buka
          percakapan ›
        </span>
      )}
    </button>
  );
}
function Focus({
  items,
  f,
  title,
}: {
  items: LeadItem[];
  f: DashboardFilterParams;
  title: string;
}) {
  const lead = items[0];
  return (
    <section className="vi-box">
      <Head title={title} note="Berdasarkan daftar yang ditampilkan." />
      <Stats
        items={{
          Lead: fmtInt(items.length),
          Hot: fmtInt(items.filter((l) => l.temperature === "HOT").length),
          "Proses closing": fmtInt(
            items.filter((l) => l.stage === "CLOSING").length,
          ),
        }}
      />
      {lead ? (
        <button className="vi-lead-tip" onClick={() => f.onOpenLead(lead)}>
          <span>
            <strong>{lead.name}</strong>
            <small>
              {lead.topic || lead.campaignName} ·{" "}
              {STAGE_LABELS[lead.stage] || lead.stage}
            </small>
          </span>
          ›
        </button>
      ) : (
        <Empty />
      )}
    </section>
  );
}
function LeadCards({
  items,
  f,
}: {
  items: LeadItem[];
  f: DashboardFilterParams;
}) {
  const [limit, setLimit] = useState(15);
  return items.length ? (
    <>
      <div className="vi-grid">
        {items.slice(0, limit).map((l) => (
          <LeadCard key={l.id} lead={l} f={f} />
        ))}
      </div>
      {items.length > limit && (
        <button className="button fl-more" onClick={() => setLimit(limit + 15)}>
          Tampilkan lebih banyak
        </button>
      )}
    </>
  ) : (
    <Empty />
  );
}
function matches(lead: LeadItem, query: string) {
  return [lead.name, lead.topic, lead.campaignName, lead.phoneMasked]
    .join(" ")
    .toLowerCase()
    .includes(query.trim().toLowerCase());
}
export function LeadSection(f: DashboardFilterParams) {
  const [filterTemp, setFilterTemp] = useState<string>("ALL");
  const [filterStage, setFilterStage] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const pageSize = 20;

  useEffect(() => {
    setPage(1);
  }, [f.accountId, f.campaignId]);

  const filterForm = useForm({
    defaultValues: { temperature: "ALL", stage: "ALL", search: "" },
    onSubmit: async ({ value }) => {
      setFilterTemp(value.temperature);
      setFilterStage(value.stage);
      setSearchQuery(value.search.trim());
      setPage(1);
    },
  });

  const leadsQ = useQuery({
    queryKey: [
      "leads",
      f.accountId,
      f.campaignId,
      f.days,
      filterTemp,
      filterStage,
      searchQuery,
      page,
    ],
    queryFn: () => {
      const p: Record<string, any> = {
        accountId: f.accountId,
        days: f.days,
        page,
        page_size: pageSize,
        sortBy: "createdAt",
        dir: "desc",
      };
      if (f.campaignId && f.campaignId !== "all") p.campaignId = f.campaignId;
      if (filterTemp !== "ALL") p.temperature = filterTemp;
      if (filterStage !== "ALL") p.stage = filterStage;
      if (searchQuery) p.search = searchQuery;
      return apiGet<LeadsPageResponse>("/api/leads/", p);
    },
  });

  const counts = leadsQ.data?.counts;
  const needTempBreakdown =
    Boolean(leadsQ.data) &&
    (counts?.total ?? 0) === 0 &&
    (leadsQ.data?.total ?? leadsQ.data?.meta?.total ?? 0) > 0;

  const summaryCountsQ = useQuery({
    queryKey: ["leads-temp-counts", f.accountId, f.campaignId],
    enabled: needTempBreakdown,
    queryFn: async () => {
      const base: Record<string, any> = {
        accountId: f.accountId,
        page: 1,
        page_size: 5,
      };
      if (f.campaignId && f.campaignId !== "all")
        base.campaignId = f.campaignId;
      const [allRes, hotRes, warmRes, coldRes] = await Promise.all([
        apiGet<LeadsPageResponse>("/api/leads/", base),
        apiGet<LeadsPageResponse>("/api/leads/", {
          ...base,
          temperature: "HOT",
        }),
        apiGet<LeadsPageResponse>("/api/leads/", {
          ...base,
          temperature: "WARM",
        }),
        apiGet<LeadsPageResponse>("/api/leads/", {
          ...base,
          temperature: "COLD",
        }),
      ]);
      return {
        total: allRes.total ?? allRes.meta?.total ?? 0,
        hot: hotRes.total ?? hotRes.meta?.total ?? 0,
        warm: warmRes.total ?? warmRes.meta?.total ?? 0,
        cold: coldRes.total ?? coldRes.meta?.total ?? 0,
      };
    },
  });

  if (leadsQ.isLoading) return <SectionSkeleton variant="table" />;
  if (leadsQ.isError) return <ErrorBox err={leadsQ.error} />;

  const data = leadsQ.data;
  const items = data?.items || [];
  const totalMatched = data?.total ?? data?.meta?.total ?? items.length;
  const totalPages = Math.max(
    1,
    data?.pages ?? data?.meta?.pages ?? Math.ceil(totalMatched / pageSize),
  );
  const currentPage = data?.page ?? data?.meta?.page ?? page;

  const hasApiCounts = (counts?.total ?? 0) > 0;
  const totalLeads = hasApiCounts
    ? counts!.total!
    : (summaryCountsQ.data?.total ??
      (filterTemp === "ALL" && filterStage === "ALL" && !searchQuery
        ? totalMatched
        : undefined));
  const hotLeads = hasApiCounts ? counts?.hot : summaryCountsQ.data?.hot;
  const warmLeads = hasApiCounts ? counts?.warm : summaryCountsQ.data?.warm;
  const coldLeads = hasApiCounts ? counts?.cold : summaryCountsQ.data?.cold;

  const cols: DashboardColumnDef<LeadItem>[] = [
    { accessorKey: "name", header: "Nama Lead" },
    {
      accessorKey: "phoneMasked",
      header: "WhatsApp",
      cell: (c) => c.getValue() || "—",
    },
    {
      accessorKey: "temperature",
      header: "Suhu",
      cell: (c) => (
        <span className={`chip ${toneForTemp(c.getValue() as string)}`}>
          {String(c.getValue() || "—")}
        </span>
      ),
    },
    {
      accessorKey: "stage",
      header: "Tahap",
      cell: (c) =>
        STAGE_LABELS[String(c.getValue())] || String(c.getValue() || "—"),
    },
    {
      accessorKey: "campaignName",
      header: "Campaign",
      cell: (c) => c.getValue() || "—",
    },
    {
      accessorKey: "waitingMinutes",
      header: "Menunggu",
      cell: (c) => fmtDuration(c.getValue() as number | null),
    },
    {
      id: "attribution",
      header: "Atribusi",
      cell: (c) => {
        const attr = (c.row.original as any).attribution;
        const conf = attr?.confidence || (c.row.original as any).confidence;
        return conf ? String(conf) : "—";
      },
    },
    {
      accessorKey: "createdAt",
      header: "Masuk",
      cell: (c) => fmtDate(c.getValue() as string),
    },
  ];

  return (
    <div className="vi-widget">
      <div className="vi-duo vi-even">
        <Distribution
          title="Minat beli"
          rows={temperatures(hotLeads, warmLeads, coldLeads)}
          total={totalLeads}
          selected={
            filterTemp === "ALL"
              ? ""
              : filterTemp[0] + filterTemp.slice(1).toLowerCase()
          }
          choose={(label) => {
            const temp = label.toUpperCase() || "ALL";
            filterForm.setFieldValue("temperature", temp);
            setFilterTemp(temp);
            setPage(1);
          }}
        />
        <Focus title="Fokus penjualan" items={items} f={f} />
      </div>
      <section className="vi-results">
        <Head
          title={"Daftar · " + fmtInt(totalMatched) + " lead"}
          note="Pilih lead untuk membuka percakapan dan tahap penjualan."
        />
        <form
          className="fl-row"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            filterForm.handleSubmit();
          }}
        >
          <div
            style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <filterForm.Field name="search">
              {(field) => (
                <input
                  type="search"
                  className="search-input"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="Cari nama atau nomor…"
                  aria-label="Cari nama atau nomor"
                  style={{
                    border: "1px solid var(--border)",
                    borderRadius: 9,
                    padding: "8px 12px",
                    background: "#fff",
                    minWidth: 220,
                  }}
                />
              )}
            </filterForm.Field>

            <filterForm.Field name="temperature">
              {(field) => (
                <select
                  className="select-control"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-label="Filter suhu"
                >
                  <option value="ALL">Semua suhu</option>
                  <option value="HOT">HOT</option>
                  <option value="WARM">WARM</option>
                  <option value="COLD">COLD</option>
                </select>
              )}
            </filterForm.Field>

            <filterForm.Field name="stage">
              {(field) => (
                <select
                  className="select-control"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-label="Filter tahap"
                >
                  <option value="ALL">Semua tahap</option>
                  {PIPELINE_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {STAGE_LABELS[st] || st}
                    </option>
                  ))}
                </select>
              )}
            </filterForm.Field>

            <button type="submit" className="button">
              Terapkan filter
            </button>
          </div>
          <small style={{ color: "var(--muted)" }}>
            Menampilkan {fmtInt(items.length)} dari {fmtInt(totalMatched)} lead
            · Pilih kartu untuk detail
          </small>
        </form>

        <LeadCards f={f} items={items} />
        <details className="fl-data">
          <summary>Rincian dalam tabel</summary>
          <TanStackTable
            data={items}
            columns={cols}
            pageSize={pageSize}
            searchPlaceholder="Saring halaman ini..."
            searchKeys={["name", "phoneMasked", "campaignName", "stage"]}
            onRowClick={(row) => f.onOpenLead(row)}
          />
        </details>
        {totalPages > 1 && (
          <div
            className="pager"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
            }}
          >
            {currentPage > 1 && (
              <button
                type="button"
                className="button"
                disabled={leadsQ.isFetching}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                ← Halaman sebelumnya
              </button>
            )}
            <span style={{ fontSize: ".85rem", color: "var(--muted)" }}>
              Halaman {fmtInt(currentPage)} dari {fmtInt(totalPages)} (
              {fmtInt(totalMatched)} total)
            </span>
            <button
              type="button"
              className="button"
              disabled={currentPage >= totalPages || leadsQ.isFetching}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Halaman berikutnya →
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export function PipelineSection(f: DashboardFilterParams) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const params = useMemo(() => {
    const p: Record<string, any> = { accountId: f.accountId, days: f.days };
    if (f.campaignId && f.campaignId !== "all") p.campaignId = f.campaignId;
    return p;
  }, [f.accountId, f.days, f.campaignId]);

  const pipeQ = useQuery({
    queryKey: ["pipeline", params],
    queryFn: () => fetchSalesRows(f.accountId, params),
  });

  if (pipeQ.isLoading) return <SectionSkeleton variant="split" />;
  if (pipeQ.isError) return <ErrorBox err={pipeQ.error} />;

  const { rows, closedCount, confirmedValueMinor } = pipeQ.data!;
  const grouped = PIPELINE_STAGES.map((stage) => ({
    stage,
    label: STAGE_LABELS[stage] || stage,
    items: rows.filter((r) => r.stage === stage),
  }));

  return (
    <div className="vi-widget">
      <section className="vi-box vi-summary">
        <Ring
          value={rows.length ? closedCount / rows.length : null}
          caption="closing"
          color={colors[1]}
        />
        <Stats
          items={{
            "Lead dimuat": fmtInt(rows.length),
            "Proses closing": fmtInt(
              grouped.find((l) => l.stage === "CLOSING")?.items.length,
            ),
            Terkonfirmasi: fmtInt(closedCount),
            "Nilai tercatat": fmtMoney(
              confirmedValueMinor,
              f.currency,
              f.currencyOffset,
            ),
          }}
        />
      </section>
      <section className="vi-box">
        <Head
          title="Pipeline penjualan"
          note="Pilih kartu untuk memperbarui tahap. Geser papan untuk melihat tahap lainnya."
        >
          <input
            className="fl-search"
            type="search"
            placeholder="Cari lead atau topik"
            aria-label="Cari di pipeline"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </Head>
        <div
          className="fl-lanes"
          tabIndex={0}
          role="region"
          aria-label="Tahap penjualan"
        >
          {grouped.map((lane, i) => {
            const visible = lane.items.filter((l) => matches(l, query));
            const open = expanded.includes(lane.stage);
            return (
              <section key={lane.stage} className="fl-lane">
                <div className="vi-row">
                  <strong>
                    <i
                      className="vi-dot"
                      style={{ background: colors[[0, 3, 2, 1, 1][i]!] }}
                    />{" "}
                    {lane.label}
                  </strong>
                  <span className="chip neutral">{visible.length}</span>
                </div>
                {!visible.length && <small>Belum ada lead</small>}
                {visible.slice(0, open ? visible.length : 12).map((l) => (
                  <LeadCard compact key={l.id} lead={l} f={f} />
                ))}
                {visible.length > 12 && (
                  <button
                    className="vi-link"
                    onClick={() =>
                      setExpanded(
                        open
                          ? expanded.filter((s) => s !== lane.stage)
                          : [...expanded, lane.stage],
                      )
                    }
                  >
                    {open ? "Ringkas" : "Lihat semua (" + visible.length + ")"}
                  </button>
                )}
              </section>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export function PrioritasSection(f: DashboardFilterParams) {
  const [temp, setTemp] = useState("");
  const [query, setQuery] = useState("");
  const params = useMemo(() => {
    const p: Record<string, any> = { accountId: f.accountId, days: f.days };
    if (f.campaignId && f.campaignId !== "all") p.campaignId = f.campaignId;
    return p;
  }, [f.accountId, f.days, f.campaignId]);

  const prioQ = useQuery({
    queryKey: ["pipeline", params, "priority"],
    queryFn: () => fetchSalesRows(f.accountId, params),
  });

  if (prioQ.isLoading) return <SectionSkeleton variant="table" />;
  if (prioQ.isError) return <ErrorBox err={prioQ.error} />;

  const activeRows = prioQ
    .data!.rows.filter((r) => r.stage !== "CLOSED" && r.stage !== "LOST")
    .sort((a, b) => {
      const rank = (t: string) => (t === "HOT" ? 3 : t === "WARM" ? 2 : 1);
      const diff = rank(b.temperature) - rank(a.temperature);
      if (diff !== 0) return diff;
      return (b.waitingMinutes || 0) - (a.waitingMinutes || 0);
    });

  const hotCount = activeRows.filter((r) => r.temperature === "HOT").length;
  const warmCount = activeRows.filter((r) => r.temperature === "WARM").length;
  const coldCount = activeRows.filter((r) => r.temperature === "COLD").length;

  const cols: DashboardColumnDef<LeadItem>[] = [
    { accessorKey: "name", header: "Lead" },
    {
      accessorKey: "temperature",
      header: "Prioritas suhu",
      cell: (c) => (
        <span className={`chip ${toneForTemp(c.getValue() as string)}`}>
          {String(c.getValue())}
        </span>
      ),
    },
    {
      accessorKey: "stage",
      header: "Tahap",
      cell: (c) => STAGE_LABELS[String(c.getValue())] || String(c.getValue()),
    },
    {
      accessorKey: "waitingMinutes",
      header: "Lama menunggu",
      cell: (c) => fmtDuration(c.getValue() as number | null),
    },
    {
      accessorKey: "campaignName",
      header: "Campaign",
      cell: (c) => c.getValue() || "—",
    },
  ];

  const visible = activeRows.filter(
    (l) => (!temp || l.temperature === temp.toUpperCase()) && matches(l, query),
  );
  return (
    <div className="vi-widget">
      <div className="vi-duo vi-even">
        <Distribution
          title="Minat beli dalam antrean"
          rows={temperatures(hotCount, warmCount, coldCount)}
          selected={temp}
          choose={setTemp}
        />
        <Focus title="Hubungi lebih dulu" items={visible} f={f} />
      </div>
      <section className="vi-results">
        <Head
          title={"Antrean · " + fmtInt(visible.length) + " lead"}
          note="Diurutkan menurut minat beli dan lama menunggu."
        >
          <input
            type="search"
            className="fl-search"
            aria-label="Cari di antrean"
            placeholder="Cari lead atau topik"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </Head>
        <LeadCards items={visible} f={f} />
        <details className="fl-data">
          <summary>Rincian antrean</summary>
          <TanStackTable
            data={visible}
            columns={cols}
            pageSize={15}
            searchPlaceholder="Cari nama lead atau campaign..."
            searchKeys={["name", "campaignName", "temperature"]}
            onRowClick={(row) => f.onOpenLead(row)}
          />
        </details>
      </section>
    </div>
  );
}
export function PercakapanSection(f: DashboardFilterParams) {
  const [category, setCategory] = useState("");
  const params = useMemo(() => {
    const p: Record<string, any> = { accountId: f.accountId, days: f.days };
    if (f.campaignId && f.campaignId !== "all") p.campaignId = f.campaignId;
    return p;
  }, [f.accountId, f.days, f.campaignId]);

  const convQ = useQuery({
    queryKey: ["conversations", params],
    queryFn: async () => {
      const first = await apiGet<any>(
        "/api/analytics/audience/conversations",
        params,
      );
      if ((first?.classifiedLeads ?? 0) > 0) return first;
      // Anchor to latest lead date when ad insights period ends before latest WhatsApp leads.
      try {
        const latest = await apiGet<{ items?: Array<{ createdAt?: string }> }>(
          "/api/leads/",
          {
            accountId: f.accountId,
            page: 1,
            page_size: 5,
            sortBy: "createdAt",
            dir: "desc",
          },
        );
        const until = latest?.items?.[0]?.createdAt?.slice(0, 10);
        if (until && until !== first?.period?.until) {
          return await apiGet<any>("/api/analytics/audience/conversations", {
            ...params,
            until,
          });
        }
      } catch {}
      return first;
    },
  });

  const anchoredUntil = convQ.data?.period?.until;
  const audQ = useQuery({
    queryKey: ["audience-overview", params, anchoredUntil],
    enabled: !convQ.isLoading,
    queryFn: () =>
      apiGet<any>(
        "/api/analytics/audience/",
        anchoredUntil ? { ...params, until: anchoredUntil } : params,
      ),
  });

  if (convQ.isLoading) return <SectionSkeleton variant="analytics" />;
  if (convQ.isError) return <ErrorBox err={convQ.error} />;

  const d = convQ.data || {};
  const counts = [
    ...((d.counts || []) as Array<{ responseType: string; count: number }>),
  ].sort((a, b) => (b.count || 0) - (a.count || 0));
  const sentiment = d.sentiment || {};
  const sentimentTotal =
    (sentiment.positif || 0) +
    (sentiment.netral || 0) +
    (sentiment.negatif || 0);
  const dist = (audQ.data?.distribution || []) as Array<{
    temperature: string;
    count: number;
    share: number | null;
  }>;
  const topType = counts[0];
  const classified = d.classifiedLeads || 0;
  const topShare =
    classified > 0 && topType ? (topType.count || 0) / classified : 0;

  const cols: DashboardColumnDef<any>[] = [
    { accessorKey: "responseType", header: "Kategori respons" },
    {
      accessorKey: "count",
      header: "Jumlah lead",
      cell: (c) => fmtInt(c.getValue() as number),
    },
    {
      id: "share",
      header: "Porsi",
      cell: (c) => {
        const count = c.row.original.count || 0;
        return classified > 0 ? fmtPct(count / classified) : "—";
      },
    },
  ];

  const sentimentRows = [
    { label: "Positif", count: sentiment.positif || 0, color: "#12654f" },
    { label: "Netral", count: sentiment.netral || 0, color: "#326eae" },
    { label: "Negatif", count: sentiment.negatif || 0, color: "#c15b46" },
  ];

  return (
    <div className="vi-widget">
      <div className={`vi-tip ${classified === 0 ? "orange" : ""}`}>
        <div>
          <strong>
            {classified > 0 && topType
              ? `${topType.responseType} paling sering muncul (${fmtPct(topShare)})`
              : "Status data percakapan"}
          </strong>
          <p>
            {d.explanation?.text ||
              d.timingExplanation?.text ||
              d.note ||
              `${fmtInt(classified)} lead terklasifikasi pada periode ${d.period?.label || `${f.days} hari`}.`}
          </p>
        </div>
        <a href={sectionHref("lead")} className="vi-link">
          Buka daftar lead →
        </a>
      </div>

      <div className="vi-duo vi-even">
        <Distribution
          title="Jenis respons"
          rows={counts.map((c) => ({ label: c.responseType, count: c.count }))}
          selected={category}
          choose={setCategory}
          total={classified}
        />
        <section className="vi-box">
          <Head title="Bukti percakapan" note={d.period?.label} />
          <Stats
            items={{
              Terklasifikasi: fmtInt(classified),
              "Median respons": fmtDuration(d.timed?.medianSeconds, "sec"),
              Terukur:
                fmtInt(d.timed?.measuredLeads) +
                " / " +
                fmtInt(d.timed?.observedLeads),
            }}
          />
          <small>
            {fmtInt(d.sample?.n)} sampel · {d.sample?.gate}
          </small>
          {counts
            .filter((c) => !category || c.responseType === category)
            .map((c) => (
              <div key={c.responseType} className="vi-row vi-note">
                <strong>{c.responseType}</strong>
                <span>
                  {fmtInt(c.count)} lead ·{" "}
                  {fmtPct(classified ? c.count / classified : null, 1)}
                </span>
              </div>
            ))}
        </section>
        <Distribution
          title="Suhu audiens"
          note={audQ.data?.note}
          rows={dist.map((r) => ({
            label: r.temperature,
            count: r.count,
            color: temperatures().find(
              (t) => t.label.toUpperCase() === r.temperature.toUpperCase(),
            )?.color,
          }))}
        />
        <section className="vi-box">
          <Head
            title="Sentimen percakapan"
            note={fmtInt(sentimentTotal) + " percakapan"}
          />
          {sentimentRows.map((row) => {
            const share = sentimentTotal > 0 ? row.count / sentimentTotal : 0;
            return (
              <div key={row.label} style={{ display: "grid", gap: 4 }}>
                <div
                  className="vi-row"
                  style={{ justifyContent: "space-between" }}
                >
                  <span>{row.label}</span>
                  <small>
                    {fmtInt(row.count)} (
                    {sentimentTotal > 0 ? fmtPct(share) : "—"})
                  </small>
                </div>
                <div className="vi-rail">
                  <i
                    style={{
                      width: `${sentimentTotal > 0 ? Math.max(2, Math.round(share * 100)) : 0}%`,
                      background: row.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </section>
      </div>
      <details className="vi-box">
        <summary>Rincian jenis respons</summary>
        <TanStackTable
          data={counts}
          columns={cols}
          pageSize={10}
          searchPlaceholder="Cari kategori respons..."
          searchKeys={["responseType"]}
        />
      </details>
    </div>
  );
}
