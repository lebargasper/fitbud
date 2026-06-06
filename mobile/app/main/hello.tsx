import { useEffect, useState } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
} from "react-native";
import { useAuth } from "./_layout";
import { disconnectMQTT, setUserCountListener, getConnectedUsersCount } from "../../services/mqttService";
import {
    fetchWeatherForCurrentLocation,
    WeatherData,
} from "../../services/weatherService";
import { stopLocationTracking } from "../../services/locationService";
import { router } from "expo-router";

function getWeatherEmoji(code: number, isDay: boolean): string {
    if (code === 0) return isDay ? "☀️" : "🌙";
    if (code <= 2) return isDay ? "⛅" : "🌙";
    if (code === 3) return "☁️";
    if (code <= 48) return "🌫️";
    if (code <= 67) return "🌧️";
    if (code <= 77) return "❄️";
    if (code <= 82) return "🌦️";
    if (code <= 99) return "⛈️";
    return "🌡️";
}

export default function Hello() {
    const { logout } = useAuth();
    const [weather, setWeather] = useState<WeatherData | null>(null);
    const [weatherLoading, setWeatherLoading] = useState(true);
    const [weatherError, setWeatherError] = useState(false);
    const [connectedUsers, setConnectedUsers] = useState(0);

    useEffect(() => {
        fetchWeatherForCurrentLocation()
            .then((data) => {
                setWeather(data);
                if (!data) setWeatherError(true);
            })
            .catch(() => setWeatherError(true))
            .finally(() => setWeatherLoading(false));
    }, []);

    useEffect(() => {
    setUserCountListener((count) => {
        setConnectedUsers(count);
    });

    setConnectedUsers(getConnectedUsersCount());

    return () => {
        setUserCountListener(() => {});
    };
}, []);

    const handleLogout = async () => {
        disconnectMQTT();
        stopLocationTracking();
        await logout();
    };

    return (
        <View style={styles.container}>
            <View style={styles.weatherCard}>
                {weatherLoading ? (
                    <ActivityIndicator size="small" color="#111" />
                ) : weatherError || !weather ? (
                    <Text style={styles.weatherError}>
                        Could not load weather
                    </Text>
                ) : (
                    <>
                        <Text style={styles.weatherIcon}>
                            {getWeatherEmoji(
                                weather.weatherIcon,
                                weather.isDay,
                            )}
                        </Text>
                        <Text style={styles.weatherTemp}>
                            {Math.round(weather.temperature)}°C
                        </Text>
                        <Text style={styles.weatherDesc}>
                            {weather.weatherText}
                        </Text>
                        <View style={styles.weatherRow}>
                            <Text style={styles.weatherDetail}>
                                Humidity: {weather.humidity}%
                            </Text>
                            <Text style={styles.weatherDetail}>
                                Wind: {weather.wind.speed} km/h
                            </Text>
                            <Text style={styles.weatherDetail}>
                                Temperature feels like{" "}
                                {Math.round(weather.feelsLike)}°C
                            </Text>
                        </View>
                        {weather.uvIndex > 5 && (
                            <Text style={styles.weatherWarning}>
                                High UV index ({weather.uvIndex}) — wear
                                sunscreen
                            </Text>
                        )}
                    </>
                )}
            </View>

            <Text style={{ fontSize: 16, fontWeight: "600" }}>
                Connected users: {connectedUsers}
            </Text>

            <TouchableOpacity
                style={styles.button}
                onPress={() => router.push("../main/run")}
            >
                <Text style={styles.buttonText}>Start a Run</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.button} onPress={handleLogout}>
                <Text style={styles.buttonText}>Log Out</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#fff",
        gap: 20,
        padding: 24,
    },
    weatherCard: {
        width: "100%",
        backgroundColor: "#f5f5f5",
        borderRadius: 16,
        padding: 24,
        alignItems: "center",
        gap: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    weatherIcon: {
        fontSize: 56,
    },
    weatherTemp: {
        fontSize: 42,
        fontWeight: "700",
        color: "#111",
    },
    weatherDesc: {
        fontSize: 16,
        color: "#666",
        marginBottom: 8,
    },
    weatherRow: {
        flexDirection: "row",
        gap: 16,
        flexWrap: "wrap",
        justifyContent: "center",
    },
    weatherDetail: {
        fontSize: 14,
        color: "#444",
    },
    weatherWarning: {
        marginTop: 8,
        fontSize: 13,
        color: "#b45309",
        backgroundColor: "#fef3c7",
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        textAlign: "center",
    },
    weatherError: {
        color: "#999",
        fontSize: 14,
    },
    button: {
        backgroundColor: "#111",
        paddingVertical: 12,
        paddingHorizontal: 32,
        borderRadius: 10,
    },
    buttonText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "600",
    },
});
