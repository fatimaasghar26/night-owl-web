// validation.js — small reusable checks and formatters for forms.
// Each validate… function returns an error message (string), or '' when the value is valid.

export function validateName(value) {
  const name = value.trim()
  if (!name) return 'Please enter your name.'
  if (name.length < 3) return 'Name must be at least 3 characters.'
  if (!/^[A-Za-z\s.'-]+$/.test(name)) return 'Name can only contain letters and spaces.'
  return ''
}

export function validateEmail(value) {
  const email = value.trim()
  if (!email) return 'Please enter your email address.'
  // something@something.something
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email, e.g. name@example.com.'
  return ''
}

// University email must end with .edu.pk (e.g. fa24-bcs-091@cuiwah.edu.pk)
export function validateUniEmail(value) {
  const basic = validateEmail(value)
  if (basic) return basic
  if (!value.trim().toLowerCase().endsWith('.edu.pk')) return 'Use your university email ending with .edu.pk.'
  return ''
}

// Registration email: walkers ('user') need a university email; guardians (and admins,
// who are created by an admin) can use any normal email.
export function validateAccountEmail(value, role) {
  return role === 'user' ? validateUniEmail(value) : validateEmail(value)
}

export function validateRequired(value, fieldName, minLength = 1) {
  const text = String(value).trim()
  if (!text) return `Please enter ${fieldName}.`
  if (text.length < minLength) return `${capitalise(fieldName)} must be at least ${minLength} characters.`
  return ''
}

// ---------- Passwords ----------
export function validatePassword(value) {
  if (!value) return 'Please enter a password.'
  if (value.length < 8) return 'Password must be at least 8 characters.'
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Password must contain letters and at least one number.'
  return ''
}

export function validateConfirm(password, confirm) {
  if (!confirm) return 'Please confirm your password.'
  if (password !== confirm) return 'Passwords do not match.'
  return ''
}

// ---------- Pakistani phone: 03XX-XXXXXXX ----------
// Formats as the user types: "03001234567" → "0300-1234567"
export function formatPhone(value) {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits
}

export function validatePhone(value) {
  if (!value) return 'Please enter your phone number.'
  if (!/^03\d{2}-\d{7}$/.test(value)) return 'Use the format 03XX-XXXXXXX, e.g. 0300-1234567.'
  return ''
}

// ---------- CNIC: 12345-1234567-1 ----------
// Formats as the user types: "3520212345671" → "35202-1234567-1"
export function formatCnic(value) {
  const d = value.replace(/\D/g, '').slice(0, 13)
  if (d.length <= 5) return d
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`
}

export function validateCnic(value) {
  const d = value.replace(/\D/g, '')
  if (!d) return 'Please enter your CNIC number.'
  if (d.length !== 13) return 'CNIC must have exactly 13 digits.'
  // First digit is the province code: 1–7
  if (!/^[1-7]/.test(d)) return 'CNIC must start with a digit from 1 to 7.'
  return ''
}

// Last CNIC digit: odd = male, even = female
export function genderFromCnic(value) {
  const d = value.replace(/\D/g, '')
  if (d.length !== 13) return null
  return Number(d[12]) % 2 === 0 ? 'female' : 'male'
}

function capitalise(text) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
