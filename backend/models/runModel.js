var mongoose = require("mongoose");
var Schema = mongoose.Schema;

var runchema = new Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        startTime: {
            type: Date,
            default: Date.now,
        },

        endTime: {
            type: Date,
            default: null,
        },

        status: {
            type: String,
            enum: ["active", "finished"],
            default: "active",
        },

        summary: {
            distanceMeters: {
                type: Number,
                default: 0,
            },
            avgSpeed: {
                type: Number,
                default: 0,
            },
            avgHeartRate: {
                type: Number,
                default: 0,
            },
        },
        route: [{
            lat: Number,
            lng: Number,
            timestamp: Date,
        }]
    },
    {
        timestamps: true,
    },
);

runchema.index({ userId: 1, startTime: -1, _id: -1 });

module.exports = mongoose.model("run", runchema);
