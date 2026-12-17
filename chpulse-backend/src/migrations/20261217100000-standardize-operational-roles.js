'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`ALTER TYPE "enum_users_role" ADD VALUE IF NOT EXISTS 'pending';`)
    await queryInterface.sequelize.query(`
      ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
      UPDATE "users" SET "role" = 'cha' WHERE "role" = 'admin';
      UPDATE "users" SET "role" = 'chp' WHERE "role" = 'staff';
      ALTER TABLE "users" ALTER COLUMN "role" TYPE text;
      ALTER TYPE "enum_users_role" RENAME TO "enum_users_role_legacy";
      CREATE TYPE "enum_users_role" AS ENUM ('pending', 'cha', 'chp', 'facility_nurse');
      ALTER TABLE "users" ALTER COLUMN "role" TYPE "enum_users_role"
        USING "role"::"enum_users_role";
      ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'pending';
      DROP TYPE "enum_users_role_legacy";
    `)
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
      ALTER TABLE "users" ALTER COLUMN "role" TYPE text;
      ALTER TYPE "enum_users_role" RENAME TO "enum_users_role_new";
      CREATE TYPE "enum_users_role" AS ENUM ('admin', 'staff', 'cha', 'chp', 'facility_nurse');
      UPDATE "users" SET "role" = 'cha' WHERE "role" = 'cha';
      ALTER TABLE "users" ALTER COLUMN "role" TYPE "enum_users_role"
        USING CASE
          WHEN "role" = 'pending' THEN 'staff'
          WHEN "role" = 'cha' THEN 'cha'
          WHEN "role" = 'chp' THEN 'chp'
          ELSE 'facility_nurse'
        END::"enum_users_role";
      ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'staff';
      DROP TYPE "enum_users_role_new";
    `)
  },
}
