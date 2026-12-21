// mailer.js — sends emails (for now: the "verify your email" link).
//
// Real emails need an SMTP account, set in server/.env:
//   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
// (e.g. a Gmail address with an "app password", or a free Brevo / Mailtrap account).
//
// Without SMTP settings:
//   - development: the email is printed in the server console, so you can click the link
//   - production:  nothing is sent and sendMail() returns false; an admin can still
//                  verify the person by hand on the Users page.
import { isProduction } from './demo.js'

let transporter = null

async function getTransporter() {
  if (transporter) return transporter
  // Loaded only when SMTP is configured, so the API still starts without it
  const { default: nodemailer } = await import('nodemailer')
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465, // 465 = TLS from the start; 587 = STARTTLS
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    // Never let a slow mail server freeze the request (the default waits up to 10 minutes)
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  })
  return transporter
}

export const smtpConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)

// Returns true when the email was sent (or printed in development)
export async function sendMail({ to, subject, text, html }) {
  if (!smtpConfigured()) {
    if (isProduction()) {
      console.warn(`⚠  No SMTP settings: could not send "${subject}" to a user. Set SMTP_* in the environment.`)
      return false
    }
    console.log(`\n✉  (development — no SMTP set, so the email is printed here)\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`)
    return true
  }
  try {
    const mail = await getTransporter()
    const started = Date.now()
    const info = await mail.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text, html })
    // If this says ~1-3 s but the email still arrives late, the delay is on the receiving side
    console.log(`✉  Handed to the mail server in ${Date.now() - started} ms. Server reply: ${info.response}`)
    return true
  } catch (err) {
    console.error('✖  Email could not be sent:', err.message)
    return false
  }
}

// The website's address, for links inside emails (first CLIENT_URL unless APP_URL is set)
export function appUrl() {
  const url = process.env.APP_URL || (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0]
  return url.trim().replace(/\/$/, '')
}
