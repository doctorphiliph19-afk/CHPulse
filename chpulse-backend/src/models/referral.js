'use strict'

const { DataTypes, Op } = require('sequelize')
const sequelize = require('../database')

const Referral = sequelize.define(
  'Referral',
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
    referralCode: {
      type: DataTypes.STRING(24),
      allowNull: false,
    },
    idempotencyKey: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    patientName: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    patientAge: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    patientGender: {
      type: DataTypes.ENUM('Female', 'Male'),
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
    targetFacility: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    routedDepartment: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    category: {
      type: DataTypes.ENUM('ANC', 'NUTRITION', 'URGENT', 'GENERAL'),
      allowNull: false,
    },
    urgency: {
      type: DataTypes.ENUM('Routine', 'Medium', 'High'),
      allowNull: false,
      defaultValue: 'Routine',
    },
    status: {
      type: DataTypes.ENUM('Draft', 'Submitted', 'Pending', 'Received', 'Under Treatment', 'Referred Back to Community', 'In Progress', 'Completed', 'Overdue'),
      allowNull: false,
      defaultValue: 'Draft',
    },
    clinicalDetails: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
    facilityFeedback: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
  },
  {
    tableName: 'referrals',
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ['organization_id', 'created_at'] },
      {
        unique: true,
        fields: ['organization_id', 'idempotency_key'],
        name: 'referrals_organization_idempotency_unique',
        where: { idempotency_key: { [Op.ne]: null } },
      },
      {
        unique: true,
        fields: ['organization_id', 'referral_code'],
        name: 'referrals_organization_code_unique',
      },
    ],
  },
)

module.exports = Referral
