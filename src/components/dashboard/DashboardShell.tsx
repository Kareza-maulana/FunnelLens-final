/// <reference lib="dom" />
import { useRef, useEffect, useState } from "react";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { api, apiGet } from "../../lib/api";
import { clearTokens, getTokens, logout } from "../../lib/auth";
import {
  NAV_GROUPS,
  PAGE_META,
  SECTIONS,
  SECONDARY_NAV,
  sectionHref,
  type LeadItem,
  type SectionId,
} from "../../lib/dashboard";
import { queryClient } from "../../lib/query-client";
import LeadDetailModal from "./LeadDetailModal";
import { WorkspaceSkeleton } from "./Skeletons";
import {
  LeadSection,
  PercakapanSection,
  PipelineSection,
  PrioritasSection,
} from "./sections/AudienceSections";
import {
  BandingkanSection,
  KejenuhanSection,
  KreatifSection,
  KualitasSection,
} from "./sections/CreativeSections";
import {
  FunnelSection,
  KebocoranSection,
  KecepatanSection,
  PenempatanSection,
  RingkasanSection,
  TrackingSection,
} from "./sections/FunnelSections";
import {
  LaporanSection,
  PengaturanSection,
  PeringatanSection,
} from "./sections/OpsSections";
import type { DashboardFilterParams } from "./types";

function Icon({ name, className = "" }: { name: string; className?: string }) {
  const cls = className ? `icon ${className}` : "icon";
  switch (name) {
    case "layout-dashboard":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "funnel":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 4h18l-7 8v7l-4 2v-9L3 4Z" />
        </svg>
      );
    case "users":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
          <circle cx="9" cy="7" r="4" />
        </svg>
      );
    case "clapperboard":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="8" width="18" height="13" rx="2" />
          <path d="m3 8 17-5 1 4M7 7l-2-3m8 1-2-3m8 1-2-2M3 12h18m-12-4-2 4m8-4-2 4" />
        </svg>
      );
    case "bell":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-11 12a2 2 0 0 0 4 0" />
        </svg>
      );
    case "file-chart-column":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 17v-3m4 3v-6m4 6v-4" />
        </svg>
      );
    case "settings":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m9 3 1-1h4l1 3 3 2 3 1v4l-2 2-1 3-2 3h-4l-2-2-3-1-3-2V9l2-2 3-1Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "chevron-down":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case "layers-2":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m12 3 10 6-10 6L2 9 12 3Zm-10 12 10 6 10-6" />
        </svg>
      );
    case "calendar-days":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 11h18m-13 4h.01m4 0h.01m4 0h.01m-8 3h.01m4 0h.01" />
        </svg>
      );
    case "menu":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      );
    case "x":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 6 12 12M6 18 18 6" />
        </svg>
      );
    case "external-link":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M15 3h6v6m0-6L11 13m-2-9H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-4" />
        </svg>
      );
    case "panel-left-close":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M9 3v18m8-13-4 4 4 4" />
        </svg>
      );
    default:
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6m0-10h.01" />
        </svg>
      );
  }
}

function BrandMark() {
  return (
    <a className="brand" href="/dashboard/ringkasan">
      <span className="brand-icon" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path
            d="M6 8h20l-8 10v6l-4 2v-8L6 8Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M10 13h12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      FunnelLens<span className="brand-dot">.</span>
    </a>
  );
}

function SectionView({
  section,
  params,
}: {
  section: SectionId;
  params: DashboardFilterParams;
}) {
  switch (section) {
    case "ringkasan":
      return <RingkasanSection {...params} />;
    case "funnel":
      return <FunnelSection {...params} />;
    case "kebocoran":
      return <KebocoranSection {...params} />;
    case "kecepatan":
      return <KecepatanSection {...params} />;
    case "penempatan":
      return <PenempatanSection {...params} />;
    case "tracking":
      return <TrackingSection {...params} />;
    case "lead":
      return <LeadSection {...params} />;
    case "pipeline":
      return <PipelineSection {...params} />;
    case "prioritas":
      return <PrioritasSection {...params} />;
    case "percakapan":
      return <PercakapanSection {...params} />;
    case "kreatif":
      return <KreatifSection {...params} />;
    case "kejenuhan":
      return <KejenuhanSection {...params} />;
    case "kualitas":
      return <KualitasSection {...params} />;
    case "bandingkan":
      return <BandingkanSection {...params} />;
    case "peringatan":
      return <PeringatanSection {...params} />;
    case "laporan":
      return <LaporanSection {...params} />;
    case "pengaturan":
      return <PengaturanSection {...params} />;
    default:
      return <RingkasanSection {...params} />;
  }
}

