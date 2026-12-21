// tokens.js — create and check JWT login tokens.
//
// A JWT is a signed "pass": { sub: userId, role } + an expiry time, signed with
// JWT_SECRET. The website keeps it and sends it with every request:
//   Authorization: Bearer <token>
// Anyone can READ a JWT, but nobody can CHANGE it without the secret, so the
// server can trust who the user is without looking up a session.
import jwt from 'jsonwebtoken'

function secret() {
  const value = process.env.JWT_SECRET
  if (!value || value.length < 32) {
    throw new Error('JWT_SECRET is missing or too short — set a long random value in server/.env')
  }
  return value
}

export function signToken(user) {
  return jwt.sign({ sub: user._id, role: user.role }, secret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })
}

// Returns the payload ({ sub, role, iat, exp }) or throws if fake / expired
export function verifyToken(token) {
  return jwt.verify(token, secret())
}
