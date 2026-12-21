// httpError.js — throw an error that carries an HTTP status code.
//   throw new HttpError(401, 'Incorrect email or password.')
// The error handler (middleware/errorHandlers.js) turns it into a JSON response.
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details // optional: { field: 'message' } for form errors
    this.expose = true // we wrote this message on purpose → safe to show users, even for a 503
  }
}

// 400 with one message per form field, so the website can show each error under its input
export function validationError(errors) {
  const fields = Object.fromEntries(Object.entries(errors).filter(([, msg]) => msg))
  if (Object.keys(fields).length) {
    throw new HttpError(400, Object.values(fields)[0], fields)
  }
}
