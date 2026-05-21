import mqtt from 'mqtt';
import { Buffer } from 'buffer';

const LOCAL_IP = process.env.EXPO_PUBLIC_BACKEND_IP || '111.111.111.111'; 

const USER_ID = "user123"; // Tukaj bosta kasneje dinamično vstavila ID iz uspešnega Logina
const STATUS_TOPIC = `fitbud/users/${USER_ID}/status`;

let client: mqtt.MqttClient | null = null;
let heartbeatInterval: NodeJS.Timeout | null = null;

export const connectMQTT = () => {
  if (client) return; // Preprečimo dvojne povezave

  // Povezava preko websockets (ws://) na port 9001
  const brokerUrl = `ws://${LOCAL_IP}:9001`;

  console.log(`MQTT: Povezovanje na ${brokerUrl}...`);

  // Definiranje Last Will (LWT) sporočila
  const lwtPayload = {
    user_id: USER_ID,
    status: "offline",
    timestamp: new Date().toISOString(),
    message: "Device disconnected unexpectedly"
  };

  client = mqtt.connect(brokerUrl, {
    clientId: `expo-${USER_ID}-${Math.random().toString(16).substr(2, 8)}`,
    keepalive: 30,
    clean: true,
    reconnectPeriod: 5000, // Poskusi znova vsakih 5s, če pade povezava
    will: {
      topic: STATUS_TOPIC,
      payload: Buffer.from(JSON.stringify(lwtPayload)),
      qos: 1,
      retain: true
    }
  });

  client.on('connect', () => {
    console.log("MQTT: Uspešno povezan na Mosquitto broker!");
    
    // Pošlji začetno ONLINE sporočilo takoj ob povezavi
    sendHeartbeat();

    // Nastavi interval za Heartbeat na vsakih 30 sekund
    if (heartbeatInterval) clearInterval(heartbeatInterval);
    heartbeatInterval = setInterval(() => {
      sendHeartbeat();
    }, 30000);
  });

  client.on('error', (err) => {
    console.error("MQTT Napaka:", err);
  });

  client.on('close', () => {
    console.log("MQTT Povezava zaprta.");
  });
};

const sendHeartbeat = () => {
  if (!client || !client.connected) return;

  const heartbeatPayload = {
    user_id: USER_ID,
    status: "online",
    timestamp: new Date().toISOString(),
    message: "Device is active"
  };

  client.publish(STATUS_TOPIC, JSON.stringify(heartbeatPayload), { qos: 1 }, (err) => {
    if (!err) {
      console.log("MQTT: Heartbeat uspešno poslan.");
    } else {
      console.error("MQTT: Napaka pri pošiljanju heartbeata", err);
    }
  });
};

// Funkcija za ročni odklop ob Logoutu
export const disconnectMQTT = () => {
  if (heartbeatInterval) clearInterval(heartbeatInterval);
  if (client) {
    client.end();
    client = null;
    console.log("MQTT: Klient ročno odklopljen.");
  }
};