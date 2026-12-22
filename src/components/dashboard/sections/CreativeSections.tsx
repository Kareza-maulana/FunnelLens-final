import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiGet, getErrorMessage } from '../../../lib/api';
import {
  fmtInt,
  fmtMoney,
  fmtPct,
  toneForStatus,
} from '../../../lib/dashboard';
import TanStackChart from '../TanStackChart';
import TanStackTable, { type DashboardColumnDef } from '../TanStackTable';
import type { DashboardFilterParams } from '../types';

function useParams(f: DashboardFilterParams) {
  return useMemo(() => {
    const p: Record<string, any> = { accountId: f.accountId, days: f.days };
    if (f.campaignId && f.campaignId !== 'all') p.campaignId = f.campaignId;
    return p;
  }, [f.accountId, f.days, f.campaignId]);
}

function LoadingBox() {
  return (
    <div className="panel" style={{ padding: 24, color: 'var(--muted)' }}>
      Memuat data kreatif...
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

export function KreatifSection(f: DashboardFilterParams) {
  const params = useParams(f);
  const creativesQ = useQuery({
    queryKey: ['creatives', params],
    queryFn: () => apiGet<any>('/api/analytics/creatives/', params),
  });

  if (creativesQ.isLoading) return <LoadingBox />;
  if (creativesQ.isError) return <ErrorBox err={creativesQ.error} />;

  const list = (creativesQ.data?.creatives || []) as Array<any>;
  const winners = list.filter((c) => c.status === 'Winner').length;
  const watch = list.filter((c) => c.status === 'Pantau').length;
  const fatigued = list.filter((c) => c.fatigued || c.status === 'Jenuh').length;

  const cols: DashboardColumnDef<any>[] = [
    { accessorKey: 'name', header: 'Nama Kreatif' },
    {
      accessorKey: 'objectiveGroup',
      header: 'Channel',
      cell: (c) => String(c.getValue() || '—').toUpperCase(),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: (c) => <span className={`chip ${toneForStatus(c.getValue() as string)}`}>{String(c.getValue() || '—')}</span>,
    },
    {
      accessorKey: 'spendMinor',
      header: 'Belanja',
      cell: (c) => fmtMoney(c.getValue() as number, f.currency, f.currencyOffset),
    },
    { accessorKey: 'results', header: 'Hasil', cell: (c) => fmtInt(c.getValue() as number) },
    {
      accessorKey: 'costPerResultMinor',
      header: 'Biaya / Hasil',
      cell: (c) => fmtMoney(c.getValue() as number, f.currency, f.currencyOffset),
    },
    { accessorKey: 'ctr', header: 'CTR', cell: (c) => fmtPct(c.getValue() as number) },
    {
      accessorKey: 'frequency',
      header: 'Frekuensi',
      cell: (c) => (c.getValue() != null ? Number(c.getValue()).toFixed(2) : '—'),
    },
  ];

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="kpi-grid">
        <article className="kpi">
          <span>Total materi kreatif</span>
          <strong>{fmtInt(list.length)}</strong>
          <small className="kpi-foot">{creativesQ.data?.period?.label}</small>
        </article>
        <article className="kpi">
          <span>Status Winner</span>
          <strong>{fmtInt(winners)}</strong>
          <small className="kpi-foot">Performa kuat &amp; stabil</small>
        </article>
        <article className="kpi">
          <span>Status Pantau</span>
          <strong>{fmtInt(watch)}</strong>
          <small className="kpi-foot">Butuh observasi lanjutan</small>
        </article>
        <article className="kpi">
          <span>Terindikasi jenuh</span>
          <strong>{fmtInt(fatigued)}</strong>
          <small className="kpi-foot">Pertimbangkan rotasi materi</small>
        </article>
      </div>

      <section className="vi-box">
        <div className="vi-head">
          <div>
            <h2>Top 10 kreatif berdasarkan hasil</h2>
            <p>Volume hasil per materi iklan</p>
          </div>
        </div>
        <TanStackChart
          type="bar"
          ariaLabel="Top 10 kreatif berdasarkan hasil"
          data={list.slice(0, 10).map((c) => ({ label: c.name, value: c.results || 0 }))}
          color="#255ccb"
        />
      </section>

      <section className="vi-results">
        <h2>Daftar materi kreatif</h2>
        <TanStackTable
          data={list}
          columns={cols}
          pageSize={12}
          searchPlaceholder="Cari nama kreatif atau status..."
          searchKeys={['name', 'status', 'objectiveGroup']}
        />
      </section>
    </div>
  );
}

export function KejenuhanSection(f: DashboardFilterParams) {
  const params = useParams(f);
  const fatigueQ = useQuery({
    queryKey: ['fatigue', params],
    queryFn: () => apiGet<any>('/api/analytics/creatives/fatigue', params),
  });

  if (fatigueQ.isLoading) return <LoadingBox />;
  if (fatigueQ.isError) return <ErrorBox err={fatigueQ.error} />;

  const list = (fatigueQ.data?.creatives || []) as Array<any>;

  const cols: DashboardColumnDef<any>[] = [
    { accessorKey: 'name', header: 'Kreatif' },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: (c) => <span className={`chip ${toneForStatus(c.getValue() as string)}`}>{String(c.getValue() || '—')}</span>,
    },
    {
      accessorKey: 'drop',
      header: 'Penurunan CTR',
      cell: (c) => fmtPct(c.getValue() as number),
    },
    {
      id: 'ctrShift',
      header: 'CTR Awal → Kini',
      cell: (c) =>
        `${fmtPct(c.row.original.base?.ctr)} → ${fmtPct(c.row.original.now?.ctr)}`,
    },
    {
      id: 'freqShift',
      header: 'Frekuensi Awal → Kini',
      cell: (c) =>
        `${Number(c.row.original.frequency?.base || 0).toFixed(2)} → ${Number(
          c.row.original.frequency?.now || 0
        ).toFixed(2)}`,
    },
    {
      accessorKey: 'consecutiveDays',
      header: 'Hari berturut',
      cell: (c) => `${fmtInt(c.getValue() as number)} hari`,
    },
  ];

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <section className="vi-box">
        <div className="vi-head">
          <div>
            <h2>Tingkat penurunan CTR kreatif teratas (%)</h2>
            <p>Membandingkan CTR periode awal vs saat ini</p>
          </div>
        </div>
        <TanStackChart
          type="bar"
          ariaLabel="Penurunan CTR kreatif"
          data={list.slice(0, 10).map((c) => ({
            label: c.name,
            value: Math.round((c.drop || 0) * 1000) / 10,
          }))}
          color="#a13925"
          yLabel="% drop"
        />
      </section>

      <section className="vi-results">
        <h2>Tabel kejenuhan kreatif</h2>
        <TanStackTable
          data={list}
          columns={cols}
          pageSize={12}
          searchPlaceholder="Cari kreatif atau status..."
          searchKeys={['name', 'status']}
        />
      </section>
    </div>
  );
}

