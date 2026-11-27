/**
 * Production migration entry point.
 *
 * Runs inside Render, over the private network, because portal-db has an empty
 * ipAllowList and accepts no external connection at all.
 *
 * It deliberately uses drizzle-orm's migrator instead of `drizzle-kit migrate`:
 * drizzle.config.ts imports `dotenv`, a devDependency that may be absent from a
 * production install, whereas drizzle-orm is a runtime dependency. It also
 * avoids the failure mode seen locally, where drizzle-kit exited 0 without
 * creating a single table when DATABASE_URL pointed somewhere unusable.
 *
 * Safe to run on every boot: drizzle records applied migrations in its own
 * table and skips them, so this is idempotent.
 */
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Pool } from 'pg'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('[migrate] DATABASE_URL is not set; refusing to start.')
  process.exit(1)
}

const pool = new Pool({ connectionString: url })

try {
  const db = drizzle(pool)
  await migrate(db, { migrationsFolder: './drizzle' })
  console.log('[migrate] migrations applied')
} catch (error) {
  // Fail loudly and non-zero: the start command is chained with `&&`, so a
  // broken migration must stop the service from booting on a half-built
  // schema rather than serving errors from every page.
  console.error('[migrate] migration failed:', error)
  process.exit(1)
} finally {
  await pool.end()
}
