const sequelize = require('../config/database');
const User = require('./user');
const Specialty = require('./specialty');
const Doctor = require('./doctor');
const Appointment = require('./appointment');
const MedicalRecord = require('./medicalRecord');

// Учётная запись врача и его карточка (1 к 0..1): карточка удаляется вместе с учётной записью
User.hasOne(Doctor, { as: 'doctor', foreignKey: { name: 'userId', allowNull: false, unique: true }, onDelete: 'CASCADE' });
Doctor.belongsTo(User, { as: 'user', foreignKey: 'userId' });

// Специальность – у многих врачей; специальность, которая у кого-то указана, удалить нельзя
Specialty.hasMany(Doctor, { foreignKey: { name: 'specialtyId', allowNull: false }, onDelete: 'RESTRICT' });
Doctor.belongsTo(Specialty, { as: 'specialty', foreignKey: 'specialtyId' });

// Записи на приём связаны с пациентом и врачом. RESTRICT не даёт удалить врача
// или пациента, у которых есть записи, – история приёмов не теряется
User.hasMany(Appointment, { foreignKey: { name: 'patientId', allowNull: false }, onDelete: 'RESTRICT' });
Appointment.belongsTo(User, { as: 'patient', foreignKey: 'patientId' });
Doctor.hasMany(Appointment, { foreignKey: { name: 'doctorId', allowNull: false }, onDelete: 'RESTRICT' });
Appointment.belongsTo(Doctor, { as: 'doctor', foreignKey: 'doctorId' });

// По одному приёму – не больше одной записи медкарты (1 к 0..1)
Appointment.hasOne(MedicalRecord, { as: 'record', foreignKey: { name: 'appointmentId', allowNull: false, unique: true }, onDelete: 'RESTRICT' });
MedicalRecord.belongsTo(Appointment, { as: 'appointment', foreignKey: 'appointmentId' });

module.exports = { sequelize, User, Specialty, Doctor, Appointment, MedicalRecord };