export function KualitasSection(f: DashboardFilterParams) {
  const params = useParams(f);
  const qualityQ = useQuery({
    queryKey: ['creative-quality', params],
    queryFn: () => apiGet<any>('/api/analytics/creatives/lead-quality', params),
  });

  if (qualityQ.isLoading) return <LoadingBox />;
  if (qualityQ.isError) return <ErrorBox err={qualityQ.error} />;

  const rows = (qualityQ.data?.rows || []) as Array<any>;

  const cols: DashboardColumnDef<any>[] = [
    { accessorKey: 'name', header: 'Kreatif' },
    {
      accessorKey: 'costPerConversationMinor',
      header: 'Biaya / Percakapan',
      cell: (c) => fmtMoney(c.getValue() as number, f.currency, f.currencyOffset),
    },
    { accessorKey: 'hotLeads', header: 'Hot Lead', cell: (c) => fmtInt(c.getValue() as number) },
    {
      accessorKey: 'assessedMatureLeads',
      header: 'Lead Matang',
      cell: (c) => fmtInt(c.getValue() as number),
    },
    {
      accessorKey: 'hotRate',
      header: 'Hot Rate',
      cell: (c) => fmtPct(c.getValue() as number | null),
    },
    {
      accessorKey: 'note',
      header: 'Catatan',
      cell: (c) => c.getValue() || '—',
    },
  ];

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <section className="vi-box">
        <div className="vi-head">
          <div>
            <h2>Biaya per percakapan per kreatif</h2>
            <p>{qualityQ.data?.period?.label}</p>
          </div>
        </div>
        <TanStackChart
          type="bar"
          ariaLabel="Biaya per percakapan per kreatif"
          data={rows.slice(0, 10).map((r) => ({
            label: r.name,
            value: Math.round((r.costPerConversationMinor || 0) / (f.currencyOffset || 1)),
          }))}
          color="#12654f"
          yLabel={f.currency}
        />
      </section>

      <section className="vi-results">
        <h2>Kualitas lead per materi iklan</h2>
        <TanStackTable
          data={rows}
          columns={cols}
          pageSize={12}
          searchPlaceholder="Cari kreatif..."
          searchKeys={['name', 'note']}
        />
      </section>
    </div>
  );
}

