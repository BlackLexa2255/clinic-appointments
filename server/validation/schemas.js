const Joi = require('joi');

// Общие правила полей. label() – название поля в сообщении об ошибке
const id = Joi.number().integer().positive();
const fullName = Joi.string().trim().min(3).max(100).label('ФИО');
const email = Joi.string().trim().lowercase().email().label('Email');

// Пароль: не короче 8 символов, минимум одна цифра и один спецсимвол
const password = Joi.string().min(8)
  .pattern(/[0-9]/, 'цифру')
  .pattern(/[^A-Za-zА-Яа-яЁё0-9]/, 'спецсимвол')
  .label('Пароль');

// Дата «ГГГГ-ММ-ДД». День должен существовать: «2026-02-30» после разбора
// превращается в 2 марта и не совпадает с исходной строкой
const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/)
  .custom((value, helpers) => (!isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value)
    ? value
    : helpers.error('any.invalid')))
  .label('Дата');

// Время приёма – начало получасового интервала: «09:00», «09:30»
const time = Joi.string().pattern(/^([01]\d|2[0-3]):(00|30)$/).label('Время');

// Конец приёма позже начала; строки «ЧЧ:ММ» сравниваются как строки
const workHours = (value, helpers) => (value.workEnd > value.workStart
  ? value
  : helpers.message('Конец приёма должен быть позже начала'));

const doctorFields = {
  fullName: fullName.required(),
  specialtyId: id.required().label('Специальность'),
  cabinet: Joi.string().trim().min(1).max(10).required().label('Кабинет'),
  workStart: time.required().label('Начало приёма'),
  workEnd: time.required().label('Конец приёма')
};

const recordFields = {
  complaints: Joi.string().trim().min(2).max(2000).required().label('Жалобы'),
  diagnosis: Joi.string().trim().min(2).max(200).required().label('Диагноз'),
  prescriptions: Joi.string().trim().min(2).max(2000).required().label('Назначения')
};

const status = Joi.string().valid('scheduled', 'completed', 'cancelled').label('Статус');
const complaint = Joi.string().trim().max(500).allow('').label('Жалоба');

module.exports = {
  idParam: Joi.object({ id: id.required() }),

  // Регистрация – только пациент; поле role сюда не входит и будет удалено
  register: Joi.object({
    fullName: fullName.required(),
    email: email.required(),
    password: password.required(),
    birthDate: date.required().label('Дата рождения')
      .custom((value, helpers) => (value >= '1900-01-01' && new Date(value) < new Date()
        ? value
        : helpers.error('any.invalid'))),
    phone: Joi.string().trim().pattern(/^\+?[\d\s()-]{7,20}$/).required().label('Телефон')
  }),
  login: Joi.object({
    email: email.required(),
    password: Joi.string().required().label('Пароль')
  }),

  doctorQuery: Joi.object({
    q: Joi.string().trim().max(100).allow('').label('Поиск'),
    specialtyId: id.label('Специальность')
  }),
  slotsQuery: Joi.object({ date: date.required() }),
  doctorCreate: Joi.object({ ...doctorFields, email: email.required(), password: password.required() })
    .custom(workHours),
  doctorUpdate: Joi.object(doctorFields).custom(workHours),

  appointmentQuery: Joi.object({ date, status, doctorId: id.label('Врач') }),
  appointmentCreate: Joi.object({
    doctorId: id.required().label('Врач'),
    date: date.required(),
    time: time.required(),
    complaint
  }),
  // Все поля необязательны: пациент присылает только { status: 'cancelled' }
  appointmentUpdate: Joi.object({ doctorId: id.label('Врач'), date, time, status, complaint }),

  recordQuery: Joi.object({ patientId: id.label('Пациент') }),
  recordCreate: Joi.object({ appointmentId: id.required().label('Запись на приём'), ...recordFields }),
  recordUpdate: Joi.object(recordFields)
};
