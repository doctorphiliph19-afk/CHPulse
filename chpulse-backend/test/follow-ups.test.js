'use strict'

const { test } = require('node:test')
const assert = require('node:assert/strict')
const { FollowUp } = require('../src/models')
const {
  getFollowUpStatus,
  getDaysOverdue,
  isDateOnly,
  listFollowUps,
  validateFollowUp,
} = require('../src/modules/follow-ups/follow-up.service')

test('follow-up status becomes overdue only after the local due date passes', () => {
  const now = new Date('2026-12-15T21:30:00.000Z')

  assert.equal(getFollowUpStatus({ dueDate: '2026-12-15' }, 'Africa/Nairobi', now), 'Overdue')
  assert.equal(getFollowUpStatus({ dueDate: '2026-12-16' }, 'Africa/Nairobi', now), 'Due Today')
  assert.equal(getFollowUpStatus({ dueDate: '2026-12-17' }, 'Africa/Nairobi', now), 'Scheduled')
  assert.equal(getFollowUpStatus({ dueDate: '2026-12-15', completedAt: now }, 'Africa/Nairobi', now), 'Completed')
  assert.equal(getDaysOverdue({ dueDate: '2026-12-14' }, 'Africa/Nairobi', now), 2)
})

test('follow-up creation requires valid dates and identifies invalid calendar days', () => {
  assert.equal(isDateOnly('2026-02-28'), true)
  assert.equal(isDateOnly('2026-02-30'), false)

  const { errors } = validateFollowUp({
    patientName: 'Client',
    service: 'ANC',
    dueDate: '2026-02-30',
  })

  assert.ok(errors.some((error) => error.includes('due date')))
})

test('follow-up validation accepts ANC and EPI program categories', () => {
  const base = { patientName: 'Client', service: 'Routine visit', dueDate: '2026-12-20' }
  assert.deepEqual(validateFollowUp({ ...base, category: 'ANC' }).errors, [])
  assert.deepEqual(validateFollowUp({ ...base, category: 'EPI' }).errors, [])
  assert.ok(validateFollowUp({ ...base, category: 'INVALID' }).errors.length > 0)
})

test('CHP follow-up lists are restricted to their organization and own assignments', async (t) => {
  const previousFindAll = FollowUp.findAll
  let query
  FollowUp.findAll = async (options) => {
    query = options
    return []
  }
  t.after(() => { FollowUp.findAll = previousFindAll })

  await listFollowUps({ organizationId: 8, userId: 5, role: 'chp' })

  assert.deepEqual(query.where, { organizationId: 8, assignedChpId: 5 })
})
