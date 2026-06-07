var WeatherModel = require("../models/weatherModel.js");
var weatherService = require("../services/weatherService.js");

/**
 * weatherController.js
 *
 * @description :: Server-side logic for managing weathers.
 */
module.exports = {
    /**
     * weatherController.list()
     */
    list: function (req, res) {
        WeatherModel.find(function (err, weathers) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting weather.",
                    error: err,
                });
            }
            return res.json(weathers);
        });
    },

    /**
     * weatherController.show()
     */
    show: function (req, res) {
        var id = req.params.id;
        WeatherModel.findOne({ _id: id }, function (err, weather) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting weather.",
                    error: err,
                });
            }
            if (!weather) {
                return res.status(404).json({
                    message: "No such weather",
                });
            }
            return res.json(weather);
        });
    },

    /**
     * weatherController.getByLocation()
     * Pokliče scraper z GPS koordinatami, shrani in vrne vreme
     * GET /api/weather/location?lat=46.05&lon=14.51
     */
    getByLocation: function (req, res) {
        var lat = parseFloat(req.query.lat);
        var lon = parseFloat(req.query.lon);

        if (!lat || !lon) {
            return res.status(400).json({
                message: "lat in lon sta obvezna",
            });
        }

        weatherService
            .getWeatherForLocation(lat, lon)
            .then(function (weather) {
                return res.status(200).json({ weather: weather });
            })
            .catch(function (err) {
                return res.status(500).json({
                    message: "Error when fetching weather from AccuWeather.",
                    error: err.message,
                });
            });
    },

    /**
     * weatherController.create()
     */
    create: function (req, res) {
        var weather = new WeatherModel({
            locationKey: req.body.locationKey,
            lat: req.body.lat,
            lon: req.body.lon,
            temperature: req.body.temperature,
            feelsLike: req.body.feelsLike,
            humidity: req.body.humidity,
            weatherText: req.body.weatherText,
            weatherIcon: req.body.weatherIcon,
            isDay: req.body.isDay,
            wind: req.body.wind,
            uvIndex: req.body.uvIndex,
            fetchedAt: req.body.fetchedAt,
        });

        weather.save(function (err, weather) {
            if (err) {
                return res.status(500).json({
                    message: "Error when creating weather",
                    error: err,
                });
            }
            return res.status(201).json(weather);
        });
    },

    /**
     * weatherController.update()
     */
    update: function (req, res) {
        var id = req.params.id;
        WeatherModel.findOne({ _id: id }, function (err, weather) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting weather",
                    error: err,
                });
            }
            if (!weather) {
                return res.status(404).json({
                    message: "No such weather",
                });
            }

            weather.locationKey = req.body.locationKey || weather.locationKey;
            weather.lat = req.body.lat || weather.lat;
            weather.lon = req.body.lon || weather.lon;
            weather.temperature = req.body.temperature || weather.temperature;
            weather.feelsLike = req.body.feelsLike || weather.feelsLike;
            weather.humidity = req.body.humidity || weather.humidity;
            weather.weatherText = req.body.weatherText || weather.weatherText;
            weather.weatherIcon = req.body.weatherIcon || weather.weatherIcon;
            weather.isDay = req.body.isDay || weather.isDay;
            weather.wind = req.body.wind || weather.wind;
            weather.uvIndex = req.body.uvIndex || weather.uvIndex;

            weather.save(function (err, weather) {
                if (err) {
                    return res.status(500).json({
                        message: "Error when updating weather.",
                        error: err,
                    });
                }
                return res.json(weather);
            });
        });
    },

    /**
     * weatherController.remove()
     */
    remove: function (req, res) {
        var id = req.params.id;
        WeatherModel.findByIdAndRemove(id, function (err, weather) {
            if (err) {
                return res.status(500).json({
                    message: "Error when deleting the weather.",
                    error: err,
                });
            }
            return res.status(204).json();
        });
    },
};
