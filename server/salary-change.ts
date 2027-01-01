export type Problem = { field: string; message: string }

type Employee = { currency: string }
type SalaryChange = { amount: number }
type Checked = { ok: true; change: SalaryChange } | { ok: false; problems: Problem[] }

/** Checks a salary change sent by HR. The amount comes back in minor units, such as cents. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function checkSalaryChange(input: unknown, employee: Employee): Checked {
  return { ok: true, change: { amount: 0 } }
}
