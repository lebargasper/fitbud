var mongoose = require("mongoose");
var Schema = mongoose.Schema;

var faceIdSchema = new Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        sessionId: {
            type: String,
            required: true,
        },
        result: {
            detected: { type: Boolean, default: false },
            match: { type: Boolean, default: false },
            confidence: { type: Number, default: null },
        },
        authDecision: {
            type: String,
            enum: ["approved", "rejected", "pending"],
            default: "pending",
        },
    },
    { timestamps: true },
);

module.exports = mongoose.model("faceId", faceIdSchema);
