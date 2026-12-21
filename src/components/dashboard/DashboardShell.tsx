import { useEffect, useState } from 'react';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { apiGet } from '../../lib/api';
import { clearTokens, getTokens, logout } from '../../lib/auth';
import {
  NAV_GROUPS,
  PAGE_META,
  SECONDARY_NAV,
  sectionHref,
  type LeadItem,
  type SectionId,
} from '../../lib/dashboard';
import { queryClient } from '../../lib/query-client';
import LeadDetailModal from './LeadDetailModal';
import {
  LeadSection,
  PercakapanSection,
  PipelineSection,
  PrioritasSection,
} from './sections/AudienceSections';
import {
  BandingkanSection,
  KejenuhanSection,
  KreatifSection,
  KualitasSection,
} from './sections/CreativeSections';
import {
  FunnelSection,
  KebocoranSection,
  KecepatanSection,
  PenempatanSection,
  RingkasanSection,
  TrackingSection,
} from './sections/FunnelSections';
import {
  LaporanSection,
  PengaturanSection,
  PeringatanSection,
} from './sections/OpsSections';
import type { DashboardFilterParams } from './types';

function BrandMark() {
  return (
    <a className="brand" href="/dashboard">
      <span className="brand-icon" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none">
          <path
            d="M5 7h22l-8 9v8l-6 3V16L5 7Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span>
        Funnel<span className="brand-dot">·</span>Lens
      </span>
    </a>
  );
}

function SectionView({ section, params }: { section: SectionId; params: DashboardFilterParams }) {
  switch (section) {
    case 'ringkasan':
      return <RingkasanSection {...params} />;
    case 'funnel':
      return <FunnelSection {...params} />;
    case 'kebocoran':
      return <KebocoranSection {...params} />;
    case 'kecepatan':
      return <KecepatanSection {...params} />;
    case 'penempatan':
      return <PenempatanSection {...params} />;
    case 'tracking':
      return <TrackingSection {...params} />;
    case 'lead':
      return <LeadSection {...params} />;
    case 'pipeline':
      return <PipelineSection {...params} />;
    case 'prioritas':
      return <PrioritasSection {...params} />;
    case 'percakapan':
      return <PercakapanSection {...params} />;
    case 'kreatif':
      return <KreatifSection {...params} />;
    case 'kejenuhan':
      return <KejenuhanSection {...params} />;
    case 'kualitas':
      return <KualitasSection {...params} />;
    case 'bandingkan':
      return <BandingkanSection {...params} />;
    case 'peringatan':
      return <PeringatanSection {...params} />;
    case 'laporan':
      return <LaporanSection {...params} />;
    case 'pengaturan':
      return <PengaturanSection {...params} />;
    default:
      return <RingkasanSection {...params} />;
  }
}

