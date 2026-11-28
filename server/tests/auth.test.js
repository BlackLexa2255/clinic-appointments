const { app, request, models, PASSWORD, resetDb } = require('./helpers');

const newPatient = {
  fullName: 'Орлова Дарья Павловна',
  email: 'orlova@test.by',
  password: 'Patient#2026',
  birthDate: '2003-10-11',
  phone: '+375 44 152-63-97'
};

beforeAll(resetDb);
afterAll(() => models.sequelize.close());

describe('аутентификация', () => {
  test('регистрация пациента – 201 и токен', async () => {
    const res = await request(app).post('/api/auth/register').send(newPatient);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toMatchObject({ email: 'orlova@test.by', role: 'patient' });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('поле role при регистрации игнорируется – создаётся пациент', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ ...newPatient, email: 'hacker@test.by', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('patient');
  });

  test('повторная регистрация с тем же email – 409', async () => {
    const res = await request(app).post('/api/auth/register').send(newPatient);
    expect(res.status).toBe(409);
  });

  test('слабый пароль – 400 с сообщением на русском', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ ...newPatient, email: 'weak@test.by', password: 'password' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Пароль/);
  });

  test('вход с верным паролем – 200, токен и данные пользователя', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'doctor@test.by', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('doctor');
  });

  test('вход с неверным паролем – 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'doctor@test.by', password: 'Wrong#2026' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Неверный email или пароль');
  });

  test('после 5 неудачных входов – 423 даже с верным паролем', async () => {
    for (let i = 0; i < 5; i++) {
      await request(app).post('/api/auth/login').send({ email: 'patient@test.by', password: 'Wrong#2026' });
    }
    const res = await request(app).post('/api/auth/login').send({ email: 'patient@test.by', password: PASSWORD });
    expect(res.status).toBe(423);
  });

  test('GET /api/auth/me без токена – 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me с испорченным токеном – 401', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi');
    expect(res.status).toBe(401);
  });
});
