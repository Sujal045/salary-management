import { createApp } from './app.ts'
import { openDatabase } from './database.ts'

const port = process.env.PORT ?? 3000
const today = () => new Date().toISOString().slice(0, 10) // the date in UTC

createApp({ db: openDatabase(), today }).listen(port, (error) => {
  if (error) throw error
  console.log(`Listening on port ${port}`)
})
