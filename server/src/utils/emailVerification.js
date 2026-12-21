// emailVerification.js — "verify your email" links, like the mobile app's verify-email step.
//
// A new account starts UNVERIFIED. We email a one-time link (valid 24 hours). Opening it
// marks the account verified. Until then:
//   - a walker can't plan walks
//   - a guardian isn't connected to anyone's trusted circle
// The second rule matters: otherwise anyone could register with a walker's mother's
// email address and start following that walker's live location.
import crypto from 'node:crypto'
import { EmailToken, Contact } from '../models/index.js'
import { sendMail, appUrl } from './mailer.js'

const LINK_HOURS = 24

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex')

// Does this user already have a link that hasn't expired? (expired ones are deleted by MongoDB)
export const hasLiveLink = (user) => EmailToken.exists({ uid: user._id })

// Creates a new link and emails it. Older links keep working until they expire: emails can
// arrive late, and a late email must not carry a link that was already cancelled.
// Returns true if the email went out.
export async function sendVerificationEmail(user) {
  const token = crypto.randomBytes(32).toString('hex')
  await EmailToken.create({
    _id: hashToken(token),
    uid: user._id,
    expiresAt: new Date(Date.now() + LINK_HOURS * 3600000),
  })

  const link = `${appUrl()}/verify-email?token=${token}`
  return sendMail({
    to: user.email,
    subject: 'Verify your Night Owl email',
    text:
      `Assalam-o-Alaikum ${user.name},\n\n` +
      `Please confirm your email address to finish setting up Night Owl:\n${link}\n\n` +
      `This link expires in ${LINK_HOURS} hours. If you didn't create a Night Owl account, ignore this email.`,
    html:
      `<p>Assalam-o-Alaikum ${escapeHtml(user.name)},</p>` +
      `<p>Please confirm your email address to finish setting up Night Owl:</p>` +
      `<p><a href="${link}">Verify my email</a></p>` +
      `<p>This link expires in ${LINK_HOURS} hours. If you didn't create a Night Owl account, ignore this email.</p>`,
  })
}

// A guardian whose email is now verified: connect them to every walker who already
// added that email to their trusted circle.
export async function linkGuardianContacts(user) {
  if (user.role !== 'guardian' || !user.verified) return
  await Contact.updateMany({ email: user.email, linkedUid: null }, { linkedUid: user._id })
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}
