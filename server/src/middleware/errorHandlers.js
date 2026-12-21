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
  // Messages we wrote on purpose (HttpError, or any status below 500) are safe to show.
  // Anything else is an unexpected crash: log it, and never show its details to users.
  const safe = err.expose === true || status < 500
  if (!safe) console.error(err)
  res.status(status).json({
    message: safe ? err.message : 'Something went wrong on the server. Please try again.',
    ...(err.details ? { fields: err.details } : {}),
  })
}
