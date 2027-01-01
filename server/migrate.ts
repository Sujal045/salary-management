import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'

const address = process.env.DATABASE_URL
if (!address) throw new Error('Set DATABASE_URL to the address of the database.')

const db = drizzle(address)
await migrate(db, { migrationsFolder: 'migrations' })
await db.$client.end()
console.log('The database is up to date.')
