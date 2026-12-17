'use strict'

const { Attendance, Organization, User } = require('../../models')
const { getDateInTimezone, isDateOnly } = require('../../utils/date')

const DAILY_HOURS_TARGET = 6
const DAILY_MINUTES_TARGET = DAILY_HOURS_TARGET * 60

function createHttpError(message, status) {
  const error = new Error(message)
  error.status = status
  return error
}

async function getOrganization(organizationId) {
  const organization = await Organization.findByPk(organizationId, {
    attributes: ['id', 'timezone'],
  })
  if (!organization) throw createHttpError('Organization not found.', 404)
  return organization
}

function serializeAttendance(instance, now = new Date()) {
  const value = instance.get({ plain: true })
  const checkedInAt = new Date(value.checkedInAt)
  const checkedOutAt = value.checkedOutAt ? new Date(value.checkedOutAt) : null
  const minutes = Math.max(0, Math.floor(((checkedOutAt || now) - checkedInAt) / 60000))
  const targetMet = minutes >= DAILY_MINUTES_TARGET

  return {
    id: value.id,
    attendanceDate: value.attendanceDate,
    checkedInAt: value.checkedInAt,
    checkedOutAt: value.checkedOutAt,
    durationMinutes: minutes,
    hoursWorked: Math.round((minutes / 60) * 100) / 100,
    targetHours: DAILY_HOURS_TARGET,
    targetMet,
    status: checkedOutAt ? targetMet ? 'Complete' : 'Under target' : 'Checked in',
    chp: value.chp
      ? {
          id: value.chp.id,
          name: value.chp.name,
          staffNumber: value.chp.staffNumber,
        }
      : null,
  }
}

async function listAttendance({ organizationId, userId, role, date }) {
  const organization = await getOrganization(organizationId)
  const today = getDateInTimezone(organization.timezone)
  const selectedDate = date || today
  if (!isDateOnly(selectedDate)) throw createHttpError('Attendance date must use YYYY-MM-DD.', 400)

  const where = { organizationId, attendanceDate: selectedDate }
  if (role === 'chp') where.chpId = userId

  const rows = await Attendance.findAll({
    where,
    include: [{
      model: User,
      as: 'chp',
      attributes: ['id', 'name', 'staffNumber'],
    }],
    order: [['checkedInAt', 'ASC']],
  })

  return {
    date: selectedDate,
    today,
    timezone: organization.timezone,
    records: rows.map((row) => serializeAttendance(row)),
  }
}

async function checkIn({ organizationId, userId }) {
  const organization = await getOrganization(organizationId)
  const attendanceDate = getDateInTimezone(organization.timezone)
  const where = { organizationId, chpId: userId, attendanceDate }
  if (await Attendance.findOne({ where })) {
    throw createHttpError('You already have an attendance record for today.', 409)
  }

  try {
    const record = await Attendance.create({
      ...where,
      checkedInAt: new Date(),
    })
    await record.reload({
      include: [{
        model: User,
        as: 'chp',
        attributes: ['id', 'name', 'staffNumber'],
      }],
    })
    return serializeAttendance(record)
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      throw createHttpError('You already have an attendance record for today.', 409)
    }
    throw error
  }
}

async function checkOut({ organizationId, userId }) {
  const organization = await getOrganization(organizationId)
  const attendanceDate = getDateInTimezone(organization.timezone)
  const record = await Attendance.findOne({
    where: { organizationId, chpId: userId, attendanceDate },
  })
  if (!record) throw createHttpError('Check in before checking out.', 409)
  if (record.checkedOutAt) throw createHttpError('You have already checked out today.', 409)

  const checkedOutAt = new Date()
  if (checkedOutAt <= new Date(record.checkedInAt)) {
    throw createHttpError('Check-out time must be after check-in time.', 409)
  }

  record.checkedOutAt = checkedOutAt
  await record.save()
  await record.reload({
    include: [{
      model: User,
      as: 'chp',
      attributes: ['id', 'name', 'staffNumber'],
    }],
  })
  return serializeAttendance(record)
}

module.exports = {
  DAILY_HOURS_TARGET,
  checkIn,
  checkOut,
  listAttendance,
  serializeAttendance,
}
