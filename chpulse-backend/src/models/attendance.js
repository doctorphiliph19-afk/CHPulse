'use strict'

const { DataTypes } = require('sequelize')
const sequelize = require('../database')

const Attendance = sequelize.define(
  'Attendance',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    organizationId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'organizations',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    chpId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    attendanceDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    checkedInAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    checkedOutAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'attendance',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['chp_id', 'attendance_date'],
        name: 'attendance_chp_date_unique',
      },
      { fields: ['organization_id', 'attendance_date'] },
    ],
  },
)

module.exports = Attendance
