const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Справочник специальностей врачей, заполняется при начальном заполнении базы
const Specialty = sequelize.define('Specialty', {
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true
  }
}, {
  tableName: 'specialties',
  timestamps: false
});

module.exports = Specialty;
