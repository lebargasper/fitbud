import * as Location from "expo-location";
import { requestLocationPermission } from "./weatherService";

let watchSubscription: Location.LocationSubscription | null = null;

// Tip za location payload
export interface LocationPayload {
  user_id: string;
  lat: number;
  lng: number;
  accuracy: number | null;
  timestamp: string;
}

// Enkratna pridobitev lokacije (za weather)
export async function getCurrentLocation(): Promise<{ latitude: number; longitude: number } | null> {
  const granted = await requestLocationPermission();
  if (!granted) return null;

  const location = await Location.getCurrentPositionAsync({});
  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
  };
}

// Kontinuirano sledenje + pošiljanje prek MQTT
export async function startLocationTracking(
  userId: string,
  publishFn: (payload: LocationPayload) => void
): Promise<void> {
  const granted = await requestLocationPermission();
  if (!granted) {
    console.warn("Lokacija zavrnjena");
    return;
  }

  // Ustavi prejšnje sledenje če obstaja
  stopLocationTracking();

  watchSubscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.High,
      timeInterval: 5000,
      distanceInterval: 10,
    },
    (location) => {
      const payload: LocationPayload = {
        user_id: userId,
        lat: location.coords.latitude,
        lng: location.coords.longitude,
        accuracy: location.coords.accuracy,
        timestamp: new Date().toISOString(),
      };
      console.log("📍 Lokacija dobljena:", location.coords);
      publishFn(payload);
    }
  );
}

export function stopLocationTracking(): void {
  if (watchSubscription) {
    watchSubscription.remove();
    watchSubscription = null;
    console.log("Sledenje lokacije ustavljeno.");
  }
}