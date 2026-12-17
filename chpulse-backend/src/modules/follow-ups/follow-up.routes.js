'use strict'

const express = require('express')
const followUpController = require('./follow-up.controller')
const { authenticateToken, allowRoles, recheckUser } = require('../../middleware')

const router = express.Router()
const trackingRoles = ['cha', 'chp']

router.use((_request, response, next) => {
  response.set('Cache-Control', 'no-store')
  next()
})
router.use(authenticateToken, recheckUser())
router.get('/', allowRoles(...trackingRoles), followUpController.list)
router.post('/', allowRoles('chp'), followUpController.create)
router.patch('/:id/complete', allowRoles(...trackingRoles), followUpController.complete)

module.exports = router
