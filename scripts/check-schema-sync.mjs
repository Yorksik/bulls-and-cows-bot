// Compares the tables and columns created in db/migrations (server) and drizzle/migrations (Lovable Cloud).
// Run by hand: node scripts/check-schema-sync.mjs — exits with 1 when the two differ. Not part of the Docker image.
import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// Tables that exist in Lovable Cloud but were created there outside drizzle/migrations,
// so only db/migrations describes them. Their columns cannot be compared here.
const SERVER_FILES_ONLY = new Set(["telegram_bot_deliveries"]);

const CONSTRAINT = /^(primary|unique|constraint|check|foreign|exclude|like)\b/i;

function splitTop(text) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")") depth--;
    else if (text[i] === "," && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((part) => part.trim()).filter(Boolean);
}

const bare = (name) => name.replace(/^public\./i, "").replace(/"/g, "").toLowerCase();

async function schema(dir) {
  const tables = new Map();
  const names = (await readdir(join(root, dir))).filter((name) => name.endsWith(".sql")).sort();
  for (const name of names) {
    const sql = (await readFile(join(root, dir, name), "utf8")).replace(/--.*$/gm, "");
    const create = /create\s+table\s+(?:if\s+not\s+exists\s+)?([\w."]+)\s*\(/gi;
    for (let match; (match = create.exec(sql)); ) {
      let depth = 1;
      let end = create.lastIndex;
      while (end < sql.length && depth > 0) {
        if (sql[end] === "(") depth++;
        else if (sql[end] === ")") depth--;
        end++;
      }
      const columns = splitTop(sql.slice(create.lastIndex, end - 1))
        .filter((part) => !CONSTRAINT.test(part))
        .map((part) => bare(part.split(/\s+/)[0]));
      tables.set(bare(match[1]), new Set(columns));
    }
    const add = /alter\s+table\s+(?:only\s+)?([\w."]+)\s+add\s+column\s+(?:if\s+not\s+exists\s+)?([\w"]+)/gi;
    for (let match; (match = add.exec(sql)); ) tables.get(bare(match[1]))?.add(bare(match[2]));
    const drop = /alter\s+table\s+(?:only\s+)?([\w."]+)\s+drop\s+column\s+(?:if\s+exists\s+)?([\w"]+)/gi;
    for (let match; (match = drop.exec(sql)); ) tables.get(bare(match[1]))?.delete(bare(match[2]));
  }
  return tables;
}

const server = await schema("db/migrations");
const cloud = await schema("drizzle/migrations");
const problems = [];
const notes = [];

for (const [table, columns] of server) {
  const other = cloud.get(table);
  if (!other) {
    if (SERVER_FILES_ONLY.has(table)) notes.push(`${table}: described only in db/migrations (created in Lovable Cloud outside drizzle/migrations)`);
    else problems.push(`table ${table} is in db/migrations but not in drizzle/migrations`);
    continue;
  }
  for (const column of columns) if (!other.has(column)) problems.push(`column ${table}.${column} is in db/migrations but not in drizzle/migrations`);
  for (const column of other) if (!columns.has(column)) problems.push(`column ${table}.${column} is in drizzle/migrations but not in db/migrations`);
}
for (const table of cloud.keys()) if (!server.has(table)) problems.push(`table ${table} is in drizzle/migrations but not in db/migrations`);

console.log(`db/migrations: ${server.size} tables, drizzle/migrations: ${cloud.size} tables`);
for (const note of notes) console.log(`note: ${note}`);
if (problems.length) {
  for (const problem of problems) console.error(`mismatch: ${problem}`);
  process.exit(1);
}
console.log("schemas match");
