import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { config } from './config.ts';

pg.types.setTypeParser(pg.types.builtins.INT8, Number);

export type Db = pg.Pool | pg.PoolClient;
export const createPool = (url = config.databaseUrl) => new pg.Pool({ connectionString: url, max: 10 });

export async function rows<T = any>(db: Db, sql: string, params: unknown[] = []): Promise<T[]> {
  return (await db.query(sql, params)).rows as T[];
}
export async function one<T = any>(db: Db, sql: string, params: unknown[] = []): Promise<T | undefined> {
  return (await rows<T>(db, sql, params))[0];
}

export async function tx<T>(pool: pg.Pool, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  let broken: Error | undefined;
  try {
    await c.query('begin');
    const out = await fn(c);
    await c.query('commit');
    return out;
  } catch (e) {
    await c.query('rollback').catch((err) => { broken = err; });
    throw e;
  } finally {
    c.release(broken);
  }
}

const DIR = new URL('../migrations/', import.meta.url);

export async function migrate(pool: pg.Pool) {
  await tx(pool, async (c) => {
    await c.query('select pg_advisory_xact_lock(7012026)');
    await c.query('create table if not exists migrations (name text primary key, applied_at timestamptz not null default now())');
    const done = new Set((await rows(c, 'select name from migrations')).map((r) => r.name));
    for (const name of (await readdir(DIR)).filter((f) => f.endsWith('.sql')).sort()) {
      if (done.has(name)) continue;
      await c.query(await readFile(new URL(name, DIR), 'utf8'));
      await c.query('insert into migrations (name) values ($1)', [name]);
    }
  });
}
