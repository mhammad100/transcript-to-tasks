ALTER TABLE "ai_usage" ADD COLUMN "key_fingerprint" text;--> statement-breakpoint
CREATE INDEX "ai_usage_key_fingerprint_index" ON "ai_usage" USING btree ("key_fingerprint");