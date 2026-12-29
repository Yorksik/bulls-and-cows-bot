// Applies db/migrations/*.sql in name order. Run: node scripts/migrate.mjs (needs DATABASE_URL).
// Each file runs in its own transaction and is recorded in schema_migrations with its SHA-256.
// A file that was already applied and has since changed stops the run before anything is applied.
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = join(root, "db", "migrations");
const seedFile = join(root, "db", "seed", "test-data.sql");

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const sql = postgres(url, { max: 1, onnotice: () => {}, connect_timeout: 30 });
  try {
    await sql`CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, sha256 text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`;
    const applied = new Map((await sql`SELECT name, sha256 FROM schema_migrations`).map((row) => [row.name, row.sha256]));
    const names = (await readdir(migrationsDir)).filter((name) => name.endsWith(".sql")).sort();
    const files = [];
    for (const name of names) {
      const text = await readFile(join(migrationsDir, name), "utf8");
      files.push({ name, text, sha256: createHash("sha256").update(text).digest("hex") });
    }

    const changed = files.filter((file) => applied.has(file.name) && applied.get(file.name) !== file.sha256);
    if (changed.length) {
      throw new Error(`Already applied migrations were changed: ${changed.map((file) => file.name).join(", ")}. Nothing was applied. Restore the files and add a new migration instead.`);
    }
    for (const name of applied.keys()) {
      if (!names.includes(name)) console.warn(`warning: ${name} is recorded as applied but its file is missing`);
    }

    let count = 0;
    for (const file of files) {
      if (applied.has(file.name)) continue;
      console.log(`applying ${file.name}`);
      // postgres.js wraps the callback in BEGIN/COMMIT and rolls back when it throws.
      await sql.begin(async (tx) => {
        await tx.unsafe(file.text);
        await tx`INSERT INTO schema_migrations (name, sha256) VALUES (${file.name}, ${file.sha256})`;
      });
      count++;
    }
    console.log(count ? `applied ${count} migration(s)` : "schema is up to date");

    if (process.env.SEED_TEST_DATA === "true") {
      console.log("seeding test data (SEED_TEST_DATA=true)");
      const seed = await readFile(seedFile, "utf8");
      await sql.begin((tx) => tx.unsafe(seed));
    }
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(`migration failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  },
);
