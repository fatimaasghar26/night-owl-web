// auth.routes.js — all routes under /api/auth
//
//   Method  Path                 Who            What
//   POST    /register            anyone         create a Walker or Guardian account (unverified)
//   POST    /login               anyone         email + password → token
//   POST    /otp/request         anyone         send a 6-digit code to a phone
//   POST    /otp/verify          anyone         phone + code → token
//   POST    /logout              anyone         (website forgets its token)
//   POST    /verify-email        anyone         { token } from the emailed link → verified
//   POST    /verify-email/resend logged in      email a new link
//   GET     /me                  logged in      my profile
//   PATCH   /me                  logged in      edit name / phone / organization
//   PATCH   /me/settings         logged in      notification switches
//   PATCH   /password            logged in      change password
//   DELETE  /me                  logged in      delete my account
import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'
import * as auth from '../controllers/auth.controller.js'

const router = Router()

// Limits per IP address, to stop password / code guessing.
// Each route gets its OWN counter (its name), so using one doesn't use up another.
const limit = (name, max, windowMinutes, message) => rateLimit({ name, max, windowMinutes, message })

router.post('/register', limit('register', 10, 60), auth.register)
router.post('/login', limit('login', 10, 15), auth.login)
router.post('/otp/request', limit('otp-request', 5, 15, 'Too many codes requested. Please wait and try again.'), auth.requestOtp)
router.post('/otp/verify', limit('otp-verify', 10, 15), auth.verifyOtp)
router.post('/logout', auth.logout)
router.post('/verify-email', limit('verify-email', 20, 15), auth.verifyEmail)
router.post('/verify-email/resend', requireAuth, limit('verify-resend', 3, 15, 'Please wait a few minutes before asking for another link.'), auth.resendVerification)

router.get('/me', requireAuth, auth.getMe)
router.patch('/me', requireAuth, auth.updateMe)
router.patch('/me/settings', requireAuth, auth.updateSettings)
router.patch('/password', requireAuth, limit('password', 10, 15), auth.changePassword)
router.delete('/me', requireAuth, limit('delete-account', 10, 15), auth.deleteMe)

export default router
