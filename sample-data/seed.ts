import { openDatabase } from '../server/database.ts'
import { generateEmployees } from './generate.ts'
import { saveSample } from './save.ts'

const db = openDatabase()
const sample = generateEmployees()
const saved = await saveSample(db, sample, process.argv.includes('--replace'))
await db.$client.end()

if (saved) {
  console.log(`Saved ${sample.length} sample employees.`)
} else {
  console.error('This database already has employees, so nothing was changed.')
  console.error('To delete them all and restore the sample data, run: npm run seed -- --replace')
  process.exitCode = 1
}
