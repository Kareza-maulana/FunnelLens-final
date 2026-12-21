import {sql} from "drizzle-orm";
import {DatabaseRepository} from "./base.repository";
import {leadQualityJoin} from "./lead-quality";
import {ATTRIBUTION_WINDOW} from "./ad-insight-daily.repository";
import type {ResolvedPeriod} from "@shared/period";

export class DashboardRepository extends DatabaseRepository {
    async accounts(tenantId: string) {
        return this.database.execute(sql`
            select id, name, currency, currency_offset as "currencyOffset", timezone_name as "timezoneName",
                   is_selected as "selected", last_sync_at as "lastSyncAt"
            from ad_accounts where tenant_id = ${tenantId}
            order by is_selected desc, name, id`);
    }

    async daily(accountId: string, period: ResolvedPeriod) {
        return this.database.execute(sql`
            select c.id, c.name, i.date::text as date, i.objective_group as channel,
                sum(i.spend_minor)::float8 as spend, sum(i.impressions)::float8 as impressions,
                sum(i.inline_link_clicks)::float8 as clicks, sum(i.leads)::float8 as chats,
                sum(i.lpv)::float8 as lpv, sum(i.view_content)::float8 as views,
                sum(i.add_to_cart)::float8 as carts, sum(i.purchases)::float8 as purchases
            from ad_insight_metrics i join campaigns c on c.id=i.campaign_id and c.account_id=i.account_id
            where i.account_id=${accountId} and i.level='ad' and i.attribution_window=${ATTRIBUTION_WINDOW}
              and i.date between ${period.previousSince} and ${period.until}
              and i.objective_group in ('wa','web')
            group by c.id, c.name, i.date, i.objective_group order by c.name, i.date`);
    }

    async placements(accountId: string, period: ResolvedPeriod, campaignId?: string) {
        const ads = await this.database.execute(sql`
            with totals as (
                select entity_id, sum(spend_minor) as spend, sum(impressions) as impressions
                from ad_insights_daily
                where account_id=${accountId} and level='ad' and attribution_window=${ATTRIBUTION_WINDOW}
                  and date between ${period.since} and ${period.until}
                  ${campaignId ? sql`and campaign_id=${campaignId}` : sql.empty()}
                group by entity_id
            ), delivery as (
            select coalesce(i.ad_id,i.entity_id) as ad, i.publisher_platform as platform,
                i.platform_position as position, s.objective_group as channel,
                sum(i.spend_minor)::float8 as spend, sum(i.impressions)::float8 as impressions,
                case when count(i.inline_link_clicks)=count(*) then sum(i.inline_link_clicks)::float8 end as clicks,
                case when count(event.result)=count(*) then sum(event.result)::float8 end as results
            from ad_insights_breakdown_daily i
            left join ad_sets s on s.id=i.adset_id and s.account_id=i.account_id
            -- Keep a single action alias per row before summing across devices and dates.
            left join lateral (
                select case s.objective_group
                    when 'wa' then max(n) filter(where kind='onsite_conversion.messaging_conversation_started_7d')
                    when 'web' then coalesce(max(n) filter(where kind='purchase'),
                        max(n) filter(where kind='omni_purchase'),
                        max(n) filter(where kind='offsite_conversion.fb_pixel_purchase'))
                end as result
                from (
                    select a->>'action_type' as kind,
                        case when v ~ '^[0-9]+([.][0-9]+)?$' then v::numeric end as n
                    from jsonb_array_elements(case when jsonb_typeof(i.actions)='array' then i.actions else '[]'::jsonb end) a
                    cross join lateral (select coalesce(a->>'7d_click',a->>'value') as v) amount
                ) raw
            ) event on true
            where i.account_id=${accountId} and i.level='ad' and i.hour_of_day is null
              and i.attribution_window=${ATTRIBUTION_WINDOW}
              and i.date between ${period.since} and ${period.until}
              ${campaignId ? sql`and i.campaign_id=${campaignId}` : sql.empty()}
            group by 1,2,3,4)
            select d.*, coalesce(
                sum(d.spend) over(partition by d.ad)=t.spend and
                sum(d.impressions) over(partition by d.ad)=t.impressions, false
            ) as complete
            from delivery d left join totals t on t.entity_id=d.ad
            order by d.channel, d.spend desc, d.platform, d.position`);
        const leads = await this.database.execute(sql`
            select l.ad_id as ad, count(*)::int as total, count(*) filter(where q.eligible)::int as assessed,
                count(*) filter(where q.eligible and q.hot)::int as hot,
                count(*) filter(where l.stage='CLOSED' or l.closed_at is not null)::int as closed
            from leads l ${leadQualityJoin(accountId)}
            where l.account_id=${accountId}
              and l.first_seen_at between ${period.start.toISOString()}::timestamptz and ${period.end.toISOString()}::timestamptz
              ${campaignId ? sql`and l.campaign_id=${campaignId}` : sql.empty()}
            group by l.ad_id`);
        return {ads, leads};
    }
}
