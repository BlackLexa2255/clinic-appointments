const express = require('express');
const controller = require('../controllers/appointments.controller');
const { authenticate, allowRoles } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const schemas = require('../validation/schemas');

const router = express.Router();
const id = validate(schemas.idParam, 'params');

// Все маршруты – только после входа; что именно видит пользователь, решает контроллер
router.use(authenticate);
router.get('/', validate(schemas.appointmentQuery, 'query'), controller.list);
router.get('/:id', id, controller.getOne);
router.post('/', allowRoles('patient'), validate(schemas.appointmentCreate), controller.create);
router.put('/:id', allowRoles('patient', 'admin'), id, validate(schemas.appointmentUpdate), controller.update);
router.delete('/:id', allowRoles('admin'), id, controller.remove);

module.exports = router;
