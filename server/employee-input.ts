import { z } from 'zod'
import { countries, departments, jobTitles } from '../shared/lists.ts'

const wrongPage = 'Enter a page number from 1.'

/** One line of text. PostgreSQL can't store some control characters, so none are allowed. */
const line = z
  .string('Use normal characters only.')
  .trim()
  .max(200, 'Keep this to 200 characters or fewer.')
  .regex(/^\P{Cc}*$/u, 'Use normal characters only.')

const country = z.enum(Object.keys(countries), 'Choose a country from the list.')
const department = z.enum(departments, 'Choose a department from the list.')
const jobTitle = z.enum(jobTitles, 'Choose a job title from the list.')

/** What HR can ask of the employee list. */
export const listQuerySchema = z.object({
  search: line.optional(),
  country: country.optional(),
  department: department.optional(),
  jobTitle: jobTitle.optional(),
  page: z
    .string(wrongPage)
    .regex(/^[1-9]\d{0,5}$/, wrongPage)
    .default('1')
    .transform(Number),
})
