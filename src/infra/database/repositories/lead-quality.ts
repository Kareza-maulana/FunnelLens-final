import {sql} from "drizzle-orm";
import {DEFAULT_SNAPSHOT_END, DEMO_ACCOUNT_ID, SCENARIO_ACCOUNT_ID, SCENARIO_NOW} from "@shared/period";

/** Equal observation time for new and old leads. Creative maturity is a different clock. */
export const LEAD_MATURITY_HOURS = 24;

/**
 * Join once per lead (alias l). Only an applied decision in the initial window counts.
 * Use the event timestamp, not ingestion time, so a late webhook gets the same result.
 * Current temperature is intentionally independent of ever having been HOT.
 */
export function leadQualityJoin(accountId: string) {
    const asOf = accountId === SCENARIO_ACCOUNT_ID
        ? sql`${new Date(SCENARIO_NOW).toISOString()}::timestamptz`
        : accountId === DEMO_ACCOUNT_ID
        ? sql`${DEFAULT_SNAPSHOT_END + "T23:59:59.999Z"}::timestamptz`
        : sql`now()`;
    return sql`
        cross join lateral (
            select l.first_seen_at + ${LEAD_MATURITY_HOURS} * interval '1 hour' as cutoff
        ) observation
        cross join lateral (
            select count(*) > 0 and observation.cutoff <= ${asOf} as eligible,
                   coalesce(bool_or(a.level = 'HOT'), false) as hot
            from lead_assessments a
            where a.lead_id = l.id and a.applied = true
              and a.event_at >= l.first_seen_at and a.event_at <= observation.cutoff
        ) q`;
}
