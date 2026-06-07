var express = require("express");
var router = express.Router();
var weatherController = require("../controllers/weatherController.js");

/*
 * GET - vse shranjene vremenske napovedi
 */
router.get("/", weatherController.list);

/*
 * GET - vreme po GPS koordinatah (kliče scraper)
 * ?lat=46.05&lon=14.51
 */
router.get("/location", weatherController.getByLocation);

/*
 * GET - posamezen zapis po ID
 */
router.get("/:id", weatherController.show);

/*
 * POST
 */
router.post("/", weatherController.create);

/*
 * PUT
 */
router.put("/:id", weatherController.update);

/*
 * DELETE
 */
router.delete("/:id", weatherController.remove);

module.exports = router;
