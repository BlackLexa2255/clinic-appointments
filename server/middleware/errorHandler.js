// Обработчик несуществующих маршрутов
function notFound(req, res) {
  res.status(404).json({ error: 'Маршрут не найден' });
}

// Общий обработчик ошибок. Express 5 сам передаёт сюда ошибки из async-обработчиков,
// поэтому в контроллерах нет try/catch
function errorHandler(err, req, res, next) {
  // Ограничения базы срабатывают, если две операции пришли одновременно и обе прошли проверки
  // в контроллере: например, два пациента записываются на одно время
  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({ error: 'Такие данные уже есть: время занято или email уже зарегистрирован' });
  }
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(409).json({ error: 'Операция невозможна: есть связанные записи' });
  }
  // Ошибки разбора тела запроса (не JSON, слишком большой объём) – ошибка клиента
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: 'Некорректный запрос' });
  }
  console.error('[ERROR]', err.name, err.message);
  // В продакшене клиент получает общее сообщение, подробности остаются в логах сервера
  const isProduction = process.env.NODE_ENV === 'production';
  res.status(500).json({ error: isProduction ? 'Внутренняя ошибка сервера' : `${err.name}: ${err.message}` });
}

module.exports = { notFound, errorHandler };
