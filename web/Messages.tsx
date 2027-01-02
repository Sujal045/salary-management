/** Shown in place of something that has not loaded: why it failed, or that it is still loading. */
export function NotLoaded({ message }: { message?: string }) {
  return message ? <ErrorMessage message={message} /> : <p role="status">Loading…</p>
}

/** A question that HR has to answer before something is saved. */
export function Question({ text }: { text: string }) {
  return (
    <p role="alert" className="my-4 rounded-lg border border-amber-500 bg-amber-50 px-4 py-3">
      {text}
    </p>
  )
}

export function ErrorMessage({ message }: { message: string }) {
  return (
    <p role="alert" className="my-4 rounded-lg border border-destructive px-4 py-3 text-destructive">
      {message}
    </p>
  )
}
