var mongoose = require("mongoose");
var Schema = mongoose.Schema;

var weatherSchema = new Schema(
    {
        locationKey: { type: String, required: true },
        lat: { type: Number, required: true },
        lon: { type: Number, required: true },
        temperature: { type: Number },
        feelsLike: { type: Number },
        humidity: { type: Number },
        weatherText: { type: String },
        weatherIcon: { type: Number },
        isDay: { type: Boolean },
        wind: {
            speed: { type: Number },
            direction: { type: String },
        },
        uvIndex: { type: Number },
        fetchedAt: { type: Date, default: Date.now },
    },
    { timestamps: true },
);

module.exports = mongoose.model("weather", weatherSchema);
