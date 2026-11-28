const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Запись электронной медицинской карты – итог одного приёма.
// Дата, врач и пациент берутся из связанной записи на приём
const MedicalRecord = sequelize.define('MedicalRecord', {
  complaints: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  diagnosis: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  prescriptions: {
    type: DataTypes.TEXT,
    allowNull: false
  }
}, {
  tableName: 'medical_records'
});

module.exports = MedicalRecord;
