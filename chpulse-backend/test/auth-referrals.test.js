'use strict'

const { test } = require('node:test')
const assert = require('node:assert/strict')
const { Op } = require('sequelize')
const bcrypt = require('bcrypt')
const { User, Referral } = require('../src/models')
const authService = require('../src/modules/auth/auth.service')
const { issueUserCredentials } = require('../src/modules/chps/chp.service')
const referralController = require('../src/modules/referrals/referral.controller')

function activeUser(overrides = {}) {
  return {
    id: 5,
    organizationId: 8,
    name: 'Test User',
    email: 'test@example.org',
    staffNumber: null,
    role: 'chp',
    status: 'active',
    identityVerified: true,
    mustChangePassword: false,
    assignedFacility: null,
    passwordHash: 'stored-hash',
    ...overrides,
  }
}

function stubAuthentication(t, findUsers) {
  const previous = {
    userScope: User.scope,
    compare: bcrypt.compare,
    jwtSecret: process.env.JWT_SECRET,
  }
  process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-characters'
  User.scope = () => ({ findAll: findUsers })
  bcrypt.compare = async () => true
  t.after(() => {
    User.scope = previous.userScope
    bcrypt.compare = previous.compare
    if (previous.jwtSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previous.jwtSecret
  })
}

test('sign-in accepts normalized phone numbers and returns server-assigned facility role', async (t) => {
  const nurse = activeUser({ role: 'facility_nurse', assignedFacility: 'County Hospital' })
  stubAuthentication(t, async ({ where, include }) => {
    assert.equal(include[0].where.status, 'active')
    assert.ok(where[Op.or].some((match) => match.phone === '+254712345678'))
    return [nurse]
  })

  const result = await authService.authenticate({
    identifier: '0712 345 678',
    password: 'temporary-password',
  })

  assert.equal(result.user.role, 'facility_nurse')
  assert.equal(result.user.assignedFacility, 'County Hospital')
  assert.ok(result.token)
})

test('sign-in accepts CHP staff numbers and rejects ambiguous identifiers', async (t) => {
  const chp = activeUser({ staffNumber: 'CHP-0492' })
  let matches = [chp]
  stubAuthentication(t, async ({ where }) => {
    assert.ok(where[Op.or].some((match) => match.staffNumber === 'CHP-0492'))
    return matches
  })

  assert.equal((await authService.authenticate({
    identifier: 'CHP-0492',
    password: 'temporary-password',
  })).user.staffNumber, 'CHP-0492')

  matches = [chp, activeUser({ id: 6, email: 'CHP-0492' })]
  assert.equal(await authService.authenticate({
    identifier: 'CHP-0492',
    password: 'temporary-password',
  }), null)
})

test('facility nurse credential issuance normalizes phone and binds assigned facility', async (t) => {
  const previous = {
    findOne: User.findOne,
    create: User.create,
    hash: bcrypt.hash,
  }
  User.findOne = async () => null
  bcrypt.hash = async () => 'hashed-temporary-password'
  User.create = async (values) => ({ id: 11, ...values })
  t.after(() => {
    User.findOne = previous.findOne
    User.create = previous.create
    bcrypt.hash = previous.hash
  })

  const result = await issueUserCredentials({
    organizationId: 8,
    name: 'Facility Nurse',
    email: 'nurse@example.org',
    phone: '0712 345 678',
    role: 'facility_nurse',
    assignedFacility: 'County Hospital',
  })

  assert.equal(result.user.phone, '+254712345678')
  assert.equal(result.user.role, 'facility_nurse')
  assert.equal(result.user.assignedFacility, 'County Hospital')
  assert.ok(result.temporaryPassword)
})

test('facility nurse code lookup is scoped to the assigned facility', async (t) => {
  const previousFind = Referral.findOne
  let query
  Referral.findOne = async (options) => {
    query = options.where
    return null
  }
  t.after(() => { Referral.findOne = previousFind })

  const response = {
    status() { return this },
    json() { return this },
  }
  await referralController.lookupByCode({
    user: { organizationId: 8, role: 'facility_nurse', assignedFacility: 'County Hospital' },
    params: { referralCode: 'ref-0123456789abcdef' },
  }, response, (error) => { throw error })

  assert.equal(query.organizationId, 8)
  assert.equal(query.targetFacility, 'County Hospital')
  assert.equal(query.referralCode, 'REF-0123456789ABCDEF')
})
