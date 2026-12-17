'use strict'

function normalizeKenyanPhone(phone) {
  if (typeof phone !== 'string' || !phone.trim()) return null
  const cleaned = phone.replace(/[\s()-]/g, '')
  if (/^0[17]\d{8}$/.test(cleaned)) return `+254${cleaned.slice(1)}`
  if (/^254[17]\d{8}$/.test(cleaned)) return `+${cleaned}`
  if (/^\+254[17]\d{8}$/.test(cleaned)) return cleaned
  return null
}

module.exports = { normalizeKenyanPhone }
