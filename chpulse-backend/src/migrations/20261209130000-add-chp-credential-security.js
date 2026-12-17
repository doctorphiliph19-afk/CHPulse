'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_users_role" ADD VALUE IF NOT EXISTS 'cha';
      ALTER TYPE "enum_users_role" ADD VALUE IF NOT EXISTS 'chp';
    `)

    await queryInterface.addColumn('users', 'identity_verified', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    })
    await queryInterface.addColumn('users', 'must_change_password', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    })
    await queryInterface.addColumn('users', 'temporary_credential_expires_at', {
      type: Sequelize.DATE,
      allowNull: true,
    })
    await queryInterface.addColumn('users', 'staff_number', {
      type: Sequelize.STRING(64),
      allowNull: true,
    })

    await queryInterface.addIndex('users', ['organization_id', 'staff_number'], {
      unique: true,
      name: 'users_organization_staff_number_unique',
      where: { staff_number: { [Sequelize.Op.ne]: null } },
    })
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('users', 'users_organization_staff_number_unique')
    await queryInterface.removeColumn('users', 'staff_number')
    await queryInterface.removeColumn('users', 'temporary_credential_expires_at')
    await queryInterface.removeColumn('users', 'must_change_password')
    await queryInterface.removeColumn('users', 'identity_verified')

    await queryInterface.sequelize.query(`
      UPDATE "users" SET "role" = 'staff' WHERE "role" IN ('cha', 'chp');
      ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
      ALTER TYPE "enum_users_role" RENAME TO "enum_users_role_old";
      CREATE TYPE "enum_users_role" AS ENUM ('admin', 'staff');
      ALTER TABLE "users" ALTER COLUMN "role" TYPE "enum_users_role"
        USING "role"::text::"enum_users_role";
      ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'staff';
      DROP TYPE "enum_users_role_old";
    `)
  },
}

