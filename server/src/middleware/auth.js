// auth.js — protect API routes (the server-side version of the website's ProtectedRoute).
//
//   router.get('/me', requireAuth, getMe)                         → any logged-in user
//   router.get('/users', requireAuth, requireRole('admin'), ...)  → admins only
//
// The browser can be tricked, so EVERY private route must check here on the server.
import { User } from '../models/index.js'
import { verifyToken } from '../utils/tokens.js'
import { HttpError } from '../utils/httpError.js'

export async function requireAuth(req, res, next) {
  // 1. Read "Authorization: Bearer <token>"
  const header = req.get('Authorization') || ''
  const [scheme, token] = header.split(' ')
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Please log in to continue.')

  // 2. Check the signature and expiry
  let payload
  try {
    payload = verifyToken(token)
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again.')
  }

  // 3. The user must still exist and not be blocked
  const user = await User.findById(payload.sub).select('+passwordChangedAt')
  if (!user) throw new HttpError(401, 'This account no longer exists.')
  if (user.blocked) throw new HttpError(403, 'This account has been blocked. Please contact the Night Owl team.')

  // 4. Tokens from before a password change are no longer valid
  if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime() - 1000) {
    throw new HttpError(401, 'Your password was changed. Please log in again.')
  }

  req.user = user // later handlers use req.user
  next()
}

// Use AFTER requireAuth. Role comes from the database, not from the token,
// so a role change (or a block) takes effect immediately.
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new HttpError(403, 'You do not have permission to do this.')
    }
    // Walkers and guardians must open the emailed link before using the app
    if (req.user.role !== 'admin' && !req.user.verified) {
      throw new HttpError(403, 'Please verify your email first.')
    }
    next()
  }
}
