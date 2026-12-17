const { DataTypes, Op } = require('sequelize')
const sequelize = require('../database')

const User = sequelize.define(
  'User',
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
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        isEmail: true,
      },
    },
    phone: {
      type: DataTypes.STRING(32),
      allowNull: true,
    },
    assignedFacility: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    staffNumber: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    identityVerified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    mustChangePassword: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    temporaryCredentialExpiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    role: {
      type: DataTypes.ENUM('pending', 'cha', 'chp', 'facility_nurse'),
      allowNull: false,
      defaultValue: 'pending',
    },
    status: {
      type: DataTypes.ENUM('active', 'suspended', 'pending'),
      allowNull: false,
      defaultValue: 'pending',
    },
  },
  {
    tableName: 'users',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['organization_id', 'email'],
      },
      {
        unique: true,
        fields: ['organization_id', 'staff_number'],
        name: 'users_organization_staff_number_unique',
        where: { staff_number: { [Op.ne]: null } },
      },
      {
        unique: true,
        fields: ['organization_id', 'phone'],
        name: 'users_organization_phone_unique',
        where: { phone: { [Op.ne]: null } },
      },
      {
        fields: ['email'],
        name: 'users_email_login_lookup',
      },
      {
        fields: ['phone'],
        name: 'users_phone_login_lookup',
        where: { phone: { [Op.ne]: null } },
      },
      {
        fields: ['staff_number'],
        name: 'users_staff_number_login_lookup',
        where: { staff_number: { [Op.ne]: null } },
      },
    ],
    defaultScope: {
      attributes: {
        exclude: ['passwordHash'],
      },
    },
    scopes: {
      withPassword: {
        attributes: {
          include: ['passwordHash'],
        },
      },
    },
  },
)

module.exports = User

