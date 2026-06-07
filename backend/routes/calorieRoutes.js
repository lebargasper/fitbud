var express = require("express");
var router = express.Router();
var Calorie = require("../models/calorieModel");
var jwt = require("jsonwebtoken");

router.get("/calories/:date", async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) return res.status(401).json({ error: "Ni avtorizacijske glave" });

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userId = decoded._id || decoded.id;

        let log = await Calorie.findOne({ userId: userId, date: req.params.date });
        if (!log) {
            log = { breakfast: 0, lunch: 0, dinner: 0, snack: 0, date: req.params.date };
        }
        res.json(log);
    } catch (err) {
        res.status(401).json({ error: "Težava z žetonom: " + err.message });
    }
});

router.post("/calories", async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) return res.status(401).json({ error: "Ni avtorizacijske glave" });

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userId = decoded._id || decoded.id;

        const { date, meal, calories } = req.body;
        
        if (!["breakfast", "lunch", "dinner", "snack"].includes(meal)) {
            return res.status(400).json({ error: "Neveljaven obrok" });
        }

        const updateData = {};
        updateData[meal] = Number(calories) || 0;

        const log = await Calorie.findOneAndUpdate(
            { userId: userId, date: date },
            { $set: updateData },
            { new: true, upsert: true }
        );
        res.json(log);
    } catch (err) {
        res.status(401).json({ error: "Težava z žetonom: " + err.message });
    }
});

module.exports = router;