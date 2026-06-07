var mongoose = require("mongoose");
var Schema = mongoose.Schema;

var calorieSchema = new Schema(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "user",
            required: true,
        },
        date: {
            type: String,
            required: true,
        },
        breakfast: {
            type: Number,
            default: 0,
        },
        lunch: {
            type: Number,
            default: 0,
        },
        dinner: {
            type: Number,
            default: 0,
        },
        snack: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

calorieSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("calorie", calorieSchema);