export function BandingkanSection(f: DashboardFilterParams) {
  const params = useParams(f);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [metric, setMetric] = useState<'results' | 'ctr' | 'costPerResultMinor'>('results');

  const creativesQ = useQuery({
    queryKey: ['creatives', params],
    queryFn: () => apiGet<any>('/api/analytics/creatives/', params),
  });

  if (creativesQ.isLoading) return <LoadingBox />;
  if (creativesQ.isError) return <ErrorBox err={creativesQ.error} />;

  const list = (creativesQ.data?.creatives || []) as Array<any>;
  const activeIds =
    selectedIds.length > 0 ? selectedIds : list.slice(0, 3).map((c) => c.creativeId);
  const compared = list.filter((c) => activeIds.includes(c.creativeId));

  function toggleId(id: string) {
    setSelectedIds((prev) => {
      const base = prev.length ? prev : list.slice(0, 3).map((c) => c.creativeId);
      if (base.includes(id)) {
        return base.length > 1 ? base.filter((x) => x !== id) : base;
      }
      if (base.length >= 5) {
        f.onNotify('Maksimal 5 kreatif untuk perbandingan');
        return base;
      }
      return [...base, id];
    });
  }

  const cols: DashboardColumnDef<any>[] = [
    { accessorKey: 'name', header: 'Kreatif' },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: (c) => <span className={`chip ${toneForStatus(c.getValue() as string)}`}>{String(c.getValue() || '—')}</span>,
    },
    {
      accessorKey: 'spendMinor',
      header: 'Belanja',
      cell: (c) => fmtMoney(c.getValue() as number, f.currency, f.currencyOffset),
    },
    { accessorKey: 'results', header: 'Hasil', cell: (c) => fmtInt(c.getValue() as number) },
    {
      accessorKey: 'costPerResultMinor',
      header: 'Biaya / Hasil',
      cell: (c) => fmtMoney(c.getValue() as number, f.currency, f.currencyOffset),
    },
    { accessorKey: 'ctr', header: 'CTR', cell: (c) => fmtPct(c.getValue() as number) },
    {
      accessorKey: 'roas',
      header: 'ROAS',
      cell: (c) => (c.getValue() != null ? Number(c.getValue()).toFixed(2) + 'x' : '—'),
    },
  ];

  return (
    <div style={{ display: 'grid', gap: 18 }}>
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
            <option value="costPerResultMinor">Biaya per hasil ({f.currency})</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {list.slice(0, 15).map((c) => {
            const checked = activeIds.includes(c.creativeId);
            return (
              <button
                key={c.creativeId}
                type="button"
                className={checked ? 'button primary' : 'button'}
                onClick={() => toggleId(c.creativeId)}
              >
                {c.name}
              </button>
            );
          })}
        </div>

        <TanStackChart
          type="bar"
          ariaLabel="Grafik perbandingan kreatif"
          data={compared.map((c) => ({
            label: c.name,
            value:
              metric === 'ctr'
                ? Math.round((c.ctr || 0) * 10000) / 100
                : metric === 'costPerResultMinor'
                  ? Math.round((c.costPerResultMinor || 0) / (f.currencyOffset || 1))
                  : c.results || 0,
          }))}
          color="#5938a5"
        />
      </section>

      <section className="vi-results">
        <h2>Tabel perbandingan berdampingan</h2>
        <TanStackTable
          data={compared}
          columns={cols}
          pageSize={5}
          searchPlaceholder="Cari di daftar terpilih..."
          searchKeys={['name', 'status']}
        />
      </section>
    </div>
  );
}
