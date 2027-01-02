var RunModel = require("../models/runModel");
var mpiService = require("../services/mpiService");

module.exports = {
    analyze: async function (req, res) {
        const abort = new AbortController();
        res.once("close", () => abort.abort());
        res.set("Cache-Control", "no-store");

        try {
            const runs = await RunModel.find({
                userId: req.user.userId,
                status: "finished",
            })
                .select("startTime endTime route.lat route.lng route.timestamp")
                .lean();

            if (abort.signal.aborted) return;
            const result = await mpiService.analyzeRuns(runs, abort.signal);
            return res.json(result);
        } catch (err) {
            if (abort.signal.aborted) return;
            console.error(err.message);
            return res.status(500).json({
                message: "Error when analyzing runs.",
            });
        }
    },
};
