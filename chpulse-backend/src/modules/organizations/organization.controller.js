const organizationService = require('./organization.service')

const register = async (request, response, next) => {
  try {
    const body = request.body || {}
    const organizationName = body.organizationName ?? body.organization
    const adminName = body.adminName ?? body.name
    const adminEmail = body.adminEmail ?? body.email

    if (
      typeof organizationName !== 'string'
      || typeof adminName !== 'string'
      || typeof adminEmail !== 'string'
      || typeof body.password !== 'string'
      || !organizationName.trim()
      || !adminName.trim()
      || !adminEmail.trim()
      || !body.password
    ) {
      return response.status(400).json({
        message: 'Organization name, administrator name, email, and password are required',
      })
    }

    if (body.password.length < 8) {
      return response.status(400).json({
        message: 'Password must contain at least 8 characters',
      })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
      return response.status(400).json({
        message: 'Please provide a valid email address',
      })
    }

    const result = await organizationService.registerOrganization({
      organizationName: organizationName.trim(),
      country: body.country?.trim() || 'Kenya',
      adminName: adminName.trim(),
      adminEmail: adminEmail.trim(),
      password: body.password,
    })

    return response.status(201).json({
      message: 'Organization registered successfully',
      organization: {
        id: result.organization.id,
        name: result.organization.name,
        slug: result.organization.slug,
        country: result.organization.country,
        status: result.organization.status,
      },
      admin: {
        id: result.admin.id,
        name: result.admin.name,
        email: result.admin.email,
        role: result.admin.role,
        status: result.admin.status,
      },
    })
  } catch (error) {
    next(error)
  }
}

module.exports = {
  register,
}
