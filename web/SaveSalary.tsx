import { Button } from './components/ui/button.tsx'
import { ErrorMessage } from './Messages.tsx'

type Props = { question?: string; message: string; isSaving: boolean }

/** The end of a form with a salary: what went wrong, and the button. HR can answer a question by saving anyway. */
export function SaveSalary({ question, message, isSaving }: Props) {
  if (!question) {
    return (
      <div>
        {message && <ErrorMessage message={message} />}
        <Button type="submit" disabled={isSaving}>
          Save
        </Button>
      </div>
    )
  }

  return (
    <div>
      <p role="alert" className="my-4 rounded-lg border border-amber-500 bg-amber-50 px-4 py-3">
        {question}
      </p>
      <Button type="submit" name="confirmed" value="yes" disabled={isSaving}>
        Save anyway
      </Button>
    </div>
  )
}
