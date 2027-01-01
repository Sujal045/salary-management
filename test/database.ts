import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'

/** A real PostgreSQL that runs inside the test, with no tables yet. */
export function createEmptyDatabase() {
  return drizzle({ client: new PGlite() })
}

export type TestDatabase = ReturnType<typeof createEmptyDatabase>

/** Applies the same migration files as the live database. */
export async function applyMigrations(db: TestDatabase) {
  await migrate(db, { migrationsFolder: 'migrations' })
}

/** A database with the tables, ready for a test. */
export async function createTestDatabase() {
  const db = createEmptyDatabase()
  await applyMigrations(db)
  return db
}
