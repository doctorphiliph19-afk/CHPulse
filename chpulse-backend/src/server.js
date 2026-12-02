require('dotenv').config()

const cors = require('cors')
const express = require('express')
const sequelize = require('./database')

const app = express()
const port = Number(process.env.PORT || 3000)

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  }),
)
app.use(express.json())

app.get('/api/health', async (_request, response) => {
  try {
    await sequelize.authenticate()
    response.json({ status: 'ok', database: 'connected' })
  } catch (error) {
    console.error('Health check could not connect to PostgreSQL:', error)
    response.status(503).json({ status: 'error', database: 'disconnected' })
  }
})

app.use((_request, response) => {
  response.status(404).json({ error: 'Not found' })
})

async function start() {
  try {
    await sequelize.authenticate()
    app.listen(port, () => {
      console.log(`CHPulse API listening on http://localhost:${port}`)
    })
  } catch (error) {
    console.error('Could not connect to PostgreSQL. API was not started:', error)
    process.exitCode = 1
  }
}

if (require.main === module) {
  start()
}

module.exports = { app, start }
