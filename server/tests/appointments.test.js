const { app, request, models, workday, nextSaturday, auth, resetDb } = require('./helpers');

let data;
let mine;
const date = workday(2);

beforeAll(async () => {
  data = await resetDb();
});
afterAll(() => models.sequelize.close());

describe('модуль «Записи на приём»', () => {
  test('пациент записывается на свободное время – 201 и номер талона', async () => {
    const res = await request(app).post('/api/appointments').set(auth(data.patient))
      .send({ doctorId: data.doctor.id, date, time: '09:00', complaint: 'Кашель' });
    expect(res.status).toBe(201);
    expect(res.body.ticketCode).toMatch(/^T-\d{4}-\d{4}$/);
    expect(res.body).toMatchObject({ status: 'scheduled', time: '09:00', record: null });
    mine = res.body;
  });

  test('то же время у того же врача второй раз не выдаётся – 409', async () => {
    const res = await request(app).post('/api/appointments').set(auth(data.patient2))
      .send({ doctorId: data.doctor.id, date, time: '09:00' });
    expect(res.status).toBe(409);
  });

  test('прошедшая дата, выходной и время вне часов приёма – 400', async () => {
    const send = (body) => request(app).post('/api/appointments').set(auth(data.patient2))
      .send({ doctorId: data.doctor.id, time: '10:00', ...body });
    expect((await send({ date: workday(-1) })).status).toBe(400);
    expect((await send({ date: nextSaturday() })).status).toBe(400);
    expect((await send({ date, time: '16:00' })).status).toBe(400);
  });

  test('без входа – 401', async () => {
    const res = await request(app).get('/api/appointments');
    expect(res.status).toBe(401);
  });

  test('пациент видит только свои записи', async () => {
    await request(app).post('/api/appointments').set(auth(data.patient2))
      .send({ doctorId: data.doctor2.id, date, time: '10:00' });
    const res = await request(app).get('/api/appointments').set(auth(data.patient));
    expect(res.status).toBe(200);
    expect(res.body.map((a) => a.id)).toEqual([mine.id]);
  });

  test('пациент отменяет свою запись – 200, чужую – 403', async () => {
    const other = await models.Appointment.findOne({ where: { patientId: data.patient2.id } });
    const foreign = await request(app).put(`/api/appointments/${other.id}`).set(auth(data.patient))
      .send({ status: 'cancelled' });
    expect(foreign.status).toBe(403);
    const own = await request(app).put(`/api/appointments/${mine.id}`).set(auth(data.patient))
      .send({ status: 'cancelled' });
    expect(own.status).toBe(200);
    expect(own.body.status).toBe('cancelled');
  });

  test('врач видит расписание только к себе на выбранную дату', async () => {
    const res = await request(app).get('/api/appointments').query({ date }).set(auth(data.doctor2User));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].patient.fullName).toBe('Сидорова Анна Викторовна');
  });

  test('администратор переносит запись на другое время – 200', async () => {
    const other = await models.Appointment.findOne({ where: { patientId: data.patient2.id } });
    const res = await request(app).put(`/api/appointments/${other.id}`).set(auth(data.admin))
      .send({ time: '11:30' });
    expect(res.status).toBe(200);
    expect(res.body.time).toBe('11:30');
  });

  test('администратор удаляет запись – 204, запись с медкартой – 409', async () => {
    const past = await models.Appointment.create({
      patientId: data.patient.id, doctorId: data.doctor.id, date: workday(-1), time: '08:00', status: 'completed'
    });
    await models.MedicalRecord.create({ appointmentId: past.id, complaints: 'Кашель', diagnosis: 'ОРВИ', prescriptions: 'Тёплое питьё' });
    const withRecord = await request(app).delete(`/api/appointments/${past.id}`).set(auth(data.admin));
    expect(withRecord.status).toBe(409);
    const res = await request(app).delete(`/api/appointments/${mine.id}`).set(auth(data.admin));
    expect(res.status).toBe(204);
  });
});
