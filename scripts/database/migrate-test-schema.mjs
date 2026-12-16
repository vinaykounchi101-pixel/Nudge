import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import postgres from "postgres";

const TARGET_SCHEMA = "nudge_test";

function isLocalUrl(url) {
  return (
    url.includes("localhost") ||
    url.includes("127.0.0.1") ||
    url.includes("::1")
  );
}

/**
 * Rewrites Drizzle-generated SQL so all schema-qualified and unqualified DDL
 * targets the isolated test schema rather than `public`.
 */
export function qualifySqlForTestSchema(sqlText, targetSchema = TARGET_SCHEMA) {
  const notTarget = `(?!${targetSchema}"\\.)`;

  return sqlText
    .replaceAll('"public".', `"${targetSchema}".`)
    .replace(
      new RegExp(`CREATE TABLE (IF NOT EXISTS )?"${notTarget}([^"]+)"`, "g"),
      `CREATE TABLE $1"${targetSchema}"."$2"`,
    )
    .replace(
      new RegExp(`ALTER TABLE (IF EXISTS )?"${notTarget}([^"]+)"`, "g"),
      `ALTER TABLE $1"${targetSchema}"."$2"`,
    )
    .replace(
      new RegExp(`DROP TABLE (IF EXISTS )?"${notTarget}([^"]+)"`, "g"),
      `DROP TABLE $1"${targetSchema}"."$2"`,
    )
    .replace(
      new RegExp(
        `CREATE (UNIQUE )?INDEX (IF NOT EXISTS )?"([^"]+)" ON "${notTarget}([^"]+)"`,
        "g",
      ),
      `CREATE $1INDEX $2"$3" ON "${targetSchema}"."$4"`,
    )
    .replace(
      new RegExp(`REFERENCES "${notTarget}([^"]+)"`, "g"),
      `REFERENCES "${targetSchema}"."$1"`,
    )
    .replace(
      new RegExp(`CREATE TYPE "${notTarget}([^"]+)"`, "g"),
      `CREATE TYPE "${targetSchema}"."$1"`,
    )
    .replace(
      new RegExp(`DROP TYPE (IF EXISTS )?"${notTarget}([^"]+)"`, "g"),
      `DROP TYPE $1"${targetSchema}"."$2"`,
    );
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

const isEntrypoint =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntrypoint) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : "Test migration failed");
    process.exit(1);
  });
}
