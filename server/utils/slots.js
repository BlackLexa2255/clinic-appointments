const { Op } = require('sequelize');
const { Appointment } = require('../models');

// Сервер работает с часовым поясом TZ=Europe/Minsk, поэтому «сегодня» и «сейчас» – минские
const pad = (n) => String(n).padStart(2, '0');
const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

// Сегодняшняя дата «ГГГГ-ММ-ДД» и текущее время «ЧЧ:ММ»
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function nowTime() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Понедельник–пятница. Строка «ГГГГ-ММ-ДД» разбирается как полночь UTC, поэтому берётся getUTCDay
function isWorkday(date) {
  const day = new Date(date).getUTCDay();
  return day >= 1 && day <= 5;
}

// Сетка приёма по 30 минут: с 08:00 до 10:00 – 08:00, 08:30, 09:00, 09:30
function makeSlots(workStart, workEnd) {
  const slots = [];
  for (let m = toMinutes(workStart); m + 30 <= toMinutes(workEnd); m += 30) {
    slots.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  }
  return slots;
}

// Даты и время в формате «ГГГГ-ММ-ДД» и «ЧЧ:ММ» можно сравнивать как строки
function isPast(date, time) {
  return date < today() || (date === today() && time <= nowTime());
}

// Можно ли записаться к врачу на эту дату и время. Возвращает null, если можно,
// иначе { status, error } для ответа клиенту
async function checkSlot(doctor, date, time) {
  if (!isWorkday(date)) {
    return { status: 400, error: 'Приём ведётся только с понедельника по пятницу' };
  }
  if (!makeSlots(doctor.workStart, doctor.workEnd).includes(time)) {
    return { status: 400, error: `Врач принимает с ${doctor.workStart} до ${doctor.workEnd}, запись – каждые 30 минут` };
  }
  if (isPast(date, time)) {
    return { status: 400, error: 'Нельзя записаться на прошедшее время' };
  }
  const busy = await Appointment.findOne({
    where: { doctorId: doctor.id, date, time, status: { [Op.ne]: 'cancelled' } }
  });
  if (busy) {
    return { status: 409, error: 'Это время уже занято, выберите другое' };
  }
  return null;
}

module.exports = { today, isWorkday, makeSlots, isPast, checkSlot };
