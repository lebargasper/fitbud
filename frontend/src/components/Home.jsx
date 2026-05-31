import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import mqtt from 'mqtt';
// Uvoz Leaflet komponent za zemljevid
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Popravek za privzete Leaflet ikone, ki se v Reactu včasih ne naložijo pravilno
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Pomožna komponenta, ki samodejno centrira zemljevid na nove koordinate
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

  // MQTT in lokacijska stanja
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
          
          // Ko imamo podatke o uporabniku, zaženemo MQTT povezavo z njegovim _id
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
      // Povežemo se na isti IP kot backend, ampak na port 9001 (kot zahteva prijateljeva koda)
      const brokerUrl = 'ws://localhost:9001'; 
      
      console.log(`Web MQTT: Povezovanje na ${brokerUrl}...`);
      const client = mqtt.connect(brokerUrl, {
        clientId: `web-${userId}-${Math.random().toString(16).substr(2, 8)}`,
        keepalive: 30,
        clean: true
      });

      mqttClientRef.current = client;
      const topic = `fitbud/users/${userId}/location`;

      client.on('connect', () => {
        setMqttStatus("Connected. Waiting for device GPS...");
        client.subscribe(topic, (err) => {
          if (!err) {
            console.log(`Spletna aplikacija uspešno naročena na: ${topic}`);
          }
        });
      });

      client.on('message', (receivedTopic, message) => {
        if (receivedTopic === topic) {
          try {
            const gpsData = JSON.parse(message.toString());
            
            // Prilagojeno glede na LocationPayload iz telefona
            if (gpsData.latitude && gpsData.longitude) {
              setLocation({
                latitude: gpsData.latitude,
                longitude: gpsData.longitude
              });
              setMqttStatus("Live Tracking Active 🟢");
            }
          } catch (e) {
            console.error("Napaka pri branju GPS podatkov iz MQTT:", e);
          }
        }
      });

      client.on('error', (err) => {
        console.error("MQTT Napaka na spletni strani:", err);
        setMqttStatus("MQTT Disconnected 🔴");
      });
    };

    fetchProfile();

    // Čiščenje MQTT povezave ob zapustitvi strani ali odjavi
    return () => {
      if (mqttClientRef.current) {
        mqttClientRef.current.end();
        console.log("MQTT povezava na spletni strani zaprta.");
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

  // Privzeto središče zemljevida (Ljubljana/Slovenija), dokler telefon ne pošlje pravih koordinat
  const defaultCenter = [46.0569, 14.5058];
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
          <span className="navbar-logo">💪</span>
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
            <h1 className="user-name">{user?.username || 'User'} 👋</h1>
          </div>
          <div className="profile-badge">Live Overview</div>
        </header>

        <div className="dashboard-grid">
          
          {/* LEVI STOLPEC: Aktivnosti in osebni podatki */}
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
                <span style={{ fontSize: '32px' }}>🏋️‍♂️</span>
                <div>
                  <span style={{ fontSize: '20px', fontWeight: '700', display: 'block', color: '#111' }}>
                    {user?.workoutsThisWeek || '0'} workouts
                  </span>
                  <span style={{ fontSize: '13px', color: '#888' }}>Completed this week</span>
                </div>
              </div>
            </div>
          </div>

          {/* DESNI STOLPEC: Pravi interaktivni zemljevid */}
          <div className="grid-column">
            <div className="map-section">
              <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', marginBottom: '10px' }}>
                <h3 className="main-section-title" style={{ margin: 0 }}>Latest Activity Route</h3>
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#666', backgroundColor: '#eee', padding: '4px 8px', borderRadius: '12px' }}>
                  {mqttStatus}
                </span>
              </div>
              
              <div className="map-container" style={{ height: '350px', borderRadius: '16px', overflow: 'hidden', position: 'relative' }}>
                <MapContainer 
                  center={currentCenter} 
                  zoom={14} 
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  />
                  
                  {/* Če imamo žive podatke, narišemo marker uporabnika */}
                  {location.latitude && location.longitude && (
                    <Marker position={[location.latitude, location.longitude]}>
                      <Popup>
                        <b>{user?.username || 'User'}</b> je trenutno tukaj!
                      </Popup>
                    </Marker>
                  )}

                  {/* Avtomatsko premikanje pogleda kamere */}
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