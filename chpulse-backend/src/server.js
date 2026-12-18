require('dotenv').config()

const cors = require('cors')
const express = require('express')
const fs = require('fs')
const path = require('path')
const sequelize = require('./database')
const organizationRoutes = require('./modules/organizations/organization.routes')
const authRoutes = require('./modules/auth/auth.routes')
const chpRoutes = require('./modules/chps/chp.routes')
const referralRoutes = require('./modules/referrals/referral.routes')
const followUpRoutes = require('./modules/follow-ups/follow-up.routes')
const attendanceRoutes = require('./modules/attendance/attendance.routes')

const app = express()
const port = Number(process.env.PORT || 3000)

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  }),
)
app.use(express.json({ limit: '32kb' }))

app.get('/', (_request, response) => {
  response.json({
    name: 'CHPulse API',
    status: 'running',
    health: '/api/health',
  })
})

app.get('/favicon.ico', (_request, response) => {
  response.status(204).end()
})

app.use('/api/organizations', organizationRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/chps', chpRoutes)
app.use('/api/referrals', referralRoutes)
app.use('/api/follow-ups', followUpRoutes)
app.use('/api/attendance', attendanceRoutes)

app.get('/api/health', async (_request, response) => {
  try {
    await sequelize.authenticate()
    response.json({ status: 'ok', database: 'connected' })
  } catch (error) {
    console.error('Health check could not connect to PostgreSQL:', error.message)
    response.status(503).json({ status: 'error', database: 'disconnected' })
  }
})

const frontendDist = path.resolve(__dirname, '../../chpulse-frontend/dist')
const frontendIndex = path.join(frontendDist, 'index.html')

if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist))
  app.use((request, response, next) => {
    if (
      request.method === 'GET'
      && !request.path.startsWith('/api/')
      && request.accepts('html')
    ) {
      response.sendFile(frontendIndex)
      return
    }
    next()
  })
}

app.use((_request, response) => {
  response.status(404).json({ error: 'Not found' })
})

app.use((error, _request, response, _next) => {
  if (Number.isInteger(error.status) && error.status >= 400 && error.status < 500) {
    console.warn(`Request error ${error.status}: ${error.message}`)
  } else {
    console.error('Unhandled request error:', error)
  }
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600
    ? error.status
    : 500
  response.status(status).json({
    message: status === 500 ? 'An unexpected error occurred.' : error.message,
  })
})

async function start() {
  try {
    await sequelize.authenticate()
    app.listen(port, () => {
      console.log(`CHPulse API listening on http://localhost:${port}`)
    })
  } catch (error) {
    console.error('Could not connect to PostgreSQL. API was not started.')
    console.error('Error name:', error.name)
    console.error('Error message:', error.message)
    console.error('Error code:', error.original?.code || error.parent?.code || 'N/A')
    console.error('Database detail:', error.original?.detail || error.parent?.detail || 'N/A')

    process.exitCode = 1
  }
}

if (require.main === module) {
  start()
}

module.exports = { app, start }
