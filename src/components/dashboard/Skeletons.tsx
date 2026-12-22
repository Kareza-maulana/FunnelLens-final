import type { CSSProperties } from 'react';

export function Skel({
  w = '100%',
  h = 14,
  r = 6,
  dark = false,
  style,
}: {
  w?: number | string;
  h?: number | string;
  r?: number;
  dark?: boolean;
  style?: CSSProperties;
}) {
  return (
    <span
      className={dark ? 'fl-skel fl-skel-dark' : 'fl-skel'}
      aria-hidden="true"
      style={{ width: w, height: h, borderRadius: r, ...style }}
    />
  );
}

function TablePanelSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="panel">
      <div className="panel-heading" style={{ display: 'grid', gap: 8 }}>
        <Skel w={180} h={18} />
        <Skel w={260} h={12} />
      </div>
      <div className="panel-body">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="fl-skel-row">
            <Skel w="82%" h={14} />
            <Skel w="68%" h={14} />
            <Skel w="60%" h={14} />
            <Skel w="55%" h={20} r={99} />
          </div>
        ))}
      </div>
    </div>
  );
}

export type SectionSkeletonVariant = 'analytics' | 'table' | 'split' | 'settings';

export function SectionSkeleton({ variant = 'analytics' }: { variant?: SectionSkeletonVariant }) {
  return (
    <div aria-busy="true" aria-label="Memuat data halaman" style={{ display: 'grid', gap: 16 }}>
      {(variant === 'analytics' || variant === 'split') && (
        <div className="kpi-grid">
          {Array.from({ length: variant === 'split' ? 3 : 4 }).map((_, i) => (
            <article key={i} className="kpi" style={{ display: 'grid', gap: 10 }}>
              <Skel w="58%" h={12} />
              <Skel w="74%" h={28} />
              <Skel w="46%" h={11} />
            </article>
          ))}
        </div>
      )}

      {variant === 'analytics' && (
        <>
          <div className="panel">
            <div className="panel-heading" style={{ display: 'grid', gap: 8 }}>
              <Skel w={210} h={18} />
              <Skel w={300} h={12} />
            </div>
            <div className="panel-body">
              <Skel w="100%" h={220} r={8} />
            </div>
          </div>
          <TablePanelSkeleton rows={4} />
        </>
      )}

      {variant === 'table' && (
        <>
          <div className="panel" style={{ padding: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Skel w={220} h={36} r={8} />
            <Skel w={140} h={36} r={8} />
            <Skel w={140} h={36} r={8} />
          </div>
          <TablePanelSkeleton rows={6} />
        </>
      )}

      {variant === 'split' && (
        <div className="split">
          <TablePanelSkeleton rows={4} />
          <TablePanelSkeleton rows={4} />
        </div>
      )}

      {variant === 'settings' && (
        <>
          <div className="panel">
            <div className="panel-heading" style={{ display: 'grid', gap: 8 }}>
              <Skel w={190} h={18} />
              <Skel w={280} h={12} />
            </div>
            <div className="panel-body" style={{ display: 'grid', gap: 12 }}>
              <Skel w="100%" h={42} r={8} />
              <Skel w="100%" h={42} r={8} />
              <Skel w={160} h={38} r={8} />
            </div>
          </div>
          <TablePanelSkeleton rows={3} />
        </>
      )}
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div className="layout" aria-busy="true" aria-label="Memuat workspace FunnelLens">
      <aside className="sidebar" aria-hidden="true">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '0 8px 24px' }}>
          <Skel w={28} h={28} r={7} dark />
          <Skel w={120} h={18} dark />
        </div>
        <div className="workspace-id">
          <Skel w={32} h={32} r={7} dark />
          <div style={{ flex: 1, display: 'grid', gap: 6 }}>
            <Skel w="80%" h={13} dark />
            <Skel w="55%" h={10} dark />
          </div>
        </div>
        <div style={{ display: 'grid', gap: 10, marginTop: 8 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skel key={i} w={i % 2 === 0 ? '88%' : '72%'} h={34} r={8} dark />
          ))}
        </div>
      </aside>

      <div className="content-area">
        <header className="topbar" aria-hidden="true">
          <div className="top-left" style={{ flex: 1 }}>
            <Skel w={190} h={32} r={8} />
          </div>
          <div className="top-right">
            <Skel w={34} h={34} r={8} />
            <Skel w={34} h={34} r={9} />
          </div>
        </header>

        <main>
          <div className="page-heading">
            <div style={{ display: 'grid', gap: 8 }}>
              <Skel w={230} h={28} />
              <Skel w={320} h={14} />
            </div>
            <div className="global-filters">
              <Skel w={120} h={38} r={8} />
              <Skel w={150} h={38} r={8} />
              <Skel w={110} h={38} r={8} />
            </div>
          </div>
          <div className="page-content">
            <SectionSkeleton variant="analytics" />
          </div>
        </main>
      </div>
    </div>
  );
}

export function ModalDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat detail lead" style={{ display: 'grid', gap: 16 }}>
      <div className="vi-stats" style={{ marginBottom: 0 }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} style={{ display: 'grid', gap: 6 }}>
            <Skel w="50%" h={11} />
            <Skel w="75%" h={18} />
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gap: 12 }}>
        <Skel w="100%" h={40} r={8} />
        <Skel w="100%" h={40} r={8} />
        <Skel w="100%" h={40} r={8} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Skel w={140} h={36} r={8} />
          <Skel w={78} h={36} r={8} />
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, display: 'grid', gap: 10 }}>
        <Skel w={150} h={16} />
        <Skel w="70%" h={12} />
        <Skel w="78%" h={48} r={10} />
        <Skel w="72%" h={48} r={10} style={{ justifySelf: 'end' }} />
      </div>
    </div>
  );
}
