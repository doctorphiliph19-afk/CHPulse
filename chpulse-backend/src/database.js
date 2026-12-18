const { Sequelize } = require('sequelize')

const databaseUrl = process.env.DATABASE_URL
const useSsl = process.env.PGSSLMODE === 'require'
  || process.env.PGSSLMODE === 'prefer'
  || process.env.NODE_ENV === 'production'

const options = {
  dialect: 'postgres',
  logging: false,
  ...(useSsl
    ? {
        dialectOptions: {
          ssl: {
            require: true,
            rejectUnauthorized: false,
          },
        },
      }
    : {}),
}

const sequelize = databaseUrl
  ? new Sequelize(databaseUrl, options)
  : new Sequelize(
    process.env.DB_NAME || 'chpulse',
    process.env.DB_USER || 'chpulse',
    process.env.DB_PASSWORD || 'chpulse_dev_password',
    {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      ...options,
    },
  )


module.exports = sequelize
