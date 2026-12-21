import {bigint, bigserial, index, pgTable, text, timestamp, uuid} from "drizzle-orm/pg-core";
import {leadStageEnum} from "@db/schema/enums";
import {UserEntity} from "@db/schema/core/user.entity";
import {LeadEntity} from "@db/schema/wa/lead.entity";

/** A manual sales decision is independent of the AI's temperature assessment. */
export const LeadStageEventEntity = pgTable("lead_stage_events", {
    id: bigserial("id", {mode: "number"}).primaryKey(),
    leadId: bigint("lead_id", {mode: "number"}).notNull()
        .references(() => LeadEntity.id, {onDelete: "cascade"}),
    fromStage: leadStageEnum("from_stage").notNull(),
    stage: leadStageEnum("stage").notNull(),
    changedBy: uuid("changed_by").references(() => UserEntity.id, {onDelete: "set null"}),
    occurredAt: timestamp("occurred_at", {withTimezone: true}).notNull(),
    reason: text("reason"),
    dealValueMinor: bigint("deal_value_minor", {mode: "number"}),
}, (table) => ({
    leadHistory: index("idx_lead_stage_history").on(table.leadId, table.occurredAt),
}));
