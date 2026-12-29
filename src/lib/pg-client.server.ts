// PostgreSQL access for APP_MODE=selfhosted. Every value travels as a bound parameter and every
// table or column name is checked against a strict pattern and quoted; no value is ever put into SQL text.

type Row = Record<string, unknown>;
type Sql = {
  unsafe(text: string, params?: unknown[]): Promise<ArrayLike<Row>>;
  end(options?: { timeout?: number }): Promise<void>;
};
export type PgError = { code: string; message: string };
export type PgResult = { data: unknown; error: PgError | null; count: number | null };

let client: Sql | undefined;

// The connection pool is created on first use, never when the module is imported.
export async function getSql(): Promise<Sql> {
  if (client) return client;
  const url = process.env["DATABASE_URL"];
  if (!url) throw new Error("DATABASE_URL is not set: APP_MODE=selfhosted needs a PostgreSQL connection string");
  const { default: postgres } = await import("postgres");
  client ??= postgres(url, {
    max: 10,
    idle_timeout: 30,
    connect_timeout: 10,
    onnotice: () => {},
    // Same value shapes as the Lovable Cloud path: big integers as numbers, timestamps as ISO strings.
    types: {
      bigint: { to: 20, from: [20], serialize: (value: number) => String(value), parse: (value: string) => Number(value) },
      timestamptz: { to: 1184, from: [1184], serialize: (value: string) => value, parse: (value: string) => new Date(value).toISOString() },
    },
  }) as unknown as Sql;
  return client;
}

export async function closeSql() {
  const open = client;
  client = undefined;
  if (open) await open.end({ timeout: 5 });
}

function failure(error: unknown): PgError {
  const e = error as { code?: unknown; message?: unknown };
  return { code: typeof e.code === "string" ? e.code : "UNKNOWN", message: typeof e.message === "string" ? e.message : "Database request failed" };
}

async function run(text: string, params: unknown[]): Promise<Row[]> {
  const sql = await getSql();
  return Array.from(await sql.unsafe(text, params), (row) => ({ ...row }));
}

// ---- Explicit queries ----

export async function pingDb() {
  await run("SELECT 1", []);
}

export async function friendStatistics(me: string, friend: string): Promise<PgResult> {
  try {
    const rows = await run("SELECT public.friend_statistics($1::uuid, $2::uuid) AS stats", [me, friend]);
    return { data: rows[0]?.["stats"] ?? null, error: null, count: null };
  } catch (error) {
    return { data: null, error: failure(error), count: null };
  }
}

// Records a Telegram update once; a repeated update reports whether its reply was already delivered.
export async function claimDelivery(updateId: number, chatId: number, command: string): Promise<"new" | "pending" | "delivered"> {
  const inserted = await run(
    "INSERT INTO public.telegram_bot_deliveries (update_id, chat_id, command) VALUES ($1, $2, $3) ON CONFLICT (update_id) DO NOTHING RETURNING update_id",
    [updateId, chatId, command],
  );
  if (inserted.length) return "new";
  const rows = await run("SELECT delivered_at FROM public.telegram_bot_deliveries WHERE update_id = $1", [updateId]);
  return rows[0]?.["delivered_at"] ? "delivered" : "pending";
}

export async function markDelivered(updateId: number) {
  await run("UPDATE public.telegram_bot_deliveries SET delivered_at = now() WHERE update_id = $1", [updateId]);
}

// ---- Query builder ----
// Covers only what duel.server.ts, friends.server.ts and chat.server.ts call:
// from, select (with players embedded through a foreign key, and { count: "exact", head: true }),
// insert, update, delete, upsert ({ onConflict, ignoreDuplicates }), eq, neq, gte, is(null),
// not(col, "is", null), in, or ("col.eq.v", "col.is.null", "and(...)"), order, limit, single, maybeSingle.

const TABLES = new Set(["players", "friendships", "duels", "duel_moves", "chat_messages"]);
const NAME = /^[a-z_][a-z0-9_]*$/;

function ident(name: string) {
  if (!NAME.test(name)) throw new Error(`Unsupported identifier: ${name}`);
  return `"${name}"`;
}

