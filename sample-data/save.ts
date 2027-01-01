import type { Database } from '../server/employee-repository.ts'
import type { SampleEmployee } from './generate.ts'

/** Deletes every employee and salary, and saves the sample in their place. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function replaceEmployees(db: Database, sample: SampleEmployee[]): Promise<void> {}
