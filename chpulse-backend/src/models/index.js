
const sequelize = require('../database')
const Organization = require('./organization')
const User = require('./user')
const Referral = require('./referral')
const FollowUp = require('./follow-up')
const Attendance = require('./attendance')

// Define model relationships
Organization.hasMany(User, {
  foreignKey: 'organizationId',
  as: 'users',
})

User.belongsTo(Organization, {
  foreignKey: 'organizationId',
  as: 'organization',
})

Organization.hasMany(Referral, {
  foreignKey: 'organizationId',
  as: 'referrals',
})

Referral.belongsTo(Organization, {
  foreignKey: 'organizationId',
  as: 'organization',
})

User.hasMany(Referral, {
  foreignKey: 'creatorId',
  as: 'createdReferrals',
})

Referral.belongsTo(User, {
  foreignKey: 'creatorId',
  as: 'creator',
})

Organization.hasMany(FollowUp, {
  foreignKey: 'organizationId',
  as: 'followUps',
})

FollowUp.belongsTo(Organization, {
  foreignKey: 'organizationId',
  as: 'organization',
})

User.hasMany(FollowUp, {
  foreignKey: 'creatorId',
  as: 'createdFollowUps',
})

FollowUp.belongsTo(User, {
  foreignKey: 'creatorId',
  as: 'creator',
})

User.hasMany(FollowUp, {
  foreignKey: 'assignedChpId',
  as: 'assignedFollowUps',
})

FollowUp.belongsTo(User, {
  foreignKey: 'assignedChpId',
  as: 'assignedChp',
})

User.hasMany(FollowUp, {
  foreignKey: 'completedById',
  as: 'completedFollowUps',
})

FollowUp.belongsTo(User, {
  foreignKey: 'completedById',
  as: 'completedBy',
})

Organization.hasMany(Attendance, {
  foreignKey: 'organizationId',
  as: 'attendance',
})

Attendance.belongsTo(Organization, {
  foreignKey: 'organizationId',
  as: 'organization',
})

User.hasMany(Attendance, {
  foreignKey: 'chpId',
  as: 'attendanceRecords',
})

Attendance.belongsTo(User, {
  foreignKey: 'chpId',
  as: 'chp',
})

module.exports = {
  sequelize,
  Organization,
  User,
  Referral,
  FollowUp,
  Attendance,
}
