const jwt = require('jsonwebtoken');
const { User, Doctor } = require('../models');

// Проверка JWT из заголовка Authorization: Bearer <токен>.
// Пользователь читается из базы, поэтому удалённая учётная запись сразу теряет доступ.
// У врача вместе с пользователем загружается карточка: req.user.doctor.id нужен контроллерам
async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Требуется вход в систему' });
  }
  let payload;
  try {
    payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Сеанс истёк или токен недействителен, войдите снова' });
  }
  req.user = await User.findByPk(payload.id, { include: { model: Doctor, as: 'doctor' } });
  if (!req.user) {
    return res.status(401).json({ error: 'Требуется вход в систему' });
  }
  next();
}

// Доступ только для перечисленных ролей, например allowRoles('patient', 'admin').
// Подключается после authenticate
function allowRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Недостаточно прав' });
    }
    next();
  };
}

module.exports = { authenticate, allowRoles };
