import { Pool } from 'pg';

/**
 * Optional Postgres. With no DATABASE_URL the server behaves exactly as before (everything in memory).
 * Every call is best effort: a slow or missing database must never block or break a move.
 */
const url = process.env.DATABASE_URL;
export const pool: Pool | null = url ? new Pool({ connectionString: url, max: 4, idleTimeoutMillis: 60_000, connectionTimeoutMillis: 4000, statement_timeout: 8000 }) : null;
if (pool) pool.on('error', e => console.error('pg pool error', e.message));
export const dbEnabled = !!pool;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS rooms (
    id text PRIMARY KEY,
    data jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS players (
    pid text PRIMARY KEY,
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    last_seen timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ratings (
    pid text NOT NULL REFERENCES players(pid) ON DELETE CASCADE,
    variant text NOT NULL,
    rating integer NOT NULL DEFAULT 1200,
    games integer NOT NULL DEFAULT 0,
    wins integer NOT NULL DEFAULT 0,
    losses integer NOT NULL DEFAULT 0,
    draws integer NOT NULL DEFAULT 0,
    PRIMARY KEY (pid, variant)
);
CREATE INDEX IF NOT EXISTS ratings_board ON ratings (variant, rating DESC);
CREATE TABLE IF NOT EXISTS games (
    id bigserial PRIMARY KEY,
    variant text NOT NULL,
    white_pid text,
    black_pid text,
    winner text,
    reason text,
    code text NOT NULL,
    bot text,
    rated boolean NOT NULL DEFAULT false,
    ended_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS daily_results (
    day date NOT NULL,
    pid text NOT NULL REFERENCES players(pid) ON DELETE CASCADE,
    won boolean NOT NULL,
    moves integer NOT NULL,
    code text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (day, pid)
);
-- One row per game from its first moment, so games that are never finished can be counted too (server/funnel.sql).
CREATE TABLE IF NOT EXISTS plays (
    id uuid PRIMARY KEY,
    source text NOT NULL,
    variant text NOT NULL,
    bot text,
    daily boolean NOT NULL DEFAULT false,
    joined boolean NOT NULL,
    pid text,
    moves integer NOT NULL DEFAULT 0,
    finished boolean NOT NULL DEFAULT false,
    won boolean,
    reason text,
    started_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS plays_started ON plays (started_at);
`;

export async function migrate(): Promise<void> {
    if (!pool) return;
    await pool.query(SCHEMA);
}

/** Run a query, log and swallow any error. Returns null on failure so callers can carry on. */
export async function q<T extends object = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[] | null> {
    if (!pool) return null;
    try { return (await pool.query(text, params)).rows as T[]; } catch (e) { console.error('db error', (e as Error).message); return null; }
}
