const { app, request, models, workday, auth, resetDb } = require('./helpers');

let data;
let past;
let record;
const fields = { complaints: 'Кашель, температура 37,8 °C', diagnosis: 'Острый бронхит', prescriptions: 'Амброксол 30 мг 3 раза в день' };

beforeAll(async () => {
  data = await resetDb();
  past = await models.Appointment.create({ patientId: data.patient.id, doctorId: data.doctor.id, date: workday(-1), time: '09:00' });
});
afterAll(() => models.sequelize.close());

describe('модуль «Электронная медицинская карта»', () => {
  test('врач заполняет медкарту по своему приёму – 201, приём завершён', async () => {
    const res = await request(app).post('/api/records').set(auth(data.doctorUser))
      .send({ appointmentId: past.id, ...fields });
    expect(res.status).toBe(201);
    expect(res.body.appointment.ticketCode).toMatch(/^T-\d{4}-\d{4}$/);
    expect((await past.reload()).status).toBe('completed');
    record = res.body;
  });

  test('вторая запись по тому же приёму – 409', async () => {
    const res = await request(app).post('/api/records').set(auth(data.doctorUser))
      .send({ appointmentId: past.id, ...fields });
    expect(res.status).toBe(409);
  });

  test('по приёму другого врача – 403', async () => {
    const res = await request(app).post('/api/records').set(auth(data.doctor2User))
      .send({ appointmentId: past.id, ...fields });
    expect(res.status).toBe(403);
  });

  test('по приёму, который ещё не наступил, – 409', async () => {
    const future = await models.Appointment.create({ patientId: data.patient2.id, doctorId: data.doctor.id, date: workday(2), time: '10:00' });
    const res = await request(app).post('/api/records').set(auth(data.doctorUser))
      .send({ appointmentId: future.id, ...fields });
    expect(res.status).toBe(409);
  });

  test('пациент видит только свою медкарту', async () => {
    const own = await request(app).get('/api/records').set(auth(data.patient));
    expect(own.body.map((r) => r.id)).toEqual([record.id]);
    const other = await request(app).get('/api/records').set(auth(data.patient2));
    expect(other.body).toEqual([]);
    const foreign = await request(app).get(`/api/records/${record.id}`).set(auth(data.patient2));
    expect(foreign.status).toBe(403);
  });

  test('врач изменяет запись по своему приёму – 200', async () => {
    const res = await request(app).put(`/api/records/${record.id}`).set(auth(data.doctorUser))
      .send({ ...fields, diagnosis: 'Острый трахеобронхит' });
    expect(res.status).toBe(200);
    expect(res.body.diagnosis).toBe('Острый трахеобронхит');
  });

  test('удаляет запись медкарты администратор – 204, врачу – 403', async () => {
    const byDoctor = await request(app).delete(`/api/records/${record.id}`).set(auth(data.doctorUser));
    expect(byDoctor.status).toBe(403);
    const byAdmin = await request(app).delete(`/api/records/${record.id}`).set(auth(data.admin));
    expect(byAdmin.status).toBe(204);
  });
});
