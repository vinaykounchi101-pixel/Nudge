import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";

const TARGET_SCHEMA = "nudge_test";

function isLocalUrl(url) {
  return (
    url.includes("localhost") ||
    url.includes("127.0.0.1") ||
    url.includes("::1")
  );
}

function qualifySqlForTestSchema(sqlText) {
  return sqlText
    .replaceAll('"public".', `"${TARGET_SCHEMA}".`)
    .replaceAll(
      'CREATE TABLE "tasks"',
      `CREATE TABLE "${TARGET_SCHEMA}"."tasks"`,
    )
    .replaceAll('ON "tasks"', `ON "${TARGET_SCHEMA}"."tasks"`);
}

async function main() {
  const testDbUrl = process.env.DATABASE_URL_TEST;
  if (!testDbUrl) {
    throw new Error(
      "DATABASE_URL_TEST is not configured. Refusing to run test-schema migration.",
    );
  }

  const sql = postgres(testDbUrl, {
    prepare: false,
    ssl: isLocalUrl(testDbUrl) ? undefined : "require",
    max: 1,
  });

  try {
    await sql`CREATE SCHEMA IF NOT EXISTS "nudge_test"`;
    await sql`
      CREATE TABLE IF NOT EXISTS "nudge_test"."__drizzle_migrations" (
        id SERIAL PRIMARY KEY,
        hash text NOT NULL,
        created_at bigint
      )
    `;

    const journalPath = join(
      process.cwd(),
      "drizzle",
      "migrations",
      "meta",
      "_journal.json",
    );
    const journal = JSON.parse(readFileSync(journalPath, "utf8"));
    const appliedRows =
      await sql`SELECT hash FROM "nudge_test"."__drizzle_migrations"`;
    const appliedHashes = new Set(appliedRows.map((row) => row.hash));

    let appliedCount = 0;

    for (const entry of journal.entries) {
      const filePath = join(
        process.cwd(),
        "drizzle",
        "migrations",
        `${entry.tag}.sql`,
      );
      const rawSql = readFileSync(filePath, "utf8");
      const hash = createHash("sha256").update(rawSql).digest("hex");

      if (appliedHashes.has(hash)) {
        continue;
      }

      const qualifiedSql = qualifySqlForTestSchema(rawSql);
      const statements = qualifiedSql
        .split("--> statement-breakpoint")
        .map((stmt) => stmt.trim())
        .filter(Boolean);

      await sql.begin(async (tx) => {
        for (const stmt of statements) {
          await tx.unsafe(stmt);
        }
        await tx`
          INSERT INTO "nudge_test"."__drizzle_migrations" (hash, created_at)
          VALUES (${hash}, ${entry.when})
        `;
      });

      appliedCount += 1;
      console.log(`Applied ${entry.tag} to schema "${TARGET_SCHEMA}".`);
    }

    if (appliedCount === 0) {
      console.log(`Schema "${TARGET_SCHEMA}" is already up to date.`);
    }
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : "Test migration failed");
  process.exit(1);
});
