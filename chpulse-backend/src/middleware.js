const { Organization, User } = require('./models')
const jwt = require('jsonwebtoken')

function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    return null
  }
  return secret
}

function authenticateToken(request, response, next) {
  const token = request.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
  const secret = getJwtSecret()

  if (!secret) {
    return response.status(503).json({ message: 'Authentication is not configured.' })
  }
  if (!token) {
    return response.status(401).json({ message: 'Authentication required.' })
  }

  try {
    request.user = jwt.verify(token, secret)
    next()
  } catch (_error) {
    return response.status(401).json({ message: 'Invalid or expired token.' })
  }
}

function recheckUser({ allowPasswordChange = false } = {}) {
  return async (request, response, next) => {
    try {
      const user = await User.findByPk(request.user.sub)
      const organization = user && await Organization.findByPk(user.organizationId)
      if (!user || user.status !== 'active' || organization?.status !== 'active' || user.role === 'pending' || (['chp', 'facility_nurse'].includes(user.role) && !user.identityVerified) || (user.role === 'facility_nurse' && !user.assignedFacility)) {
        return response.status(401).json({ message: 'This account is unavailable.' })
      }

      if (request.user.mustChangePassword === true && !user.mustChangePassword) {
        return response.status(401).json({ message: 'Your password changed. Sign in again to continue.' })
      }

      const temporaryCredentialExpired = user.mustChangePassword && (!user.temporaryCredentialExpiresAt || user.temporaryCredentialExpiresAt <= new Date())
      if (temporaryCredentialExpired) {
        return response.status(401).json({ message: 'Temporary credential expired. Contact an administrator for a new one.' })
      }
      if (user.mustChangePassword && !allowPasswordChange) {
        return response.status(403).json({
          message: 'Change your temporary password before continuing.',
          code: 'PASSWORD_CHANGE_REQUIRED',
        })
      }

      request.user = user
      next()
    } catch (error) {
      next(error)
    }
  }
}

function allowRoles(...roles) {
  return (request, response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      return response.status(403).json({ message: 'You do not have permission to perform this action.' })
    }
    next()
  }
}

module.exports = { authenticateToken, allowRoles, recheckUser }




