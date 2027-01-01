import { drizzle } from 'drizzle-orm/node-postgres'

/** Opens the database that DATABASE_URL points to. */
export function openDatabase() {
  const address = process.env.DATABASE_URL
  if (!address) throw new Error('Set DATABASE_URL to the address of the database.')
  return drizzle(address)
}
