require('dotenv').config()

const bcrypt = require('bcrypt')
const sequelize = require('../src/database')
const { Organization, User } = require('../src/models')

const DEMO_PASSWORD = 'DemoPass123!'

async function upsertUser(organizationId, data) {
  const [user] = await User.findOrCreate({
    where: { organizationId, email: data.email },
    defaults: data,
  })

  Object.assign(user, data)
  await user.save()
  return user
}

async function main() {
  await sequelize.authenticate()

  const [organization] = await Organization.findOrCreate({
    where: { slug: 'demo-community' },
    defaults: {
      name: 'Demo Community Health Organization',
      slug: 'demo-community',
      country: 'Kenya',
      timezone: 'Africa/Nairobi',
      status: 'active',
    },
  })
  organization.status = 'active'
  await organization.save()

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12)
  const common = {
    organizationId: organization.id,
    passwordHash,
    mustChangePassword: false,
    temporaryCredentialExpiresAt: null,
  }

  await upsertUser(organization.id, {
    ...common,
    name: 'Demo CHA Administrator',
    email: 'cha@demo.community',
    role: 'cha',
    status: 'active',
    identityVerified: true,
  })

  await upsertUser(organization.id, {
    ...common,
    name: 'Demo CHP Staff',
    email: 'chp@demo.community',
    role: 'chp',
    status: 'active',
    identityVerified: true,
    staffNumber: 'DEMO-CHP-001',
  })

  await upsertUser(organization.id, {
    ...common,
    name: 'Demo Facility Nurse',
    email: 'nurse@demo.community',
    role: 'facility_nurse',
    status: 'active',
    identityVerified: true,
    assignedFacility: 'Demo Community Health Facility',
  })

  await upsertUser(organization.id, {
    ...common,
    name: 'Demo Pending Registration',
    email: 'pending@demo.community',
    role: 'pending',
    status: 'pending',
    identityVerified: false,
  })

  console.log('CHPulse demo created.')
  console.log(`Organization: ${organization.name} (${organization.slug})`)
  console.log(`Password for demo accounts: ${DEMO_PASSWORD}`)
  console.log('Accounts:')
  console.log('  CHA: cha@demo.community')
  console.log('  CHP: chp@demo.community')
  console.log('  Facility Nurse: nurse@demo.community')
  console.log('  Pending: pending@demo.community')
}

main()
  .catch((error) => {
    console.error('Demo creation failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await sequelize.close()
  })
