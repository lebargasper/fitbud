import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import mqtt from 'mqtt';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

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
  const [lastRun, setLastRun] = useState(null); 
  const [mqttStatus, setMqttStatus] = useState("Connecting to tracking stream...");
  const mqttClientRef = useRef(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('userToken'); 
        if (!token) {
          navigate('/login');
          return;
        }

        const profileResponse = await fetch('http://localhost:3000/user/profile', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}` 
          }
        });

        if (!profileResponse.ok) {
          localStorage.removeItem('userToken');
          navigate('/login');
          return;
        }

        const userData = await profileResponse.json();
        setUser(userData);

        try {
          const runResponse = await fetch('http://localhost:3000/run', {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            }
          });
          
          if (runResponse.ok) {
            const allRuns = await runResponse.json();
            
            const userRuns = allRuns.filter(run => run.userId === userData._id);
            
            if (userRuns.length > 0) {
              userRuns.sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
              setLastRun(userRuns[0]);
            }
          }
        } catch (err) {
          console.error("Napaka pri pridobivanju tekov:", err);
        }

        setupMQTT(userData._id);

      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    const setupMQTT = (userId) => {
      const brokerUrl = 'ws://192.168.1.5:9001'; 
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
          if (err) console.error(err);
        });
      });

      client.on('message', (receivedTopic, message) => {
        if (receivedTopic === topic) {
          try {
            const gpsData = JSON.parse(message.toString());
            let lat = gpsData.lat || gpsData.latitude || gpsData.coords?.lat;
            let lng = gpsData.lng || gpsData.longitude || gpsData.coords?.lng;

            if (lat && lng) {
              const currentLat = Number(lat);
              const currentLng = Number(lng);
              
              setLocation({ latitude: currentLat, longitude: currentLng });
              setMqttStatus("Live Tracking Active 🟢");

              setLastRun(prevRun => {
                if (!prevRun || prevRun.status !== "active") return prevRun;
                
                const currentRoute = prevRun.route || [];
                const lastPoint = currentRoute[currentRoute.length - 1];
                if (lastPoint && lastPoint.lat === currentLat && lastPoint.lng === currentLng) {
                  return prevRun;
                }

                return {
                  ...prevRun,
                  route: [...currentRoute, { lat: currentLat, lng: currentLng, timestamp: new Date() }],
                  summary: {
                    distanceMeters: gpsData.distanceMeters || prevRun.summary?.distanceMeters || 0,
                    avgSpeed: gpsData.speed || prevRun.summary?.avgSpeed || 0,
                    avgHeartRate: gpsData.heartRate || prevRun.summary?.avgHeartRate || 0
                  }
                };
              });
            }
          } catch (e) {
            console.error(e);
          }
        }
      });

      client.on('error', (err) => {
        console.error(err);
        setMqttStatus("MQTT Disconnected 🔴");
      });
    };

    fetchData();

    return () => {
      if (mqttClientRef.current) mqttClientRef.current.end();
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

  const formatDuration = (start, end) => {
    if (!start) return '--';
    const endTime = end ? new Date(end) : new Date();
    const diff = endTime - new Date(start);
    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    return `${mins}m ${secs}s`;
  };

  const runPositions = lastRun?.route ? lastRun.route.map(pt => [pt.lat, pt.lng]) : [];
  const defaultCenter = [46.6213, 16.3201];
  
  const currentCenter = location.latitude && location.longitude 
    ? [location.latitude, location.longitude] 
    : (runPositions.length > 0 ? runPositions[runPositions.length - 1] : defaultCenter);

  if (loading) {
    return <div className="dashboard-container"><p>Loading live data from Fitbud Database...</p></div>;
  }

  return (
    <div className="dashboard-container">
      
      <nav className="navbar">
        <div className="navbar-brand">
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
            <h1 className="user-name">{user?.username || 'User'}</h1>
          </div>
          <div className="profile-badge">Live Overview</div>
        </header>

        <div className="dashboard-grid">
          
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

            {lastRun && (
              <div className="section-card" style={lastRun.status === "active" ? { borderColor: '#ff3b30', borderWidth: '1px', borderStyle: 'solid', background: '#fff9f9' } : {}}>
                <h3 className="section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{lastRun.status === "active" ? "Live Run Session" : "Last Run Summary"}</span>
                  <span style={{ fontSize: '11px', background: lastRun.status === "active" ? '#ff3b30' : '#eee', color: lastRun.status === "active" ? '#fff' : '#666', padding: '3px 8px', borderRadius: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                    {lastRun.status === "active" ? "Active" : "Finished"}
                  </span>
                </h3>
                <div className="bio-grid">
                  <div className="bio-item">
                    <span className="bio-label">Distance</span>
                    <span className="bio-value">
                      {lastRun.summary?.distanceMeters ? `${(lastRun.summary.distanceMeters / 1000).toFixed(2)} km` : '0.00 km'}
                    </span>
                  </div>
                  <div className="bio-item">
                    <span className="bio-label">Avg Speed</span>
                    <span className="bio-value">
                      {lastRun.summary?.avgSpeed ? `${Number(lastRun.summary.avgSpeed).toFixed(1)} km/h` : '--'}
                    </span>
                  </div>
                  <div className="bio-item">
                    <span className="bio-label">Heart Rate</span>
                    <span className="bio-value">
                      {lastRun.summary?.avgHeartRate ? `${lastRun.summary.avgHeartRate} BPM` : '--'}
                    </span>
                  </div>
                  <div className="bio-item">
                    <span className="bio-label">Duration</span>
                    <span className="bio-value">
                      {formatDuration(lastRun.startTime, lastRun.endTime)}
                    </span>
                  </div>
                </div>
              </div>
            )}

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
              <div>
                <span style={{ fontSize: '20px', fontWeight: '700', display: 'block', color: '#111' }}>
                  {user?.workoutsThisWeek || '0'} workouts
                </span>
                <span style={{ fontSize: '13px', color: '#888' }}>Completed this week</span>
              </div>
            </div>
          </div>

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
                  
                  {runPositions.length > 0 && (
                    <Polyline positions={runPositions} color="#ff3b30" weight={4} opacity={0.7} />
                  )}

                  {location.latitude && location.longitude && (
                    <Marker position={[location.latitude, location.longitude]} icon={customMarkerIcon}>
                      <Popup>
                        <b>{user?.username || 'User'}</b> is here
                      </Popup>
                    </Marker>
                  )}

                  <ChangeMapCenter center={currentCenter} />
                </MapContainer>
              </div>

              <button className="main-button" onClick={() => alert('Viewing last activity session stats.')}>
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