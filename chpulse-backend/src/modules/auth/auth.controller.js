const authService = require('./auth.service')

async function login(request, response, next) {
  response.set('Cache-Control', 'no-store')
  try {
    const { password } = request.body || {}
    const identifier = request.body?.identifier ?? request.body?.email
    if (
      typeof identifier !== 'string'
      || typeof password !== 'string'
      || !identifier.trim()
      || !password
    ) {
      return response.status(400).json({ message: 'Sign-in identifier and password are required.' })
    }

    const result = await authService.authenticate({ identifier, password })
    if (!result) {
      return response.status(401).json({
        message: 'Invalid email or password. If this account was just registered for an existing organization, it may still require administrator approval.',
      })
    }

    return response.json(result)
  } catch (error) {
    next(error)
  }
}

async function changePassword(request, response, next) {
  response.set('Cache-Control', 'no-store')
  try {
    const { currentPassword, newPassword } = request.body || {}
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      return response.status(400).json({ message: 'Current and new passwords are required.' })
    }

    const result = await authService.changePassword({
      userId: request.user.id,
      currentPassword,
      newPassword,
    })
    return response.json({ message: 'Password changed successfully.', token: result.token, user: result.user })
  } catch (error) {
    next(error)
  }
}

async function register(request, response, next) {
  response.set('Cache-Control', 'no-store')
  try {
    const { organizationName, organization, name, email, password } = request.body || {}
    const resolvedOrganizationName = organizationName ?? organization
    if (
      typeof resolvedOrganizationName !== 'string'
      || typeof name !== 'string'
      || typeof email !== 'string'
      || typeof password !== 'string'
      || !resolvedOrganizationName.trim()
      || !name.trim()
      || !email.trim()
      || password.length < 8
    ) {
      return response.status(400).json({ message: 'Organization name, full name, email, and a password of at least 8 characters are required.' })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return response.status(400).json({ message: 'Provide a valid email address.' })
    }

    const result = await authService.registerUser({
      organizationName: resolvedOrganizationName,
      name,
      email,
      password,
    })
    return response.status(201).json(result)
  } catch (error) {
    next(error)
  }
}

module.exports = { changePassword, login, register }



