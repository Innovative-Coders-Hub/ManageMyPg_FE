const STRICT_EMAIL_REGEX =
  /^[A-Za-z0-9._+*'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/

const RESERVED_DOMAINS = new Set([
  'localhost',
  'example.com',
  'example.org',
  'example.net',
  'invalid',
  'local',
])

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
  'tempmail.com',
  'temp-mail.org',
  'temp-mail.io',
  'tempr.email',
  '10minutemail.com',
  '10minutemail.net',
  '10minutemail.org',
  'guerrillamail.com',
  'guerrillamail.info',
  'guerrillamail.biz',
  'guerrillamail.org',
  'sharklasers.com',
  'grr.la',
  'pokemail.net',
  'trashmail.com',
  'trashmail.net',
  'trashmail.org',
  'getnada.com',
  'nada.email',
  'dispostable.com',
  'fakeinbox.com',
  'maildrop.cc',
  'mintemail.com',
  'throwawaymail.com',
  'mohmal.com',
  'emailondeck.com',
  'burnermail.io',
  'mailnesia.com',
  'spamgourmet.com',
  'discard.email',
  'mytemp.email',
  'harakirimail.com',
  'getairmail.com',
  'inboxbear.com',
  '33mail.com',
  'mailcatch.com',
  'mailnull.com',
  'spambog.com',
  'spambox.us',
  'anonbox.net',
  'dropmail.me',
])

export function validateRegistrationEmail(rawEmail) {
  const email = (rawEmail || '').trim().toLowerCase()
  if (!email) return 'Email is required.'
  if (email.length > 254) return 'Email address is too long.'
  if (email.includes(' ')) {
    return 'Email cannot contain spaces.'
  }
  if (!STRICT_EMAIL_REGEX.test(email)) {
    return 'Please enter a valid email address.'
  }

  const atIdx = email.indexOf('@')
  const local = email.slice(0, atIdx)
  const domain = email.slice(atIdx + 1)

  if (local.length > 64 || domain.length > 253) {
    return 'Please enter a valid email address.'
  }
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return 'Invalid email username format.'
  }
  if (domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) {
    return 'Invalid email domain format.'
  }
  const labels = domain.split('.')
  if (labels.some((l) => !l || l.startsWith('-') || l.endsWith('-'))) {
    return 'Invalid email domain format.'
  }

  if (
    RESERVED_DOMAINS.has(domain) ||
    domain.endsWith('.local') ||
    domain.endsWith('.invalid') ||
    domain.endsWith('.test') ||
    domain.endsWith('.localhost') ||
    domain.endsWith('.example') ||
    DISPOSABLE_DOMAINS.has(domain) ||
    Array.from(DISPOSABLE_DOMAINS).some((d) => domain.endsWith(`.${d}`))
  ) {
    return 'Temporary, disposable, or test email addresses are not allowed.'
  }

  return null
}

export function isStrictValidEmail(rawEmail) {
  return validateRegistrationEmail(rawEmail) === null
}
