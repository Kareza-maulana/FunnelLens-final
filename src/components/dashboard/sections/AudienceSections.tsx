import { useEffect, useMemo, useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { apiGet, getErrorMessage } from '../../../lib/api';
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
} from '../../../lib/dashboard';
import TanStackChart from '../TanStackChart';
import TanStackTable, { type DashboardColumnDef } from '../TanStackTable';
import type { DashboardFilterParams } from '../types';

function LoadingBox() {
  return (
    <div className="panel" style={{ padding: 24, color: 'var(--muted)' }}>
      Memuat data audiens...
    </div>
  );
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

interface LeadsPageResponse {
  items: LeadItem[];
  counts?: { cold?: number; warm?: number; hot?: number; total?: number };
  total?: number;
  page?: number;
  pages?: number;
  pageSize?: number;
  meta?: { page?: number; page_size?: number; total?: number; pages?: number };
}

export function LeadSection(f: DashboardFilterParams) {
  const [filterTemp, setFilterTemp] = useState<string>('ALL');
  const [filterStage, setFilterStage] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const pageSize = 20;

  useEffect(() => {
    setPage(1);
  }, [f.accountId, f.campaignId]);

  const filterForm = useForm({
    defaultValues: { temperature: 'ALL', stage: 'ALL', search: '' },
    onSubmit: async ({ value }) => {
      setFilterTemp(value.temperature);
      setFilterStage(value.stage);
      setSearchQuery(value.search.trim());
      setPage(1);
    },
  });

  const leadsQ = useQuery({
    queryKey: ['leads', f.accountId, f.campaignId, f.days, filterTemp, filterStage, searchQuery, page],
    queryFn: () => {
      const p: Record<string, any> = {
        accountId: f.accountId,
        days: f.days,
        page,
        page_size: pageSize,
        sortBy: 'createdAt',
        dir: 'desc',
      };
      if (f.campaignId && f.campaignId !== 'all') p.campaignId = f.campaignId;
      if (filterTemp !== 'ALL') p.temperature = filterTemp;
      if (filterStage !== 'ALL') p.stage = filterStage;
      if (searchQuery) p.search = searchQuery;
      return apiGet<LeadsPageResponse>('/api/leads/', p);
    },
  });

  const counts = leadsQ.data?.counts;
  const needTempBreakdown =
    Boolean(leadsQ.data) &&
    (counts?.total ?? 0) === 0 &&
    ((leadsQ.data?.total ?? leadsQ.data?.meta?.total ?? 0) > 0);

  const summaryCountsQ = useQuery({
    queryKey: ['leads-temp-counts', f.accountId, f.campaignId],
    enabled: needTempBreakdown,
    queryFn: async () => {
      const base: Record<string, any> = { accountId: f.accountId, page: 1, page_size: 5 };
      if (f.campaignId && f.campaignId !== 'all') base.campaignId = f.campaignId;
      const [allRes, hotRes, warmRes, coldRes] = await Promise.all([
        apiGet<LeadsPageResponse>('/api/leads/', base),
        apiGet<LeadsPageResponse>('/api/leads/', { ...base, temperature: 'HOT' }),
        apiGet<LeadsPageResponse>('/api/leads/', { ...base, temperature: 'WARM' }),
        apiGet<LeadsPageResponse>('/api/leads/', { ...base, temperature: 'COLD' }),
      ]);
      return {
        total: allRes.total ?? allRes.meta?.total ?? 0,
        hot: hotRes.total ?? hotRes.meta?.total ?? 0,
        warm: warmRes.total ?? warmRes.meta?.total ?? 0,
        cold: coldRes.total ?? coldRes.meta?.total ?? 0,
      };
    },
  });

  if (leadsQ.isLoading) return <LoadingBox />;
  if (leadsQ.isError) return <ErrorBox err={leadsQ.error} />;

  const data = leadsQ.data;
  const items = data?.items || [];
  const totalMatched = data?.total ?? data?.meta?.total ?? items.length;
  const totalPages = Math.max(1, data?.pages ?? data?.meta?.pages ?? Math.ceil(totalMatched / pageSize));
  const currentPage = data?.page ?? data?.meta?.page ?? page;

  const hasApiCounts = (counts?.total ?? 0) > 0;
  const totalLeads = hasApiCounts
    ? counts!.total!
    : summaryCountsQ.data?.total ?? (filterTemp === 'ALL' && filterStage === 'ALL' && !searchQuery ? totalMatched : undefined);
  const hotLeads = hasApiCounts ? counts?.hot : summaryCountsQ.data?.hot;
  const warmLeads = hasApiCounts ? counts?.warm : summaryCountsQ.data?.warm;
  const coldLeads = hasApiCounts ? counts?.cold : summaryCountsQ.data?.cold;

  const cols: DashboardColumnDef<LeadItem>[] = [
    { accessorKey: 'name', header: 'Nama Lead' },
    { accessorKey: 'phoneMasked', header: 'WhatsApp', cell: (c) => c.getValue() || '—' },
    {
      accessorKey: 'temperature',
      header: 'Suhu',
      cell: (c) => (
        <span className={`chip ${toneForTemp(c.getValue() as string)}`}>{String(c.getValue() || '—')}</span>
      ),
    },
    {
      accessorKey: 'stage',
      header: 'Tahap',
      cell: (c) => STAGE_LABELS[String(c.getValue())] || String(c.getValue() || '—'),
    },
    { accessorKey: 'campaignName', header: 'Campaign', cell: (c) => c.getValue() || '—' },
    {
      accessorKey: 'waitingMinutes',
      header: 'Menunggu',
      cell: (c) => fmtDuration(c.getValue() as number | null),
    },
    {
      id: 'attribution',
      header: 'Atribusi',
      cell: (c) => {
        const attr = (c.row.original as any).attribution;
        const conf = attr?.confidence || (c.row.original as any).confidence;
        return conf ? String(conf) : '—';
      },
    },
    {
      accessorKey: 'createdAt',
      header: 'Masuk',
      cell: (c) => fmtDate(c.getValue() as string),
    },
  ];

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="kpi-grid">
        <article className="kpi">
          <span>Total lead</span>
          <strong>{fmtInt(totalLeads ?? totalMatched)}</strong>
          <small className="kpi-foot">
            {f.campaignId && f.campaignId !== 'all' ? 'Campaign terpilih' : 'Seluruh akun'}
          </small>
        </article>
        <article className="kpi">
          <span>Hot lead</span>
          <strong>{fmtInt(hotLeads)}</strong>
          <small className="kpi-foot">Siap tindak lanjut cepat</small>
        </article>
        <article className="kpi">
          <span>Warm lead</span>
          <strong>{fmtInt(warmLeads)}</strong>
          <small className="kpi-foot">Perlu nurturing</small>
        </article>
        <article className="kpi">
          <span>Cold lead</span>
          <strong>{fmtInt(coldLeads)}</strong>
          <small className="kpi-foot">Tahap awal</small>
        </article>
      </div>

      <section className="vi-results">
        <form
          className="fl-row"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            filterForm.handleSubmit();
          }}
        >
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <filterForm.Field name="search">
              {(field) => (
                <input
                  type="search"
                  className="search-input"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="Cari nama atau nomor di backend..."
                  aria-label="Cari nama atau nomor"
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 9,
                    padding: '8px 12px',
                    background: '#fff',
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
          <small style={{ color: 'var(--muted)' }}>
            Menampilkan {fmtInt(items.length)} dari {fmtInt(totalMatched)} lead · Klik baris untuk detail
          </small>
        </form>

        <TanStackTable
          data={items}
          columns={cols}
          pageSize={pageSize}
          searchPlaceholder="Saring halaman ini..."
          searchKeys={['name', 'phoneMasked', 'campaignName', 'stage']}
          onRowClick={(row) => f.onOpenLead(row)}
        />

        {totalPages > 1 && (
          <div className="pager" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="button"
              disabled={currentPage <= 1 || leadsQ.isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              ← Halaman sebelumnya
            </button>
            <span style={{ fontSize: '.85rem', color: 'var(--muted)' }}>
              Halaman {fmtInt(currentPage)} dari {fmtInt(totalPages)} ({fmtInt(totalMatched)} total)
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
  const params = useMemo(() => {
    const p: Record<string, any> = { accountId: f.accountId, days: f.days };
    if (f.campaignId && f.campaignId !== 'all') p.campaignId = f.campaignId;
    return p;
  }, [f.accountId, f.days, f.campaignId]);

  const pipeQ = useQuery({
    queryKey: ['pipeline', params],
    queryFn: () => fetchSalesRows(f.accountId, params),
  });

  if (pipeQ.isLoading) return <LoadingBox />;
  if (pipeQ.isError) return <ErrorBox err={pipeQ.error} />;

  const { rows, closedCount, confirmedValueMinor } = pipeQ.data!;
  const grouped = PIPELINE_STAGES.map((stage) => ({
    stage,
    label: STAGE_LABELS[stage] || stage,
    items: rows.filter((r) => r.stage === stage),
  }));

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="kpi-grid">
        <article className="kpi">
          <span>Total lead di pipeline</span>
          <strong>{fmtInt(rows.length)}</strong>
          <small className="kpi-foot">Klik kartu lead untuk memindahkan tahap</small>
        </article>
        <article className="kpi">
          <span>Lead closed</span>
          <strong>{fmtInt(closedCount)}</strong>
          <small className="kpi-foot">Berhasil closing</small>
        </article>
        <article className="kpi">
          <span>Nilai transaksi tercatat</span>
          <strong>{fmtMoney(confirmedValueMinor, f.currency, f.currencyOffset)}</strong>
          <small className="kpi-foot">Akumulasi deal pada tahap Closed</small>
        </article>
      </div>

      <div className="pipeline-board fl-board" style={{ display: 'grid', gap: 14 }}>
        {grouped.map((lane) => (
          <section
            key={lane.stage}
            className="pipeline-column panel"
            style={{ padding: 14, display: 'grid', gap: 10, alignContent: 'start' }}
          >
            <div className="pipeline-lane-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>{lane.label}</h3>
              <span className="chip neutral">{lane.items.length}</span>
            </div>
            {lane.items.length === 0 ? (
              <p style={{ fontSize: '.8rem', color: 'var(--muted)' }}>Kosong</p>
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                {lane.items.slice(0, 12).map((lead) => (
                  <button
                    key={lead.id}
                    type="button"
                    className="vi-tile"
                    style={{ textAlign: 'left', cursor: 'pointer' }}
                    onClick={() => f.onOpenLead(lead)}
                  >
                    <div className="vi-row">
                      <strong className="pipeline-identity">{lead.name}</strong>
                      <span className={`chip ${toneForTemp(lead.temperature)}`}>{lead.temperature}</span>
                    </div>
                    <small>{lead.campaignName || '—'}</small>
                    {lead.dealValueMinor != null && (
                      <small style={{ color: 'var(--green)', fontWeight: 600 }}>
                        {fmtMoney(lead.dealValueMinor, f.currency, f.currencyOffset)}
                      </small>
                    )}
                  </button>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

export function PrioritasSection(f: DashboardFilterParams) {
  const params = useMemo(() => {
    const p: Record<string, any> = { accountId: f.accountId, days: f.days };
    if (f.campaignId && f.campaignId !== 'all') p.campaignId = f.campaignId;
    return p;
  }, [f.accountId, f.days, f.campaignId]);

  const prioQ = useQuery({
    queryKey: ['pipeline', params, 'priority'],
    queryFn: () => fetchSalesRows(f.accountId, params),
  });

  if (prioQ.isLoading) return <LoadingBox />;
  if (prioQ.isError) return <ErrorBox err={prioQ.error} />;

  const activeRows = prioQ.data!.rows
    .filter((r) => r.stage !== 'CLOSED' && r.stage !== 'LOST')
    .sort((a, b) => {
      const rank = (t: string) => (t === 'HOT' ? 3 : t === 'WARM' ? 2 : 1);
      const diff = rank(b.temperature) - rank(a.temperature);
      if (diff !== 0) return diff;
      return (b.waitingMinutes || 0) - (a.waitingMinutes || 0);
    });

  const hotCount = activeRows.filter((r) => r.temperature === 'HOT').length;
  const warmCount = activeRows.filter((r) => r.temperature === 'WARM').length;
  const coldCount = activeRows.filter((r) => r.temperature === 'COLD').length;

  const cols: DashboardColumnDef<LeadItem>[] = [
    { accessorKey: 'name', header: 'Lead' },
    {
      accessorKey: 'temperature',
      header: 'Prioritas suhu',
      cell: (c) => <span className={`chip ${toneForTemp(c.getValue() as string)}`}>{String(c.getValue())}</span>,
    },
    {
      accessorKey: 'stage',
      header: 'Tahap',
      cell: (c) => STAGE_LABELS[String(c.getValue())] || String(c.getValue()),
    },
    {
      accessorKey: 'waitingMinutes',
      header: 'Lama menunggu',
      cell: (c) => fmtDuration(c.getValue() as number | null),
    },
    { accessorKey: 'campaignName', header: 'Campaign', cell: (c) => c.getValue() || '—' },
  ];

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <section className="vi-box">
        <div className="vi-head">
          <div>
            <h2>Komposisi antrean aktif</h2>
            <p>Lead yang belum mencapai Closed atau Lost</p>
          </div>
        </div>
        <TanStackChart
          type="bar"
          ariaLabel="Komposisi prioritas lead"
          data={[
            { label: 'HOT', value: hotCount },
            { label: 'WARM', value: warmCount },
            { label: 'COLD', value: coldCount },
          ]}
          color="#a13925"
        />
      </section>

      <section className="vi-results">
        <div className="vi-head">
          <div>
            <h2>Daftar prioritas tindak lanjut</h2>
            <p>Diurutkan dari lead HOT dan waktu tunggu terlama; klik baris untuk memperbarui status</p>
          </div>
        </div>
        <TanStackTable
          data={activeRows}
          columns={cols}
          pageSize={15}
          searchPlaceholder="Cari nama lead atau campaign..."
          searchKeys={['name', 'campaignName', 'temperature']}
          onRowClick={(row) => f.onOpenLead(row)}
        />
      </section>
    </div>
  );
}

export function PercakapanSection(f: DashboardFilterParams) {
  const params = useMemo(() => {
    const p: Record<string, any> = { accountId: f.accountId, days: f.days };
    if (f.campaignId && f.campaignId !== 'all') p.campaignId = f.campaignId;
    return p;
  }, [f.accountId, f.days, f.campaignId]);

  const convQ = useQuery({
    queryKey: ['conversations', params],
    queryFn: async () => {
      const first = await apiGet<any>('/api/analytics/audience/conversations', params);
      if ((first?.classifiedLeads ?? 0) > 0) return first;
      // Anchor to latest lead date when ad insights period ends before latest WhatsApp leads.
      try {
        const latest = await apiGet<{ items?: Array<{ createdAt?: string }> }>('/api/leads/', {
          accountId: f.accountId,
          page: 1,
          page_size: 5,
          sortBy: 'createdAt',
          dir: 'desc',
        });
        const until = latest?.items?.[0]?.createdAt?.slice(0, 10);
        if (until && until !== first?.period?.until) {
          return await apiGet<any>('/api/analytics/audience/conversations', { ...params, until });
        }
      } catch {}
      return first;
    },
  });

  const anchoredUntil = convQ.data?.period?.until;
  const audQ = useQuery({
    queryKey: ['audience-overview', params, anchoredUntil],
    enabled: !convQ.isLoading,
    queryFn: () =>
      apiGet<any>(
        '/api/analytics/audience/',
        anchoredUntil ? { ...params, until: anchoredUntil } : params,
      ),
  });

  if (convQ.isLoading) return <LoadingBox />;
  if (convQ.isError) return <ErrorBox err={convQ.error} />;

  const d = convQ.data || {};
  const counts = [...((d.counts || []) as Array<{ responseType: string; count: number }>)].sort(
    (a, b) => (b.count || 0) - (a.count || 0),
  );
  const sentiment = d.sentiment || {};
  const sentimentTotal = (sentiment.positif || 0) + (sentiment.netral || 0) + (sentiment.negatif || 0);
  const dist = (audQ.data?.distribution || []) as Array<{ temperature: string; count: number; share: number | null }>;
  const topType = counts[0];
  const classified = d.classifiedLeads || 0;
  const topShare = classified > 0 && topType ? (topType.count || 0) / classified : 0;

  const cols: DashboardColumnDef<any>[] = [
    { accessorKey: 'responseType', header: 'Kategori respons' },
    { accessorKey: 'count', header: 'Jumlah lead', cell: (c) => fmtInt(c.getValue() as number) },
    {
      id: 'share',
      header: 'Porsi',
      cell: (c) => {
        const count = c.row.original.count || 0;
        return classified > 0 ? fmtPct(count / classified) : '—';
      },
    },
  ];

  const sentimentRows = [
    { label: 'Positif', count: sentiment.positif || 0, color: '#12654f' },
    { label: 'Netral', count: sentiment.netral || 0, color: '#326eae' },
    { label: 'Negatif', count: sentiment.negatif || 0, color: '#c15b46' },
  ];

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className={`vi-tip ${classified === 0 ? 'orange' : ''}`}>
        <div>
          <strong>
            {classified > 0 && topType
              ? `${topType.responseType} paling sering muncul (${fmtPct(topShare)})`
              : 'Status data percakapan'}
          </strong>
          <p>
            {d.explanation?.text ||
              d.timingExplanation?.text ||
              d.note ||
              `${fmtInt(classified)} lead terklasifikasi pada periode ${d.period?.label || `${f.days} hari`}.`}
          </p>
        </div>
        <a href={sectionHref('lead')} className="vi-link">
          Buka daftar lead →
        </a>
      </div>

      <div className="kpi-grid">
        <article className="kpi">
          <span>Lead terklasifikasi</span>
          <strong>{fmtInt(classified)}</strong>
          <small className="kpi-foot">{d.period?.label || `${f.days} hari`}</small>
        </article>
        <article className="kpi">
          <span>Median waktu respons</span>
          <strong>{fmtDuration(d.timed?.medianSeconds, 'sec')}</strong>
          <small className="kpi-foot">
            {fmtInt(d.timed?.measuredLeads)} dari {fmtInt(d.timed?.observedLeads)} lead terukur
          </small>
        </article>
        <article className="kpi">
          <span>Sentimen (+ / ~ / -)</span>
          <strong>
            {fmtInt(sentiment.positif)} / {fmtInt(sentiment.netral)} / {fmtInt(sentiment.negatif)}
          </strong>
          <small className="kpi-foot">
            {sentimentTotal > 0 ? `${fmtPct((sentiment.positif || 0) / sentimentTotal)} positif` : 'Belum ada sentimen'}
          </small>
        </article>
        <article className="kpi">
          <span>Cakupan sampel</span>
          <strong>{fmtInt(d.sample?.n)}</strong>
          <small className="kpi-foot">{d.sample?.gate || '≥ 30 chat'}</small>
        </article>
      </div>

      <div className="vi-grid vi-two">
        <section className="vi-box">
          <div className="vi-head">
            <div>
              <h2>Distribusi jenis respons</h2>
              <p>Klasifikasi niat percakapan WhatsApp · {d.period?.label || `${f.days} hari`}</p>
            </div>
          </div>
          <TanStackChart
            type="bar"
            ariaLabel="Distribusi jenis respons"
            data={counts.map((c) => ({ label: c.responseType, value: c.count || 0 }))}
            color="#255ccb"
          />
        </section>

        <section className="vi-box">
          <div className="vi-head">
            <div>
              <h2>Suhu audiens &amp; sentimen percakapan</h2>
              <p>{audQ.data?.note || `Proporsi Hot / Warm / Cold (${fmtInt(audQ.data?.total)} lead)`}</p>
            </div>
          </div>
          <TanStackChart
            type="bar"
            ariaLabel="Distribusi suhu audiens"
            data={dist.map((x) => ({ label: x.temperature.toUpperCase(), value: x.count || 0 }))}
            color="#12654f"
          />
          <div style={{ display: 'grid', gap: 8, marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
            <strong>Komposisi sentimen</strong>
            {sentimentRows.map((row) => {
              const share = sentimentTotal > 0 ? row.count / sentimentTotal : 0;
              return (
                <div key={row.label} style={{ display: 'grid', gap: 4 }}>
                  <div className="vi-row" style={{ justifyContent: 'space-between' }}>
                    <span>{row.label}</span>
                    <small>
                      {fmtInt(row.count)} ({sentimentTotal > 0 ? fmtPct(share) : '—'})
                    </small>
                  </div>
                  <div className="vi-rail">
                    <i style={{ width: `${sentimentTotal > 0 ? Math.max(2, Math.round(share * 100)) : 0}%`, background: row.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="vi-results">
        <div className="vi-head">
          <div>
            <h2>Tabel kategori respons</h2>
            <p>{fmtInt(classified)} lead terklasifikasi pada {counts.length} kategori</p>
          </div>
        </div>
        <TanStackTable
          data={counts}
          columns={cols}
          pageSize={10}
          searchPlaceholder="Cari kategori respons..."
          searchKeys={['responseType']}
        />
      </section>
    </div>
  );
}
