// auth.controller.js — what each /api/auth route does.
// Same rules as the website, because both use src/utils/validation.js.
//
// Every login-type route answers with { token, user }. The website stores the token
// and sends it back as "Authorization: Bearer <token>" on later requests.
import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import { User, Contact, OtpCode, EmailToken } from '../models/index.js'
import { signToken } from '../utils/tokens.js'
import { HttpError, validationError } from '../utils/httpError.js'
import { isOtpDemoMode } from '../utils/demo.js'
import { sendVerificationEmail, hasLiveLink, linkGuardianContacts, hashToken } from '../utils/emailVerification.js'
import {
  validateName,
  validateAccountEmail,
  validatePassword,
  validatePhone,
  validateCnic,
  genderFromCnic,
} from '../../../src/utils/validation.js'

const SALT_ROUNDS = 10 // bcrypt work factor: higher = slower to crack
const OTP_MINUTES = 5
const OTP_MAX_ATTEMPTS = 5
const WEBSITE_ROLES = ['user', 'guardian', 'admin'] // "user" = walker

// Used when the email doesn't exist, so a wrong email takes as long as a wrong password
// (otherwise attackers could time the response to discover which emails are registered)
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', SALT_ROUNDS)

const authResponse = (user) => ({ token: signToken(user), user })

// Blocked accounts can't log in, and the chosen role (Guardian / Admin) must match
function checkCanLogIn(user, role) {
  if (user.blocked) throw new HttpError(403, 'This account has been blocked. Please contact the Night Owl team.')
  if (role && user.role !== role) {
    const names = { user: 'a Walker', guardian: 'a Guardian', admin: 'an Admin' }
    throw new HttpError(403, `This account is not registered as ${names[role] || role}.`)
  }
}

// Phone login only exists while OTP demo mode is on (no SMS service yet) — see utils/demo.js
function checkPhoneLoginAllowed(role) {
  if (!isOtpDemoMode()) {
    throw new HttpError(503, "Phone login isn't available yet. Please log in with your email and password.")
  }
  // Admin accounts are too powerful for a code shown on screen: email + password only
  if (role === 'admin') {
    throw new HttpError(403, 'For security, admins log in with email and password only.')
  }
}

// ---------------------------------------------------------------------------
// POST /api/auth/register   { name, email, password, cnic, genderConfirmed }
// ---------------------------------------------------------------------------
export async function register(req, res) {
  const { name = '', email = '', password = '', cnic = '', genderConfirmed, role = 'guardian' } = req.body
  validationError({
    name: validateName(name),
    email: validateAccountEmail(email, role), // walkers: .edu.pk only; guardians: any email
    password: validatePassword(password),
    cnic: validateCnic(cnic),
    genderConfirmed: genderConfirmed === true ? '' : 'Please confirm the detected gender.',
    // "user" = a walker; "guardian" = family / trusted contact. Admins can't sign up.
    role: ['user', 'guardian'].includes(role) ? '' : 'Please choose Walker or Guardian.',
  })

  const cleanEmail = email.trim().toLowerCase()
  if (await User.exists({ email: cleanEmail })) {
    throw new HttpError(409, 'An account with this email already exists. Please log in instead.', {
      email: 'An account with this email already exists.',
    })
  }

  const digits = cnic.replace(/\D/g, '')
  const user = await User.create({
    name,
    email: cleanEmail,
    // e.g. "cuiwah.edu.pk" for a university email; empty for a guardian's personal email
    organization: cleanEmail.endsWith('.edu.pk') ? cleanEmail.split('@')[1] : '',
    verified: false, // becomes true when they open the link we email them
    verifiedVia: 'email',
    gender: genderFromCnic(digits),
    cnicLast4: digits.slice(-4), // PRIVACY: the full CNIC is never stored
    role,
    passwordHash: await bcrypt.hash(password, SALT_ROUNDS),
  })

  // Guardians are connected to walkers only AFTER the email is verified (see verifyEmail),
  // so nobody can register with someone else's email and follow their family.
  const emailSent = await sendVerificationEmail(user)
  res.status(201).json({ ...authResponse(user), emailSent })
}

