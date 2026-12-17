const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const { Op } = require('sequelize')
const { sequelize, Organization, User } = require('../../models')
const { normalizeKenyanPhone } = require('../../utils/phone')

const BCRYPT_ROUNDS = 12
const MIN_PASSWORD_LENGTH = 12
const MAX_PASSWORD_LENGTH = 128

function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    const error = new Error('Authentication is not configured')
    error.status = 503
    throw error
  }
  return secret
}

function signToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      organizationId: user.organizationId,
      role: user.role,
      assignedFacility: user.assignedFacility,
      mustChangePassword: Boolean(user.mustChangePassword),
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
  )
}

function publicUser(user) {
  return {
    id: user.id,
    organizationId: user.organizationId,
    name: user.name,
    email: user.email,
    staffNumber: user.staffNumber,
    role: user.role,
    status: user.status,
    identityVerified: user.identityVerified,
    mustChangePassword: user.mustChangePassword,
    assignedFacility: user.assignedFacility,
  }
}

function baseSlug(name) {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'organization'
}

async function uniqueOrganizationSlug(name, transaction) {
  const base = baseSlug(name)
  let candidate = base
  let suffix = 2
  while (await Organization.findOne({ where: { slug: candidate }, transaction })) {
    candidate = `${base}-${suffix}`
    suffix += 1
  }
  return candidate
}

async function registerUser({ organizationName, name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase()
  const transaction = await sequelize.transaction()
  try {
    const organizations = await Organization.findAll({ transaction })
    const normalizedName = organizationName.trim().toLowerCase()
    let organization = organizations.find((item) => item.name.trim().toLowerCase() === normalizedName)

    if (!organization) {
      const slug = await uniqueOrganizationSlug(organizationName, transaction)
      try {
        organization = await Organization.create({
          name: organizationName.trim(),
          slug,
          status: 'active',
        }, { transaction })
      } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
          organization = await Organization.findOne({ where: { slug }, transaction })
        } else {
          throw error
        }
      }
    }

    const existing = await User.findOne({
      where: { organizationId: organization.id, email: normalizedEmail },
      transaction,
    })
    if (existing) {
      const error = new Error('An account with this email already exists in this organization.')
      error.status = 409
      throw error
    }

    const userCount = await User.count({
      where: { organizationId: organization.id },
      transaction,
    })
    const isFirstUser = userCount === 0
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
    const user = await User.create({
      organizationId: organization.id,
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: isFirstUser ? 'cha' : 'pending',
      status: isFirstUser ? 'active' : 'pending',
      identityVerified: isFirstUser,
    }, { transaction })

    await transaction.commit()
    return {
      message: isFirstUser
        ? 'Organization and administrator account created successfully.'
        : 'Registration received. A CHA administrator must approve and assign an operational role.',
      user: publicUser(user),
      organization: { id: organization.id, name: organization.name, slug: organization.slug },
    }
  } catch (error) {
    await transaction.rollback()
    throw error
  }
}

async function authenticate({ identifier, email, password }) {
  const normalizedIdentifier = (identifier || email || '').trim()
  if (!normalizedIdentifier || typeof password !== 'string' || !password) return null
  const identifierMatches = [
    { email: normalizedIdentifier.toLowerCase() },
    { staffNumber: normalizedIdentifier },
  ]
  const normalizedPhone = normalizeKenyanPhone(normalizedIdentifier)
  if (normalizedPhone) identifierMatches.push({ phone: normalizedPhone })

  const users = await User.scope('withPassword').findAll({
    where: { [Op.or]: identifierMatches },
    include: [{
      model: Organization,
      as: 'organization',
      attributes: ['id', 'status'],
      where: { status: 'active' },
      required: true,
    }],
    limit: 100,
  })
  if (users.length === 100) return null

  const authenticatedUsers = []
  for (const user of users) {
    if (
      user.status !== 'active'
      || (['chp', 'facility_nurse'].includes(user.role) && !user.identityVerified)
      || (user.role === 'facility_nurse' && !user.assignedFacility)
      || (user.mustChangePassword && (!user.temporaryCredentialExpiresAt || user.temporaryCredentialExpiresAt <= new Date()))
    ) {
      continue
    }

    if (await bcrypt.compare(password, user.passwordHash)) {
      authenticatedUsers.push(user)
      if (authenticatedUsers.length > 1) return null
    }
  }
  const user = authenticatedUsers[0]
  if (!user) return null

  const token = signToken(user)


  return { token, user: publicUser(user) }
}

async function changePassword({ userId, currentPassword, newPassword }) {
  const user = await User.scope('withPassword').findByPk(userId)
  if (!user || !user.mustChangePassword) {
    const error = new Error('Password change is not required for this account')
    error.status = 409
    throw error
  }

  if (!user.temporaryCredentialExpiresAt || user.temporaryCredentialExpiresAt <= new Date()) {
    const error = new Error('Temporary credential expired. Contact an administrator for a new one.')
    error.status = 401
    throw error
  }

  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    const error = new Error('Current password is incorrect')
    error.status = 400
    throw error
  }

  if (currentPassword === newPassword) {
    const error = new Error('Choose a password different from your temporary password')
    error.status = 400
    throw error
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH || newPassword.length > MAX_PASSWORD_LENGTH) {
    const error = new Error(`New password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters`)
    error.status = 400
    throw error
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS)
  user.mustChangePassword = false
  user.temporaryCredentialExpiresAt = null
  await user.save()

  return { token: signToken(user), user: publicUser(user) }
}

module.exports = {
  authenticate,
  registerUser,
  changePassword,
  getJwtSecret,
  publicUser,
  MIN_PASSWORD_LENGTH,
  MAX_PASSWORD_LENGTH,
}








