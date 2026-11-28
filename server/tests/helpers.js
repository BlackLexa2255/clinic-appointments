// Общая подготовка автотестов: окружение, тестовая база (clinic_kp_test) и небольшой набор данных
process.env.TZ = 'Europe/Minsk';
process.env.JWT_SECRET ||= 'test-secret';

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../app');
const models = require('../models');

const { sequelize, User, Specialty, Doctor } = models;
const PASSWORD = 'Test#2026';

const format = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const isWeekend = (d) => d.getDay() === 0 || d.getDay() === 6;

// k-й рабочий день после сегодняшнего (k > 0) или до него (k < 0)
function workday(k) {
  const d = new Date();
  for (let i = 0; i < Math.abs(k); i++) {
    do d.setDate(d.getDate() + Math.sign(k)); while (isWeekend(d));
  }
  return format(d);
}

// Ближайшая суббота после сегодняшнего дня
function nextSaturday() {
  const d = new Date();
  do d.setDate(d.getDate() + 1); while (d.getDay() !== 6);
  return format(d);
}

// Заголовок с токеном пользователя (вход проверяется отдельно в auth.test.js)
function auth(user) {
  return { Authorization: `Bearer ${jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET)}` };
}

// Пересоздаёт таблицы и заполняет: администратор, два врача (терапевт 08:00–14:00, хирург 09:00–15:00),
// два пациента. Пароль у всех – PASSWORD
async function resetDb() {
  await sequelize.sync({ force: true });
  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  const user = (email, role, fullName) => User.create({ email, passwordHash, role, fullName });

  const therapist = await Specialty.create({ name: 'Терапевт' });
  const surgeon = await Specialty.create({ name: 'Хирург' });
  const admin = await user('admin@test.by', 'admin', 'Громова Алла Викторовна');
  const doctorUser = await user('doctor@test.by', 'doctor', 'Ковалёва Ирина Сергеевна');
  const doctor2User = await user('doctor2@test.by', 'doctor', 'Козлов Сергей Владимирович');
  const doctor = await Doctor.create({ userId: doctorUser.id, specialtyId: therapist.id, cabinet: '204', workStart: '08:00', workEnd: '14:00' });
  const doctor2 = await Doctor.create({ userId: doctor2User.id, specialtyId: surgeon.id, cabinet: '118', workStart: '09:00', workEnd: '15:00' });
  const patient = await user('patient@test.by', 'patient', 'Петров Иван Александрович');
  const patient2 = await user('patient2@test.by', 'patient', 'Сидорова Анна Викторовна');

  return { admin, doctorUser, doctor2User, doctor, doctor2, patient, patient2, therapist, surgeon };
}

module.exports = { app, request, models, PASSWORD, workday, nextSaturday, auth, resetDb };
