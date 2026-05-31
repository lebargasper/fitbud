import { getToken } from "./tokenService";

const BASE_URL = `http://${process.env.EXPO_PUBLIC_BACKEND_IP}:3000`;

export interface Run {
    _id: string;
    userId: string;
    startTime: string;
    endTime: string | null;
    status: "active" | "finished";
    summary: {
        distanceMeters: number;
        avgSpeed: number;
        avgHeartRate: number;
    };
}

async function authHeaders() {
    const token = await getToken();
    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };
}

export async function startRun(userId: string): Promise<Run> {
    const res = await fetch(`${BASE_URL}/run/start`, {
        method: "POST",
        headers: await authHeaders(),
        body: JSON.stringify({ userId }),
    });
    if (!res.ok) throw new Error("Failed to start run");
    return res.json();
}

export async function stopRun(runId: string): Promise<Run> {
    const res = await fetch(`${BASE_URL}/run/${runId}/stop`, {
        method: "POST",
        headers: await authHeaders(),
    });
    if (!res.ok) throw new Error("Failed to stop run");
    return res.json();
}

export async function postLocation(
    runId: string,
    lat: number,
    lng: number,
    timestamp: string,
): Promise<void> {
    const res = await fetch(`${BASE_URL}/run/${runId}/location`, {
        method: "POST",
        headers: await authHeaders(),
        body: JSON.stringify({ lat, lng, timestamp }),
    });
    if (!res.ok) throw new Error("Failed to post location");
}
