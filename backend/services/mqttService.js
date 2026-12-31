const mqtt = require("mqtt");
const RunModel = require("../models/runModel");
const { addRoutePoint } = require("./routeService");

const LOCAL_IP = process.env.MQTT_BROKER_IP || "mqtt-broker";
const brokerUrl = `mqtt://${LOCAL_IP}:1883`;

function haversineDistance(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function initMQTT() {
    const client = mqtt.connect(brokerUrl, {
        clientId: `fitbud-backend-${Math.random().toString(16).substr(2, 8)}`,
        clean: true,
        reconnectPeriod: 5000,
    });

    client.on("connect", () => {
        console.log("Backend MQTT povezan");
        client.subscribe("fitbud/users/+/location", { qos: 0 });
    });

    client.on("message", async (topic, message) => {
        try {
            const data = JSON.parse(message.toString());
            const { user_id, lat, lng, timestamp } = data;

            // Najdi aktiven run za tega userja
            const activeRun = await RunModel.findOne({
                userId: user_id,
                status: "active",
            }).sort({ startTime: -1 });

            if (!activeRun) return;

            const run = await addRoutePoint(
                { _id: activeRun._id },
                {
                    lat,
                    lng,
                    timestamp: timestamp ? new Date(timestamp) : new Date(),
                },
            );

            if (!run) return; // Točka je že shranjena (prišla po HTTP)

            console.log(`Lokacija shranjena za run ${run._id} (${run.route.length} točk)`);
        } catch (err) {
            console.error("MQTT message napaka:", err);
        }
    });

    client.on("error", (err) => console.error("Backend MQTT napaka:", err));
    client.on("close", () => console.log("Backend MQTT povezava zaprta"));
}

module.exports = { initMQTT };