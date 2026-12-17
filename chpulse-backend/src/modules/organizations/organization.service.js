const bcrypt = require('bcrypt')
const { sequelize, Organization, User } = require('../../models')

const registerOrganization = async ({
  organizationName,
  country,
  adminName,
  adminEmail,
  password,
}) => {
  const transaction = await sequelize.transaction()

  try {
    const organizations = await Organization.findAll({ transaction })
    const normalizedName = organizationName.trim().toLowerCase()
    let organization = organizations.find((item) => item.name.trim().toLowerCase() === normalizedName)

    if (!organization) {
      const base = organizationName.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'organization'
      let slug = base
      let suffix = 2
      while (await Organization.findOne({ where: { slug }, transaction })) {
        slug = `${base}-${suffix}`
        suffix += 1
      }
      organization = await Organization.create({
        name: organizationName,
        slug,
        country,
        status: 'active',
      }, { transaction })
    }

    const normalizedEmail = adminEmail.toLowerCase()
    const existingUser = await User.findOne({
      where: { organizationId: organization.id, email: normalizedEmail },
      transaction,
    })
    if (existingUser) {
      const error = new Error('An account with this email already exists in this organization.')
      error.status = 409
      throw error
    }

    const userCount = await User.count({ where: { organizationId: organization.id }, transaction })
    const passwordHash = await bcrypt.hash(password, 12)
    const admin = await User.create(
      {
        organizationId: organization.id,
        name: adminName,
        email: normalizedEmail,
        passwordHash,
        role: userCount === 0 ? 'cha' : 'pending',
        status: userCount === 0 ? 'active' : 'pending',
        identityVerified: userCount === 0,
      },
      { transaction },
    )

    await transaction.commit()

    return {
      organization,
      admin,
    }
  } catch (error) {
    await transaction.rollback()
    throw error
  }
}

module.exports = {
  registerOrganization,
}
