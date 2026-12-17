require('dotenv').config()

const sequelize = require('./src/database')

const checkDatabase = async () => {
  try {
    await sequelize.authenticate()
    console.log('PostgreSQL connected successfully')

    const tables = await sequelize.getQueryInterface().showAllTables()

    console.log('Database tables:')
    console.table(tables)
  } catch (error) {
    console.error('Database check failed:', error.message)
  } finally {
    await sequelize.close()
  }
}

checkDatabase()
