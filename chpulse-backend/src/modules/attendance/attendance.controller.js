'use strict'

const attendanceService = require('./attendance.service')

async function list(request, response, next) {
  try {
    const { organizationId, id: userId, role } = request.user
    const result = await attendanceService.listAttendance({
      organizationId,
      userId,
      role,
      date: request.query.date,
    })
    return response.json(result)
  } catch (error) {
    next(error)
  }
}

async function checkIn(request, response, next) {
  try {
    const record = await attendanceService.checkIn({
      organizationId: request.user.organizationId,
      userId: request.user.id,
    })
    return response.status(201).json(record)
  } catch (error) {
    next(error)
  }
}

async function checkOut(request, response, next) {
  try {
    const record = await attendanceService.checkOut({
      organizationId: request.user.organizationId,
      userId: request.user.id,
    })
    return response.json(record)
  } catch (error) {
    next(error)
  }
}

module.exports = { checkIn, checkOut, list }
