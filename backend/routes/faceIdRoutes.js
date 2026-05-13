var express = require("express");
var router = express.Router();
var faceIdController = require("../controllers/faceIdController.js");

/*
 * GET
 */
router.get("/", faceIdController.list);

/*
 * GET
 */
router.get("/:id", faceIdController.show);

/*
 * POST
 */
router.post("/", faceIdController.create);

/*
 * PUT
 */
router.put("/:id", faceIdController.update);

/*
 * DELETE
 */
router.delete("/:id", faceIdController.remove);

module.exports = router;
