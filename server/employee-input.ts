import { z } from 'zod'
import { countries, departments, jobTitles } from '../shared/lists.ts'
import { checkInput } from './check-input.ts'
import { amountSchema } from './salary-change.ts'

const wrongPage = 'Enter a page number from 1.'

/** One line of text. PostgreSQL can't store some control characters, so none are allowed. */
function line(messageWhenMissing: string) {
  return z
    .string(messageWhenMissing)
    .trim()
    .max(200, 'Keep this to 200 characters or fewer.')
    .regex(/^\P{Cc}*$/u, 'Use normal characters only.')
}

const wrongEmail = 'Enter an email address, such as name@example.com.'
export const email = line(wrongEmail).pipe(z.email(wrongEmail))
const country = z.enum(Object.keys(countries), 'Choose a country from the list.')
const department = z.enum(departments, 'Choose a department from the list.')
const jobTitle = z.enum(jobTitles, 'Choose a job title from the list.')

/** What HR can ask of the employee list. */
export const listQuerySchema = z.object({
  search: line('Use normal characters only.').optional(),
  country: country.optional(),
  department: department.optional(),
  jobTitle: jobTitle.optional(),
  page: z
    .string(wrongPage)
    .regex(/^[1-9]\d{0,5}$/, wrongPage)
    .default('1')
    .transform(Number),
})

const joinedOn = z.iso.date({ error: 'Enter a real date, such as 2026-04-01.', abort: true })
const name = line('Enter a name.').min(1, 'Enter a name.')

/** Checks a new employee and their starting salary. The country decides the currency. */
export function checkNewEmployee(input: unknown) {
  const chosen = z.object({ country }).safeParse(input)
  const currency = chosen.success ? countries[chosen.data.country] : undefined

  const schema = z.object({ name, email, country, department, jobTitle, joinedOn, amount: amountSchema(currency) })
  return checkInput(schema, input)
}

/** Checks changed details. The first salary limits the joining date, because salary entries are never changed. */
export function checkDetails(input: unknown, employee: { country: string; firstSalaryOn: string }) {
  const { firstSalaryOn } = employee
  const schema = z.object({
    name,
    email,
    department,
    jobTitle,
    joinedOn: joinedOn.refine(
      (date) => date <= firstSalaryOn,
      `The first salary starts on ${firstSalaryOn}. Enter that date or an earlier one.`,
    ),
    country: z
      .literal(employee.country, 'The country can’t be changed. Record a move as leaving, then add a new employee.')
      .optional(),
  })
  return checkInput(schema, input)
}
