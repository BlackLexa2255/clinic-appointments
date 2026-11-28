// Заполнение базы данными для проверки и демонстрации.
// node seed.js – пересоздать таблицы и заполнить заново;
// node seed.js --if-empty – заполнить, только если база пустая (запуск в Docker)
process.env.TZ ||= 'Europe/Minsk';
require('dotenv').config({ quiet: true });

const bcrypt = require('bcrypt');
const { sequelize, User, Specialty, Doctor, Appointment, MedicalRecord } = require('./models');

const SPECIALTIES = ['Терапевт', 'Педиатр', 'Кардиолог', 'Невролог', 'Офтальмолог', 'Оториноларинголог', 'Хирург',
  'Эндокринолог'];

// ФИО, специальность, кабинет, часы приёма, email. Первый врач – тестовая учётная запись
const DOCTORS = [
  ['Ковалёва Ирина Сергеевна', 'Терапевт', '204', '08:00', '14:00', 'doctor@clinic.by'],
  ['Жуков Андрей Викторович', 'Терапевт', '205', '14:00', '20:00', 'zhukov@clinic.by'],
  ['Лисовская Наталья Петровна', 'Педиатр', '112', '08:00', '14:00', 'lisovskaya@clinic.by'],
  ['Мельников Дмитрий Олегович', 'Кардиолог', '310', '09:00', '15:00', 'melnikov@clinic.by'],
  ['Савицкая Ольга Николаевна', 'Невролог', '315', '13:00', '19:00', 'savitskaya@clinic.by'],
  ['Гончаров Павел Игоревич', 'Офтальмолог', '221', '08:00', '13:00', 'goncharov@clinic.by'],
  ['Шевчук Елена Александровна', 'Оториноларинголог', '223', '14:00', '19:00', 'shevchuk@clinic.by'],
  ['Козлов Сергей Владимирович', 'Хирург', '118', '09:00', '15:00', 'kozlov@clinic.by'],
  ['Новик Татьяна Михайловна', 'Эндокринолог', '302', '08:00', '14:00', 'novik@clinic.by'],
  ['Ярошевич Виктор Анатольевич', 'Кардиолог', '311', '14:00', '20:00', 'yaroshevich@clinic.by']
];

// ФИО, дата рождения, телефон, email. Первый пациент – тестовая учётная запись
const PATIENTS = [
  ['Петров Иван Александрович', '1990-04-12', '+375 29 123-45-67', 'patient@clinic.by'],
  ['Сидорова Анна Викторовна', '1985-09-03', '+375 33 210-14-55', 'sidorova@example.com'],
  ['Кузьмич Максим Сергеевич', '2001-01-27', '+375 44 785-02-19', 'kuzmich@example.com'],
  ['Романова Екатерина Игоревна', '1978-06-15', '+375 29 664-31-08', 'romanova@example.com'],
  ['Тарасевич Олег Петрович', '1965-11-30', '+375 25 903-47-62', 'tarasevich@example.com'],
  ['Белова Мария Андреевна', '1996-03-08', '+375 29 418-75-23', 'belova@example.com'],
  ['Климович Артём Дмитриевич', '2015-07-21', '+375 29 530-88-14', 'klimovich@example.com'],
  ['Захарова Светлана Юрьевна', '1972-12-02', '+375 33 357-90-41', 'zakharova@example.com'],
  ['Василевский Николай Иванович', '1958-05-19', '+375 29 701-26-84', 'vasilevsky@example.com'],
  ['Орлова Дарья Павловна', '2003-10-11', '+375 44 152-63-97', 'orlova@example.com']
];

