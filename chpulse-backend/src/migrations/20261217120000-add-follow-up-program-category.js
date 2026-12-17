'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('follow_ups', 'category', {
      type: Sequelize.ENUM('ANC', 'EPI', 'OTHER'),
      allowNull: false,
      defaultValue: 'OTHER',
    })
    await queryInterface.sequelize.query(`
      UPDATE "follow_ups"
      SET "category" = 'ANC'
      WHERE "category" = 'OTHER' AND LOWER(COALESCE("service", '')) LIKE '%anc%';

      UPDATE "follow_ups"
      SET "category" = 'EPI'
      WHERE "category" = 'OTHER'
        AND (
          LOWER(COALESCE("service", '')) LIKE '%epi%'
          OR LOWER(COALESCE("service", '')) LIKE '%immun%'
          OR LOWER(COALESCE("service", '')) LIKE '%vaccin%'
        );
    `)
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('follow_ups', 'category')
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_follow_ups_category";')
  },
}
