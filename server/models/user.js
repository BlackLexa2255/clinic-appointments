const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Пользователь любой роли: пациент, врач или администратор
const User = sequelize.define('User', {
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: { isEmail: true }
  },
  // Хранится только хеш пароля bcrypt
  passwordHash: {
    type: DataTypes.STRING,
    allowNull: false
  },
  role: {
    type: DataTypes.ENUM('patient', 'doctor', 'admin'),
    allowNull: false,
    defaultValue: 'patient'
  },
  fullName: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  // Дату рождения и телефон указывает пациент при регистрации
  birthDate: DataTypes.DATEONLY,
  phone: DataTypes.STRING(20),
  // Счётчик неудачных входов подряд и время, до которого вход закрыт
  failedAttempts: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  lockUntil: DataTypes.DATE
}, {
  tableName: 'users'
});

// Хеш пароля и служебные поля клиенту не отдаются
User.prototype.toSafeJSON = function () {
  const { id, email, role, fullName, birthDate, phone } = this;
  return { id, email, role, fullName, birthDate, phone };
};

module.exports = User;
