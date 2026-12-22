import { useEffect } from 'react';
import { useForm } from '@tanstack/react-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, apiGet, getErrorMessage } from '../../lib/api';
import {
  PIPELINE_STAGES,
  STAGE_LABELS,
  fmtDate,
  fmtDuration,
  fmtMoney,
  toneForTemp,
  type LeadItem,
} from '../../lib/dashboard';
import { ModalDetailSkeleton } from './Skeletons';

interface LeadDetailModalProps {
  lead: LeadItem | null;
  accountId: string;
  currency: string;
  currencyOffset: number;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export default function LeadDetailModal({
  lead,
  accountId,
  currency,
  currencyOffset,
  onClose,
  onNotify,
}: LeadDetailModalProps) {
  const qc = useQueryClient();

  const detailQuery = useQuery({
    queryKey: ['lead-detail', lead?.id, accountId],
    enabled: Boolean(lead?.id),
    queryFn: async () => {
      const data = await apiGet<any>(`/api/leads/${lead!.id}`, { accountId });
      return data;
    },
  });

  const detail: any = detailQuery.data?.lead || detailQuery.data || lead;
  const messages: any[] = detailQuery.data?.messages || detailQuery.data?.timeline || [];

  const updateMutation = useMutation({
    mutationFn: async (payload: {
      stage: string;
      temperature: string;
      dealValueMinor: number | null;
    }) => {
      const res = await api.patch(`/api/leads/${lead!.id}`, payload, {
        params: { accountId },
      });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leads'] });
      qc.invalidateQueries({ queryKey: ['pipeline'] });
      qc.invalidateQueries({ queryKey: ['lead-detail', lead?.id] });
      onNotify('Perubahan lead disimpan');
      onClose();
    },
  });

  const form = useForm({
    defaultValues: {
      stage: lead?.stage || 'CHAT_STARTED',
      temperature: lead?.temperature || 'WARM',
      dealValueDisplay:
        lead?.dealValueMinor != null
          ? String(Math.round(Number(lead.dealValueMinor) / (currencyOffset || 1)))
          : '',
    },
    onSubmit: async ({ value }) => {
      const rawAmount = value.dealValueDisplay.trim();
      const numeric = rawAmount === '' ? null : Number(rawAmount);
      const dealValueMinor =
        numeric != null && !Number.isNaN(numeric)
          ? Math.round(numeric * (currencyOffset || 1))
          : null;
      await updateMutation
        .mutateAsync({
          stage: value.stage,
          temperature: value.temperature,
          dealValueMinor,
        })
        .catch(() => {});
    },
  });

  useEffect(() => {
    if (!detail) return;
    form.setFieldValue('stage', detail.stage || 'CHAT_STARTED');
    form.setFieldValue('temperature', detail.temperature || 'WARM');
    form.setFieldValue(
      'dealValueDisplay',
      detail.dealValueMinor != null
        ? String(Math.round(Number(detail.dealValueMinor) / (currencyOffset || 1)))
        : ''
    );
  }, [detail?.id, detail?.stage, detail?.temperature, detail?.dealValueMinor, currencyOffset, form]);

  if (!lead) return null;

  return (
    <dialog
      open
      aria-labelledby="dialog-title"
      style={{
        position: 'fixed',
        inset: 0,
        margin: 'auto',
        zIndex: 40,
        maxWidth: 640,
        width: 'calc(100% - 24px)',
        maxHeight: '90vh',
        overflow: 'auto',
        border: '1px solid var(--border)',
        borderRadius: 16,
        padding: 20,
        background: 'var(--paper)',
        boxShadow: '0 20px 50px rgba(16, 27, 48, 0.24)',
      }}
    >
      <div className="vi-head" style={{ marginBottom: 14 }}>
        <div>
          <h2 id="dialog-title">{detail?.name || lead.name}</h2>
          <p>
            {detail?.phoneMasked || lead.phoneMasked || '—'} · {detail?.campaignName || lead.campaignName || 'Tanpa campaign'}
          </p>
        </div>
        <button type="button" className="button" onClick={onClose}>
          Tutup
        </button>
      </div>

      {detailQuery.isLoading ? (
        <ModalDetailSkeleton />
      ) : (
        <>
          <div className="vi-stats" style={{ marginBottom: 16 }}>
        <div>
          <small>Suhu</small>
          <span className={`chip ${toneForTemp(detail?.temperature)}`}>{detail?.temperature || '—'}</span>
        </div>
        <div>
          <small>Tahap</small>
          <strong>{STAGE_LABELS[detail?.stage] || detail?.stage || '—'}</strong>
        </div>
        <div>
          <small>Menunggu</small>
          <strong>{fmtDuration(detail?.waitingMinutes)}</strong>
        </div>
        <div>
          <small>Nilai deal</small>
          <strong>{fmtMoney(detail?.dealValueMinor, currency, currencyOffset)}</strong>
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
        {updateMutation.isError && (
          <small role="alert">{getErrorMessage(updateMutation.error, 'Gagal menyimpan lead')}</small>
        )}

        <form.Field name="stage">
          {(field) => (
            <label>
              Tahap pipeline
              <select
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              >
                {PIPELINE_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {STAGE_LABELS[st] || st} ({st})
                  </option>
                ))}
              </select>
            </label>
          )}
        </form.Field>

        <form.Field name="temperature">
          {(field) => (
            <label>
              Suhu lead
              <select
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              >
                <option value="HOT">HOT</option>
                <option value="WARM">WARM</option>
                <option value="COLD">COLD</option>
              </select>
            </label>
          )}
        </form.Field>

        <form.Field name="dealValueDisplay">
          {(field) => (
            <label>
              Nilai deal ({currency})
              <input
                type="number"
                min={0}
                step={1000}
                placeholder="Contoh: 250000"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </label>
          )}
        </form.Field>

        <div className="fl-links">
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(isSubmitting) => (
              <button
                type="submit"
                className="button primary"
                disabled={isSubmitting || updateMutation.isPending}
              >
                {updateMutation.isPending ? 'Menyimpan...' : 'Simpan perubahan'}
              </button>
            )}
          </form.Subscribe>
          <button type="button" className="button" onClick={onClose}>
            Batal
          </button>
        </div>
      </form>

      <div style={{ marginTop: 18, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
        <h3 style={{ fontSize: '.92rem', marginBottom: 8 }}>Riwayat &amp; Atribusi</h3>
        <p style={{ fontSize: '.82rem', color: 'var(--muted)', marginBottom: 10 }}>
          Masuk: {fmtDate(detail?.createdAt)} · Metode: {detail?.attribution?.method || 'ctwa_referral'} (
          {detail?.attribution?.confidence || detail?.confidence || 'sedang'})
        </p>
        {messages.length > 0 ? (
          <div className="conversation-trail">
            {messages.slice(0, 12).map((m, idx) => (
              <div
                key={m.id || idx}
                className={`message ${m.direction === 'OUTBOUND' || m.sender === 'cs' ? 'reply' : ''}`}
              >
                <span>
                  {m.direction === 'OUTBOUND' || m.sender === 'cs' ? 'CS' : 'Lead'} ·{' '}
                  {fmtDate(m.sentAt || m.createdAt)}
                </span>
                <p>{m.body || m.text || m.content || '—'}</p>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ fontSize: '.82rem', color: 'var(--muted)' }}>
            Belum ada log pesan rinci untuk lead ini.
          </p>
        )}
      </div>
        </>
      )}
    </dialog>
  );
}
