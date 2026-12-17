const express = require('express')
const rateLimit = require('express-rate-limit')
const authController = require('./auth.controller')
const { authenticateToken, recheckUser } = require('../../middleware')

const router = express.Router()
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Try again later.' },
})

const passwordChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many password-change attempts. Try again later.' },
})
router.post('/login', loginLimiter, authController.login)
router.post('/register', authController.register)
router.post('/password-change', passwordChangeLimiter, authenticateToken, recheckUser({ allowPasswordChange: true }), authController.changePassword)

module.exports = router