// Пациент и врач – номера в списках выше, день – в рабочих днях от сегодняшнего (см. day).
// У завершённых приёмов есть диагноз и назначения – по ним создаётся запись медкарты
const APPOINTMENTS = [
  [1, 1, -9, '09:00', 'completed', 'Кашель, температура 37,8 °C третий день', 'Острый бронхит',
    'Амброксол 30 мг 3 раза в день 7 дней, обильное питьё, повторный приём через неделю'],
  [1, 4, -6, '10:30', 'completed', 'Повышенное давление по утрам', 'Артериальная гипертензия I степени',
    'Лизиноприл 5 мг утром, измерение давления дважды в день, дневник давления'],
  [1, 6, -3, '08:30', 'completed', 'Сухость и усталость глаз при работе за компьютером', 'Синдром сухого глаза',
    'Увлажняющие капли 4 раза в день, перерыв в работе каждые 40 минут'],
  [2, 1, -8, '11:00', 'completed', 'Боль в горле, слабость', 'Острый фарингит',
    'Полоскание горла, тёплое питьё, освобождение от работы на 3 дня'],
  [3, 8, -7, '09:30', 'completed', 'Боль в правом колене после тренировки', 'Растяжение связок коленного сустава',
    'Покой, холод по 20 минут 3 раза в день, эластичный бинт, ибупрофен 400 мг при боли'],
  [4, 9, -5, '12:00', 'completed', 'Жажда, сухость во рту, утомляемость', 'Подозрение на сахарный диабет 2 типа',
    'Анализ крови на глюкозу и гликированный гемоглобин, повторный приём с результатами'],
  [5, 10, -4, '15:00', 'completed', 'Перебои в работе сердца, одышка при подъёме по лестнице', 'Экстрасистолия',
    'ЭКГ, суточное мониторирование по Холтеру, ограничить кофе'],
  [6, 5, -4, '13:30', 'completed', 'Частые головные боли, плохой сон', 'Головная боль напряжения',
    'Режим сна, прогулки, массаж воротниковой зоны, парацетамол 500 мг при боли'],
  [7, 3, -2, '09:00', 'completed', 'Насморк, температура 38 °C', 'ОРВИ',
    'Промывание носа солевым раствором, жаропонижающее выше 38,5 °C, домашний режим 5 дней'],
  [8, 7, -1, '16:00', 'completed', 'Заложенность и боль в левом ухе', 'Острый средний отит слева',
    'Ушные капли 3 раза в день, сухое тепло, контрольный осмотр через 5 дней'],
  [9, 2, -3, '17:00', 'cancelled', 'Плановый осмотр'],
  [10, 1, -1, '12:30', 'scheduled', 'Головокружение по утрам'],
  [2, 1, 0, '10:00', 'scheduled', 'Повторный приём после фарингита'],
  [9, 1, 0, '11:30', 'scheduled', 'Справка для бассейна'],
  [1, 1, 2, '09:00', 'scheduled', 'Контрольный осмотр после бронхита'],
  [1, 5, 5, '14:30', 'scheduled', 'Онемение пальцев левой руки'],
  [3, 8, 1, '10:00', 'scheduled', 'Контроль после растяжения'],
  [4, 9, 3, '08:30', 'scheduled', 'Результаты анализов'],
  [5, 4, 4, '11:00', 'scheduled', 'Консультация по результатам мониторирования'],
  [6, 6, 6, '09:30', 'scheduled', 'Подбор очков'],
  [8, 7, 4, '15:30', 'scheduled', 'Повторный осмотр уха'],
  [10, 2, 2, '18:00', 'scheduled', 'Боль в пояснице'],
  [7, 3, 7, '08:30', 'cancelled', 'Плановая вакцинация'],
  [9, 10, 8, '16:30', 'scheduled', 'Боль в груди при нагрузке']
];

const isWeekend = (d) => d.getDay() === 0 || d.getDay() === 6;
const format = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Дата в рабочих днях: day(0) – последний рабочий день не позже сегодняшнего, day(-3) – третий
// рабочий день до него, day(2) – второй рабочий день после сегодняшнего. Поэтому данные
// правдоподобны в любой день запуска: прошлые приёмы в прошлом, будущие – в будущем
function day(k) {
  const d = new Date();
  const step = k > 0 ? 1 : -1;
  if (k <= 0) {
    while (isWeekend(d)) d.setDate(d.getDate() - 1);
  }
  for (let i = 0; i < Math.abs(k); i++) {
    do d.setDate(d.getDate() + step); while (isWeekend(d));
  }
  return format(d);
}

async function seed() {
  const ifEmpty = process.argv.includes('--if-empty');
  await sequelize.sync({ force: !ifEmpty });
  if (ifEmpty && await User.count()) {
    console.log('В базе уже есть данные, заполнение пропущено');
    return sequelize.close();
  }

  const hash = (password) => bcrypt.hash(password, 10);
  const [adminHash, doctorHash, patientHash] = await Promise.all([hash('Admin#2026'), hash('Doctor#2026'),
    hash('Patient#2026')]);

  await User.create({ email: 'admin@clinic.by', passwordHash: adminHash, role: 'admin', fullName: 'Громова Алла Викторовна' });

  const specialties = await Specialty.bulkCreate(SPECIALTIES.map((name) => ({ name })));
  const specialtyId = (name) => specialties.find((s) => s.name === name).id;

  const doctors = [];
  for (const [fullName, specialty, cabinet, workStart, workEnd, email] of DOCTORS) {
    const user = await User.create({ email, passwordHash: doctorHash, role: 'doctor', fullName });
    doctors.push(await Doctor.create({ userId: user.id, specialtyId: specialtyId(specialty), cabinet, workStart, workEnd }));
  }

  const patients = [];
  for (const [fullName, birthDate, phone, email] of PATIENTS) {
    patients.push(await User.create({ email, passwordHash: patientHash, role: 'patient', fullName, birthDate, phone }));
  }

  for (const [p, d, k, time, status, complaint, diagnosis, prescriptions] of APPOINTMENTS) {
    const appointment = await Appointment.create({
      patientId: patients[p - 1].id, doctorId: doctors[d - 1].id, date: day(k), time, status, complaint
    });
    if (diagnosis) {
      await MedicalRecord.create({ appointmentId: appointment.id, complaints: complaint, diagnosis, prescriptions });
    }
  }

  console.log(`База заполнена: пользователей ${await User.count()}, врачей ${doctors.length}, `
    + `записей на приём ${APPOINTMENTS.length}, записей медкарты ${await MedicalRecord.count()}`);
  await sequelize.close();
}

seed().catch((err) => {
  console.error('Ошибка заполнения базы:', err.message);
  process.exit(1);
});
