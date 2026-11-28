const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { sequelize } = require('./models');
const { apiLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// На Render перед приложением три прокси (Cloudflare и два внутренних узла Render):
// без этой настройки req.ip был бы адресом прокси, и ограничитель считал бы всех клиентов одним
app.set('trust proxy', 3);

// Заголовки безопасности: Content-Security-Policy, X-Frame-Options, X-Content-Type-Options и другие
app.use(helmet());

// Запросы со страниц в браузере разрешены только с адресов из белого списка
const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').filter(Boolean);
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : false }));

// Ограничение размера тела запроса – защита от отправки больших объёмов данных
app.use(express.json({ limit: '10kb' }));

// Проверка работоспособности: сервер отвечает и база данных доступна.
// Объявлена до ограничителя частоты: её регулярно запрашивает сам сервер
app.get('/health', async (req, res) => {
  try {
    await sequelize.authenticate();
    res.json({ status: 'ok', db: 'ok' });
  } catch {
    res.status(503).json({ status: 'error', db: 'unavailable' });
  }
});

app.get('/', (req, res) => {
  res.json({ service: 'Сервис записи на приём к врачу', api: '/api', health: '/health' });
});

app.use('/api', apiLimiter);
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/specialties', require('./routes/specialties.routes'));
app.use('/api/doctors', require('./routes/doctors.routes'));
app.use('/api/appointments', require('./routes/appointments.routes'));
app.use('/api/records', require('./routes/records.routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
