'use strict'

const { Referral } = require('../../models')
const { createReferral, validateReferral, CATEGORY_ROUTES } = require('./referral.service')
const { sendReferralNotifications } = require('../../services/smsService')

function mapReferral(referral) {
  const value = referral.get({ plain: true })
  return {
    id: value.id,
    referralCode: value.referralCode,
    patient: {
      name: value.patientName,
      age: value.patientAge,
      gender: value.patientGender,
      phone: value.patientPhone,
      householdId: value.householdId,
    },
    targetFacility: value.targetFacility,
    routedDepartment: value.routedDepartment,
    category: value.category,
    urgency: value.urgency,
    status: value.status,
    clinicalDetails: value.clinicalDetails,
    facilityFeedback: value.facilityFeedback,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  }
}

async function create(request, response, next) {
  try {
    const result = await createReferral({
      organizationId: request.user.organizationId,
      creatorId: request.user.id,
      body: request.body,
    })

    let sms
    if (!result.duplicate) {
      if (process.env.AT_API_KEY) {
        sms = { status: 'dispatching' }
        sendReferralNotifications(result.referral, request.user)
          .then((dispatch) => {
            if (dispatch.failed > 0) {
              console.error(`Referral SMS delivery ${dispatch.status}: ${dispatch.failed} notification(s) failed.`)
            }
          })
          .catch((error) => {
            console.error('Referral SMS notification failed:', error.message)
          })
      } else {
        sms = { status: 'disabled', sent: 0 }
      }
    } else {
      sms = { status: 'not_sent', sent: 0 }
    }

    return response.status(result.duplicate ? 200 : 201).json({
      referral: mapReferral(result.referral),
      sms,
    })
  } catch (error) {
    next(error)
  }
}

async function list(request, response, next) {
  try {
    const referrals = await Referral.findAll({
      where: { organizationId: request.user.organizationId },
      order: [['createdAt', 'DESC']],
      limit: 100,
    })
    return response.json(referrals.map(mapReferral))
  } catch (error) {
    next(error)
  }
}

async function lookupByCode(request, response, next) {
  try {
    const referralScope = { organizationId: request.user.organizationId }
    if (request.user.role === 'facility_nurse') {
      referralScope.targetFacility = request.user.assignedFacility
    }
    const referral = await Referral.findOne({
      where: {
        ...referralScope,
        referralCode: request.params.referralCode.trim().toUpperCase(),
      },
    })
    if (!referral) return response.status(404).json({ message: 'Referral code not found.' })
    return response.json(mapReferral(referral))
  } catch (error) {
    next(error)
  }
}

async function complete(request, response, next) {
  if (!/^\d+$/.test(request.params.id)) {
    return response.status(400).json({ message: 'Referral ID must be a positive integer.' })
  }
  const { seenByClinician, diagnosis, treatmentGiven, followUpInstructions } = request.body || {}
  const requiredFields = { seenByClinician, diagnosis, treatmentGiven, followUpInstructions }
  if (Object.entries(requiredFields).some(([key, value]) => typeof value !== 'string' || !value.trim() || value.length > (key === 'followUpInstructions' || key === 'treatmentGiven' ? 2000 : 150))) {
    return response.status(400).json({ message: 'Clinician, diagnosis, treatment, and follow-up instructions are required and must be within the allowed length.' })
  }

  try {
    const referralScope = {
      id: request.params.id,
      organizationId: request.user.organizationId,
    }
    if (request.user.role === 'facility_nurse') {
      referralScope.targetFacility = request.user.assignedFacility
    }
    const referral = await Referral.findOne({
      where: referralScope,
    })
    if (!referral) return response.status(404).json({ message: 'Referral not found.' })
    if (referral.status === 'Completed') {
      return response.status(409).json({ message: 'This referral has already been completed.' })
    }

    referral.status = 'Completed'
    referral.facilityFeedback = {
      seenByClinician: seenByClinician.trim(),
      dateSeen: new Date().toISOString(),
      diagnosis: diagnosis.trim(),
      treatmentGiven: treatmentGiven.trim(),
      followUpInstructions: followUpInstructions.trim(),
    }
    await referral.save()
    return response.json(mapReferral(referral))
  } catch (error) {
    next(error)
  }
}

async function update(request, response, next) {
  if (!/^\d+$/.test(request.params.id)) {
    return response.status(400).json({ message: 'Referral ID must be a positive integer.' })
  }
  try {
    const referral = await Referral.findOne({
      where: { id: request.params.id, organizationId: request.user.organizationId, creatorId: request.user.id },
    })
    if (!referral) return response.status(404).json({ message: 'Referral not found.' })
    if (referral.status !== 'Pending') return response.status(409).json({ message: 'Only pending referrals can be edited.' })

    const { errors } = validateReferral(request.body)
    if (errors.length > 0) return response.status(400).json({ message: errors.join(' ') })

    const body = request.body
    referral.patientName = body.patient.name.trim()
    referral.patientAge = body.patient.age
    referral.patientGender = body.patient.gender
    referral.patientPhone = body.patient.phone?.trim() || null
    referral.householdId = body.patient.householdId?.trim() || null
    referral.targetFacility = body.targetFacility.trim()
    referral.category = body.category
    referral.routedDepartment = CATEGORY_ROUTES[body.category]
    referral.urgency = body.category === 'URGENT' ? 'High' : body.urgency || 'Routine'
    referral.clinicalDetails = body.clinicalDetails || {}
    await referral.save()
    return response.json({ referral: mapReferral(referral) })
  } catch (error) {
    next(error)
  }
}

async function remove(request, response, next) {
  if (!/^\d+$/.test(request.params.id)) {
    return response.status(400).json({ message: 'Referral ID must be a positive integer.' })
  }
  try {
    const referral = await Referral.findOne({
      where: { id: request.params.id, organizationId: request.user.organizationId, creatorId: request.user.id },
    })
    if (!referral) return response.status(404).json({ message: 'Referral not found.' })
    if (referral.status !== 'Pending') return response.status(409).json({ message: 'Only pending referrals can be deleted.' })
    await referral.destroy()
    return response.status(204).send()
  } catch (error) {
    next(error)
  }
}

module.exports = { create, list, lookupByCode, complete, update, remove }
