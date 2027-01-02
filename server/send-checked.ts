import type { Response } from 'express'
import type { Checked } from './check-input.ts'

/** Sends the value, or a 400 with every problem and its field. */
export function sendChecked<T>(response: Response, checked: Checked<T>) {
  if (checked.ok) response.json(checked.value)
  else response.status(400).json({ message: 'Please correct the marked fields.', problems: checked.problems })
}
