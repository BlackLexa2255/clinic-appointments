const { sequelize, User, Specialty, Doctor, Appointment, MedicalRecord } = require('../models');
const { today } = require('../utils/slots');

// Запись медкарты отдаётся с приёмом: дата, номер талона, пациент и врач
const appointmentInclude = {
  model: Appointment,
  as: 'appointment',
  attributes: ['id', 'ticketCode', 'date', 'time', 'patientId', 'doctorId'],
  include: [
    { model: User, as: 'patient', attributes: ['id', 'fullName', 'birthDate'] },
    {
      model: Doctor,
      as: 'doctor',
      attributes: ['id'],
      include: [
        { model: Specialty, as: 'specialty', attributes: ['name'] },
        { model: User, as: 'user', attributes: ['fullName'] }
      ]
    }
  ]
};

// Врач видит медкарту пациента, если у этого пациента был или будет приём у этого врача
async function canDoctorSeePatient(doctorId, patientId) {
  return (await Appointment.count({ where: { doctorId, patientId } })) > 0;
}

// Пациент – своя медкарта; врач – свои записи или карта своего пациента (?patientId=);
// администратор – все записи или карта любого пациента
async function list(req, res) {
  const { patientId } = req.query;
  const where = {};
  if (req.user.role === 'patient') {
    where.patientId = req.user.id;
  } else if (patientId) {
    if (req.user.role === 'doctor' && !(await canDoctorSeePatient(req.user.doctor.id, patientId))) {
      return res.status(403).json({ error: 'Это не ваш пациент' });
    }
    where.patientId = patientId;
  } else if (req.user.role === 'doctor') {
    where.doctorId = req.user.doctor.id;
  }
  const records = await MedicalRecord.findAll({
    include: { ...appointmentInclude, where },
    order: [['appointment', 'date', 'DESC']]
  });
  res.json(records);
}

async function getOne(req, res) {
  const record = await MedicalRecord.findByPk(req.params.id, { include: appointmentInclude });
  if (!record) {
    return res.status(404).json({ error: 'Запись медкарты не найдена' });
  }
  const { patientId } = record.appointment;
  const allowed = req.user.role === 'admin'
    || (req.user.role === 'patient' && patientId === req.user.id)
    || (req.user.role === 'doctor' && await canDoctorSeePatient(req.user.doctor.id, patientId));
  if (!allowed) {
    return res.status(403).json({ error: 'Нет доступа к этой записи медкарты' });
  }
  res.json(record);
}

// Врач заполняет медкарту по своему наступившему приёму. Запись медкарты и статус
// «Завершена» сохраняются в одной транзакции: либо оба изменения, либо ни одного
async function create(req, res) {
  const { appointmentId, ...data } = req.body;
  const appointment = await Appointment.findByPk(appointmentId, { include: { model: MedicalRecord, as: 'record' } });
  if (!appointment) {
    return res.status(404).json({ error: 'Запись на приём не найдена' });
  }
  if (appointment.doctorId !== req.user.doctor.id) {
    return res.status(403).json({ error: 'Это приём другого врача' });
  }
  if (appointment.record) {
    return res.status(409).json({ error: 'По этому приёму запись медкарты уже есть' });
  }
  if (appointment.status === 'cancelled') {
    return res.status(409).json({ error: 'Приём отменён' });
  }
  if (appointment.date > today()) {
    return res.status(409).json({ error: 'Приём ещё не наступил' });
  }
  const record = await sequelize.transaction(async (transaction) => {
    const created = await MedicalRecord.create({ ...data, appointmentId }, { transaction });
    await appointment.update({ status: 'completed' }, { transaction });
    return created;
  });
  res.status(201).json(await MedicalRecord.findByPk(record.id, { include: appointmentInclude }));
}

// Изменять можно только записи по своим приёмам
async function update(req, res) {
  const record = await MedicalRecord.findByPk(req.params.id, { include: appointmentInclude });
  if (!record) {
    return res.status(404).json({ error: 'Запись медкарты не найдена' });
  }
  if (record.appointment.doctorId !== req.user.doctor.id) {
    return res.status(403).json({ error: 'Изменять можно только записи по своим приёмам' });
  }
  await record.update(req.body);
  res.json(record);
}

async function remove(req, res) {
  const record = await MedicalRecord.findByPk(req.params.id);
  if (!record) {
    return res.status(404).json({ error: 'Запись медкарты не найдена' });
  }
  await record.destroy();
  res.status(204).end();
}

module.exports = { list, getOne, create, update, remove };
