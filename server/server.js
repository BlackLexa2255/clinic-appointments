// Даты и время приёма считаются по Минску; Render по умолчанию работает в UTC
process.env.TZ ||= 'Europe/Minsk';
require('dotenv').config({ quiet: true });

const app = require('./app');
const { sequelize } = require('./models');

const PORT = process.env.PORT || 3000;
const TEN_MINUTES = 10 * 60 * 1000;

async function start() {
  await sequelize.authenticate();
  // Таблицы, которых ещё нет, создаются по моделям
  await sequelize.sync();
  app.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
    if (process.env.RENDER_EXTERNAL_URL) setInterval(heartbeat, TEN_MINUTES);
  });
}

// Раз в 10 минут сервер запрашивает свой /health по внешнему адресу. Это не даёт Render
// усыпить бесплатный сервис (засыпает через 15 минут без запросов), а при успехе
// уходит сигнал в Healthchecks.io: если сигналы пропадут, придёт уведомление в Telegram
async function heartbeat() {
  try {
    const res = await fetch(`${process.env.RENDER_EXTERNAL_URL}/health`);
    if (res.ok && process.env.HEALTHCHECKS_PING_URL) await fetch(process.env.HEALTHCHECKS_PING_URL);
  } catch (err) {
    console.warn('Проверка /health не удалась:', err.message);
  }
}

start().catch((err) => {
  console.error('Не удалось запустить сервер:', err.message);
  process.exit(1);
});
