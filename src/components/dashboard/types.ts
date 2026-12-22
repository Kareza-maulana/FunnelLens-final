import type { ReactNode } from 'react';
import type { LeadItem } from '../../lib/dashboard';

export interface DashboardFilterParams {
  channelControl?: ReactNode;
  accountId: string;
  currency: string;
  currencyOffset: number;
  days: number;
  campaignId: string;
  channel: 'wa' | 'web';
  onOpenLead: (lead: LeadItem) => void;
  onNotify: (msg: string) => void;
}
