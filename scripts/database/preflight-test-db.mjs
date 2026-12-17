import dns from "node:dns/promises";
import crypto from "node:crypto";
import postgres from "postgres";

const REQUIRED_TABLES = [
  "tasks",
  "agent_settings",
  "conversations",
  "messages",
  "pending_actions",
  "tool_call_logs",
  "__drizzle_migrations",
];

async function main() {
  const testUrl = process.env.DATABASE_URL_TEST?.trim();
  if (!testUrl) {
    console.error(
      "PREFLIGHT_FAIL: DATABASE_URL_TEST is not set. Refusing to fall back to public/production.",
    );
    process.exit(1);
  }

  let hostname;
  try {
    const parsed = new URL(testUrl);
    hostname = parsed.hostname;
  } catch {
    console.error("PREFLIGHT_FAIL: DATABASE_URL_TEST is not a valid URL.");
    process.exit(1);
  }

  // 1. Hostname resolution
  try {
    await dns.lookup(hostname);
    console.log("1. DNS resolution: OK");
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err ? err.code : "DNS_ERROR";
    console.error(`PREFLIGHT_FAIL: Hostname resolution failed (${code}).`);
    process.exit(1);
  }

  const isLocal =
    hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  const sql = postgres(testUrl, {
    prepare: false,
    ssl: isLocal ? undefined : "require",
    connect_timeout: 10,
  });

  const marker = `__preflight_${crypto.randomUUID()}`;
  let insertedId = null;

  try {
    // 2. Connection & database identity
    const [dbInfo] =
      await sql`SELECT current_database() AS db, version() AS ver`;
    console.log(`2. Connected to database: ${dbInfo?.db ?? "unknown"}`);

    // 3. Schema verification
    const schemas = await sql`
      SELECT schema_name FROM information_schema.schemata
      WHERE schema_name = 'nudge_test'
    `;
    if (schemas.length !== 1) {
      throw new Error("Required schema 'nudge_test' does not exist.");
    }
    console.log("3. Schema 'nudge_test': OK");

    // 4. Table & migration compatibility
    const tables = await sql`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'nudge_test'
        AND table_name = ANY(${REQUIRED_TABLES})
    `;
    const foundNames = new Set(tables.map((t) => t.table_name));
    const missing = REQUIRED_TABLES.filter((t) => !foundNames.has(t));
    if (missing.length > 0) {
      throw new Error(`Missing tables in nudge_test: ${missing.join(", ")}`);
    }
    console.log(
      `4. Required tables (${REQUIRED_TABLES.length}/${REQUIRED_TABLES.length}): OK`,
    );

    // 5. Basic write/read/isolation/cleanup check
    const [row] = await sql`
      INSERT INTO "nudge_test"."tasks" ("title", "priority")
      VALUES (${marker}, 'MEDIUM')
      RETURNING "id", "title"
    `;
    insertedId = row?.id ?? null;
    if (!insertedId) {
      throw new Error("Failed to insert preflight row into nudge_test.tasks.");
    }

    const publicHits = await sql`
      SELECT id FROM "public"."tasks" WHERE title = ${marker}
    `;
    if (publicHits.length > 0) {
      throw new Error(
        "ISOLATION_VIOLATION: preflight row appeared in public.tasks!",
      );
    }
    console.log("5. Write/read/public-isolation check: OK");
  } finally {
    if (insertedId) {
      await sql`DELETE FROM "nudge_test"."tasks" WHERE id = ${insertedId}`;
      console.log("6. Cleanup: OK");
    }
    await sql.end();
  }

  console.log("PREFLIGHT_PASS: nudge_test is ready.");
}

main().catch((err) => {
  console.error(
    "PREFLIGHT_FAIL:",
    err instanceof Error ? err.message : String(err),
  );
  process.exit(1);
});
