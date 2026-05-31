var axios = require("axios");

var BASE_URL = "https://api.open-meteo.com/v1/forecast";

var weatherDescriptions = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Icy fog",
    51: "Light drizzle",
    53: "Drizzle",
    55: "Heavy drizzle",
    61: "Light rain",
    63: "Rain",
    65: "Heavy rain",
    71: "Light snow",
    73: "Snow",
    75: "Heavy snow",
    80: "Rain showers",
    81: "Heavy rain showers",
    95: "Thunderstorm",
    99: "Thunderstorm with hail",
};

async function fetchWeatherByCoords(lat, lon) {
    var response = await axios.get(BASE_URL, {
        params: {
            latitude: lat,
            longitude: lon,
            current: [
                "temperature_2m",
                "apparent_temperature",
                "relative_humidity_2m",
                "weather_code",
                "wind_speed_10m",
                "wind_direction_10m",
                "uv_index",
                "is_day",
            ].join(","),
            wind_speed_unit: "kmh",
            timezone: "auto",
        },
    });

    var current = response.data.current;

    return {
        locationKey: lat + "," + lon,
        temperature: current.temperature_2m,
        feelsLike: current.apparent_temperature,
        humidity: current.relative_humidity_2m,
        weatherText: weatherDescriptions[current.weather_code] || "Unknown",
        weatherIcon: current.weather_code,
        isDay: current.is_day === 1,
        wind: {
            speed: current.wind_speed_10m,
            direction: current.wind_direction_10m + "°",
        },
        uvIndex: current.uv_index,
        fetchedAt: new Date(),
    };
}

module.exports = { fetchWeatherByCoords };
