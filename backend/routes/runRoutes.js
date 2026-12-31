var express = require("express");
var router = express.Router();
var runController = require("../controllers/runController.js");
const auth = require("../middleware/auth");

// Vse poti za teke zahtevajo prijavo
router.use(auth);

/*
 * GET
 */
router.get("/", runController.list);

/*
 * GET
 */
router.get("/:id", runController.show);

/*
 * POST
 */
router.post("/start", runController.create);
router.post("/:id/stop", runController.stop);
router.post("/:id/location", runController.location);
/*
 * PUT
 */
router.put("/:id", runController.update);

/*
 * DELETE
 */
router.delete("/:id", runController.remove);

module.exports = router;
