const { app, request, models, PASSWORD, workday, nextSaturday, auth, resetDb } = require('./helpers');

let data;
beforeAll(async () => {
  data = await resetDb();
});
afterAll(() => models.sequelize.close());

describe('модуль «Врачи»', () => {
  test('GET /health – сервер и база доступны', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: 'ok' });
  });

  test('список врачей доступен без входа, отсортирован по ФИО', async () => {
    const res = await request(app).get('/api/doctors');
    expect(res.status).toBe(200);
    expect(res.body.map((d) => d.user.fullName)).toEqual(['Ковалёва Ирина Сергеевна', 'Козлов Сергей Владимирович']);
    expect(res.body[0]).toMatchObject({ cabinet: '204', workStart: '08:00', specialty: { name: 'Терапевт' } });
  });

  test('поиск по части ФИО без учёта регистра и фильтр по специальности', async () => {
    const byName = await request(app).get('/api/doctors').query({ q: 'козл' });
    expect(byName.body).toHaveLength(1);
    expect(byName.body[0].user.fullName).toBe('Козлов Сергей Владимирович');
    const bySpecialty = await request(app).get('/api/doctors').query({ specialtyId: data.therapist.id });
    expect(bySpecialty.body.map((d) => d.id)).toEqual([data.doctor.id]);
  });

  test('карточка несуществующего врача – 404', async () => {
    const res = await request(app).get('/api/doctors/999');
    expect(res.status).toBe(404);
  });

  test('свободное время: занятый интервал отмечен, в выходной – пустой список', async () => {
    const date = workday(1);
    await models.Appointment.create({ patientId: data.patient.id, doctorId: data.doctor.id, date, time: '09:00' });
    const res = await request(app).get(`/api/doctors/${data.doctor.id}/slots`).query({ date });
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(12);
    expect(res.body.find((s) => s.time === '09:00').free).toBe(false);
    expect(res.body.find((s) => s.time === '09:30').free).toBe(true);
    const weekend = await request(app).get(`/api/doctors/${data.doctor.id}/slots`).query({ date: nextSaturday() });
    expect(weekend.body).toEqual([]);
  });

  test('пациент не может добавить врача – 403', async () => {
    const res = await request(app).post('/api/doctors').set(auth(data.patient)).send({});
    expect(res.status).toBe(403);
  });

  let created;
  test('администратор добавляет врача – 201, новый врач может войти', async () => {
    const res = await request(app).post('/api/doctors').set(auth(data.admin)).send({
      fullName: 'Новик Татьяна Михайловна', email: 'novik@test.by', password: PASSWORD,
      specialtyId: data.therapist.id, cabinet: '302', workStart: '08:00', workEnd: '14:00'
    });
    expect(res.status).toBe(201);
    expect(res.body.user.fullName).toBe('Новик Татьяна Михайловна');
    created = res.body;
    const login = await request(app).post('/api/auth/login').send({ email: 'novik@test.by', password: PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('doctor');
  });

  test('администратор изменяет врача – 200, конец приёма раньше начала – 400', async () => {
    const body = { fullName: 'Новик Татьяна Михайловна', specialtyId: data.surgeon.id, cabinet: '303', workStart: '09:00', workEnd: '15:00' };
    const res = await request(app).put(`/api/doctors/${created.id}`).set(auth(data.admin)).send(body);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ cabinet: '303', workEnd: '15:00', specialty: { name: 'Хирург' } });
    const bad = await request(app).put(`/api/doctors/${created.id}`).set(auth(data.admin))
      .send({ ...body, workEnd: '08:00' });
    expect(bad.status).toBe(400);
  });

  test('врача с записями на приём удалить нельзя – 409, без записей – 204', async () => {
    const busy = await request(app).delete(`/api/doctors/${data.doctor.id}`).set(auth(data.admin));
    expect(busy.status).toBe(409);
    const free = await request(app).delete(`/api/doctors/${created.id}`).set(auth(data.admin));
    expect(free.status).toBe(204);
    expect(await models.User.findOne({ where: { email: 'novik@test.by' } })).toBeNull();
  });
});
