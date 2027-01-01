import type { ErrorRequestHandler } from 'express'

export const handleUnexpectedError: ErrorRequestHandler = (error, _request, _response, next) => {
  next(error)
}
