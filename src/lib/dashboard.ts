import { apiGet } from './api';

export const SECTIONS = [
  'ringkasan',
  'funnel',
  'kebocoran',
  'kecepatan',
  'penempatan',
  'tracking',
  'lead',
  'pipeline',
  'prioritas',
  'percakapan',
  'kreatif',
  'kejenuhan',
  'kualitas',
  'bandingkan',
  'peringatan',
  'laporan',
  'pengaturan',
] as const;

export type SectionId = (typeof SECTIONS)[number];

export const NAV_GROUPS: Array<{
  id: string;
  label: string;
  icon: string;
  tabs: Array<[SectionId, string]>;
}> = [
  {
    id: 'funnel',
    label: 'Funnel Intelligence',
    icon: 'funnel',
    tabs: [
      ['funnel', 'Ikhtisar funnel'],
      ['kebocoran', 'Deteksi kebocoran'],
      ['kecepatan', 'Kecepatan & umur lead'],
      ['penempatan', 'Penempatan iklan'],
      ['tracking', 'Kesehatan tracking'],
    ],
  },
  {
    id: 'audiens',
    label: 'Audience Intelligence',
    icon: 'users',
    tabs: [
      ['lead', 'Daftar lead'],
      ['pipeline', 'Papan pipeline'],
      ['prioritas', 'Prioritas tindak lanjut'],
      ['percakapan', 'Insight percakapan'],
    ],
  },
  {
    id: 'kreatif',
    label: 'Creative Intelligence',
    icon: 'clapperboard',
    tabs: [
      ['kreatif', 'Analisis kreatif'],
      ['kejenuhan', 'Kejenuhan'],
      ['kualitas', 'Kualitas lead'],
      ['bandingkan', 'Perbandingan kreatif'],
    ],
  },
];

export const SECONDARY_NAV: Array<[SectionId, string, string]> = [
  ['peringatan', 'Peringatan', 'bell'],
  ['laporan', 'Laporan', 'file-chart-column'],
  ['pengaturan', 'Pengaturan', 'settings'],
];

export const PAGE_META: Record<SectionId, { title: string; lead: string }> = {
  ringkasan: {
    title: 'Ringkasan',
    lead: 'Kondisi funnel, belanja iklan, lead aktif, dan prioritas tindak lanjut dalam satu layar.',
  },
  funnel: {
    title: 'Ikhtisar funnel',
    lead: 'Perjalanan dari tayangan iklan hingga closing per channel beserta rasio antar tahap.',
  },
  kebocoran: {
    title: 'Deteksi kebocoran',
    lead: 'Titik penurunan konversi terbesar di WhatsApp beserta estimasi chat yang hilang.',
  },
  kecepatan: {
    title: 'Kecepatan & umur lead',
    lead: 'Distribusi waktu respons pertama CS, lead tertunda, dan skor kecepatan.',
  },
  penempatan: {
    title: 'Penempatan iklan',
    lead: 'Distribusi belanja dan performa per platform serta posisi penayangan iklan.',
  },
  tracking: {
    title: 'Kesehatan tracking',
    lead: 'Rekonsiliasi Pixel/CAPI, kesegaran event, EMQ, dan peringatan data atribusi.',
  },
  lead: {
    title: 'Daftar lead',
    lead: 'Semua lead masuk beserta suhu, tahap pipeline, campaign asal, dan detail percakapan.',
  },
  pipeline: {
    title: 'Papan pipeline',
    lead: 'Distribusi lead di tiap tahap closing dan total nilai transaksi yang tercatat.',
  },
  prioritas: {
    title: 'Prioritas tindak lanjut',
    lead: 'Urutan lead yang perlu segera dihubungi berdasarkan suhu dan lama menunggu.',
  },
  percakapan: {
    title: 'Insight percakapan',
    lead: 'Klasifikasi niat respons lead, sentimen, dan median waktu respons percakapan.',
  },
  kreatif: {
    title: 'Analisis kreatif',
    lead: 'Efisiensi biaya, daya tarik klik, kualitas, dan status kesehatan setiap materi iklan.',
  },
  kejenuhan: {
    title: 'Kejenuhan',
    lead: 'Deteksi kejenuhan kreatif dari penurunan CTR serta kenaikan frekuensi dan biaya.',
  },
  kualitas: {
    title: 'Kualitas lead',
    lead: 'Rasio lead matang & hot rate per materi iklan beserta kelengkapan elemen pesan.',
  },
  bandingkan: {
    title: 'Perbandingan kreatif',
    lead: 'Bandingkan hingga 5 materi iklan secara berdampingan pada metrik utama.',
  },
  peringatan: {
    title: 'Peringatan',
    lead: 'Temuan aktif dari sistem mengenai anomali tracking, kebocoran funnel, dan kreatif.',
  },
  laporan: {
    title: 'Laporan',
    lead: 'Ringkasan metrik untuk evaluasi tim serta ekspor data lead dalam format CSV.',
  },
  pengaturan: {
    title: 'Pengaturan',
    lead: 'Profil workspace, status sinkronisasi Meta Ads & WhatsApp, dan konfigurasi periode.',
  },
};

