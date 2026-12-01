ALTER TABLE "attempt" ADD COLUMN "session_source_attempt_id" uuid;--> statement-breakpoint
ALTER TABLE "flow_node" ADD COLUMN "session_from_flow_node_id" uuid;