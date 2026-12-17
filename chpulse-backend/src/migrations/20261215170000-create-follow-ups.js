'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('follow_ups', {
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
      assigned_chp_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      completed_by_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      patient_name: {
        type: Sequelize.STRING(150),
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
      service: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      due_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      last_visit_date: {
        type: Sequelize.DATEONLY,
        allowNull: true,
      },
      priority: {
        type: Sequelize.ENUM('Low', 'Medium', 'High', 'Urgent'),
        allowNull: false,
        defaultValue: 'Medium',
      },
      completed_at: {
        type: Sequelize.DATE,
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

    await queryInterface.addIndex('follow_ups', ['organization_id', 'due_date'], {
      name: 'follow_ups_organization_due_date',
    })
    await queryInterface.addIndex('follow_ups', ['assigned_chp_id', 'due_date'], {
      name: 'follow_ups_assigned_chp_due_date',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('follow_ups')
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_follow_ups_priority";')
  },
}
