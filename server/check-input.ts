import type { z } from 'zod'

export type Problem = { field: string; message: string }
export type Checked<T> = { ok: true; value: T } | { ok: false; problems: Problem[] }

/** Checks input against a schema. Reports every problem together, each with its field. */
export function checkInput<T>(schema: z.ZodType<T>, input: unknown): Checked<T> {
  const result = schema.safeParse(input)
  if (result.success) return { ok: true, value: result.data }

  const problems = result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }))
  return { ok: false, problems }
}
