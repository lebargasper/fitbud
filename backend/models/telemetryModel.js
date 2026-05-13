var mongoose = require("mongoose");
var Schema = mongoose.Schema;

var telemetrySchema = new Schema(
    {
        runId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Run",
            required: true,
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        timestamp: {
            type: Date,
            default: Date.now,
        },

        gps: {
            lat: Number,
            lon: Number,
            alt: Number,
            speed: Number,
        },

        heartRate: {
            type: Number,
            default: null,
        },

        accelerometer: {
            x: Number,
            y: Number,
            z: Number,
        },
    },
    {
        timestamps: true,
    },
);

module.exports = mongoose.model("telemetry", telemetrySchema);
