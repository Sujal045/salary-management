import { sql } from 'drizzle-orm'
import { expect, test } from 'vitest'
import { applyMigrations, createEmptyDatabase } from '../test/database.ts'

test('the migrations create the tables, and running them again changes nothing', async () => {
  const db = createEmptyDatabase()
  const tables = () =>
    db.execute(sql`select table_name from information_schema.tables where table_schema = 'public' order by table_name`)

  await applyMigrations(db)
  const first = await tables()
  await applyMigrations(db)
  const second = await tables()

  expect(first.rows).toEqual([{ table_name: 'employees' }, { table_name: 'salaries' }])
  expect(second.rows).toEqual(first.rows)
})
