'use strict'

const express = require('express')
const rateLimit = require('express-rate-limit')
const referralController = require('./referral.controller')
const { authenticateToken, allowRoles, recheckUser } = require('../../middleware')

const router = express.Router()
const referralReadRoles = ['cha', 'chp']
const facilityAccessRoles = ['facility_nurse']
const lookupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
})

router.use((_request, response, next) => {
  response.set('Cache-Control', 'no-store')
  next()
})
router.use(authenticateToken, recheckUser())
router.get('/', allowRoles(...referralReadRoles), referralController.list)
router.post('/', allowRoles('chp'), referralController.create)
router.patch('/:id', allowRoles('chp'), referralController.update)
router.delete('/:id', allowRoles('chp'), referralController.remove)
router.get('/code/:referralCode', lookupLimiter, allowRoles(...facilityAccessRoles), referralController.lookupByCode)
router.patch('/:id/complete', allowRoles(...facilityAccessRoles), referralController.complete)

module.exports = router
