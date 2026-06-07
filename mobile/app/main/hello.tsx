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

function getWorkoutRecommendation(code: number, temp: number): { title: string; desc: string; icon: string } {
    if (code >= 51 || code === 45 || code === 48) {
        if (code <= 67 || code <= 82) {
            return { title: "Vadba v fitnesu / doma", desc: "Zunaj dežuje. Danes raje izpusti tek in naredi trening moči v zaprtem prostoru.", icon: "🏋️" };
        }
        if (code <= 77) {
            return { title: "Trening v zaprtem prostoru", desc: "Zunaj sneži in podlaga je nevarna. Naredi kardio ali jogo kar doma.", icon: "🏠" };
        }
        return { title: "Notranji trening", desc: "Slabo vreme ali nevihta. Ostani na varnem in treniraj z lastno težo.", icon: "⛈️" };
    }

    if (temp < 5) {
        return { title: "Fitnes ali ogrevan prostor", desc: "Premrzlo je za intenzivno vadbo zunaj. Danes izberi ogrevan fitnes.", icon: "🥶" };
    }
    if (temp > 32) {
        return { title: "Klimatiziran prostor ali plavanje", desc: "Vročinski val! Vadba zunaj ni varna. Premakni se v klimatiziran fitnes.", icon: "🥵" };
    }

    if (code <= 3) {
        if (temp >= 15 && temp <= 25) {
            return { title: "Tek ali vadba zunaj", desc: "Popolno vreme za šport na prostem! Izkoristi dan za tek ali obisk calisthenics parka.", icon: "🏃" };
        }
        return { title: "Aktivnost na prostem", desc: "Vreme je primerno za zunanje aktivnosti. Obleci se temperaturi primerno.", icon: "🌳" };
    }

    return { title: "Kombiniran trening", desc: "Vreme je spremenljivo. Prilagodi se razmeram ali izberi fitnes.", icon: "💪" };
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

    const recommendation = weather ? getWorkoutRecommendation(weather.weatherIcon, weather.temperature) : null;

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
                                Feels like: {Math.round(weather.feelsLike)}°C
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

            {!weatherLoading && recommendation && (
                <View style={styles.recommendationCard}>
                    <View style={styles.recHeader}>
                        <Text style={styles.recIcon}>{recommendation.icon}</Text>
                        <Text style={styles.recTitle}>{recommendation.title}</Text>
                    </View>
                    <Text style={styles.recDesc}>{recommendation.desc}</Text>
                </View>
            )}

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
        gap: 16,
        padding: 24,
    },
    weatherCard: {
        width: "100%",
        backgroundColor: "#f5f5f5",
        borderRadius: 16,
        padding: 20,
        alignItems: "center",
        gap: 6,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
        elevation: 2,
    },
    weatherIcon: {
        fontSize: 48,
    },
    weatherTemp: {
        fontSize: 36,
        fontWeight: "700",
        color: "#111",
    },
    weatherDesc: {
        fontSize: 15,
        color: "#666",
        marginBottom: 4,
    },
    weatherRow: {
        flexDirection: "row",
        gap: 12,
        flexWrap: "wrap",
        justifyContent: "center",
    },
    weatherDetail: {
        fontSize: 13,
        color: "#555",
    },
    weatherWarning: {
        marginTop: 6,
        fontSize: 12,
        color: "#b45309",
        backgroundColor: "#fef3c7",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6,
        textAlign: "center",
    },
    weatherError: {
        color: "#999",
        fontSize: 14,
    },
    recommendationCard: {
        width: "100%",
        backgroundColor: "#f0fdf4",
        borderWidth: 1,
        borderColor: "#bbf7d0",
        borderRadius: 16,
        padding: 16,
        gap: 6,
    },
    recHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    recIcon: {
        fontSize: 22,
    },
    recTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: "#166534",
    },
    recDesc: {
        fontSize: 14,
        color: "#1f2937",
        lineHeight: 20,
    },
    button: {
        backgroundColor: "#111",
        paddingVertical: 12,
        paddingHorizontal: 32,
        borderRadius: 10,
        width: "100%",
        alignItems: "center",
    },
    buttonText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "600",
    },
});