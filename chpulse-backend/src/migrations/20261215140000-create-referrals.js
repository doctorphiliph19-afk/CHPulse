'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('referrals', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      organization_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'organizations', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      creator_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      referral_code: {
        type: Sequelize.STRING(24),
        allowNull: false,
      },
      idempotency_key: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      patient_name: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      patient_age: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      patient_gender: {
        type: Sequelize.ENUM('Female', 'Male'),
        allowNull: false,
      },
      patient_phone: {
        type: Sequelize.STRING(32),
        allowNull: true,
      },
      household_id: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      target_facility: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      category: {
        type: Sequelize.ENUM('ANC', 'NUTRITION', 'URGENT', 'GENERAL'),
        allowNull: false,
      },
      urgency: {
        type: Sequelize.ENUM('Routine', 'Medium', 'High'),
        allowNull: false,
        defaultValue: 'Routine',
      },
      status: {
        type: Sequelize.ENUM('Pending', 'In Progress', 'Completed', 'Overdue'),
        allowNull: false,
        defaultValue: 'Pending',
      },
      clinical_details: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      facility_feedback: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    })

    await queryInterface.addIndex('referrals', ['organization_id', 'created_at'], {
      name: 'referrals_organization_created_at',
    })
    await queryInterface.addIndex('referrals', ['organization_id', 'referral_code'], {
      unique: true,
      name: 'referrals_organization_code_unique',
    })
    await queryInterface.addIndex('referrals', ['organization_id', 'idempotency_key'], {
      unique: true,
      name: 'referrals_organization_idempotency_unique',
      where: { idempotency_key: { [Sequelize.Op.ne]: null } },
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('referrals')
    await queryInterface.sequelize.query(`
      DROP TYPE IF EXISTS "enum_referrals_patient_gender";
      DROP TYPE IF EXISTS "enum_referrals_category";
      DROP TYPE IF EXISTS "enum_referrals_urgency";
      DROP TYPE IF EXISTS "enum_referrals_status";
    `)
  },
}
