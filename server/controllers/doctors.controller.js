const { Op } = require('sequelize');
const bcrypt = require('bcrypt');
const { sequelize, User, Specialty, Doctor, Appointment } = require('../models');
const { today, isWorkday, makeSlots, isPast } = require('../utils/slots');

// Врач отдаётся со специальностью и ФИО из учётной записи
const include = [
  { model: Specialty, as: 'specialty', attributes: ['id', 'name'] },
  { model: User, as: 'user', attributes: ['id', 'fullName', 'email'] }
];

async function listSpecialties(req, res) {
  res.json(await Specialty.findAll({ order: [['name', 'ASC']] }));
}

// Список врачей: поиск по части ФИО без учёта регистра и фильтр по специальности
async function list(req, res) {
  const { q, specialtyId } = req.query;
  const doctors = await Doctor.findAll({
    where: specialtyId ? { specialtyId } : {},
    include: [
      include[0],
      { ...include[1], where: q ? { fullName: { [Op.iLike]: `%${q}%` } } : {} }
    ],
    order: [['user', 'fullName', 'ASC']]
  });
  res.json(doctors);
}

async function getOne(req, res) {
  const doctor = await Doctor.findByPk(req.params.id, { include });
  if (!doctor) {
    return res.status(404).json({ error: 'Врач не найден' });
  }
  res.json(doctor);
}

// Время приёма врача на дату: для каждого получасового интервала – свободен ли он.
// В выходной и в прошедший день записи нет – пустой список
async function slots(req, res) {
  const doctor = await Doctor.findByPk(req.params.id);
  if (!doctor) {
    return res.status(404).json({ error: 'Врач не найден' });
  }
  const { date } = req.query;
  if (!isWorkday(date) || date < today()) {
    return res.json([]);
  }
  const taken = await Appointment.findAll({
    where: { doctorId: doctor.id, date, status: { [Op.ne]: 'cancelled' } },
    attributes: ['time']
  });
  const busy = taken.map((a) => a.time);
  res.json(makeSlots(doctor.workStart, doctor.workEnd)
    .map((time) => ({ time, free: !busy.includes(time) && !isPast(date, time) })));
}

// Администратор создаёт учётную запись врача и карточку в одной транзакции:
// если карточка не сохранится, не останется и учётной записи
async function create(req, res) {
  const { fullName, email, password, ...card } = req.body;
  if (await User.findOne({ where: { email } })) {
    return res.status(409).json({ error: 'Пользователь с таким email уже зарегистрирован' });
  }
  if (!(await Specialty.findByPk(card.specialtyId))) {
    return res.status(400).json({ error: 'Специальность не найдена' });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const doctor = await sequelize.transaction(async (transaction) => {
    const user = await User.create({ fullName, email, passwordHash, role: 'doctor' }, { transaction });
    return Doctor.create({ ...card, userId: user.id }, { transaction });
  });
  res.status(201).json(await Doctor.findByPk(doctor.id, { include }));
}

async function update(req, res) {
  const doctor = await Doctor.findByPk(req.params.id, { include });
  if (!doctor) {
    return res.status(404).json({ error: 'Врач не найден' });
  }
  const { fullName, ...card } = req.body;
  if (!(await Specialty.findByPk(card.specialtyId))) {
    return res.status(400).json({ error: 'Специальность не найдена' });
  }
  await sequelize.transaction(async (transaction) => {
    await doctor.user.update({ fullName }, { transaction });
    await doctor.update(card, { transaction });
  });
  res.json(await doctor.reload());
}

// Врач удаляется вместе с учётной записью (каскад в базе). Врача с записями на приём
// удалить нельзя, иначе пропала бы история приёмов и медкарта пациентов
async function remove(req, res) {
  const doctor = await Doctor.findByPk(req.params.id);
  if (!doctor) {
    return res.status(404).json({ error: 'Врач не найден' });
  }
  if (await Appointment.count({ where: { doctorId: doctor.id } })) {
    return res.status(409).json({ error: 'Нельзя удалить врача: у него есть записи на приём' });
  }
  await User.destroy({ where: { id: doctor.userId } });
  res.status(204).end();
}

module.exports = { listSpecialties, list, getOne, slots, create, update, remove };
