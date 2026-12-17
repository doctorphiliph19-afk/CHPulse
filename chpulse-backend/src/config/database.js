
require('dotenv').config()

const common = {
  username: process.env.DB_USER || 'chpulse',
  password: process.env.DB_PASSWORD || 'chpulse_dev_password',
  database: process.env.DB_NAME || 'chpulse',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  dialect: 'postgres',
  logging: false,
}

module.exports = {
  development: common,

  test: {
    ...common,
    database: process.env.TEST_DB_NAME || 'chpulse_test',
  },

  production: {
    use_env_variable: 'DATABASE_URL',
    dialect: 'postgres',
    logging: false,
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
    },
  },
}
