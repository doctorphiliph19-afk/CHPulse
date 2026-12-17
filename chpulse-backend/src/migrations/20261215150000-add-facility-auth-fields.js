'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_users_role" ADD VALUE IF NOT EXISTS 'facility_nurse';
    `)

    await queryInterface.addColumn('users', 'phone', {
      type: Sequelize.STRING(32),
      allowNull: true,
    })
    await queryInterface.addColumn('users', 'assigned_facility', {
      type: Sequelize.STRING(150),
      allowNull: true,
    })
    await queryInterface.addIndex('users', ['organization_id', 'phone'], {
      unique: true,
      name: 'users_organization_phone_unique',
      where: { phone: { [Sequelize.Op.ne]: null } },
    })
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('users', 'users_organization_phone_unique')
    await queryInterface.removeColumn('users', 'assigned_facility')
    await queryInterface.removeColumn('users', 'phone')
    await queryInterface.sequelize.query(`
      UPDATE "users" SET "role" = 'staff' WHERE "role" = 'facility_nurse';
      ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
      ALTER TYPE "enum_users_role" RENAME TO "enum_users_role_old";
      CREATE TYPE "enum_users_role" AS ENUM ('admin', 'staff', 'cha', 'chp');
      ALTER TABLE "users" ALTER COLUMN "role" TYPE "enum_users_role"
        USING "role"::text::"enum_users_role";
      ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'staff';
      DROP TYPE "enum_users_role_old";
    `)
  },
}
