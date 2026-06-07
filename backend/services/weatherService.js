var WeatherModel = require("../models/weatherModel.js");
var weatherScraper = require("../scrapers/weatherScraper.js");

var CACHE_MINUTES = 30;

function getWeatherForLocation(lat, lon) {
    var cutoff = new Date(Date.now() - CACHE_MINUTES * 60 * 1000);

    return WeatherModel.findOne({
        lat: lat,
        lon: lon,
        fetchedAt: { $gte: cutoff },
    })
        .sort({ fetchedAt: -1 })
        .then(function (cached) {
            if (cached) return cached;

            return weatherScraper
                .fetchWeatherByCoords(lat, lon)
                .then(function (data) {
                    return WeatherModel.create(
                        Object.assign({}, data, { lat: lat, lon: lon }),
                    );
                });
        });
}

module.exports = { getWeatherForLocation };
