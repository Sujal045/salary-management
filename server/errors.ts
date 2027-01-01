import type { ErrorRequestHandler } from 'express'

// Express knows this is an error handler because it has four parameters.
export const handleUnexpectedError: ErrorRequestHandler = (error, _request, response, next) => {
  // Express marks a request it can't read, such as a broken address, with status 400.
  if (error?.status === 400) {
    response.status(400).json({ message: 'The request is not valid.' })
    return
  }

  console.error(error)

  // The answer has already started, so its status can't change. Express closes the connection.
  if (response.headersSent) return next(error)

  response.status(500).json({ message: 'Something went wrong. Please try again.' })
}
