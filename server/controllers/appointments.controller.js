const { User, Specialty, Doctor, Appointment, MedicalRecord } = require('../models');
const { isPast, checkSlot } = require('../utils/slots');

// Запись на приём отдаётся с пациентом, врачом и отметкой о записи медкарты
const include = [
  { model: User, as: 'patient', attributes: ['id', 'fullName', 'birthDate', 'phone'] },
  {
    model: Doctor,
    as: 'doctor',
    attributes: ['id', 'cabinet'],
    include: [
      { model: Specialty, as: 'specialty', attributes: ['name'] },
      { model: User, as: 'user', attributes: ['fullName'] }
    ]
  },
  { model: MedicalRecord, as: 'record', attributes: ['id'] }
];

// Пациент видит свои записи, врач – записи к себе, администратор – все
function ownFilter(user) {
  if (user.role === 'patient') return { patientId: user.id };
  if (user.role === 'doctor') return { doctorId: user.doctor.id };
  return {};
}

function isOwner(user, appointment) {
  if (user.role === 'patient') return appointment.patientId === user.id;
  if (user.role === 'doctor') return appointment.doctorId === user.doctor.id;
  return true;
}

// Фильтры по дате и статусу; по врачу – только у администратора
async function list(req, res) {
  const { date, status, doctorId } = req.query;
  const where = ownFilter(req.user);
  if (date) where.date = date;
  if (status) where.status = status;
  if (doctorId && req.user.role === 'admin') where.doctorId = doctorId;
  res.json(await Appointment.findAll({ where, include, order: [['date', 'DESC'], ['time', 'ASC']] }));
}

async function getOne(req, res) {
  const appointment = await Appointment.findByPk(req.params.id, { include });
  if (!appointment) {
    return res.status(404).json({ error: 'Запись на приём не найдена' });
  }
  if (!isOwner(req.user, appointment)) {
    return res.status(403).json({ error: 'Это чужая запись' });
  }
  res.json(appointment);
}

// Пациент записывается на свободное время; номер талона получается из id автоматически
async function create(req, res) {
  const { doctorId, date, time, complaint } = req.body;
  const doctor = await Doctor.findByPk(doctorId);
  if (!doctor) {
    return res.status(404).json({ error: 'Врач не найден' });
  }
  const problem = await checkSlot(doctor, date, time);
  if (problem) {
    return res.status(problem.status).json({ error: problem.error });
  }
  const appointment = await Appointment.create({ doctorId, date, time, complaint, patientId: req.user.id });
  res.status(201).json(await Appointment.findByPk(appointment.id, { include }));
}

// Пациент может только отменить свою будущую запись, администратор – изменить любую
async function update(req, res) {
  const appointment = await Appointment.findByPk(req.params.id, { include });
  if (!appointment) {
    return res.status(404).json({ error: 'Запись на приём не найдена' });
  }

  if (req.user.role === 'patient') {
    if (!isOwner(req.user, appointment)) {
      return res.status(403).json({ error: 'Это чужая запись' });
    }
    if (req.body.status !== 'cancelled' || Object.keys(req.body).length !== 1) {
      return res.status(403).json({ error: 'Пациент может только отменить запись' });
    }
    if (appointment.status !== 'scheduled') {
      return res.status(409).json({ error: 'Отменить можно только запланированную запись' });
    }
    if (isPast(appointment.date, appointment.time)) {
      return res.status(400).json({ error: 'Прошедший приём отменить нельзя' });
    }
  } else {
    // Новое время проверяется, только если администратор меняет врача, дату или время
    const { doctorId = appointment.doctorId, date = appointment.date, time = appointment.time } = req.body;
    if (doctorId !== appointment.doctorId || date !== appointment.date || time !== appointment.time) {
      const doctor = await Doctor.findByPk(doctorId);
      if (!doctor) {
        return res.status(404).json({ error: 'Врач не найден' });
      }
      const problem = await checkSlot(doctor, date, time);
      if (problem) {
        return res.status(problem.status).json({ error: problem.error });
      }
    }
  }

  await appointment.update(req.body);
  res.json(await appointment.reload());
}

// Запись, по которой уже есть запись медкарты, удалить нельзя – медицинские данные не теряются
async function remove(req, res) {
  const appointment = await Appointment.findByPk(req.params.id, { include: { model: MedicalRecord, as: 'record' } });
  if (!appointment) {
    return res.status(404).json({ error: 'Запись на приём не найдена' });
  }
  if (appointment.record) {
    return res.status(409).json({ error: 'Нельзя удалить: по этому приёму есть запись медкарты' });
  }
  await appointment.destroy();
  res.status(204).end();
}

module.exports = { list, getOne, create, update, remove };
