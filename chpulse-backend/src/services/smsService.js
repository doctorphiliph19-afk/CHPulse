'use strict'

const AfricasTalking = require('africastalking')
const { normalizeKenyanPhone } = require('../utils/phone')
const { User } = require('../models')

function getFacilityPhone(targetFacility) {
  const configuredPhones = process.env.AT_FACILITY_PHONES
  if (!configuredPhones) return null
  let facilityPhones
  try {
    facilityPhones = JSON.parse(configuredPhones)
  } catch {
    throw new Error('AT_FACILITY_PHONES must be valid JSON.')
  }
  if (!facilityPhones || typeof facilityPhones !== 'object' || Array.isArray(facilityPhones)) {
    throw new Error('AT_FACILITY_PHONES must be a JSON object mapping facility names to phone numbers.')
  }
  return normalizeKenyanPhone(facilityPhones[targetFacility])
}

async function sendReferralNotifications(referral, sender) {
  if (!process.env.AT_API_KEY) return { status: 'disabled', sent: 0 }

  const client = AfricasTalking({
    apiKey: process.env.AT_API_KEY,
    username: process.env.AT_USERNAME || 'sandbox',
  })
  const sms = client.SMS
  const senderPhone = normalizeKenyanPhone(sender?.phone)
  const triagePhone = getFacilityPhone(referral.targetFacility)
  const routedDepartment = referral.routedDepartment || referral.category
  const senderMessage = `CHPulse: referral ${referral.referralCode} submitted successfully. Status: ${referral.status}. Routed to ${routedDepartment} at ${referral.targetFacility}.`
  const receiverMessage = `CHPulse: new ${referral.category} referral ${referral.referralCode} routed to ${routedDepartment} at ${referral.targetFacility}. Status: ${referral.status}.`
  const requests = []

  if (senderPhone) requests.push(sms.send({ to: [senderPhone], message: senderMessage }))
  if (triagePhone) requests.push(sms.send({ to: [triagePhone], message: receiverMessage }))

  const facilityStaff = await User.findAll({
    where: {
      organizationId: referral.organizationId,
      role: 'facility_nurse',
      status: 'active',
      assignedFacility: referral.targetFacility,
    },
    attributes: ['phone'],
  })
  const staffPhones = new Set(facilityStaff.map((staff) => normalizeKenyanPhone(staff.phone)).filter(Boolean))
  for (const phone of staffPhones) {
    if (phone !== triagePhone) requests.push(sms.send({ to: [phone], message: receiverMessage }))
  }
  if (requests.length === 0) return { status: 'skipped', sent: 0 }

  const results = await Promise.allSettled(requests)
  const sent = results.filter((result) => result.status === 'fulfilled').length
  const failed = results.length - sent
  return {
    status: failed === 0 ? 'sent' : sent > 0 ? 'partial' : 'failed',
    sent,
    failed,
  }
}

async function sendReferralSlips(referral) {
  return sendReferralNotifications(referral)
}

module.exports = { formatKenyanPhone: normalizeKenyanPhone, sendReferralNotifications, sendReferralSlips }
