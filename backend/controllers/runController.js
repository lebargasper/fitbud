var RunModel = require("../models/runModel.js");
const { addRoutePoint } = require("../services/routeService");

/**
 * runController.js
 *
 * @description :: Server-side logic for managing runs.
 */

function haversineDistance(lat1, lng1, lat2, lng2) {
    const R = 6371000; // radij zemlje v metrih
    const toRad = (deg) => (deg * Math.PI) / 180;

    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);

    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function calculateSummary(route, startTime, endTime) {
    let distanceMeters = 0;

    for (let i = 1; i < route.length; i++) {
        distanceMeters += haversineDistance(
            route[i - 1].lat, route[i - 1].lng,
            route[i].lat, route[i].lng
        );
    }

    const durationSeconds = (new Date(endTime) - new Date(startTime)) / 1000;
    const avgSpeed = durationSeconds > 0
        ? (distanceMeters / durationSeconds) * 3.6 // m/s → km/h
        : 0;

    return {
        distanceMeters: Math.round(distanceMeters),
        avgSpeed: Math.round(avgSpeed * 10) / 10,
    };
}

module.exports = {
    /**
     * runController.list()
     */
    list: async function (req, res) {
        const filter = { userId: req.user.userId };
        try {
            if (req.query.page === undefined) {
                return res.json(await RunModel.find(filter));
            }

            const page = Number(req.query.page);
            const limit = 15;
            if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(page * limit)) {
                return res.status(400).json({ message: "Invalid page." });
            }
            const [runs, total] = await Promise.all([
                RunModel.find(filter).sort({ startTime: -1, _id: -1 })
                    .skip((page - 1) * limit).limit(limit).lean(),
                RunModel.countDocuments(filter),
            ]);
            return res.json({ runs, total, hasMore: page * limit < total });
        } catch (err) {
            return res.status(500).json({ message: "Error when getting runs." });
        }
    },

    /**
     * runController.show()
     */
    show: function (req, res) {
        var id = req.params.id;

        RunModel.findOne({ _id: id, userId: req.user.userId }, function (err, run) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting run.",
                    error: err,
                });
            }

            if (!run) {
                return res.status(404).json({
                    message: "No such run",
                });
            }

            return res.json(run);
        });
    },

    /**
     * runController.create()
     */
    // POST /run/start
    create: function (req, res) {
        var run = new RunModel({
            userId: req.user.userId,
            startTime: new Date(),
            status: "active",
        });

        run.save(function (err, run) {
            if (err) return res.status(500).json({ message: "Error when creating run", error: err });
            return res.status(201).json(run);
        });
    },

    // POST /run/:id/location
    location: async function (req, res) {
        const { lat, lng, timestamp } = req.body;

        if (!lat || !lng) return res.status(400).json({ message: "lat and lng are required" });

        const filter = { _id: req.params.id, userId: req.user.userId };

        try {
            const saved = await addRoutePoint(filter, {
                lat,
                lng,
                timestamp: timestamp ? new Date(timestamp) : new Date(),
            });
            if (saved) return res.json({ message: "Location saved", points: saved.route.length });

            const run = await RunModel.findOne(filter);
            if (!run) return res.status(404).json({ message: "No such run" });
            if (run.status !== "active") return res.status(400).json({ message: "Run is not active" });

            return res.json({ message: "Location already saved", points: run.route.length });
        } catch (err) {
            return res.status(500).json({ message: "Error when saving location", error: err });
        }
    },

    // POST /run/:id/stop
    stop: function (req, res) {
        RunModel.findOne({ _id: req.params.id, userId: req.user.userId }, function (err, run) {
            if (err) return res.status(500).json({ message: "Error when getting run.", error: err });
            if (!run) return res.status(404).json({ message: "No such run" });
            if (run.status !== "active") return res.status(400).json({ message: "Run already finished" });

            const endTime = new Date();
            const summary = calculateSummary(run.route, run.startTime, endTime);

            run.endTime = endTime;
            run.status = "finished";
            run.summary.distanceMeters = summary.distanceMeters;
            run.summary.avgSpeed = summary.avgSpeed;

            run.save(function (err, run) {
                if (err) return res.status(500).json({ message: "Error when stopping run", error: err });
                return res.json(run);
            });
        });
    },

    /**
     * runController.update()
     */
    update: function (req, res) {
        var id = req.params.id;

        RunModel.findOne({ _id: id, userId: req.user.userId }, function (err, run) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting run",
                    error: err,
                });
            }

            if (!run) {
                return res.status(404).json({
                    message: "No such run",
                });
            }

            run.save(function (err, run) {
                if (err) {
                    return res.status(500).json({
                        message: "Error when updating run.",
                        error: err,
                    });
                }

                return res.json(run);
            });
        });
    },

    /**
     * runController.remove()
     */
    remove: function (req, res) {
        var id = req.params.id;

        RunModel.findOneAndRemove({ _id: id, userId: req.user.userId }, function (err, run) {
            if (err) {
                return res.status(500).json({
                    message: "Error when deleting the run.",
                    error: err,
                });
            }

            if (!run) {
                return res.status(404).json({
                    message: "No such run",
                });
            }

            return res.status(204).json();
        });
    },
};