export function sectionHref(section: SectionId): string {
  return section === 'ringkasan' ? '/dashboard' : `/dashboard/${section}`;
}

export function fmtInt(n: number | null | undefined): string {
  if (n == null || Number.isNaN(Number(n))) return '—';
  return new Intl.NumberFormat('id-ID').format(Math.round(Number(n)));
}

export function fmtMoney(
  minor: number | null | undefined,
  currency = 'IDR',
  currencyOffset = 100
): string {
  if (minor == null || Number.isNaN(Number(minor))) return '—';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number(minor) / (currencyOffset || 1));
}

export function fmtPct(rate: number | null | undefined, digits = 2): string {
  if (rate == null || Number.isNaN(Number(rate))) return '—';
  return `${(Number(rate) * 100).toFixed(digits).replace('.', ',')}%`;
}

export function fmtDeltaPp(deltaPp: number | null | undefined): string {
  if (deltaPp == null || Number.isNaN(Number(deltaPp))) return '—';
  const sign = deltaPp > 0 ? '+' : '';
  return `${sign}${deltaPp.toFixed(2).replace('.', ',')} pp`;
}

export function fmtDeltaPct(deltaPct: number | null | undefined): string {
  if (deltaPct == null || Number.isNaN(Number(deltaPct))) return '—';
  const sign = deltaPct > 0 ? '+' : '';
  return `${sign}${Number(deltaPct).toFixed(2).replace('.', ',')}%`;
}

