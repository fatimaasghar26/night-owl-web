// errorHandlers.js — the last two middlewares in app.js.

// 1. No route matched → 404 in JSON (not Express's default HTML page)
export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` })
}

// 2. Any error thrown in a route ends up here.
// Express 5 also catches errors from async route functions automatically.
// Express knows this is an error handler because it has 4 parameters.
// Response shape: { message: "...", fields?: { email: "...", phone: "..." } }
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // Mongoose schema rule broken (e.g. bad phone format) → 400 with one message per field
  if (err.name === 'ValidationError') {
    const fields = Object.fromEntries(Object.entries(err.errors).map(([path, e]) => [path, e.message]))
    return res.status(400).json({ message: Object.values(fields)[0], fields })
  }
  // MongoDB unique index (e.g. email already used) → 409 Conflict
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || { value: 1 })[0]
    return res.status(409).json({ message: `That ${field} is already in use.`, fields: { [field]: `That ${field} is already in use.` } })
  }

  const status = err.status || err.statusCode || 500
  // Only log real server errors (500s), not "wrong password"-type errors
  if (status >= 500) console.error(err)
  res.status(status).json({
    // Never show internal details of a 500 error to users
    message: status >= 500 ? 'Something went wrong on the server. Please try again.' : err.message,
    ...(err.details ? { fields: err.details } : {}),
  })
}
