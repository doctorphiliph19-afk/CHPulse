'use strict'

const { DataTypes } = require('sequelize')
const sequelize = require('../database')

const FollowUp = sequelize.define(
  'FollowUp',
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
    creatorId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    assignedChpId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    completedById: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    patientName: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    patientPhone: {
      type: DataTypes.STRING(32),
      allowNull: true,
    },
    householdId: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    service: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    category: {
      type: DataTypes.ENUM('ANC', 'EPI', 'OTHER'),
      allowNull: false,
      defaultValue: 'OTHER',
    },
    dueDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    lastVisitDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    priority: {
      type: DataTypes.ENUM('Low', 'Medium', 'High', 'Urgent'),
      allowNull: false,
      defaultValue: 'Medium',
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'follow_ups',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['organization_id', 'due_date'] },
      { fields: ['assigned_chp_id', 'due_date'] },
    ],
  },
)

module.exports = FollowUp
