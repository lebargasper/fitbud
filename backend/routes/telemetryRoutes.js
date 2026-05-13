var express = require('express');
var router = express.Router();
var telemetryController = require('../controllers/telemetryController.js');

/*
 * GET
 */
router.get('/', telemetryController.list);

/*
 * GET
 */
router.get('/:id', telemetryController.show);

/*
 * POST
 */
router.post('/', telemetryController.create);

/*
 * PUT
 */
router.put('/:id', telemetryController.update);

/*
 * DELETE
 */
router.delete('/:id', telemetryController.remove);

module.exports = router;
