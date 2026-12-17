'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_referrals_status" ADD VALUE IF NOT EXISTS 'Draft';
      ALTER TYPE "enum_referrals_status" ADD VALUE IF NOT EXISTS 'Submitted';
      ALTER TYPE "enum_referrals_status" ADD VALUE IF NOT EXISTS 'Received';
      ALTER TYPE "enum_referrals_status" ADD VALUE IF NOT EXISTS 'Under Treatment';
      ALTER TYPE "enum_referrals_status" ADD VALUE IF NOT EXISTS 'Referred Back to Community';
    `)
  },

  async down() {},
}
