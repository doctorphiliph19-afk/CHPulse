'use strict'

const followUpService = require('./follow-up.service')
const { User } = require('../../models')

async function list(request, response, next) {
  try {
    const { organizationId, id: userId, role } = request.user
    const [timezone, followUps] = await Promise.all([
      followUpService.getOrganizationTimezone(organizationId),
      followUpService.listFollowUps({ organizationId, userId, role }),
    ])
    return response.json(followUps.map((followUp) => followUpService.serializeFollowUp(followUp, timezone)))
  } catch (error) {
    next(error)
  }
}

async function create(request, response, next) {
  try {
    const { organizationId, id: userId } = request.user
    const followUp = await followUpService.createFollowUp({
      organizationId,
      creatorId: userId,
      body: request.body,
    })
    const timezone = await followUpService.getOrganizationTimezone(organizationId)
    await followUp.reload({
      include: [{
        model: User,
        as: 'assignedChp',
        attributes: ['id', 'name', 'staffNumber'],
      }],
    })
    return response.status(201).json(followUpService.serializeFollowUp(followUp, timezone))
  } catch (error) {
    next(error)
  }
}

async function complete(request, response, next) {
  if (!/^\d+$/.test(request.params.id) || Number(request.params.id) < 1) {
    return response.status(400).json({ message: 'Follow-up ID must be a positive integer.' })
  }
  try {
    const { organizationId, id: userId, role } = request.user
    const followUp = await followUpService.completeFollowUp({
      id: Number(request.params.id),
      organizationId,
      userId,
      role,
    })
    const timezone = await followUpService.getOrganizationTimezone(organizationId)
    await followUp.reload({
      include: [{
        model: User,
        as: 'assignedChp',
        attributes: ['id', 'name', 'staffNumber'],
      }],
    })
    return response.json(followUpService.serializeFollowUp(followUp, timezone))
  } catch (error) {
    next(error)
  }
}

module.exports = { complete, create, list }
