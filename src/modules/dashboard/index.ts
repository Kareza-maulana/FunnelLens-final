import {Elysia} from "elysia";
import {JwtUtil} from "@shared/jwt";
import {resolvePeriod,periodLabel} from "@shared/period";
import {requireAccountScope} from "@db/repositories/ad-account.repository";
import {DashboardRepository} from "@db/repositories/dashboard.repository";
import {AudienceSchema} from "@/modules/audience/schema";

interface Delivery {
    ad: string; platform: string | null; position: string | null; channel: string | null;
    spend: number; impressions: number; clicks: number | null; results?: number | null; complete?: boolean;
}
interface Conversion {ad: string | null; total: number; hot: number; assessed: number; closed: number}

export function placementReport(ads: Delivery[], conversions: Conversion[]) {
    const byAd = new Map<string, Delivery[]>();
    const groups = new Map<string, Delivery[]>();
    for (const row of ads) {
        const key = JSON.stringify([row.platform, row.position, row.channel]);
        if (!byAd.has(row.ad)) byAd.set(row.ad, []);
        if (!groups.has(key)) groups.set(key, []);
        byAd.get(row.ad)!.push(row);
        groups.get(key)!.push(row);
    }
    let ambiguousLeads = 0;
    let unattributedLeads = 0;
    const direct = new Map<string, Conversion>();
    for (const lead of conversions) {
        const matches = lead.ad ? byAd.get(lead.ad) : undefined;
        if (!matches?.length) unattributedLeads += lead.total;
        else if (matches.length !== 1 || matches[0].complete === false || !matches[0].position || !matches[0].platform || matches[0].channel !== "wa") {
            ambiguousLeads += lead.total;
        } else direct.set(matches[0].ad, lead);
    }
    const placements = Array.from(groups.values(), rows => {
        const {platform,position,channel} = rows[0];
        const spendMinor = rows.reduce((s,r) => s + r.spend, 0);
        const impressions = rows.reduce((s,r) => s + r.impressions, 0);
        const linkClicks = rows.every(r=>r.clicks !== null) ? rows.reduce((s,r)=>s + r.clicks!,0) : null;
        const complete = rows.every(row => row.complete !== false);
        const ambiguous = !complete || !platform || !position || rows.some(row => byAd.get(row.ad)!.length > 1);
        const metaResults = complete && (channel === "wa" || channel === "web") && rows.every(r => r.results != null)
            ? rows.reduce((s,r) => s + r.results!, 0) : null;
        const costPerMetaResultMinor = metaResults ? Math.round(spendMinor / metaResults) : null;
        const comparable = Boolean(platform && position && impressions >= 100 && spendMinor > 0 &&
            metaResults !== null && metaResults >= 10);
        const measured = channel === "wa" && !ambiguous;
        const sum = (field: Exclude<keyof Conversion,"ad">) =>
            measured ? rows.reduce((s,r) => s + (direct.get(r.ad)?.[field] ?? 0), 0) : null;
        const hotLeads = sum("hot"), closedLeads = sum("closed"), assessed = sum("assessed");
        const eligible = assessed !== null && assessed >= 10 && impressions >= 100;
        const note = !complete ? "Belanja atau tayangan belum cocok dengan total iklan. Periksa sinkronisasi."
            : channel === "web" ? "Pembelian dilaporkan oleh Meta. Periksa event Purchase di website."
            : channel !== "wa" ? "Tujuan iklan belum teridentifikasi."
            : ambiguous ? "Iklan muncul di beberapa posisi atau sumbernya tidak lengkap. Hasil lead tidak dibagi secara perkiraan."
            : !eligible ? "Perlu 100 tayangan dan 10 lead dinilai dengan masa pengamatan 24 jam."
            : "Atribusi berdasarkan satu posisi per iklan dalam periode ini.";
        return {
            publisherPlatform: platform ?? "Tidak diketahui", platformPosition: position ?? "Lainnya",
            objectiveGroup: channel ?? "unknown", impressions, linkClicks, spendMinor,
            ctr: impressions && linkClicks !== null ? linkClicks / impressions : null,
            metaResults, costPerMetaResultMinor, comparable, complete,
            leads: sum("total"), assessed, hotLeads, closedLeads, eligible, ambiguous, note,
            hotRate: eligible ? hotLeads! / assessed : null,
            costPerHotLeadMinor: eligible && hotLeads ? Math.round(spendMinor / hotLeads) : null,
            costPerClosedLeadMinor: closedLeads ? Math.round(spendMinor / closedLeads) : null,
        };
    });
    return {placements, ambiguousLeads, unattributedLeads};
}

const repository = new DashboardRepository();
export const DashboardController = new Elysia({prefix:"/analytics"})
    .use(JwtUtil.isAuthenticated)
    .get("/accounts", ({user}) => repository.accounts(user.tenantId))
    .get("/daily", async ({user,query}) => {
        const account = await requireAccountScope(user.tenantId,query.accountId);
        const period = resolvePeriod(account,query);
        return {period, daily:await repository.daily(account.id,period)};
    },{query: AudienceSchema.audience})
    .get("/placements", async ({user,query}) => {
        const account = await requireAccountScope(user.tenantId,query.accountId);
        const period = resolvePeriod(account,query);
        const {ads,leads} = await repository.placements(account.id,period,query.campaignId);
        return {
            period:{since:period.since,until:period.until,label:periodLabel(period.since,period.until)},
            ...placementReport(ads as unknown as Delivery[],leads as unknown as Conversion[]),
        };
    },{query: AudienceSchema.audience});
