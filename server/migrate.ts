import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { openDatabase } from './database.ts'

const db = openDatabase()
await migrate(db, { migrationsFolder: 'migrations' })
await db.$client.end()
console.log('The database is up to date.')
