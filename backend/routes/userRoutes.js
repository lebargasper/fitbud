var express = require("express");
var router = express.Router();
var userController = require("../controllers/userController.js");
var auth = require("../middleware/auth");

router.get("/", userController.list);
router.get("/profile", auth, userController.profile);
router.get("/:id", userController.show);

router.post("/register", userController.create);
router.post("/login", userController.login);
router.post("/loginWeb", userController.loginWeb);

router.put("/:id", userController.update);

router.delete("/:id", userController.remove);

module.exports = router;