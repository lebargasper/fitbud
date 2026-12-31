const RunModel = require("../models/runModel");

function addRoutePoint(runFilter, point) {
    return RunModel.findOneAndUpdate(
        {
            ...runFilter,
            status: "active",
            "route.timestamp": { $ne: point.timestamp },
        },
        { $push: { route: point } },
        { new: true },
    );
}

module.exports = { addRoutePoint };
