const express = require('express');
const controller = require('../controllers/records.controller');
const { authenticate, allowRoles } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const schemas = require('../validation/schemas');

const router = express.Router();
const id = validate(schemas.idParam, 'params');

// Медкарту заполняет и изменяет врач, удаляет администратор
router.use(authenticate);
router.get('/', validate(schemas.recordQuery, 'query'), controller.list);
router.get('/:id', id, controller.getOne);
router.post('/', allowRoles('doctor'), validate(schemas.recordCreate), controller.create);
router.put('/:id', allowRoles('doctor'), id, validate(schemas.recordUpdate), controller.update);
router.delete('/:id', allowRoles('admin'), id, controller.remove);

module.exports = router;
