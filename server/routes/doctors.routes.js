const express = require('express');
const controller = require('../controllers/doctors.controller');
const { authenticate, allowRoles } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const schemas = require('../validation/schemas');

const router = express.Router();
const id = validate(schemas.idParam, 'params');
const adminOnly = [authenticate, allowRoles('admin')];

// Просмотр врачей и свободного времени открыт всем, изменения – только администратору
router.get('/', validate(schemas.doctorQuery, 'query'), controller.list);
router.get('/:id', id, controller.getOne);
router.get('/:id/slots', id, validate(schemas.slotsQuery, 'query'), controller.slots);
router.post('/', adminOnly, validate(schemas.doctorCreate), controller.create);
router.put('/:id', adminOnly, id, validate(schemas.doctorUpdate), controller.update);
router.delete('/:id', adminOnly, id, controller.remove);

module.exports = router;
