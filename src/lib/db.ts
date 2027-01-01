import { mkdir } from "node:fs/promises";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
const cache = globalThis as unknown as {
  dbPool?: pg.Pool;
  dbLocal?: Promise<PGlite>;
  dbReady?: Promise<void>;
};

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  await ready();
  if (databaseUrl !== "") {
    cache.dbPool ??= new pg.Pool({
      connectionString: databaseUrl,
      max: 5,
      connectionTimeoutMillis: 8000,
      idleTimeoutMillis: 10000,
      statement_timeout: 12000,
    });
    return (await cache.dbPool.query(text, params)).rows as T[];
  }
  return (await (await localDb()).query<T>(text, params)).rows;
}

export async function sqlOne<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await sql<T>(text, params);
  return rows[0] ?? null;
}

async function ready(): Promise<void> {
  cache.dbReady ??= start().catch((error: unknown) => {
    cache.dbReady = undefined;
    throw error;
  });
  await cache.dbReady;
}

async function start(): Promise<void> {
  const building =
    process.env.npm_lifecycle_event === "build" ||
    process.env.NEXT_PHASE === "phase-production-build";
  if (databaseUrl !== "") {
    if (!building) await migratePostgres();
    return;
  }
  if (published && !building) {
    throw new Error(
      "DATABASE_URL is not set: declare the database in cursor-app.json and publish again",
    );
  }
  await localDb();
}

async function localDb(): Promise<PGlite> {
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  return cache.dbLocal;
}

function localDataDir(): string | undefined {
  const configured = process.env.PGLITE_DATA_DIR?.trim();
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") return "/tmp/apf-wellness-pglite";
  return ".pglite";
}

async function startLocal(): Promise<PGlite> {
  const dataDir = localDataDir();
  if (dataDir) await mkdir(dataDir, { recursive: true });
  const db = new PGlite(dataDir);
  try {
    await db.exec("create table if not exists schema_migrations (name text primary key)");
    const done = new Set(
      (await db.query<{ name: string }>("select name from schema_migrations")).rows.map(
        (r) => r.name,
      ),
    );
    const files = await migrationFiles();
    for (const file of files.filter((f) => !done.has(f))) {
      const migration = await readFile(path.join(migrationsDir(), file), "utf8");
      await db.transaction(async (tx) => {
        await tx.exec(migration);
        await tx.query("insert into schema_migrations (name) values ($1)", [file]);
      });
    }
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}

async function migratePostgres(): Promise<void> {
  const pool = (cache.dbPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 }));
  const client = await pool.connect();
  try {
    await client.query("set lock_timeout = '15s'");
    const deadline = Date.now() + 8000;
    let locked = false;
    while (!locked && Date.now() < deadline) {
      try {
        const result = await client.query<{ locked: boolean }>("select pg_try_advisory_lock(7272741) as locked");
        locked = Boolean(result.rows[0]?.locked);
      } catch (error) {
        const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
        if (code !== "55P03") throw error;
      }
      if (!locked) await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    if (!locked) throw new Error("Timed out waiting for the database migration lock");
    await client.query(
      "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
    );
    const done = new Set(
      (await client.query<{ name: string }>("select name from schema_migrations")).rows.map(
        (r) => r.name,
      ),
    );
    for (const file of (await migrationFiles()).filter((f) => !done.has(f))) {
      await client.query("begin");
      try {
        await client.query(await readFile(path.join(migrationsDir(), file), "utf8"));
        await client.query("insert into schema_migrations (name) values ($1)", [file]);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
  } finally {
    await client.query("select pg_advisory_unlock(7272741)").catch(() => undefined);
    client.release();
  }
}

function migrationsDir(): string {
  return path.join(process.cwd(), "migrations");
}

async function migrationFiles(): Promise<string[]> {
  return (await readdir(migrationsDir()).catch(() => [])).filter((f) => f.endsWith(".sql")).sort();
}
