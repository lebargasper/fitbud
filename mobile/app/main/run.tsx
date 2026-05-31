import { useEffect, useState, useRef } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Alert,
} from "react-native";
import { router } from "expo-router";
import { useAuth } from "./_layout";
import {
    startLocationTracking,
    stopLocationTracking,
} from "../../services/locationService";
import {
    startRun,
    stopRun,
    postLocation,
    Run,
} from "../../services/runService";
import { publishLocation } from "../../services/mqttService";

type RunStatus = "idle" | "active" | "finished";

export default function RunScreen() {
    const { userId } = useAuth();

    const [status, setStatus] = useState<RunStatus>("idle");
    const [elapsed, setElapsed] = useState(0);
    const [finishedRun, setFinishedRun] = useState<Run | null>(null);

    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const runIdRef = useRef<string | null>(null);

    useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
            stopLocationTracking();
        };
    }, []);

    const handleStart = async () => {
        if (!userId) return Alert.alert("Error", "User not found");
        try {
            const run = await startRun(userId);
            runIdRef.current = run._id;
            setStatus("active");
            setElapsed(0);
            setFinishedRun(null);

            timerRef.current = setInterval(() => {
                setElapsed((e) => e + 1);
            }, 1000);

            await startLocationTracking(userId, async (payload) => {
                publishLocation(payload);

                if (!runIdRef.current) return;
                try {
                    await postLocation(
                        runIdRef.current,
                        payload.lat,
                        payload.lng,
                        payload.timestamp,
                    );
                } catch (e) {
                    console.error("Location post error:", e);
                }
            });
        } catch (e) {
            Alert.alert("Error", "Could not start run");
            console.error(e);
        }
    };

    const handleStop = async () => {
        if (timerRef.current) clearInterval(timerRef.current);
        stopLocationTracking();

        try {
            const finished = await stopRun(runIdRef.current!);
            setFinishedRun(finished);
            setStatus("finished");
            runIdRef.current = null;
        } catch (e) {
            Alert.alert("Error", "Could not stop run");
            console.error(e);
        }
    };

    const formatTime = (s: number) => {
        const h = Math.floor(s / 3600)
            .toString()
            .padStart(2, "0");
        const m = Math.floor((s % 3600) / 60)
            .toString()
            .padStart(2, "0");
        const sec = (s % 60).toString().padStart(2, "0");
        return `${h}:${m}:${sec}`;
    };

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.title}>Run Tracker</Text>

            {status === "idle" && (
                <View style={styles.card}>
                    <Text style={styles.readyText}>Ready to start?</Text>
                    <TouchableOpacity
                        style={styles.startButton}
                        onPress={handleStart}
                    >
                        <Text style={styles.buttonText}>Start Run</Text>
                    </TouchableOpacity>
                </View>
            )}

            {status === "active" && (
                <View style={styles.card}>
                    <Text style={styles.statusBadgeActive}>ACTIVE</Text>
                    <Text style={styles.timer}>{formatTime(elapsed)}</Text>
                    <Text style={styles.timerLabel}>elapsed time</Text>
                    <TouchableOpacity
                        style={styles.stopButton}
                        onPress={handleStop}
                    >
                        <Text style={styles.buttonText}>Stop Run</Text>
                    </TouchableOpacity>
                </View>
            )}

            {status === "finished" && finishedRun && (
                <View style={styles.card}>
                    <Text style={styles.statusBadgeFinished}>RUN COMPLETE</Text>
                    <View style={styles.summaryRow}>
                        <SummaryItem
                            label="Distance"
                            value={`${(finishedRun.summary.distanceMeters / 1000).toFixed(2)} km`}
                        />
                        <SummaryItem
                            label="Avg Speed"
                            value={`${finishedRun.summary.avgSpeed.toFixed(1)} km/h`}
                        />
                        <SummaryItem
                            label="Duration"
                            value={formatTime(elapsed)}
                        />
                    </View>
                    <TouchableOpacity
                        style={styles.startButton}
                        onPress={handleStart}
                    >
                        <Text style={styles.buttonText}>New Run</Text>
                    </TouchableOpacity>
                </View>
            )}

            <TouchableOpacity
                style={styles.backButton}
                onPress={() => router.back()}
            >
                <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
    return (
        <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{value}</Text>
            <Text style={styles.summaryLabel}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        alignItems: "center",
        backgroundColor: "#fff",
        padding: 24,
        gap: 20,
        paddingTop: 60,
    },
    title: {
        fontSize: 28,
        fontWeight: "700",
        color: "#111",
        alignSelf: "flex-start",
    },
    card: {
        width: "100%",
        backgroundColor: "#f5f5f5",
        borderRadius: 16,
        padding: 24,
        alignItems: "center",
        gap: 16,
        elevation: 2,
    },
    readyText: { fontSize: 18, color: "#666" },
    statusBadgeActive: {
        fontSize: 13,
        fontWeight: "700",
        color: "#16a34a",
        letterSpacing: 1,
    },
    statusBadgeFinished: {
        fontSize: 13,
        fontWeight: "700",
        color: "#2563eb",
        letterSpacing: 1,
    },
    timer: {
        fontSize: 56,
        fontWeight: "700",
        color: "#111",
        fontVariant: ["tabular-nums"],
    },
    timerLabel: { fontSize: 14, color: "#999", marginTop: -12 },
    summaryRow: {
        flexDirection: "row",
        gap: 16,
        justifyContent: "center",
        flexWrap: "wrap",
    },
    summaryItem: { alignItems: "center", minWidth: 80 },
    summaryValue: { fontSize: 20, fontWeight: "700", color: "#111" },
    summaryLabel: { fontSize: 12, color: "#999", marginTop: 2 },
    startButton: {
        backgroundColor: "#16a34a",
        paddingVertical: 14,
        paddingHorizontal: 48,
        borderRadius: 10,
        width: "100%",
        alignItems: "center",
    },
    stopButton: {
        backgroundColor: "#dc2626",
        paddingVertical: 14,
        paddingHorizontal: 48,
        borderRadius: 10,
        width: "100%",
        alignItems: "center",
    },
    buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
    backButton: { alignSelf: "flex-start" },
    backButtonText: { color: "#666", fontSize: 15 },
});
