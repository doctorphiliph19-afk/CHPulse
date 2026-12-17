'use strict'

const { FollowUp, Organization, User } = require('../../models')
const { getDateInTimezone, isDateOnly } = require('../../utils/date')

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent']

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function validateFollowUp(body) {
  const errors = []
  if (!isRecord(body)) return { errors: ['A follow-up object is required.'] }

  if (typeof body.patientName !== 'string' || !body.patientName.trim() || body.patientName.trim().length > 150) {
    errors.push('Client name is required and must be at most 150 characters.')
  }
  if (body.patientPhone != null && (typeof body.patientPhone !== 'string' || body.patientPhone.length > 32)) {
    errors.push('Client phone number must be at most 32 characters.')
  }
  if (body.householdId != null && (typeof body.householdId !== 'string' || body.householdId.length > 100)) {
    errors.push('Household ID must be at most 100 characters.')
  }
  if (typeof body.service !== 'string' || !body.service.trim() || body.service.trim().length > 100) {
    errors.push('Service is required and must be at most 100 characters.')
  }
  if (body.category != null && !['ANC', 'EPI', 'OTHER'].includes(body.category)) {
    errors.push('Category must be ANC, EPI, or OTHER.')
  }
  if (!isDateOnly(body.dueDate)) {
    errors.push('A valid follow-up due date is required.')
  }
  if (body.lastVisitDate != null && !isDateOnly(body.lastVisitDate)) {
    errors.push('Last visit date must be a valid calendar date.')
  }
  if (body.priority != null && !PRIORITIES.includes(body.priority)) {
    errors.push(`Priority must be one of: ${PRIORITIES.join(', ')}.`)
  }

  return { errors }
}

function getFollowUpStatus(followUp, timezone, now = new Date()) {
  if (followUp.completedAt) return 'Completed'
  const today = getDateInTimezone(timezone, now)
  if (followUp.dueDate < today) return 'Overdue'
  if (followUp.dueDate === today) return 'Due Today'
  return 'Scheduled'
}

function getDaysOverdue(followUp, timezone, now = new Date()) {
  if (getFollowUpStatus(followUp, timezone, now) !== 'Overdue') return 0
  const today = getDateInTimezone(timezone, now)
  return Math.floor((Date.parse(`${today}T00:00:00.000Z`) - Date.parse(`${followUp.dueDate}T00:00:00.000Z`)) / 86400000)
}

function serializeFollowUp(instance, timezone, now = new Date()) {
  const value = instance.get({ plain: true })
  const status = getFollowUpStatus(value, timezone, now)
  return {
    id: value.id,
    patientName: value.patientName,
    patientPhone: value.patientPhone,
    householdId: value.householdId,
    service: value.service,
    category: value.category || 'OTHER',
    dueDate: value.dueDate,
    lastVisitDate: value.lastVisitDate,
    priority: value.priority,
    status,
    daysOverdue: getDaysOverdue(value, timezone, now),
    completedAt: value.completedAt,
    createdAt: value.createdAt,
    assignedChp: value.assignedChp
      ? {
          id: value.assignedChp.id,
          name: value.assignedChp.name,
          staffNumber: value.assignedChp.staffNumber,
        }
      : null,
  }
}

async function getOrganizationTimezone(organizationId) {
  const organization = await Organization.findByPk(organizationId, {
    attributes: ['id', 'timezone'],
  })
  if (!organization) {
    const error = new Error('Organization not found.')
    error.status = 404
    throw error
  }
  return organization.timezone
}

async function listFollowUps({ organizationId, userId, role }) {
  const where = { organizationId }
  if (role === 'chp') where.assignedChpId = userId

  return FollowUp.findAll({
    where,
    include: [{
      model: User,
      as: 'assignedChp',
      attributes: ['id', 'name', 'staffNumber'],
    }],
    order: [['dueDate', 'ASC'], ['createdAt', 'DESC']],
  })
}

async function createFollowUp({ organizationId, creatorId, body }) {
  const { errors } = validateFollowUp(body)
  if (errors.length > 0) {
    const error = new Error(errors.join(' '))
    error.status = 400
    throw error
  }

  return FollowUp.create({
    organizationId,
    creatorId,
    assignedChpId: creatorId,
    patientName: body.patientName.trim(),
    patientPhone: body.patientPhone?.trim() || null,
    householdId: body.householdId?.trim() || null,
    service: body.service.trim(),
    category: body.category || 'OTHER',
    dueDate: body.dueDate,
    lastVisitDate: body.lastVisitDate || null,
    priority: body.priority || 'Medium',
  })
}

async function completeFollowUp({ id, organizationId, userId, role }) {
  const where = { id, organizationId }
  if (role === 'chp') where.assignedChpId = userId

  const followUp = await FollowUp.findOne({ where })
  if (!followUp) {
    const error = new Error('Follow-up not found.')
    error.status = 404
    throw error
  }
  if (followUp.completedAt) {
    const error = new Error('This follow-up has already been completed.')
    error.status = 409
    throw error
  }

  followUp.completedAt = new Date()
  followUp.completedById = userId
  await followUp.save()
  return followUp
}

module.exports = {
  completeFollowUp,
  createFollowUp,
  getFollowUpStatus,
  getDaysOverdue,
  getOrganizationTimezone,
  isDateOnly,
  listFollowUps,
  serializeFollowUp,
  validateFollowUp,
}
