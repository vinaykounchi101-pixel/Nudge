import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createPostgresClient, createTestDbClient } from "@/lib/db";
import { nudgeTestTasks } from "@/lib/db/schema";

describe("PostgreSQL nudge_test schema isolation", () => {
  it("uses DATABASE_URL_TEST, targets nudge_test exclusively, and leaves public untouched", async () => {
    const devUrl = process.env.DATABASE_URL;
    const testUrl = process.env.DATABASE_URL_TEST;

    if (!testUrl) {
      throw new Error(
        "DATABASE_URL_TEST is not configured. Refusing to run integration tests.",
      );
    }

    const { db, sql } = createTestDbClient();
    const devSql = devUrl ? createPostgresClient(devUrl) : null;

    const testTitle = `__nudge_isolation_test_${crypto.randomUUID()}`;
    let insertedId: string | null = null;

    try {
      // 1. Verify nudge_test schema and tables exist
      const schemaRows = await sql`
        SELECT schema_name
        FROM information_schema.schemata
        WHERE schema_name = 'nudge_test'
      `;
      expect(schemaRows).toHaveLength(1);

      const tableRows = await sql`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'nudge_test'
          AND table_name IN ('tasks', '__drizzle_migrations')
      `;
      expect(tableRows.length).toBe(2);

      // 2. Verify shared database identity when DATABASE_URL is also present
      if (devSql) {
        const [devDbInfo] = await devSql`SELECT current_database() AS db`;
        const [testDbInfo] = await sql`SELECT current_database() AS db`;
        expect(testDbInfo?.db).toBe(devDbInfo?.db);
      }

      // 3. Insert & read via Drizzle client qualified to nudge_test
      const [inserted] = await db
        .insert(nudgeTestTasks)
        .values({
          title: testTitle,
          priority: "MEDIUM",
        })
        .returning({ id: nudgeTestTasks.id, title: nudgeTestTasks.title });

      expect(inserted?.id).toBeTruthy();
      expect(inserted?.title).toBe(testTitle);
      insertedId = inserted?.id ?? null;

      // 4. Verify public.tasks does NOT contain the test row
      const publicMatches = await sql`
        SELECT id FROM "public"."tasks" WHERE title = ${testTitle}
      `;
      expect(publicMatches).toHaveLength(0);
    } finally {
      if (insertedId) {
        await db
          .delete(nudgeTestTasks)
          .where(eq(nudgeTestTasks.id, insertedId));
      }
      await sql.end();
      if (devSql) {
        await devSql.end();
      }
    }
  });
});
