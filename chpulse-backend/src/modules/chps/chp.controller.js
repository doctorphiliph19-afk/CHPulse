const chpService = require('./chp.service')
const { User } = require('../../models')

async function issueCredentials(request, response, next) {
  response.set('Cache-Control', 'no-store')
  try {
    const {
      name,
      email,
      phone,
      staffNumber,
      role = 'chp',
      assignedFacility,
      identityVerified,
    } = request.body || {}
    if (
      typeof name !== 'string' || !name.trim()
      || typeof email !== 'string' || !email.trim()
      || (role === 'chp' && (typeof staffNumber !== 'string' || !staffNumber.trim()))
      || (role === 'facility_nurse' && (typeof assignedFacility !== 'string' || !assignedFacility.trim()))
    ) {
      return response.status(400).json({ message: 'Name and email are required; CHP accounts also need a staff number, and facility nurses need an assigned facility.' })
    }
    if (!['chp', 'facility_nurse'].includes(role)) {
      return response.status(400).json({ message: 'Role must be chp or facility_nurse.' })
    }
    if (
      (phone != null && typeof phone !== 'string')
      || (staffNumber != null && typeof staffNumber !== 'string')
      || (assignedFacility != null && typeof assignedFacility !== 'string')
    ) {
      return response.status(400).json({ message: 'Phone, staff number, and facility must be text values.' })
    }
    if (
      name.trim().length > 150
      || email.trim().length > 255
      || (typeof phone === 'string' && phone.length > 32)
      || (typeof staffNumber === 'string' && staffNumber.trim().length > 64)
      || (typeof assignedFacility === 'string' && assignedFacility.trim().length > 150)
    ) {
      return response.status(400).json({ message: 'One or more fields exceed the allowed length.' })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return response.status(400).json({ message: 'Provide a valid email address.' })
    }
    if (identityVerified !== true) {
      return response.status(400).json({ message: 'Confirm that the account holder identity was verified before issuing credentials.' })
    }

    const issued = await chpService.issueUserCredentials({
      organizationId: request.user.organizationId,
      name,
      email,
      phone,
      staffNumber,
      role,
      assignedFacility,
    })

    response.set('Cache-Control', 'no-store')
    return response.status(201).json({
      message: 'Credentials issued. The temporary password is shown only in this response.',
      user: issued.user,
      credentials: {
        temporaryPassword: issued.temporaryPassword,
        expiresAt: issued.temporaryCredentialExpiresAt,
      },
    })
  } catch (error) {
    next(error)
  }
}

async function listAccounts(request, response, next) {
  try {
    const users = await User.findAll({
      where: { organizationId: request.user.organizationId },
      attributes: ['id', 'name', 'email', 'phone', 'staffNumber', 'role', 'status', 'identityVerified', 'assignedFacility', 'createdAt', 'updatedAt'],
      order: [['createdAt', 'DESC']],
    })
    return response.json({ users })
  } catch (error) {
    next(error)
  }
}

async function updateAccount(request, response, next) {
  try {
    const targetId = Number(request.params.id)
    const { role, status, assignedFacility } = request.body || {}
    if (!Number.isInteger(targetId)) {
      return response.status(400).json({ message: 'Invalid account identifier.' })
    }
    if (targetId === Number(request.user.id)) {
      return response.status(403).json({ message: 'Users cannot change their own role or organization.' })
    }
    if (role !== undefined && !['chp', 'facility_nurse'].includes(role)) {
      return response.status(400).json({ message: 'The operational role must be chp or facility_nurse.' })
    }
    if (status !== undefined && !['pending', 'active', 'suspended'].includes(status)) {
      return response.status(400).json({ message: 'Invalid account status.' })
    }

    const user = await User.findOne({
      where: { id: targetId, organizationId: request.user.organizationId },
    })
    if (!user) {
      return response.status(404).json({ message: 'Account not found in your organization.' })
    }
    if (role !== undefined) user.role = role
    if (status !== undefined) user.status = status
    if (assignedFacility !== undefined) user.assignedFacility = assignedFacility?.trim() || null
    if (user.role === 'facility_nurse' && !user.assignedFacility) {
      return response.status(400).json({ message: 'Facility nurses require an assigned facility.' })
    }
    if (role !== undefined || status !== undefined) user.identityVerified = true
    await user.save()

    return response.json({ user: chpService.publicAccount(user) })
  } catch (error) {
    next(error)
  }
}

module.exports = { issueCredentials, listAccounts, updateAccount }





