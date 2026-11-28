const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../models');

const MAX_ATTEMPTS = Number(process.env.MAX_FAILED_ATTEMPTS || 5);
const LOCK_MINUTES = Number(process.env.LOCK_TIME_MINUTES || 15);

// В токене только id и роль; срок действия – рабочая смена (8 часов)
function makeToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h'
  });
}

// Регистрируются только пациенты: роль задаёт сервер. После регистрации
// сразу выдаётся токен, чтобы не нужно было входить второй раз
async function register(req, res) {
  const { password, ...data } = req.body;
  if (await User.findOne({ where: { email: data.email } })) {
    return res.status(409).json({ error: 'Пользователь с таким email уже зарегистрирован' });
  }
  // Пароль хранится только в виде хеша bcrypt (10 раундов)
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ ...data, passwordHash, role: 'patient' });
  res.status(201).json({ token: makeToken(user), user: user.toSafeJSON() });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ where: { email } });

  // Одно сообщение для неизвестного email и неверного пароля,
  // чтобы нельзя было узнать, какие адреса зарегистрированы
  if (!user) {
    return res.status(401).json({ error: 'Неверный email или пароль' });
  }
  if (user.lockUntil && user.lockUntil > new Date()) {
    return res.status(423).json({ error: `Вход заблокирован на ${LOCK_MINUTES} минут после ${MAX_ATTEMPTS} неудачных попыток` });
  }

  if (!(await bcrypt.compare(password, user.passwordHash))) {
    // После MAX_ATTEMPTS неудач подряд вход закрывается на LOCK_MINUTES минут
    user.failedAttempts += 1;
    if (user.failedAttempts >= MAX_ATTEMPTS) {
      user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
      user.failedAttempts = 0;
    }
    await user.save();
    return res.status(401).json({ error: 'Неверный email или пароль' });
  }

  await user.update({ failedAttempts: 0, lockUntil: null });
  res.json({ token: makeToken(user), user: user.toSafeJSON() });
}

function me(req, res) {
  res.json(req.user.toSafeJSON());
}

module.exports = { register, login, me };
