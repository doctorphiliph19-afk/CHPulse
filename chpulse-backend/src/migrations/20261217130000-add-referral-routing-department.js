'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('referrals', 'routed_department', {
      type: Sequelize.STRING(100),
      allowNull: true,
    })

    await queryInterface.sequelize.query(`
      UPDATE "referrals"
      SET "routed_department" = CASE "category"
        WHEN 'ANC' THEN 'ANC'
        WHEN 'NUTRITION' THEN 'Nutrition'
        WHEN 'URGENT' THEN 'Emergency / Triage'
        ELSE 'General Outpatient'
      END
      WHERE "routed_department" IS NULL;
    `)

    await queryInterface.changeColumn('referrals', 'routed_department', {
      type: Sequelize.STRING(100),
      allowNull: false,
    })
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('referrals', 'routed_department')
  },
}
