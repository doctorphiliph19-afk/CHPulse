'use strict'

const crypto = require('crypto')
const { Referral } = require('../../models')

const CATEGORIES = ['ANC', 'NUTRITION', 'URGENT', 'GENERAL']
const URGENCIES = ['Routine', 'Medium', 'High']
const GENDERS = ['Female', 'Male']

const CATEGORY_ROUTES = {
  ANC: 'ANC',
  NUTRITION: 'Nutrition',
  URGENT: 'Emergency / Triage',
  GENERAL: 'General Outpatient',
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function validateReferral(body) {
  const patient = body && body.patient
  const errors = []
  const addRequiredText = (value, label, maxLength) => {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
      errors.push(`${label} is required and must be at most ${maxLength} characters.`)
    }
  }

  if (!isRecord(body)) {
    return { errors: ['A referral object is required.'] }
  }

  if (!isRecord(patient)) {
    errors.push('Patient details are required.')
  } else {
    addRequiredText(patient.name, 'Patient name', 150)
    if (!Number.isInteger(patient.age) || patient.age < 0 || patient.age > 120) {
      errors.push('Patient age must be a whole number between 0 and 120.')
    }
    if (!GENDERS.includes(patient.gender)) {
      errors.push('Patient gender must be Female or Male.')
    }
    if (patient.phone != null && (typeof patient.phone !== 'string' || patient.phone.length > 32)) {
      errors.push('Patient phone number must be at most 32 characters.')
    }
    if (patient.householdId != null && (typeof patient.householdId !== 'string' || patient.householdId.length > 100)) {
      errors.push('Household ID must be at most 100 characters.')
    }
  }

  addRequiredText(body.targetFacility, 'Target facility', 150)
  if (!CATEGORIES.includes(body.category)) {
    errors.push(`Category must be one of: ${CATEGORIES.join(', ')}.`)
  }
  if (body.urgency != null && !URGENCIES.includes(body.urgency)) {
    errors.push(`Urgency must be one of: ${URGENCIES.join(', ')}.`)
  }
  if (body.clinicalDetails != null && !isRecord(body.clinicalDetails)) {
    errors.push('Clinical details must be an object.')
  }
  if (body.idempotencyKey != null && (typeof body.idempotencyKey !== 'string' || body.idempotencyKey.length > 100)) {
    errors.push('Idempotency key must be at most 100 characters.')
  }
  if (body.referralCode != null && (typeof body.referralCode !== 'string' || !/^REF-[A-F0-9]{16}$/.test(body.referralCode))) {
    errors.push('Referral code must use the format REF- followed by 16 hexadecimal characters.')
  }

  const details = body.clinicalDetails || {}
  if (body.category === 'ANC') {
    const anc = details.anc
    if (!isRecord(anc) || !Number.isInteger(anc.gestationWeeks) || anc.gestationWeeks < 0 || anc.gestationWeeks > 45) {
      errors.push('ANC referrals require gestation weeks between 0 and 45.')
    }
    if (!isRecord(anc) || !Number.isInteger(anc.ancVisitNumber) || anc.ancVisitNumber < 1 || anc.ancVisitNumber > 4) {
      errors.push('ANC visit number must be between 1 and 4.')
    }
  } else if (body.category === 'NUTRITION') {
    const nutrition = details.nutrition
    if (!isRecord(nutrition) || !['Green', 'Yellow', 'Red'].includes(nutrition.muacColor)) {
      errors.push('Nutrition referrals require a valid MUAC color.')
    }
    if (isRecord(nutrition) && nutrition.muacMm != null && (!Number.isFinite(nutrition.muacMm) || nutrition.muacMm <= 0 || nutrition.muacMm > 1000)) {
      errors.push('MUAC measurement must be a positive number no greater than 1000 mm.')
    }
    if (isRecord(nutrition) && typeof nutrition.bilateralEdema !== 'boolean') {
      errors.push('Bilateral edema must be true or false.')
    }
  } else if (body.category === 'URGENT') {
    const urgent = details.urgent
    if (!isRecord(urgent) || !Array.isArray(urgent.symptoms) || urgent.symptoms.length > 20 || urgent.symptoms.some((symptom) => typeof symptom !== 'string' || symptom.length > 100)) {
      errors.push('Urgent referrals require a list of up to 20 valid symptoms.')
    }
  }

  return { errors }
}

function generateReferralCode() {
  return `REF-${crypto.randomBytes(8).toString('hex').toUpperCase()}`
}

async function createReferral({ organizationId, creatorId, body }) {
  const { errors } = validateReferral(body)
  if (errors.length > 0) {
    const error = new Error(errors.join(' '))
    error.status = 400
    throw error
  }

  if (body.idempotencyKey) {
    const existing = await Referral.findOne({
      where: { organizationId, idempotencyKey: body.idempotencyKey },
    })
    if (existing) return { referral: existing, duplicate: true }
  }

  const values = {
    organizationId,
    creatorId,
    referralCode: body.referralCode || generateReferralCode(),
    idempotencyKey: body.idempotencyKey || null,
    patientName: body.patient.name.trim(),
    patientAge: body.patient.age,
    patientGender: body.patient.gender,
    patientPhone: body.patient.phone?.trim() || null,
    householdId: body.patient.householdId?.trim() || null,
    targetFacility: body.targetFacility.trim(),
    routedDepartment: CATEGORY_ROUTES[body.category],
    category: body.category,
    urgency: body.category === 'URGENT' ? 'High' : body.urgency || 'Routine',
    clinicalDetails: body.clinicalDetails || {},
    status: body.saveAsDraft ? 'Draft' : 'Submitted',
  }

  try {
    const referral = await Referral.create(values)
    return { referral, duplicate: false }
  } catch (error) {
    if (body.idempotencyKey && error.name === 'SequelizeUniqueConstraintError') {
      const existing = await Referral.findOne({
        where: { organizationId, idempotencyKey: body.idempotencyKey },
      })
      if (existing) return { referral: existing, duplicate: true }
    }
    throw error
  }
}

module.exports = {
  createReferral,
  CATEGORY_ROUTES,
  generateReferralCode,
  validateReferral,
}
