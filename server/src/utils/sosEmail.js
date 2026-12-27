// sosEmail.js — emails a walker's trusted circle when they press SOS.
// Uses the same SMTP settings as the "verify your email" link (see mailer.js).
import { Contact, Alert, User } from '../models/index.js'
import { sendMail, smtpConfigured } from './mailer.js'
import { isProduction } from './demo.js'

const REPEAT_GAP_MS = 2 * 60000 // pressing SOS again within 2 minutes doesn't send the same email again

// Seeded demo walkers have ids like "u01". Their made-up contact addresses may belong
// to real people, so they are never emailed.
const isDemoUser = (id) => /^u\d{2}$/.test(id)

// Returns a sentence telling the walker what happened
export async function emailTrustedCircle(user, alert, locationTime) {
  if (isDemoUser(user._id)) return 'This is a demo account, so no emails were sent.'
  // Without SMTP, development prints the email in the console; production cannot send
  if (!smtpConfigured() && isProduction()) return 'Email is not set up, so no emails were sent.'

  const recent = await Alert.exists({
    uid: user._id,
    trackId: alert.trackId,
    emailed: { $gt: 0 },
    createdAt: { $gt: new Date(Date.now() - REPEAT_GAP_MS) },
  })
  if (recent) return 'Your circle was already emailed in the last 2 minutes.'

  const circle = await Contact.find({ ownerUid: user._id, email: { $ne: '' } })
  if (!circle.length) return 'Nobody in your circle has an email address, so no emails were sent.'

  // Leave out guardians who switched SOS emails off on their Profile page.
  // Contacts without a Night Owl account have no switch, so they are always emailed.
  const optedOut = await User.find({
    _id: { $in: circle.map((contact) => contact.linkedUid).filter(Boolean) },
    'settings.sosEmail': false,
  }).distinct('_id')
  const contacts = circle.filter((contact) => !optedOut.includes(contact.linkedUid))
  if (!contacts.length) return 'Your contacts have SOS emails turned off, so no emails were sent.'

  const { lat, lng } = alert.location
  const when = locationTime.toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })
  const results = await Promise.all(
    contacts.map((contact) =>
      sendMail({
        to: contact.email,
        subject: `SOS: ${user.name} needs help`,
        text:
          `${contact.name}, ${user.name} pressed SOS on Night Owl.\n\n` +
          `Call them now${user.phone ? `: ${user.phone}` : ''}.\n` +
          `Location (${when}): https://www.google.com/maps?q=${lat},${lng}\n\n` +
          'If you cannot reach them, call Police 15.',
      }),
    ),
  )
  const sent = results.filter(Boolean).length
  if (sent) await Alert.updateOne({ _id: alert._id }, { emailed: sent })
  return `Email sent to ${sent} of ${contacts.length} contact(s).`
}
