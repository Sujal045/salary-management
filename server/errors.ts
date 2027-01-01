import type { ErrorRequestHandler } from 'express'

// Express knows this is an error handler because it has four parameters.
export const handleUnexpectedError: ErrorRequestHandler = (error, _request, response, next) => {
  console.error(error)

  // The answer has already started, so its status can't change. Express closes the connection.
  if (response.headersSent) return next(error)

  response.status(500).json({ message: 'Something went wrong. Please try again.' })
}
