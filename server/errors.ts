import type { ErrorRequestHandler } from 'express'

// Express knows this is an error handler because it has four parameters.
export const handleUnexpectedError: ErrorRequestHandler = (error, _request, response, next) => {
  // Express marks a request it can't read with a 4xx status: 400 for a broken address or text that is not JSON, 413 for
  // one that is too large. A 404 is different: the built page file is missing, which is our mistake.
  if (error?.status >= 400 && error.status < 500 && error.status !== 404) {
    response.status(error.status).json({ message: 'The request is not valid.' })
    return
  }

  console.error(error)

  // The answer has already started, so its status can't change. Express closes the connection.
  if (response.headersSent) return next(error)

  response.status(500).json({ message: 'Something went wrong. Please try again.' })
}
