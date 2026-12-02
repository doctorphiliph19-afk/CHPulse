const { Sequelize } = require('sequelize')

const sequelize = new Sequelize(
  process.env.DB_NAME || 'chpulse',
  process.env.DB_USER || 'chpulse',
  process.env.DB_PASSWORD || 'chpulse_dev_password',
  {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    dialect: 'postgres',
    logging: false,
  },
)

module.exports = sequelize
