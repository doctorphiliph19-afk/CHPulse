const crypto = require('crypto')
const bcrypt = require('bcrypt')
const { User } = require('../../models')
const { normalizeKenyanPhone } = require('../../utils/phone')

const TEMPORARY_CREDENTIAL_TTL_MS = 24 * 60 * 60 * 1000
const BCRYPT_ROUNDS = 12

async function issueUserCredentials({ organizationId, name, email, phone, staffNumber, role, assignedFacility }) {
  const normalizedEmail = email.trim().toLowerCase()
  const normalizedPhone = phone ? normalizeKenyanPhone(phone) : null
  const normalizedStaffNumber = staffNumber?.trim() || null
  if (phone && !normalizedPhone) {
    const error = new Error('Provide a valid Kenyan phone number.')
    error.status = 400
    throw error
  }

  const duplicateChecks = [
    User.findOne({ where: { organizationId, email: normalizedEmail } }),
  ]
  if (normalizedPhone) duplicateChecks.push(User.findOne({ where: { organizationId, phone: normalizedPhone } }))
  if (normalizedStaffNumber) duplicateChecks.push(User.findOne({ where: { organizationId, staffNumber: normalizedStaffNumber } }))
  const existingUsers = await Promise.all(duplicateChecks)

  if (existingUsers.some(Boolean)) {
    const error = new Error('A user with this email, phone number, or staff number already exists in this organization.')
    error.status = 409
    throw error
  }

  const temporaryPassword = crypto.randomBytes(24).toString('base64url')
  const passwordHash = await bcrypt.hash(temporaryPassword, BCRYPT_ROUNDS)
  const temporaryCredentialExpiresAt = new Date(Date.now() + TEMPORARY_CREDENTIAL_TTL_MS)
  let user
  try {
    user = await User.create({
      organizationId,
      name: name.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      staffNumber: normalizedStaffNumber,
      passwordHash,
      role,
      assignedFacility: role === 'facility_nurse' ? assignedFacility.trim() : null,
      status: 'active',
      identityVerified: true,
      mustChangePassword: true,
      temporaryCredentialExpiresAt,
    })
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      const conflict = new Error('A user with this email, phone number, or staff number already exists in this organization.')
      conflict.status = 409
      throw conflict
    }
    throw error
  }

  return {
    user: {
      id: user.id,
      organizationId: user.organizationId,
      name: user.name,
      email: user.email,
      phone: user.phone,
      staffNumber: user.staffNumber,
      role: user.role,
      assignedFacility: user.assignedFacility,
      status: user.status,
      identityVerified: user.identityVerified,
      mustChangePassword: user.mustChangePassword,
    },
    temporaryPassword,
    temporaryCredentialExpiresAt,
  }
}

function publicAccount(user) {
  return {
    id: user.id,
    organizationId: user.organizationId,
    name: user.name,
    email: user.email,
    phone: user.phone,
    staffNumber: user.staffNumber,
    role: user.role,
    status: user.status,
    identityVerified: user.identityVerified,
    assignedFacility: user.assignedFacility,
  }
}

module.exports = { issueUserCredentials, publicAccount }
