'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addIndex('users', ['email'], {
      name: 'users_email_login_lookup',
    })
    await queryInterface.addIndex('users', ['phone'], {
      name: 'users_phone_login_lookup',
      where: { phone: { [Sequelize.Op.ne]: null } },
    })
    await queryInterface.addIndex('users', ['staff_number'], {
      name: 'users_staff_number_login_lookup',
      where: { staff_number: { [Sequelize.Op.ne]: null } },
    })
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('users', 'users_staff_number_login_lookup')
    await queryInterface.removeIndex('users', 'users_phone_login_lookup')
    await queryInterface.removeIndex('users', 'users_email_login_lookup')
  },
}
