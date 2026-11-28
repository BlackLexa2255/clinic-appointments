const express = require('express');
const { listSpecialties } = require('../controllers/doctors.controller');

const router = express.Router();

// Справочник специальностей открыт всем, в том числе без входа
router.get('/', listSpecialties);

module.exports = router;
