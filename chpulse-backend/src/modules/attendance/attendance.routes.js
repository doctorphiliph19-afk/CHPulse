'use strict'

const express = require('express')
const attendanceController = require('./attendance.controller')
const { authenticateToken, allowRoles, recheckUser } = require('../../middleware')

const router = express.Router()
const attendanceRoles = ['cha', 'chp']

router.use((_request, response, next) => {
  response.set('Cache-Control', 'no-store')
  next()
})
router.use(authenticateToken, recheckUser())
router.get('/', allowRoles(...attendanceRoles), attendanceController.list)
router.post('/check-in', allowRoles('chp'), attendanceController.checkIn)
router.post('/check-out', allowRoles('chp'), attendanceController.checkOut)

module.exports = router
