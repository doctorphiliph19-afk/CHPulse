require('dotenv').config()

const { Op } = require('sequelize')
const sequelize = require('../src/database')
const { Organization, User } = require('../src/models')

const DEMO_ORGANIZATION_SLUG = 'demo-community'
const DEMO_EMAILS = [
  'cha@demo.community',
  'chp@demo.community',
  'nurse@demo.community',
  'pending@demo.community',
]

async function main() {
  await sequelize.authenticate()

  const organization = await Organization.findOne({
    where: {
      slug: DEMO_ORGANIZATION_SLUG,
      name: 'Demo Community Health Organization',
    },
  })

  if (!organization) {
    console.log('Demo organization was not found.')
    return
  }

  const nonDemoUsers = await User.count({
    where: {
      organizationId: organization.id,
      email: { [Op.notIn]: DEMO_EMAILS },
    },
  })

  if (nonDemoUsers > 0) {
    await User.destroy({
      where: { organizationId: organization.id, email: { [Op.in]: DEMO_EMAILS } },
    })
    console.log('Removed demo accounts; retained the demo organization because it contains other users.')
    return
  }

  for (const table of ['referrals', 'follow_ups', 'attendance']) {
    await sequelize.query(
      `DELETE FROM "${table}" WHERE "organization_id" = :organizationId`,
      { replacements: { organizationId: organization.id } },
    )
  }

  await User.destroy({
    where: { organizationId: organization.id, email: { [Op.in]: DEMO_EMAILS } },
  })
  await organization.destroy()
  console.log('Removed the demo organization and demo accounts.')
}

main()
  .catch((error) => {
    console.error('Demo removal failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await sequelize.close()
  })
