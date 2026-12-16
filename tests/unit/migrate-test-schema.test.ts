import { describe, expect, it } from "vitest";
import { qualifySqlForTestSchema } from "../../scripts/database/migrate-test-schema.mjs";

describe("qualifySqlForTestSchema (OBS-02 regression)", () => {
  it("qualifies enums, tables, indexes, and foreign keys for nudge_test", () => {
    const sampleSql = `
CREATE TYPE "public"."task_priority" AS ENUM('LOW', 'MEDIUM', 'HIGH');
CREATE TYPE "message_role" AS ENUM('user', 'assistant');
CREATE TABLE "tasks" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL
);
CREATE TABLE IF NOT EXISTS "messages" (
  "id" uuid PRIMARY KEY NOT NULL,
  "conversation_id" uuid NOT NULL
);
ALTER TABLE "messages" ADD CONSTRAINT "messages_conv_fk" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE cascade;
CREATE INDEX "tasks_user_completed_idx" ON "tasks" USING btree ("user_id");
CREATE UNIQUE INDEX IF NOT EXISTS "conv_unique_idx" ON "conversations" USING btree ("id");
    `.trim();

    const qualified = qualifySqlForTestSchema(sampleSql, "nudge_test");

    expect(qualified).toContain('CREATE TYPE "nudge_test"."task_priority"');
    expect(qualified).toContain('CREATE TYPE "nudge_test"."message_role"');
    expect(qualified).toContain('CREATE TABLE "nudge_test"."tasks"');
    expect(qualified).toContain(
      'CREATE TABLE IF NOT EXISTS "nudge_test"."messages"',
    );
    expect(qualified).toContain('ALTER TABLE "nudge_test"."messages"');
    expect(qualified).toContain(
      'REFERENCES "nudge_test"."conversations"("id")',
    );
    expect(qualified).toContain(
      'CREATE INDEX "tasks_user_completed_idx" ON "nudge_test"."tasks"',
    );
    expect(qualified).toContain(
      'CREATE UNIQUE INDEX IF NOT EXISTS "conv_unique_idx" ON "nudge_test"."conversations"',
    );
    expect(qualified).not.toContain('"public".');
  });
});
