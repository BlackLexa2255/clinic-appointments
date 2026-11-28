const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Карточка врача. ФИО и email хранятся в связанной учётной записи (users)
const Doctor = sequelize.define('Doctor', {
  cabinet: {
    type: DataTypes.STRING(10),
    allowNull: false
  },
  // Часы приёма. PostgreSQL отдаёт время как «08:00:00», геттер оставляет «08:00»
  workStart: {
    type: DataTypes.TIME,
    allowNull: false,
    get() { return this.getDataValue('workStart')?.slice(0, 5); }
  },
  workEnd: {
    type: DataTypes.TIME,
    allowNull: false,
    get() { return this.getDataValue('workEnd')?.slice(0, 5); }
  }
}, {
  tableName: 'doctors'
});

module.exports = Doctor;
