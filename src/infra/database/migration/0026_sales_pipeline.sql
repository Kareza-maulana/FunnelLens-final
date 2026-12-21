ALTER TYPE "public"."lead_stage" ADD VALUE 'LOST';--> statement-breakpoint
CREATE TABLE "lead_stage_events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"lead_id" bigint NOT NULL,
	"from_stage" "lead_stage" NOT NULL,
	"stage" "lead_stage" NOT NULL,
	"changed_by" uuid,
	"occurred_at" timestamp with time zone NOT NULL,
	"reason" text,
	"deal_value_minor" bigint
);
--> statement-breakpoint
ALTER TABLE "lead_stage_events" ADD CONSTRAINT "lead_stage_events_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lead_stage_events" ADD CONSTRAINT "lead_stage_events_changed_by_users_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_lead_stage_history" ON "lead_stage_events" USING btree ("lead_id","occurred_at");