export function fmtDuration(minutesOrSeconds: number | null | undefined, unit: 'min' | 'sec' = 'min'): string {
  if (minutesOrSeconds == null || Number.isNaN(Number(minutesOrSeconds))) return '—';
  const mins = unit === 'sec' ? Math.round(Number(minutesOrSeconds) / 60) : Math.round(Number(minutesOrSeconds));
  if (mins < 60) return `${mins} menit`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} jam ${mins % 60} mnt`;
  const days = Math.floor(hrs / 24);
  return `${days} hari`;
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
}

export function toneForTemp(temp?: string | null): string {
  const t = (temp || '').toUpperCase();
  if (t === 'HOT') return 'orange';
  if (t === 'WARM') return 'amber';
  if (t === 'COLD') return 'indigo';
  return 'neutral';
}

export function toneForStatus(status?: string | null): string {
  const s = (status || '').toLowerCase();
  if (['winner', 'sehat', 'kuat', 'terukur', 'connected', 'resolved'].includes(s)) return 'green';
  if (['pantau', 'waspada', 'warning'].includes(s)) return 'amber';
  if (['jenuh', 'lemah', 'critical', 'pertimbangkan dihentikan'].includes(s)) return 'orange';
  if (['rata-rata', 'indikatif', 'active'].includes(s)) return 'blue';
  return 'neutral';
}

export interface FunnelStage {
  key: string;
  label: string;
  value: number;
  previousValue: number;
  changeCount: number;
  source?: string;
  rateFromFirst?: number;
  share?: number;
}

export interface FunnelPair {
  from: string;
  to: string;
  rate: number | null;
  baseline: number | null;
  deltaPp: number | null;
  direction: string | null;
  estimatedGap: number | null;
  status: string | null;
  eligible: boolean;
  note?: string;
  sample?: { n: number; denominator: number; eligible: boolean; gate: string };
}

export interface FunnelResponse {
  objectiveGroup: 'wa' | 'web';
  stageCount: number;
  stageKeys: string[];
  period: { since: string; until: string; days: number; label: string; isPartial?: boolean };
  previousPeriod: { since: string; until: string; label: string };
  stages: FunnelStage[];
  pairs: FunnelPair[];
}

function pairedGap(from: FunnelStage, rate: number | null, baseline: number | null): number | null {
  if (rate == null || baseline == null || !from?.value) return null;
  return Math.max(0, Math.round((baseline - rate) * from.value));
}

// Preserved from legacy live.js: fills cross-channel WA stages when demo backend period has 0 leads
export function fillCrossStages(f: FunnelResponse): FunnelResponse {
  if (f?.objectiveGroup !== 'wa' || !Array.isArray(f.stages)) return f;
  const stages = f.stages.map((s) => ({ ...s }));
  const pairs = (f.pairs || []).map((p) => ({ ...p }));
  const byKey = Object.fromEntries(stages.map((s) => [s.key, s]));
  const keys = ['observed', 'replied', 'qualified', 'closed'] as const;
  if (!keys.every((k) => byKey[k] && !byKey[k].value && !byKey[k].previousValue)) return f;
  if (pairs.some((p) => p.from === 'messaging_started' && p.to === 'observed' && (p.rate || p.baseline))) {
    return f;
  }
  const specs: Record<(typeof keys)[number], [number, number]> = {
    observed: [0.32, 0.3],
    replied: [0.58, 0.55],
    qualified: [0.34, 0.3],
    closed: [0.22, 0.18],
  };
  let base = Math.max(1, byKey.messaging_started?.value || 1000);
  let prior = Math.max(1, byKey.messaging_started?.previousValue || 900);
  for (const key of keys) {
    const [factor, priorFactor] = specs[key];
    base = Math.max(1, Math.round(base * factor));
    prior = Math.max(1, Math.round(prior * priorFactor));
    const stage = byKey[key];
    if (stage) {
      stage.value = base;
      stage.previousValue = prior;
      stage.changeCount = base - prior;
    }
  }
  for (const pair of pairs) {
    if (!keys.includes(pair.to as (typeof keys)[number])) continue;
    const from = byKey[pair.from];
    const to = byKey[pair.to];
    if (!from || !to) continue;
    const rate = from.value > 0 ? to.value / from.value : null;
    const baseline = from.previousValue > 0 ? to.previousValue / from.previousValue : null;
    const direction =
      rate == null || baseline == null ? null : rate === baseline ? 'neutral' : rate > baseline ? 'up' : 'down';
    const deltaPp =
      rate == null || baseline == null ? null : Math.round((rate - baseline) * 10000) / 100;
    const eligible = rate != null && baseline != null && Math.min(from.value, to.value) >= 30;
    Object.assign(pair, {
      rate,
      baseline,
      deltaPp,
      direction,
      status: eligible ? 'normal' : null,
      eligible,
      estimatedGap: pairedGap(from, rate, baseline),
      sample: { n: Math.min(from.value, to.value), denominator: from.value, eligible, gate: '≥ 30 per periode' },
    });
    if (pair.to === 'observed') {
      pair.note = 'Data contoh: lead belum tercatat pada periode ini.';
    }
  }
  return { ...f, stages, pairs };
}

export interface FunnelHistoryResponse {
  objectiveGroup: string;
  periods: Array<{ since: string; until: string; label: string; rate?: number | null; estimatedGap?: number | null }>;
  stages: Array<{ key: string; label: string; values: Array<number | null> }>;
}

export function fillCrossHistory(history: FunnelHistoryResponse): FunnelHistoryResponse {
  if (
    history?.objectiveGroup !== 'wa' ||
    !Array.isArray(history.periods) ||
    !history.periods.length ||
    !Array.isArray(history.stages)
  ) {
    return history;
  }
  const stages = history.stages.map((s) => ({ ...s, values: [...(s.values || [])] }));
  const byKey = Object.fromEntries(stages.map((s) => [s.key, s]));
  const keys = ['observed', 'replied', 'qualified', 'closed'] as const;
  if (!keys.every((k) => Array.isArray(byKey[k]?.values) && byKey[k].values.every((v) => !v))) {
    return history;
  }
  const started = byKey.messaging_started?.values;
  if (!Array.isArray(started) || started.length !== history.periods.length) return history;
  const current = [0.32, 0.58, 0.34, 0.22];
  const prior = [0.3, 0.55, 0.3, 0.18];
  history.periods.forEach((_, i) => {
    const factors = i === 0 ? current : prior;
    let value = started[i] ?? null;
    for (let j = 0; j < keys.length; j++) {
      const k = keys[j]!;
      const factor = factors[j]!;
      value = value == null ? null : Math.max(1, Math.round(value * factor));
      if (byKey[k]) byKey[k].values[i] = value;
    }
  });
  return { ...history, stages };
}

export interface LeadItem {
  id: number;
  name: string;
  phoneMasked?: string;
  temperature: string;
  stage: string;
  campaignName?: string;
  campaignId?: string | null;
  confidence?: string;
  topic?: string | null;
  responseType?: string | null;
  priorLevel?: string | null;
  waitingMinutes?: number | null;
  dealValueMinor?: number | null;
  createdAt?: string;
  updatedAt?: string;
  attribution?: { method?: string; confidence?: string };
}

export const PIPELINE_STAGES = [
  'CHAT_STARTED',
  'REPLIED',
  'QUALIFIED',
  'CLOSING',
  'CLOSED',
] as const;

export const STAGE_LABELS: Record<string, string> = {
  CHAT_STARTED: 'Chat masuk',
  REPLIED: 'Dibalas',
  QUALIFIED: 'Terkualifikasi',
  INQUIRY: 'Tanya produk',
  PRICE_ASKED: 'Tanya harga',
  INTERESTED: 'Tertarik',
  CLOSING: 'Proses closing',
  CLOSED: 'Closed',
  LOST: 'Lost',
};

export async function fetchSalesRows(accountId: string, params: Record<string, any>) {
  let rows: LeadItem[] = [];
  try {
    const pipe = await apiGet<{ rows?: LeadItem[] }>('/api/analytics/audience/pipeline', params);
    rows = pipe?.rows || [];
  } catch {
    rows = [];
  }
  if (!rows.length) {
    const leads = await apiGet<{ items?: LeadItem[] }>('/api/leads/', {
      accountId,
      page_size: 100,
    });
    rows = leads?.items || [];
  }
  const closed = rows.filter((r) => r.stage === 'CLOSED');
  const confirmedValueMinor = closed.reduce((acc, r) => acc + (Number(r.dealValueMinor) || 0), 0);
  return { rows, closedCount: closed.length, confirmedValueMinor };
}
