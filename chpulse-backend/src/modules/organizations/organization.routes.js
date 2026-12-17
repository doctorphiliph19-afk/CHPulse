const express = require('express')
const organizationController = require('./organization.controller')

const router = express.Router()

router.post('/register', organizationController.register)

module.exports = router
