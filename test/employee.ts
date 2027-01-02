import type { EmployeeDetails } from '../server/employee-service.ts'

type Entry = EmployeeDetails['salaries'][number]
const entry = { employeeId: 7, currency: 'INR', cancelled: false, canCancel: false }
const typingMistake = { ...entry, effectiveDate: '2026-06-01', amount: 60_000_000, reason: 'Raise' }
const correction = { ...typingMistake, id: 3, amount: 6_000_000, reason: 'Correction', status: 'current' } satisfies Entry
const plannedRaise = { ...entry, id: 4, effectiveDate: '2026-12-01', amount: 7_000_000, reason: 'Yearly raise', canCancel: true }

/** What the API answers about one employee, for tests of the page. */
export const ashaDetails: EmployeeDetails = {
  id: 7,
  name: 'Asha Rao',
  email: 'asha.rao@example.com',
  country: 'India',
  department: 'Engineering',
  jobTitle: 'Software Engineer',
  joinedOn: '2026-01-01',
  leavingDate: null,
  hasLeft: false,
  currentSalary: correction,
  salaries: [
    { ...plannedRaise, status: 'planned' },
    { ...entry, id: 5, effectiveDate: '2026-08-01', amount: 6_500_000, reason: 'Raise', cancelled: true, status: 'cancelled' },
    correction,
    { ...typingMistake, id: 2, status: 'corrected' },
    { ...entry, id: 1, effectiveDate: '2026-01-01', amount: 5_000_000, reason: 'Starting salary', status: 'past' },
  ],
}