function splitTop(text: string) {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === "," && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((part) => part.trim()).filter(Boolean);
}

type Mode = "many" | "single" | "maybe";
type Op = "select" | "insert" | "update" | "delete" | "upsert";

class PgQuery implements PromiseLike<PgResult> {
  private op: Op | null = null;
  private columns: string | null = null;
  private row: Row = {};
  private where: string[] = [];
  private params: unknown[] = [];
  private sort: string[] = [];
  private max: number | null = null;
  private mode: Mode = "many";
  private head = false;
  private conflict: { columns: string[]; ignore: boolean } | null = null;

  constructor(private readonly table: string) {
    if (!TABLES.has(table)) throw new Error(`Unsupported table: ${table}`);
  }

  private bind(value: unknown) {
    this.params.push(value);
    return `$${this.params.length}`;
  }
  private col(name: string) {
    return `t.${ident(name)}`;
  }

  select(columns: string, options?: { count?: "exact"; head?: boolean }) {
    this.op ??= "select";
    this.columns = columns;
    this.head = options?.head === true;
    return this;
  }
  insert(row: Row) {
    this.op = "insert";
    this.row = row;
    return this;
  }
  upsert(row: Row, options: { onConflict: string; ignoreDuplicates?: boolean }) {
    this.op = "upsert";
    this.row = row;
    this.conflict = { columns: options.onConflict.split(",").map((name) => name.trim()), ignore: options.ignoreDuplicates === true };
    return this;
  }
  update(row: Row) {
    this.op = "update";
    this.row = row;
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }

  eq(column: string, value: unknown) {
    this.where.push(`${this.col(column)} = ${this.bind(value)}`);
    return this;
  }
  neq(column: string, value: unknown) {
    this.where.push(`${this.col(column)} <> ${this.bind(value)}`);
    return this;
  }
  gte(column: string, value: unknown) {
    this.where.push(`${this.col(column)} >= ${this.bind(value)}`);
    return this;
  }
  is(column: string, value: null) {
    if (value !== null) throw new Error("Only is(column, null) is supported");
    this.where.push(`${this.col(column)} IS NULL`);
    return this;
  }
  not(column: string, operator: string, value: null) {
    if (operator !== "is" || value !== null) throw new Error('Only not(column, "is", null) is supported');
    this.where.push(`${this.col(column)} IS NOT NULL`);
    return this;
  }
  in(column: string, values: unknown[]) {
    this.where.push(values.length ? `${this.col(column)} IN (${values.map((value) => this.bind(value)).join(", ")})` : "FALSE");
    return this;
  }
  or(filter: string) {
    this.where.push(`(${this.group(filter, " OR ")})`);
    return this;
  }
  order(column: string, options?: { ascending?: boolean }) {
    this.sort.push(`${this.col(column)} ${options?.ascending === false ? "DESC" : "ASC"}`);
    return this;
  }
  limit(count: number) {
    this.max = Math.max(0, Math.trunc(count));
    return this;
  }
  single() {
    this.mode = "single";
    return this;
  }
  maybeSingle() {
    this.mode = "maybe";
    return this;
  }

  // "a.eq.1,and(b.eq.2,c.is.null)" -> (a = $1 OR (b = $2 AND c IS NULL))
  private group(filter: string, joiner: string): string {
    const parts = splitTop(filter).map((part) => {
      if (part.startsWith("and(") && part.endsWith(")")) return `(${this.group(part.slice(4, -1), " AND ")})`;
      const first = part.indexOf(".");
      const second = part.indexOf(".", first + 1);
      if (first < 0 || second < 0) throw new Error(`Unsupported filter: ${part}`);
      const column = part.slice(0, first);
      const operator = part.slice(first + 1, second);
      const value = part.slice(second + 1);
      if (operator === "eq") return `${this.col(column)} = ${this.bind(value)}`;
      if (operator === "is" && value === "null") return `${this.col(column)} IS NULL`;
      throw new Error(`Unsupported filter: ${part}`);
    });
    if (!parts.length) throw new Error("Empty filter");
    return parts.join(joiner);
  }

