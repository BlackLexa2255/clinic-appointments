const { Sequelize } = require('sequelize');

// Строка подключения хранится в .env и в репозиторий не попадает.
// Тесты работают с отдельной базой, чтобы не стирать рабочие данные
const url = process.env.NODE_ENV === 'test'
  ? process.env.TEST_DATABASE_URL || 'postgres://localhost:5432/clinic_kp_test'
  : process.env.DATABASE_URL;

const sequelize = new Sequelize(url, {
  dialect: 'postgres',
  logging: false,
  // В базе имена столбцов в snake_case (password_hash), в коде – camelCase (passwordHash)
  define: { underscored: true }
});

module.exports = sequelize;
