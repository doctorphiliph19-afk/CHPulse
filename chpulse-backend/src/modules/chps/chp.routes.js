const express = require('express')
const chpController = require('./chp.controller')
const { authenticateToken, allowRoles, recheckUser } = require('../../middleware')

const router = express.Router()
router.post(
  '/credentials',
  authenticateToken,
  recheckUser(),
  allowRoles('cha'),
  chpController.issueCredentials,
)
router.get(
  '/accounts',
  authenticateToken,
  recheckUser(),
  allowRoles('cha'),
  chpController.listAccounts,
)
router.patch(
  '/accounts/:id',
  authenticateToken,
  recheckUser(),
  allowRoles('cha'),
  chpController.updateAccount,
)

module.exports = router