  // "id, host:players!duels_host_id_fkey(name, photo_url)" -> columns plus one JSON object per embedded player.
  private selection() {
    return splitTop(this.columns ?? "").map((part) => {
      const embedded = /^([a-z_][a-z0-9_]*):([a-z_][a-z0-9_]*)!([a-z_][a-z0-9_]*)\(([^()]*)\)$/.exec(part);
      if (!embedded) return this.col(part);
      const [, alias = "", target = "", key = "", inner = ""] = embedded;
      const prefix = `${this.table}_`;
      if (!TABLES.has(target) || !key.startsWith(prefix) || !key.endsWith("_fkey")) throw new Error(`Unsupported relation: ${part}`);
      const column = key.slice(prefix.length, -"_fkey".length);
      const fields = splitTop(inner).map((name) => `e.${ident(name)}`).join(", ");
      return `(SELECT to_jsonb(r) FROM (SELECT ${fields} FROM public.${ident(target)} AS e WHERE e."id" = ${this.col(column)}) AS r) AS ${ident(alias)}`;
    });
  }

  private build() {
    const table = `public.${ident(this.table)} AS t`;
    const entries = Object.entries(this.row).filter(([, value]) => value !== undefined);
    // Bound in the order the placeholders appear in the statement.
    let text: string;
    if (this.op === "insert" || this.op === "upsert") {
      const names = entries.map(([name]) => ident(name));
      const values = entries.map(([, value]) => this.bind(value));
      text = `INSERT INTO ${table} (${names.join(", ")}) VALUES (${values.join(", ")})`;
      if (this.conflict) {
        const target = this.conflict.columns.map(ident).join(", ");
        text += this.conflict.ignore ? ` ON CONFLICT (${target}) DO NOTHING` : ` ON CONFLICT (${target}) DO UPDATE SET ${names.map((name) => `${name} = EXCLUDED.${name}`).join(", ")}`;
      }
    } else if (this.op === "update") {
      // The filters were bound first, so the new values take the following placeholders.
      const sets = entries.map(([name, value]) => `${ident(name)} = ${this.bind(value)}`);
      if (!sets.length) throw new Error("Nothing to update");
      text = `UPDATE ${table} SET ${sets.join(", ")}`;
    } else if (this.op === "delete") {
      text = `DELETE FROM ${table}`;
    } else if (this.op === "select") {
      text = `SELECT ${this.head ? "count(*) AS count" : this.selection().join(", ")} FROM ${table}`;
    } else {
      throw new Error("No operation was chosen");
    }
    if (this.op === "update" || this.op === "delete" || this.op === "select") {
      if (this.where.length) text += ` WHERE ${this.where.join(" AND ")}`;
    }
    if (this.op === "select" && !this.head) {
      if (this.sort.length) text += ` ORDER BY ${this.sort.join(", ")}`;
      if (this.max !== null) text += ` LIMIT ${this.max}`;
    } else if (this.op !== "select" && this.columns) {
      text += ` RETURNING ${this.selection().join(", ")}`;
    }
    return text;
  }

  private async execute(): Promise<PgResult> {
    try {
      const rows = await run(this.build(), this.params);
      if (this.head) return { data: null, error: null, count: Number(rows[0]?.["count"] ?? 0) };
      if (this.op !== "select" && !this.columns) return { data: null, error: null, count: null };
      if (this.mode === "many") return { data: rows, error: null, count: null };
      if (rows.length > 1 || (rows.length === 0 && this.mode === "single")) {
        return { data: null, error: { code: "PGRST116", message: `Expected one row, got ${rows.length}` }, count: null };
      }
      return { data: rows[0] ?? null, error: null, count: null };
    } catch (error) {
      return { data: null, error: failure(error), count: null };
    }
  }

  then<A = PgResult, B = never>(onfulfilled?: ((value: PgResult) => A | PromiseLike<A>) | null, onrejected?: ((reason: unknown) => B | PromiseLike<B>) | null): PromiseLike<A | B> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

export const pgDb = () => ({ from: (table: string) => new PgQuery(table) });