function PageFinder() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const results = SECTIONS.filter((id) =>
    PAGE_META[id].title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function show() {
    setQuery("");
    dialog.current?.showModal();
  }
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        show();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <button className="fl-find" aria-label="Cari halaman" onClick={show}>
        <svg
          viewBox="0 0 24 24"
          className="icon"
          stroke="currentColor"
          fill="none"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </svg>
        <span>Cari</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog ref={dialog} className="fl-finder" aria-label="Cari halaman">
        <div className="vi-row">
          <input
            autoFocus
            type="text"
            role="searchbox"
            className="fl-search"
            aria-label="Nama halaman"
            placeholder="Cari halaman…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                dialog.current?.close();
              } else if (e.key === "Enter" && results[0])
                window.location.href = sectionHref(results[0]);
            }}
          />
          <button
            className="icon-button"
            onClick={() => dialog.current?.close()}
            aria-label="Tutup pencarian"
          >
            <Icon name="x" />
          </button>
        </div>
        {results.map((id) => (
          <a href={sectionHref(id)} key={id}>
            {PAGE_META[id].title}
          </a>
        ))}
        {!results.length && <p>Halaman tidak ditemukan.</p>}
      </dialog>
    </>
  );
}

function DashboardShellInner({ section }: { section: SectionId }) {
  const activeGroup = NAV_GROUPS.find((g) =>
    g.tabs.some(([id]) => id === section),
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Set<string>>(
    () =>
      new Set(
        activeGroup
          ? [activeGroup.id]
          : section === "ringkasan"
            ? ["funnel"]
            : [],
      ),
  );
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [days, setDays] = useState<number>(30);
  const [campaignId, setCampaignId] = useState<string>("all");
  const [channel, setChannel] = useState<"wa" | "web">("wa");
  const [selectedLead, setSelectedLead] = useState<LeadItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const { accessToken } = getTokens();
    if (!accessToken) {
      window.location.href = "/login";
    }
  }, []);

  useEffect(() => {
    if (!activeGroup) return;
    setOpenGroups((prev) => {
      if (prev.has(activeGroup.id)) return prev;
      const next = new Set(prev);
      next.add(activeGroup.id);
      return next;
    });
  }, [activeGroup?.id]);

  const profileQ = useQuery({
    queryKey: ["profile"],
    queryFn: () => apiGet<any>("/api/profile/"),
    retry: false,
  });

  useEffect(() => {
    if (profileQ.isError) {
      clearTokens();
      window.location.href = "/login";
    }
  }, [profileQ.isError]);

  const accountsQ = useQuery<any[]>({
    queryKey: ["accounts"],
    enabled: Boolean(profileQ.data),
    queryFn: async (): Promise<any[]> => {
      try {
        const selected = await apiGet<any>("/api/meta/accounts/selected");
        if (selected?.id) return [selected];
      } catch {}
      try {
        const res = await apiGet<any>("/api/meta/accounts");
        return Array.isArray(res) ? res : res?.accounts || [];
      } catch {
        return [];
      }
    },
  });

  const accounts = accountsQ.data || [];
  const activeAccount =
    accounts.find((a) => a.id === selectedAccountId) ||
    accounts.find((a) => a.isSelected) ||
    accounts[0] ||
    null;

  const accountId: string = activeAccount?.id || "";
  const accountName: string = activeAccount?.name || accountId || "Workspace";
  const currency: string = activeAccount?.currency || "IDR";
  const currencyOffset: number = Number(activeAccount?.currencyOffset) || 100;

  const campaignsQ = useQuery({
    queryKey: ["summary-campaigns", accountId, days],
    enabled: Boolean(accountId),
    queryFn: () => apiGet<any>("/api/analytics/summary", { accountId, days }),
  });

  const alertsQ = useQuery({
    queryKey: ["alerts-count", accountId],
    enabled: Boolean(accountId),
    queryFn: () => apiGet<{ items: any[] }>("/api/alerts/", { accountId }),
  });

  const campaigns = (campaignsQ.data?.campaigns || []) as Array<{
    campaignId: string;
    name: string;
  }>;

  const unreadCount = (alertsQ.data?.items || []).filter(
    (a) => (a.status || "ACTIVE") === "ACTIVE",
  ).length;

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(
      () => setToast((cur) => (cur === msg ? null : cur)),
      3200,
    );
  };

  const meta = PAGE_META[section] || PAGE_META.ringkasan;
  const userName = profileQ.data?.fullName || profileQ.data?.email || "Akun";
  const avatarInitial = (accountName || userName || "F")
    .trim()
    .charAt(0)
    .toUpperCase();
  const userInitials =
    (userName || "FL")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p: string) => p.charAt(0).toUpperCase())
      .join("") || "FL";

  if (profileQ.isLoading || (profileQ.data && accountsQ.isLoading)) {
    return <WorkspaceSkeleton />;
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

  const showFilters =
    section !== "pengaturan" &&
    section !== "tracking" &&
    section !== "peringatan";

  return (
    <>
      <a className="skip" href="#main">
        Lewati ke konten
      </a>

      <div className={`layout ${menuOpen ? "menu-open" : ""}`}>
        <aside className="sidebar" id="sidebar" aria-label="Navigasi utama">
          <BrandMark />
          <button
            type="button"
            className="drawer-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Tutup navigasi"
          >
            <Icon name="x" />
          </button>

          <div className="workspace-id">
            <span className="workspace-avatar">{avatarInitial}</span>
            <span>
              <strong>{accountName}</strong>
              <small>Workspace terhubung</small>
            </span>
          </div>

          <nav aria-label="Menu aplikasi">
            <a
              className={`nav-link ${section === "ringkasan" ? "selected" : ""}`}
              href={sectionHref("ringkasan")}
              aria-current={section === "ringkasan" ? "page" : undefined}
            >
              <Icon name="layout-dashboard" />
              <span>Ringkasan</span>
            </a>

            <span className="nav-caption separate">Analisis</span>

            {NAV_GROUPS.map((group) => (
              <details
                key={group.id}
                className="nav-group"
                open={openGroups.has(group.id)}
                onToggle={(e) => {
                  const isOpen = (e.currentTarget as HTMLDetailsElement).open;
                  setOpenGroups((prev) => {
                    const next = new Set(prev);
                    if (isOpen) next.add(group.id);
                    else next.delete(group.id);
                    return next;
                  });
                }}
              >
                <summary>
                  <Icon name={group.icon} />
                  <span>{group.label}</span>
                  <Icon name="chevron-down" className="nav-caret" />
                </summary>
                <div className="nav-children">
                  {group.tabs.map(([id, label]) => (
                    <a
                      key={id}
                      href={sectionHref(id)}
                      aria-current={section === id ? "page" : undefined}
                    >
                      {label}
                    </a>
                  ))}
                </div>
              </details>
            ))}

            <div className="nav-divider" />

            {SECONDARY_NAV.map(([id, label, iconName]) => (
              <a
                key={id}
                className={`nav-link ${section === id ? "selected" : ""}`}
                href={sectionHref(id)}
                aria-current={section === id ? "page" : undefined}
              >
                <Icon name={iconName} />
                <span>{label}</span>
                {id === "peringatan" && unreadCount > 0 && (
                  <span className="nav-count">{unreadCount}</span>
                )}
              </a>
            ))}
          </nav>

          <div className="sidebar-bottom">
            <a className="help-link" href="/">
              <Icon name="external-link" />
              <span>Beranda produk</span>
            </a>
            <button
              type="button"
              className="help-link"
              onClick={() =>
                logout().finally(() => {
                  window.location.href = "/login";
                })
              }
            >
              <Icon name="panel-left-close" />
              <span>Keluar</span>
            </button>
          </div>
        </aside>

        <button
          className="scrim"
          type="button"
          tabIndex={-1}
          hidden={!menuOpen}
          onClick={() => setMenuOpen(false)}
          aria-label="Tutup navigasi"
        />

        <div className="workspace">
          <header className="topbar" id="topbar">
            <div className="top-left">
              <button
                type="button"
                className="icon-button mobile-menu"
                onClick={() => setMenuOpen((v) => !v)}
                aria-controls="sidebar"
                aria-expanded={menuOpen}
                aria-label="Buka navigasi"
              >
                <Icon name="menu" />
              </button>

              <label className="account-switch">
                <span className="account-meta" aria-hidden="true">
                  <Icon name="layers-2" />
                </span>
                <span className="sr">Akun iklan</span>
                <select
                  value={accountId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedAccountId(nextId);
                    setCampaignId("all");
                    if (nextId) {
                      api
                        .post("/api/meta/accounts/select", {
                          accountId: nextId,
                        })
                        .catch(() => {});
                    }
                  }}
                  aria-label="Akun iklan"
                >
                  {accounts.length ? (
                    accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name || acc.id}
                      </option>
                    ))
                  ) : (
                    <option value="">Akun iklan</option>
                  )}
                </select>
                <Icon name="chevron-down" />
              </label>
            </div>

            <div className="top-right">
              <PageFinder />
              <a
                className="icon-button alert-button"
                href={sectionHref("peringatan")}
                aria-label={
                  unreadCount
                    ? `Peringatan, ${unreadCount} aktif`
                    : "Peringatan"
                }
              >
                <Icon name="bell" />
                {unreadCount > 0 && <i />}
              </a>
              <a
                className="top-avatar"
                href={sectionHref("pengaturan")}
                aria-label="Pengaturan workspace"
                title={userName}
              >
                {userInitials}
              </a>
            </div>
          </header>

          <main id="main" tabIndex={-1}>
            <div className="page-heading">
              <div>
                {activeGroup && (
                  <div className="breadcrumb">
                    <Icon name={activeGroup.icon} /> {activeGroup.label}
                  </div>
                )}
                <h1>{meta.title}</h1>
                <p>{meta.lead}</p>
              </div>

              {showFilters && (
                <div className="global-filters">
                  <label className="select-control">
                    <Icon name="layers-2" />
                    <span className="sr">Campaign</span>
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
                    <Icon name="chevron-down" />
                  </label>

                  <label className="select-control date-control">
                    <Icon name="calendar-days" />
                    <span className="sr">Periode</span>
                    <select
                      value={days}
                      onChange={(e) => setDays(Number(e.target.value))}
                      aria-label="Rentang hari"
                    >
                      <option value={7}>7 hari terakhir</option>
                      <option value={14}>14 hari terakhir</option>
                      <option value={30}>30 hari terakhir</option>
                    </select>
                    <Icon name="chevron-down" />
                  </label>
                </div>
              )}
            </div>

            {section === "funnel" && (
              <div
                className="vi-tabs fl-channel"
                role="group"
                aria-label="Channel funnel"
              >
                {(["wa", "web"] as const).map((id) => (
                  <button
                    type="button"
                    key={id}
                    aria-pressed={channel === id}
                    onClick={() => setChannel(id)}
                  >
                    {id === "wa" ? "WhatsApp" : "Website"}
                  </button>
                ))}
              </div>
            )}
            {accountId || section === "pengaturan" ? (
              <SectionView
                section={section}
                params={{
                  ...filterParams,
                  channelControl:
                    section === "ringkasan" ? (
                      <div
                        className="vi-tabs"
                        role="group"
                        aria-label="Jalur konversi"
                      >
                        {(["wa", "web"] as const).map((id) => (
                          <button
                            key={id}
                            aria-pressed={id === channel}
                            onClick={() => setChannel(id)}
                          >
                            {id === "wa" ? "WhatsApp" : "Website"}
                          </button>
                        ))}
                      </div>
                    ) : null,
                }}
              />
            ) : (
              <div
                className="panel"
                style={{
                  padding: 24,
                  display: "grid",
                  gap: 12,
                  justifyItems: "start",
                }}
              >
                <p>Belum ada Ad Account aktif pada workspace ini.</p>
                <a className="button primary" href={sectionHref("pengaturan")}>
                  Buka Pengaturan
                </a>
              </div>
            )}
          </main>

          <footer className="site-footer">
            <span>FunnelLens</span>
            <span>{accountName}</span>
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