// ---------------------------------------------------------------------------
// POST /api/auth/verify-email   { token }  — the link from the email
// ---------------------------------------------------------------------------
export async function verifyEmail(req, res) {
  const { token = '' } = req.body
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    throw new HttpError(400, 'This verification link is not valid.')
  }
  const record = await EmailToken.findById(hashToken(token))
  if (!record || record.expiresAt < new Date()) {
    throw new HttpError(400, 'This verification link has expired or was already used. Log in and ask for a new one.')
  }
  const user = await User.findById(record.uid)
  if (!user) throw new HttpError(404, 'This account no longer exists.')

  if (!user.verified) {
    user.verified = true
    user.verifiedVia = 'email'
    await user.save()
  }
  await EmailToken.deleteMany({ uid: user._id }) // verified: every link for this account is used up
  await linkGuardianContacts(user)
  res.json({ message: 'Your email is verified.', user })
}

// ---------------------------------------------------------------------------
// POST /api/auth/verify-email/resend — logged in, not verified yet
// ---------------------------------------------------------------------------
export async function resendVerification(req, res) {
  if (req.user.verified) return res.json({ message: 'Your email is already verified.', emailSent: false })
  const emailSent = await sendVerificationEmail(req.user)
  res.json({
    message: emailSent
      ? `We sent a new link to ${req.user.email}.`
      : "We couldn't send the email right now. Please contact the Night Owl team to verify your account.",
    emailSent,
  })
}

// ---------------------------------------------------------------------------
// POST /api/auth/login   { email, password, role }
// ---------------------------------------------------------------------------
export async function login(req, res) {
  const { email = '', password = '', role } = req.body
  validationError({
    email: email ? '' : 'Please enter your email address.',
    password: password ? '' : 'Please enter your password.',
  })

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash')
  const passwordOk = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH)
  // Same message for "no such email" and "wrong password"
  if (!user || !user.passwordHash || !passwordOk) throw new HttpError(401, 'Incorrect email or password.')

  checkCanLogIn(user, role)
  // Not verified and no valid link waiting in their inbox? Send one.
  // (The yellow bar's "Resend link" button is for asking again.)
  if (!user.verified && !(await hasLiveLink(user))) await sendVerificationEmail(user)
  res.json(authResponse(user))
}

// ---------------------------------------------------------------------------
// POST /api/auth/otp/request   { phone, role }  → sends (or, in demo mode, returns) a 6-digit code
// ---------------------------------------------------------------------------
export async function requestOtp(req, res) {
  const { phone = '', role } = req.body
  checkPhoneLoginAllowed(role)
  validationError({
    phone: validatePhone(phone),
    role: WEBSITE_ROLES.includes(role) ? '' : 'Please choose Walker, Guardian or Admin.',
  })

  const user = await User.findOne({ phone }).select('+passwordHash')
  if (!user || !user.passwordHash) {
    throw new HttpError(404, 'No account is registered with this phone number.', { phone: 'No account uses this number.' })
  }
  checkPhoneLoginAllowed(user.role) // an admin's phone number can't be used either
  checkCanLogIn(user, role)

  const code = crypto.randomInt(100000, 1000000).toString() // secure random, 6 digits
  await OtpCode.findByIdAndUpdate(
    phone,
    {
      codeHash: await bcrypt.hash(code, 8),
      role,
      attempts: 0,
      expiresAt: new Date(Date.now() + OTP_MINUTES * 60000),
    },
    { upsert: true }, // create it, or replace the old code for this phone
  )

  // A real SMS service (e.g. Twilio) would send `code` to the phone here. Until then the
  // code is returned on screen — which is why OTP demo mode can never be on in production
  // (checkPhoneLoginAllowed → isOtpDemoMode).
  res.json({
    message: `A 6-digit code was sent to ${phone}.`,
    expiresInMinutes: OTP_MINUTES,
    ...(isOtpDemoMode() ? { demoCode: code } : {}),
  })
}