function DashboardShellInner({ section }: { section: SectionId }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [days, setDays] = useState<number>(30);
  const [campaignId, setCampaignId] = useState<string>('all');
  const [channel, setChannel] = useState<'wa' | 'web'>('wa');
  const [selectedLead, setSelectedLead] = useState<LeadItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const { accessToken } = getTokens();
    if (!accessToken) {
      window.location.href = '/login';
    }
  }, []);

  const profileQ = useQuery({
    queryKey: ['profile'],
    queryFn: () => apiGet<any>('/api/profile/'),
    retry: false,
  });

  useEffect(() => {
    if (profileQ.isError) {
      clearTokens();
      window.location.href = '/login';
    }
  }, [profileQ.isError]);

  const accountQ = useQuery({
    queryKey: ['selected-account'],
    enabled: Boolean(profileQ.data),
    queryFn: async () => {
      try {
        return await apiGet<any>('/api/accounts/selected');
      } catch {
        const list = await apiGet<any[]>('/api/accounts/');
        return Array.isArray(list) ? list[0] : null;
      }
    },
  });

  const account = accountQ.data;
  const accountId: string = account?.id || '';
  const currency: string = account?.currency || 'IDR';
  const currencyOffset: number = Number(account?.currencyOffset) || 100;

  const campaignsQ = useQuery({
    queryKey: ['summary-campaigns', accountId, days],
    enabled: Boolean(accountId),
    queryFn: () => apiGet<any>('/api/analytics/summary', { accountId, days }),
  });

  const campaigns = (campaignsQ.data?.campaigns || []) as Array<{
    campaignId: string;
    name: string;
  }>;

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const meta = PAGE_META[section] || PAGE_META.ringkasan;
  const userName = profileQ.data?.fullName || profileQ.data?.email || 'Akun';

  if (profileQ.isLoading || (profileQ.data && accountQ.isLoading)) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--muted)' }}>
        Memuat workspace FunnelLens...
      </div>
    );
  }

  if (!profileQ.data) return null;

  const filterParams: DashboardFilterParams = {
    accountId,
    currency,
    currencyOffset,
    days,
    campaignId,
    channel,
    onOpenLead: (l) => setSelectedLead(l),
    onNotify: notify,
  };

  return (
    <>
      <a className="skip" href="#main">
        Lewati ke konten
      </a>

      <div className={`layout ${menuOpen ? 'menu-open' : ''}`}>
        <aside className="sidebar" id="sidebar" aria-label="Navigasi utama">
          <BrandMark />

          <nav>
            <a
              href={sectionHref('ringkasan')}
              className={`nav-link ${section === 'ringkasan' ? 'selected' : ''}`}
              aria-current={section === 'ringkasan' ? 'page' : undefined}
            >
              Ringkasan
            </a>

            {NAV_GROUPS.map((g) => (
              <div key={g.id}>
                <span className="nav-caption separate">{g.label.toUpperCase()}</span>
                {g.tabs.map(([id, label]) => (
                  <a
                    key={id}
                    href={sectionHref(id)}
                    className={`nav-link ${section === id ? 'selected' : ''}`}
                    aria-current={section === id ? 'page' : undefined}
                  >
                    {label}
                  </a>
                ))}
              </div>
            ))}

            <span className="nav-caption separate">OPERASIONAL</span>
            {SECONDARY_NAV.map(([id, label]) => (
              <a
                key={id}
                href={sectionHref(id)}
                className={`nav-link ${section === id ? 'selected' : ''}`}
                aria-current={section === id ? 'page' : undefined}
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="sidebar-bottom" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
            <div>
              <strong>{userName}</strong>
              <small>{account?.name || accountId || '—'}</small>
            </div>
            <button
              type="button"
              className="button"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={() =>
                logout().finally(() => {
                  window.location.href = '/login';
                })
              }
            >
              Keluar
            </button>
          </div>
        </aside>

        {menuOpen && (
          <button
            className="scrim"
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Tutup navigasi"
          />
        )}

        <div className="workspace">
          <header className="topbar" id="topbar">
            <div className="top-left">
              <button
                type="button"
                className="mobile-menu button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Buka navigasi"
              >
                Menu
              </button>
              <div className="top-label">
                <strong>{meta.title}</strong>
                <small>{account?.name || 'Workspace'}</small>
              </div>
            </div>

            <div className="global-filters">
              <label className="select-control date-control">
                <select
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                  aria-label="Rentang hari"
                >
                  <option value={7}>7 hari</option>
                  <option value={14}>14 hari</option>
                  <option value={30}>30 hari</option>
                </select>
              </label>

              <label className="select-control">
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as 'wa' | 'web')}
                  aria-label="Channel funnel"
                >
                  <option value="wa">WhatsApp (CTWA)</option>
                  <option value="web">Website (Pixel)</option>
                </select>
              </label>

              <label className="select-control">
                <select
                  value={campaignId}
                  onChange={(e) => setCampaignId(e.target.value)}
                  aria-label="Filter campaign"
                >
                  <option value="all">Semua campaign</option>
                  {campaigns.map((c) => (
                    <option key={c.campaignId} value={c.campaignId}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </header>

          <main id="main" tabIndex={-1}>
            <div className="page-heading">
              <div>
                <h1>{meta.title}</h1>
                <p>{meta.lead}</p>
              </div>
            </div>
            {accountId ? (
              <SectionView section={section} params={filterParams} />
            ) : (
              <div className="panel" style={{ padding: 24 }}>
                <p>Belum ada Ad Account aktif pada workspace ini.</p>
              </div>
            )}
          </main>

          <footer className="site-footer">
            <span>FunnelLens</span>
            <span>{account?.name || 'Workspace'} · TanStack Query + Charts + Table + Form</span>
          </footer>
        </div>
      </div>

      <LeadDetailModal
        lead={selectedLead}
        accountId={accountId}
        currency={currency}
        currencyOffset={currencyOffset}
        onClose={() => setSelectedLead(null)}
        onNotify={notify}
      />

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}

export default function DashboardShell({ section }: { section: SectionId }) {
  return (
    <QueryClientProvider client={queryClient}>
      <DashboardShellInner section={section} />
    </QueryClientProvider>
  );
}
