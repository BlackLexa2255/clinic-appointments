const { DataTypes, Op } = require('sequelize');
const sequelize = require('../config/database');

// Запись пациента на приём к врачу на конкретные дату и время
const Appointment = sequelize.define('Appointment', {
  date: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  time: {
    type: DataTypes.TIME,
    allowNull: false,
    get() { return this.getDataValue('time')?.slice(0, 5); }
  },
  status: {
    type: DataTypes.ENUM('scheduled', 'completed', 'cancelled'),
    allowNull: false,
    defaultValue: 'scheduled'
  },
  // Жалоба со слов пациента при записи
  complaint: DataTypes.STRING(500),
  // Номер талона в базе не хранится: он получается из года приёма и id – «T-2026-0017»
  ticketCode: {
    type: DataTypes.VIRTUAL,
    get() { return `T-${String(this.date).slice(0, 4)}-${String(this.id).padStart(4, '0')}`; }
  }
}, {
  tableName: 'appointments',
  // Одно время у врача может занимать только одна неотменённая запись,
  // даже если два пациента отправили запрос одновременно
  indexes: [{
    name: 'appointments_slot_unique',
    unique: true,
    fields: ['doctor_id', 'date', 'time'],
    where: { status: { [Op.ne]: 'cancelled' } }
  }]
});

module.exports = Appointment;
