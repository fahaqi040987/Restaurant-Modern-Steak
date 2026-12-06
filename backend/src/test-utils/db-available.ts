import { pool } from '../db/connection.js';

/**
 * Integration tests run against the dockerized dev Postgres.
 *
 * Probing once at module scope lets a suite skip itself with a clear message
 * instead of exploding with `AggregateError: connect ECONNREFUSED …:5432`
 * (which used to surface as 15 unrelated-looking test failures).
 *
 * Usage:
 *   const dbUp = await isDbAvailable();
 *   describe.skipIf(!dbUp)('my suite (integration)', () => { ... });
 */
export async function isDbAvailable(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    console.warn(
      '[tests] Postgres is not reachable — skipping DB-backed integration tests. ' +
        'Start it with `make dev` (or `docker compose -f docker-compose.dev.yml up -d postgres`).',
    );
    return false;
  }
}
