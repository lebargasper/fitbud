import * as Location from "expo-location";
import { getToken } from "../services/tokenService";

export interface WeatherData {
    locationKey: string;
    temperature: number;
    feelsLike: number;
    humidity: number;
    weatherText: string;
    weatherIcon: number;
    isDay: boolean;
    wind: {
        speed: number;
        direction: string;
    };
    uvIndex: number;
    fetchedAt: string;
}

export async function requestLocationPermission(): Promise<boolean> {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === "granted";
}

export async function fetchWeatherForCurrentLocation(): Promise<WeatherData | null> {
    const granted = await requestLocationPermission();
    if (!granted) return null;

    const location = await Location.getCurrentPositionAsync({});
    const { latitude, longitude } = location.coords;

    const token = await getToken();

    const response = await fetch(
        `http://${process.env.EXPO_PUBLIC_BACKEND_IP}:3000/weather/location?lat=${latitude}&lon=${longitude}`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );

    if (!response.ok) return null;

    const data = await response.json();
    return data.weather;
}
