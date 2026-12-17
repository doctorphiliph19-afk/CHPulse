'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('attendance', {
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
      chp_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      attendance_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      checked_in_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      checked_out_at: {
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

    await queryInterface.addIndex('attendance', ['chp_id', 'attendance_date'], {
      unique: true,
      name: 'attendance_chp_date_unique',
    })
    await queryInterface.addIndex('attendance', ['organization_id', 'attendance_date'], {
      name: 'attendance_organization_date',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('attendance')
  },
}
