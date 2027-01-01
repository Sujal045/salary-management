import { drizzle } from 'drizzle-orm/node-postgres'

/** Opens the database that DATABASE_URL points to. */
export function openDatabase() {
  const address = process.env.DATABASE_URL
  if (!address) throw new Error('Set DATABASE_URL to the address of the database.')

  const db = drizzle(address)
  // Neon closes connections when nobody uses the app. Without this line, that would stop the server.
  db.$client.on('error', (error) => console.error(error))
  return db
}
