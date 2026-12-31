var express = require("express");
var router = express.Router();
var analysisController = require("../controllers/analysisController");
const auth = require("../middleware/auth");

router.use(auth);
router.get("/", analysisController.analyze);

module.exports = router;
