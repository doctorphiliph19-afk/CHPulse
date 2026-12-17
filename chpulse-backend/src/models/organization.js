const { DataTypes } = require('sequelize')
const sequelize = require('../database')

const Organization = sequelize.define(
  'Organization',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    status: {
      type: DataTypes.ENUM('active', 'suspended', 'pending'),
      allowNull: false,
      defaultValue: 'pending',
    },
    country: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: 'Kenya',
    },
    timezone: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: 'Africa/Nairobi',
    },
  },
  {
    tableName: 'organizations',
    timestamps: true,
    underscored: true,
  },
)

module.exports = Organization
