import { addEmployee } from '../server/employee-repository.ts'
import type { employees } from '../server/schema.ts'
import type { TestDatabase } from './database.ts'

let number = 0

/** Saves an employee for a test, paid 50,000 rupees from the day they joined. Gives their id. */
export function addPerson(db: TestDatabase, details: Partial<typeof employees.$inferInsert> = {}) {
  const person = {
    name: 'Asha Rao',
    email: `person${++number}@example.com`,
    country: 'India',
    department: 'Engineering',
    jobTitle: 'Software Engineer',
    joinedOn: '2026-01-01',
    ...details,
  }
  const salary = { amount: 5_000_000, currency: 'INR', effectiveDate: person.joinedOn, reason: 'Starting salary' }
  return addEmployee(db, person, salary)
}
