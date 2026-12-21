import {DatabaseRepository} from "./base.repository";
import {and, eq, sql} from "drizzle-orm";
import {DailyRefreshEntity} from "@db/schema/billing/daily-refresh.entity";

export class DailyRefreshRepository extends DatabaseRepository {
    async checkAndClaim(workspaceId: string, kind: "ADS_METRICS" | "LP_EVENTS", cycleSeconds = 86_400, jobId?: string): Promise<{
        eligible: boolean;
        nextEligibleAt: Date;
    }> {
        const now = new Date();
        const nextEligibleAt = new Date(now.getTime() + cycleSeconds * 1000);

        return await this.database.transaction(async (tx) => {
            await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${workspaceId}),hashtext(${kind}))`);
            const current = await tx.query.DailyRefreshEntity.findFirst({
                where: and(
                    eq(DailyRefreshEntity.workspaceId, workspaceId),
                    eq(DailyRefreshEntity.kind, kind)
                ),
            });

            if (!current) {
                await tx.insert(DailyRefreshEntity).values({
                    workspaceId,
                    kind,
                    cycleStartAt: now,
                    nextEligibleAt,
                    activeJobId: jobId ?? null,
                });
                return {eligible: true, nextEligibleAt};
            }

            if (current.nextEligibleAt.getTime() > now.getTime()) {
                return {eligible: false, nextEligibleAt: current.nextEligibleAt};
            }

            await tx.update(DailyRefreshEntity)
                .set({
                    cycleStartAt: now,
                    nextEligibleAt,
                    activeJobId: jobId ?? null,
                    updatedAt: now,
                })
                .where(eq(DailyRefreshEntity.id, current.id));

            return {eligible: true, nextEligibleAt};
        });
    }

    async finish(jobId: string, success: boolean) {
        const now = new Date();
        await this.database.update(DailyRefreshEntity).set({
            activeJobId:null, updatedAt:now,
            ...(success ? {lastSuccessAt:now} : {nextEligibleAt:now}),
        }).where(eq(DailyRefreshEntity.activeJobId,jobId));
    }

    async getStatus(workspaceId: string) {
        return await this.database.query.DailyRefreshEntity.findMany({
            where: eq(DailyRefreshEntity.workspaceId, workspaceId),
        });
    }
}
