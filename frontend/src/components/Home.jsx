import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import mqtt from 'mqtt';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Pametna CSS ikona za živo rdečo piko
const customMarkerIcon = L.divIcon({
  className: 'custom-gps-marker',
  html: `<div style="
    width: 16px; 
    height: 16px; 
    background-color: #ff3b30; 
    border: 3px solid white; 
    border-radius: 50%; 
    box-shadow: 0 0 8px rgba(0,0,0,0.5);
  "></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

function ChangeMapCenter({ center }) {
  const map = useMap();
  if (center[0] && center[1]) {
    map.setView(center, map.getZoom());
  }
  return null;
}

function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [location, setLocation] = useState({ latitude: null, longitude: null });
  const [mqttStatus, setMqttStatus] = useState("Connecting to tracking stream...");
  const mqttClientRef = useRef(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('userToken'); 
        
        if (!token) {
          navigate('/login');
          return;
        }

        const response = await fetch('http://localhost:3000/user/profile', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}` 
          }
        });

        if (response.ok) {
          const data = await response.json();
          setUser(data);
          setupMQTT(data._id);
        } else {
          localStorage.removeItem('userToken');
          navigate('/login');
        }
      } catch (error) {
        console.error("Napaka pri pridobivanju podatkov iz MongoDB:", error);
      } finally {
        setLoading(false);
      }
    };

    const setupMQTT = (userId) => {
      const brokerUrl = 'ws://192.168.1.5:9001'; 
      
      console.log(`Web MQTT: Povezovanje na ${brokerUrl}...`);
      const client = mqtt.connect(brokerUrl, {
        clientId: `web-${userId}-${Math.random().toString(16).substr(2, 8)}`,
        keepalive: 30,
        clean: true
      });

      mqttClientRef.current = client;
      const topic = `fitbud/users/${userId}/location`;

      client.on('connect', () => {
        console.log(`Spletna stran se naroča na topic: ${topic}`);
        setMqttStatus("Connected. Waiting for device GPS...");
        
        client.subscribe(topic, (err) => {
          if (!err) {
            console.log(`Uspešno naročen na: ${topic}`);
          }
        });
      });

      client.on('message', (receivedTopic, message) => {
        if (receivedTopic === topic) {
          try {
            const gpsData = JSON.parse(message.toString());
            console.log("🔥 MQTT SUROWI PODATKI NA SPLETU:", gpsData);

            let lat = gpsData.lat || gpsData.latitude || gpsData.coords?.lat;
            let lng = gpsData.lng || gpsData.longitude || gpsData.coords?.lng;

            if (lat && lng) {
              console.log(`Nastavljam koordinate: Lat ${lat}, Lng ${lng}`);
              setLocation({ latitude: Number(lat), longitude: Number(lng) });
              setMqttStatus("Live Tracking Active 🟢");
            } else {
              console.warn("Prejeti podatki nimajo prepoznavne lat/lng strukture:", gpsData);
              setMqttStatus("Data received, format unknown ⚠️");
            }
          } catch (e) {
            console.error("Napaka pri parsiranju JSON-a:", e);
          }
        }
      });

      client.on('error', (err) => {
        console.error("MQTT Napaka na spletni strani:", err);
        setMqttStatus("MQTT Disconnected 🔴");
      });
    };

    fetchProfile();

    return () => {
      if (mqttClientRef.current) {
        mqttClientRef.current.end();
      }
    };
  }, [navigate]);

  const handleLogout = () => {
    if (mqttClientRef.current) mqttClientRef.current.end();
    localStorage.clear(); 
    sessionStorage.clear();
    navigate('/login');
  };

  const calculateCalories = (steps) => {
    if (!steps) return 0;
    return Math.round(steps * 0.04); 
  };

  const defaultCenter = [46.6213, 16.3201];
  const currentCenter = location.latitude && location.longitude 
    ? [location.latitude, location.longitude] 
    : defaultCenter;

  if (loading) {
    return <div className="dashboard-container"><p>Loading live data from Fitbud Database...</p></div>;
  }

  return (
    <div className="dashboard-container">
      
      <nav className="navbar">
        <div className="navbar-brand">
          {/* ODSTRANJEN EMOJI 💪 */}
          <span className="navbar-title">Fitbud</span>
        </div>
        <button className="logout-button" onClick={handleLogout}>
          Logout
        </button>
      </nav>

      <div className="dashboard-content">
        
        <header className="dashboard-header">
          <div>
            <span className="welcome-text">Welcome back,</span>
            {/* ODSTRANJENA MAHAJOČA ROKA 👋 */}
            <h1 className="user-name">{user?.username || 'User'}</h1>
          </div>
          <div className="profile-badge">Live Overview</div>
        </header>

        <div className="dashboard-grid">
          
          {/* LEVI STOLPEC */}
          <div className="grid-column">
            <div className="stats-row">
              <div className="stat-card dark-card">
                <span className="stat-value">
                  {user?.currentSteps ? user.currentSteps.toLocaleString() : '0'}
                </span>
                <span className="stat-label">Steps Today</span>
              </div>
              <div className="stat-card light-card">
                <span className="stat-value">
                  {calculateCalories(user?.currentSteps)}
                </span>
                <span className="stat-label">Kcal Burned</span>
              </div>
            </div>

            <div className="section-card">
              <h3 className="section-title">Your Bio & Goals (Mobile Synced)</h3>
              <div className="bio-grid">
                <div className="bio-item">
                  <span className="bio-label">Weight</span>
                  <span className="bio-value">{user?.weight ? `${user.weight} kg` : '--'}</span>
                </div>
                <div className="bio-item">
                  <span className="bio-label">Height</span>
                  <span className="bio-value">{user?.height ? `${user.height} cm` : '--'}</span>
                </div>
                <div className="bio-item">
                  <span className="bio-label">Age</span>
                  <span className="bio-value">{user?.age ? `${user.age} yrs` : '--'}</span>
                </div>
                <div className="bio-item">
                  <span className="bio-label">Daily Goal</span>
                  <span className="bio-value">{user?.dailyStepGoal ? `${user.dailyStepGoal.toLocaleString()} steps` : '--'}</span>
                </div>
              </div>
            </div>

            <div className="section-card" style={{ marginTop: '-8px' }}>
              <h3 className="section-title">Weekly Consistency</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {/* ODSTRANJEN EMOJI 🏋️‍♂️ IN POPRAVLJENA DIZAJN STRUKTURA */}
                <div>
                  <span style={{ fontSize: '20px', fontWeight: '700', display: 'block', color: '#111' }}>
                    {user?.workoutsThisWeek || '0'} workouts
                  </span>
                  <span style={{ fontSize: '13px', color: '#888' }}>Completed this week</span>
                </div>
              </div>
            </div>
          </div>

          {/* DESNI STOLPEC (ZEMLJEVID) */}
          <div className="grid-column">
            <div className="map-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <h3 className="main-section-title" style={{ margin: 0 }}>Latest Activity Route</h3>
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#385723', backgroundColor: '#e2f0d9', padding: '4px 8px', borderRadius: '12px' }}>
                  {mqttStatus}
                </span>
              </div>
              
              <div className="map-container" style={{ height: '350px', borderRadius: '16px', overflow: 'hidden', position: 'relative' }}>
                <MapContainer 
                  center={currentCenter} 
                  zoom={16} 
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  />
                  
                  {location.latitude && location.longitude && (
                    <Marker position={[location.latitude, location.longitude]} icon={customMarkerIcon}>
                      <Popup>
                        <b>{user?.username || 'User'}</b> is live here!
                      </Popup>
                    </Marker>
                  )}

                  <ChangeMapCenter center={currentCenter} />
                </MapContainer>
              </div>

              <button className="main-button" onClick={() => alert('Live tracking session is running!')}>
                Active Session Info
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

export default Home;