// ---------------------------------------------------------------------------
// POST /api/auth/otp/verify   { phone, code, role }
// ---------------------------------------------------------------------------
export async function verifyOtp(req, res) {
  const { phone = '', code = '', role } = req.body
  checkPhoneLoginAllowed(role)
  validationError({ code: /^\d{6}$/.test(code) ? '' : 'Enter the 6-digit code.' })

  const otp = await OtpCode.findById(phone)
  if (!otp || otp.expiresAt < new Date()) throw new HttpError(400, 'This code has expired. Please request a new one.')
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    await otp.deleteOne()
    throw new HttpError(429, 'Too many wrong codes. Please request a new one.')
  }
  if (!(await bcrypt.compare(code, otp.codeHash))) {
    otp.attempts += 1
    await otp.save()
    throw new HttpError(400, 'Incorrect code. Please check and try again.', { code: 'Incorrect code.' })
  }
  await otp.deleteOne() // a code works only once

  const user = await User.findOne({ phone })
  if (!user) throw new HttpError(404, 'This account no longer exists.')
  checkPhoneLoginAllowed(user.role)
  checkCanLogIn(user, role || otp.role)
  res.json(authResponse(user))
}

// ---------------------------------------------------------------------------
// POST /api/auth/logout — tokens can't be "deleted" on the server; the website
// simply forgets its token. (Kept so the website has one clear call to make.)
// ---------------------------------------------------------------------------
export function logout(req, res) {
  res.status(204).end()
}

// ===========================================================================
// Below: the logged-in user's own account (requireAuth has set req.user)
// ===========================================================================

// GET /api/auth/me
export function getMe(req, res) {
  res.json({ user: req.user })
}

// PATCH /api/auth/me   { name, phone, organization }  (email, gender, CNIC can't change)
export async function updateMe(req, res) {
  const { name = req.user.name, phone = '', organization = '' } = req.body
  validationError({
    name: validateName(name),
    phone: phone ? validatePhone(phone) : '', // phone is optional
  })
  if (phone && (await User.exists({ phone, _id: { $ne: req.user._id } }))) {
    throw new HttpError(409, 'Another account already uses this phone number.', { phone: 'This number is already in use.' })
  }

  req.user.set({ name: name.trim(), phone, organization: organization.trim() })
  await req.user.save()
  res.json({ user: req.user })
}

// PATCH /api/auth/me/settings   { sosEmail, sosSms, overdueAlerts, weeklySummary }
export async function updateSettings(req, res) {
  const allowed = ['sosEmail', 'sosSms', 'overdueAlerts', 'weeklySummary']
  for (const key of allowed) {
    if (typeof req.body[key] === 'boolean') req.user.settings[key] = req.body[key]
  }
  await req.user.save()
  res.json({ user: req.user })
}

// PATCH /api/auth/password   { currentPassword, newPassword }
export async function changePassword(req, res) {
  const { currentPassword = '', newPassword = '' } = req.body
  const user = await User.findById(req.user._id).select('+passwordHash')
  if (!user.passwordHash || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    // 400, not 401: the user is still logged in, only this form is wrong
    throw new HttpError(400, 'That password is incorrect.', { currentPassword: 'That password is incorrect.' })
  }
  validationError({
    newPassword:
      validatePassword(newPassword) ||
      (newPassword === currentPassword ? 'Choose a password different from your current one.' : ''),
  })

  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS)
  user.passwordChangedAt = new Date() // logs out other devices (see middleware/auth.js)
  await user.save()
  // A fresh token so THIS device stays logged in
  res.json({ message: 'Your password has been changed.', token: signToken(user) })
}

// DELETE /api/auth/me   { password }
export async function deleteMe(req, res) {
  const { password = '' } = req.body
  const user = await User.findById(req.user._id).select('+passwordHash')
  if (!user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(400, 'That password is incorrect.', { password: 'That password is incorrect.' })
  }
  // Never leave Night Owl without an admin
  if (user.role === 'admin' && (await User.countDocuments({ role: 'admin' })) === 1) {
    throw new HttpError(409, 'You are the only admin. Make another user an admin before deleting this account.')
  }

  // Walkers keep the contact (name + phone), but it's no longer linked to a website account
  await Contact.updateMany({ linkedUid: user._id }, { linkedUid: null })
  // A walker's own trusted circle is their personal data: delete it with the account
  await Contact.deleteMany({ ownerUid: user._id })
  await EmailToken.deleteMany({ uid: user._id })
  await user.deleteOne()
  res.status(204).end()
}
