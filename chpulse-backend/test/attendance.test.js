'use strict'

const { test } = require('node:test')
const assert = require('node:assert/strict')
const { Attendance, Organization } = require('../src/models')
const {
  DAILY_HOURS_TARGET,
  listAttendance,
  serializeAttendance,
} = require('../src/modules/attendance/attendance.service')

test('attendance serializer marks a completed six-hour shift as meeting its target', () => {
  const record = {
    get: () => ({
      id: 12,
      attendanceDate: '2026-12-15',
      checkedInAt: '2026-12-15T06:00:00.000Z',
      checkedOutAt: '2026-12-15T12:00:00.000Z',
      chp: { id: 5, name: 'Test CHP', staffNumber: 'CHP-001' },
    }),
  }

  const result = serializeAttendance(record, new Date('2026-12-15T12:00:00.000Z'))

  assert.equal(DAILY_HOURS_TARGET, 6)
  assert.equal(result.durationMinutes, 360)
  assert.equal(result.targetMet, true)
  assert.equal(result.status, 'Complete')
})

test('attendance serializer flags a completed shift below six hours', () => {
  const record = {
    get: () => ({
      id: 13,
      attendanceDate: '2026-12-15',
      checkedInAt: '2026-12-15T06:00:00.000Z',
      checkedOutAt: '2026-12-15T11:59:00.000Z',
      chp: null,
    }),
  }

  const result = serializeAttendance(record, new Date('2026-12-15T11:59:00.000Z'))

  assert.equal(result.durationMinutes, 359)
  assert.equal(result.targetMet, false)
  assert.equal(result.status, 'Under target')
})

test('CHP attendance queries are limited to the caller within the organization', async (t) => {
  const previous = {
    organizationFindByPk: Organization.findByPk,
    attendanceFindAll: Attendance.findAll,
  }
  let query
  Organization.findByPk = async () => ({ id: 8, timezone: 'Africa/Nairobi' })
  Attendance.findAll = async (options) => {
    query = options
    return []
  }
  t.after(() => {
    Organization.findByPk = previous.organizationFindByPk
    Attendance.findAll = previous.attendanceFindAll
  })

  const result = await listAttendance({
    organizationId: 8,
    userId: 5,
    role: 'chp',
    date: '2026-12-15',
  })

  assert.deepEqual(query.where, { organizationId: 8, attendanceDate: '2026-12-15', chpId: 5 })
  assert.equal(result.date, '2026-12-15')
  assert.equal(result.timezone, 'Africa/Nairobi')
})
