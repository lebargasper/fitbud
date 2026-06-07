import mqtt from "mqtt";
import { Buffer } from "buffer";
import type { LocationPayload } from "./locationService";

const LOCAL_IP = process.env.EXPO_PUBLIC_BACKEND_IP || "111.111.111.111";

let currentUserId: string = "";
let statusTopic: string = "";

let client: mqtt.MqttClient | null = null;
let heartbeatInterval: ReturnType<typeof setInterval> | null = null;
let onConnectedCallback: (() => void) | null = null;

const onlineUsers = new Set<string>();
export const getConnectedUsersCount = () => onlineUsers.size;
let onUserCountChange: ((count: number) => void) | null = null;

export const setUserCountListener = (cb: (count: number) => void) => {
    onUserCountChange = cb;
};

let lastUserCount = -1;

export const connectMQTT = (userId: string, onConnected?: () => void) => {
    if (client) return;

    onConnectedCallback = onConnected ?? null;
    currentUserId = userId;
    statusTopic = `fitbud/users/${currentUserId}/status`;
    const brokerUrl = `ws://${LOCAL_IP}:9001`;

    console.log(`MQTT: Povezovanje na ${brokerUrl}...`);

    // Definiranje Last Will (LWT) sporočila
    const lwtPayload = {
        user_id: currentUserId,
        status: "offline",
        timestamp: new Date().toISOString(),
        message: "Device disconnected unexpectedly",
    };

    client = mqtt.connect(brokerUrl, {
        clientId: `expo-${currentUserId}-${Math.random().toString(16).substr(2, 8)}`,
        keepalive: 30,
        clean: true,
        reconnectPeriod: 5000, // Poskusi znova vsakih 5s, če pade povezava
        will: {
            topic: statusTopic,
            payload: Buffer.from(JSON.stringify(lwtPayload)),
            qos: 1,
            retain: true,
        },
    });

    client.on("connect", () => {
        sendHeartbeat();

        if (heartbeatInterval) clearInterval(heartbeatInterval);
        heartbeatInterval = setInterval(() => sendHeartbeat(), 30000);

        client?.subscribe("fitbud/users/+/status", (err) => {
            if (err) {
                console.error("Subscribe error:", err);
            }

            setTimeout(() => {
                onUserCountChange?.(onlineUsers.size);
            }, 300);
        });

        if (onConnectedCallback !== null) {
            (onConnectedCallback as () => void)();
        }
    });

    client.on("message", (topic, message) => {
        try {
            const payload = JSON.parse(message.toString());

            const userId = payload.user_id;
            const status = payload.status;

            if (!userId) return;

            if (status === "online") {
                onlineUsers.add(userId);
            } else if (status === "offline") {
                onlineUsers.delete(userId);
            }

            updateUserCount();
        } catch (e) {
            console.error("MQTT parse error:", e);
        }
    });

    client.on("error", (err) => {
        console.error("MQTT Napaka:", err);
    });

    client.on("close", () => {
        console.log("MQTT Povezava zaprta.");
    });
};

const updateUserCount = () => {
    const count = onlineUsers.size;

    if (count === lastUserCount) return;

    lastUserCount = count;

    console.log("Connected users:", count);
    onUserCountChange?.(count);
};

const sendHeartbeat = () => {
    if (!client || !client.connected) return;

    const heartbeatPayload = {
        user_id: currentUserId,
        status: "online",
        timestamp: new Date().toISOString(),
        message: "Device is active",
    };

    client.publish(
        statusTopic,
        JSON.stringify(heartbeatPayload),
        { qos: 1, retain: true },
        (err) => {
            if (!err) {
                console.log("MQTT: Heartbeat uspešno poslan.");
            } else {
                console.error("MQTT: Napaka pri pošiljanju heartbeata", err);
            }
        },
    );
};

const LOCATION_TOPIC = (userId: string) => `fitbud/users/${userId}/location`;

export const publishLocation = (payload: LocationPayload): void => {
    if (!client || !client.connected) return;

    client.publish(
        LOCATION_TOPIC(payload.user_id),
        JSON.stringify(payload),
        { qos: 0, retain: false },
        (err) => {
            if (err) console.error("MQTT: Napaka pri pošiljanju lokacije", err);
        },
    );
};

export const disconnectMQTT = () => {
    if (heartbeatInterval) clearInterval(heartbeatInterval);

    if (client && client.connected) {
        const offlinePayload = {
            user_id: currentUserId,
            status: "offline",
            timestamp: new Date().toISOString(),
            message: "User logged out",
        };

        client.publish(
            statusTopic,
            JSON.stringify(offlinePayload),
            { qos: 1, retain: true },
            (err) => {
                if (err) {
                    console.error("Logout offline publish error:", err);
                }
                
                onlineUsers.delete(currentUserId);
                lastUserCount = -1;

                client?.end();
                client = null;
                console.log("MQTT: Client logged out properly.");
            }
        );
    } else {
        onlineUsers.delete(currentUserId);
        lastUserCount = -1;

        if (client) {
            client.end();
            client = null;
        }
    }
};
