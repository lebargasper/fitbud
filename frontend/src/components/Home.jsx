import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import mqtt from 'mqtt';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import RunAnalysis from './RunAnalysis';

const customMarkerIcon = L.divIcon({
  className: 'custom-gps-marker',
  html: `<div style="width: 16px; height: 16px; background-color: #ff3b30; border: 3px solid white; border-radius: 50%; box-shadow: 0 0 8px rgba(0,0,0,0.5);"></div>`,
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

const formatDate = (dateStr, includeTime = false) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const options = { day: '2-digit', month: '2-digit', year: 'numeric' };
  if (includeTime) {
    options.hour = '2-digit';
    options.minute = '2-digit';
  }
  return d.toLocaleDateString('sl-SI', options);
};

const getTodayString = () => {
  const d = new Date();
  return d.toISOString().split('T')[0];
};

function getWeatherEmoji(code, isDay) {
  if (code === undefined || code === null) return "🌡️";
  const numericCode = Number(code);
  const dayBoolean = isDay !== undefined ? Boolean(isDay) : true;
  
  if (numericCode === 0) return dayBoolean ? "☀️" : "🌙";
  if (numericCode <= 2) return dayBoolean ? "⛅" : "🌙";
  if (numericCode === 3) return "☁️";
  if (numericCode <= 48) return "🌫️";
  if (numericCode <= 67) return "🌧️";
  if (numericCode <= 77) return "❄️";
  if (numericCode <= 82) return "🌦️";
  if (numericCode <= 99) return "⛈️";
  return "🌡️";
}

const defaultCenter = [46.6213, 16.3201];

function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState({ latitude: null, longitude: null });
  const [mqttStatus, setMqttStatus] = useState("Connecting to tracking stream...");
  const mqttClientRef = useRef(null);
  const [historyRuns, setHistoryRuns] = useState([]);
  const [selectedRun, setSelectedRun] = useState(null);
  const [nextPage, setNextPage] = useState(1);
  const [totalRuns, setTotalRuns] = useState(0);
  const [loadingRuns, setLoadingRuns] = useState(false);
  const [runsError, setRunsError] = useState(false);

  const loadRuns = useCallback(async (page) => {
    setLoadingRuns(true);
    setRunsError(false);
    try {
      const token = localStorage.getItem('userToken');
      const response = await fetch(`http://localhost:3000/run?page=${page}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.status === 401) return navigate('/login');
      if (!response.ok) throw new Error('Could not load runs');
      const { runs, total, hasMore } = await response.json();
      if (!Array.isArray(runs)) throw new Error('Unexpected run history response');
      setHistoryRuns(previous => {
        if (page === 1) return runs;
        const ids = new Set(previous.map(run => run._id));
        return [...previous, ...runs.filter(run => !ids.has(run._id))];
      });
      if (page === 1) setSelectedRun(runs[0] || null);
      setTotalRuns(total);
      setNextPage(hasMore ? page + 1 : null);
    } catch (err) {
      setRunsError(true);
    } finally {
      setLoadingRuns(false);
    }
  }, [navigate]);
  const [onlineUsers, setOnlineUsers] = useState(new Set());

  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [calorieLog, setCalorieLog] = useState({ breakfast: 0, lunch: 0, dinner: 0, snack: 0 });
  const [inputCalories, setInputCalories] = useState("");
  const [selectedMeal, setSelectedMeal] = useState("breakfast");
  const [weather, setWeather] = useState(null);
  
  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const token = localStorage.getItem('userToken');
        const LOCAL_IP = window.location.hostname;

        const lat = location.latitude ?? defaultCenter[0];
        const lon = location.longitude ?? defaultCenter[1];

        const wRes = await fetch(
          `http://${LOCAL_IP}:3000/weather/location?lat=${lat}&lon=${lon}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (!wRes.ok) throw new Error('Weather fetch failed');
        const wData = await wRes.json();
        if (wData) setWeather(wData);

      } catch (err) {
        console.error('Weather fetch failed:', err);
      }
    };

    fetchWeather();

    const interval = setInterval(() => {
      fetchWeather();
    }, 60000);

    return () => clearInterval(interval);

  }, [location.latitude, location.longitude]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('userToken'); 
        if (!token) { navigate('/login'); return; }

        const profileResponse = await fetch('http://localhost:3000/user/profile', {
          method: 'GET',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
        });

        if (!profileResponse.ok) {
          localStorage.removeItem('userToken');
          navigate('/login');
          return;
        }

        const userData = await profileResponse.json();
        setUser(userData);

        loadRuns(1);

        setupMQTT(userData._id);
      } catch (error) { console.error(error); } finally { setLoading(false); }
    };

    fetchData();

    return () => { if (mqttClientRef.current) mqttClientRef.current.end(); };
  }, [navigate, loadRuns]);

  useEffect(() => {
    const fetchCalories = async () => {
      const token = localStorage.getItem('userToken');
      if (!token || !selectedDate) return;
      try {
        const res = await fetch(`http://localhost:3000/calories/${selectedDate}`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setCalorieLog({
            breakfast: data.breakfast || 0,
            lunch: data.lunch || 0,
            dinner: data.dinner || 0,
            snack: data.snack || 0
          });
        }
      } catch (err) { console.error(err); }
    };

    fetchCalories();
  }, [selectedDate]);

  const handleSaveCalories = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('userToken');
    if (!token || !inputCalories) return;

    try {
      const res = await fetch('http://localhost:3000/calories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          date: selectedDate,
          meal: selectedMeal,
          calories: Number(inputCalories)
        })
      });

      if (res.ok) {
        const data = await res.json();
        setCalorieLog({
          breakfast: data.breakfast || 0,
          lunch: data.lunch || 0,
          dinner: data.dinner || 0,
          snack: data.snack || 0
        });
        setInputCalories("");
      }
    } catch (err) { console.error(err); }
  };

  const setupMQTT = (userId) => {
    const LOCAL_IP = window.location.hostname;
    const brokerUrl = `ws://${LOCAL_IP}:9001`; 
    const client = mqtt.connect(brokerUrl, {
      clientId: `web-${userId}-${Math.random().toString(16).substr(2, 8)}`,
      keepalive: 30,
      clean: true
    });

    mqttClientRef.current = client;
    const myLocationTopic = `fitbud/users/${userId}/location`;
    const globalStatusTopic = 'fitbud/users/+/status';

    client.on('connect', () => {
      setMqttStatus("Connected. Waiting for device GPS...");
      client.subscribe(myLocationTopic);
      client.subscribe(globalStatusTopic);
    });

    client.on('message', (receivedTopic, message) => {
      if (receivedTopic === myLocationTopic) {
        try {
          const gpsData = JSON.parse(message.toString());
          let lat = gpsData.lat || gpsData.latitude || gpsData.coords?.lat;
          let lng = gpsData.lng || gpsData.longitude || gpsData.coords?.lng;

          if (lat && lng) {
            const currentLat = Number(lat);
            const currentLng = Number(lng);
            setLocation({ latitude: currentLat, longitude: currentLng });
            setMqttStatus("Live Tracking Active 🟢");

            setSelectedRun(prevRun => {
              if (!prevRun || prevRun.status !== "active") return prevRun;
              const currentRoute = prevRun.route || [];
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
        } catch (e) { console.error(e); }
      } else if (receivedTopic.startsWith('fitbud/users/') && receivedTopic.endsWith('/status')) {
        try {
          const payload = JSON.parse(message.toString());
          const rUserId = payload.user_id;
          const status = payload.status;
          if (rUserId) {
            setOnlineUsers(prevSet => {
              const newSet = new Set(prevSet);
              if (status === "online") newSet.add(rUserId);
              else if (status === "offline") newSet.delete(rUserId);
              return newSet;
            });
          }
        } catch (e) { console.error(e); }
      }
    });

    client.on('error', () => { setMqttStatus("MQTT Disconnected 🔴"); });
  };

  const handleLogout = () => {
    if (mqttClientRef.current) mqttClientRef.current.end();
    localStorage.clear(); sessionStorage.clear(); navigate('/login');
  };

  const totalCalories = calorieLog.breakfast + calorieLog.lunch + calorieLog.dinner + calorieLog.snack;
  const runPositions = selectedRun?.route ? selectedRun.route.map(pt => [pt.lat, pt.lng]) : [];
  
  const currentCenter = location.latitude && location.longitude 
    ? [location.latitude, location.longitude] 
    : (runPositions.length > 0 ? runPositions[runPositions.length - 1] : defaultCenter);

  if (loading) {
    return <div className="dashboard-container"><p>Loading live data from Fitbud Database...</p></div>;
  }

  return (
    <div className="dashboard-container">
      <nav className="navbar">
        <div className="navbar-brand"><span className="navbar-title">Fitbud</span></div>
        <button className="logout-button" onClick={handleLogout}>Logout</button>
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
            <div className="stats-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px', alignItems: 'stretch' }}>
              <div className="stat-card dark-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <span className="stat-value">{user?.currentSteps ? user.currentSteps.toLocaleString() : '0'}</span>
                <span className="stat-label">Steps Today</span>
              </div>
              <div className="stat-card light-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <span className="stat-value">{Math.round((user?.currentSteps || 0) * 0.04)}</span>
                <span className="stat-label">Kcal Burned</span>
              </div>
              <div className="stat-card" style={{ backgroundColor: '#e0f2fe', color: '#0369a1', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '20px', borderRadius: '16px' }}>
                <span className="stat-value" style={{ fontSize: '28px', fontWeight: '800', lineHeight: '1' }}>{onlineUsers.size}</span>
                <span className="stat-label" style={{ color: '#0c4a6e', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', marginTop: '9px', lineHeight: '1' }}>Connected Devices</span>
              </div>
            </div>

            {selectedRun && (
              <div className="section-card" style={selectedRun.status === "active" ? { borderColor: '#ff3b30', borderWidth: '1px', borderStyle: 'solid', background: '#fff9f9', marginBottom: '20px' } : { marginBottom: '20px' }}>
                <h3 className="section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{selectedRun.status === "active" ? "Live Run Session" : "Selected Run Summary"}</span>
                  <span style={{ fontSize: '11px', background: selectedRun.status === "active" ? '#ff3b30' : '#4f46e5', color: '#fff', padding: '3px 8px', borderRadius: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}>{selectedRun.status === "active" ? "Active" : "Saved Run"}</span>
                </h3>
                <p style={{ fontSize: '12px', color: '#666', marginTop: '-10px', marginBottom: '15px' }}>{formatDate(selectedRun.startTime, true)}</p>
                <div className="bio-grid">
                  <div className="bio-item"><span className="bio-label">Distance</span><span className="bio-value">{selectedRun.summary?.distanceMeters ? `${(selectedRun.summary.distanceMeters / 1000).toFixed(2)} km` : '0.00 km'}</span></div>
                  <div className="bio-item"><span className="bio-label">Avg Speed</span><span className="bio-value">{selectedRun.summary?.avgSpeed ? `${Number(selectedRun.summary.avgSpeed).toFixed(1)} km/h` : '--'}</span></div>
                  <div className="bio-item"><span className="bio-label">Heart Rate</span><span className="bio-value">{selectedRun.summary?.avgHeartRate ? `${selectedRun.summary.avgHeartRate} BPM` : '--'}</span></div>
                </div>
              </div>
            )}

            <div className="section-card" style={{ marginBottom: '20px' }}>
              <h3 className="section-title">Your Bio & Goals</h3>
              <div className="bio-grid">
                <div className="bio-item"><span className="bio-label">Weight</span><span className="bio-value">{user?.weight ? `${user.weight} kg` : '--'}</span></div>
                <div className="bio-item"><span className="bio-label">Height</span><span className="bio-value">{user?.height ? `${user.height} cm` : '--'}</span></div>
                <div className="bio-item"><span className="bio-label">Daily Goal</span><span className="bio-value">{user?.dailyStepGoal ? `${user.dailyStepGoal.toLocaleString()} steps` : '--'}</span></div>
              </div>
            </div>

            {weather && (
              <div className="section-card" style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <h3 className="section-title" style={{ margin: 0 }}>Vreme na poti</h3>
                  <span style={{ fontSize: '12px', color: '#666', fontWeight: '600' }}>
                    {weather?.location || 'Trenutna lokacija'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '5px 0 15px 0', fontSize: '42px' }}>
                  {getWeatherEmoji(weather?.weather?.weatherCode || weather?.weatherCode, weather?.weather?.isDay || weather?.isDay)}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                  {[
                    { label: 'Temp', value: weather?.weather?.temperature !== undefined ? `${weather.weather.temperature}°C` : (weather?.temperature !== undefined ? `${weather.temperature}°C` : '--') },
                    { label: 'Veter', value: weather?.weather?.wind?.speed !== undefined ? `${weather.weather.wind.speed} km/h` : (weather?.wind?.speed !== undefined ? `${weather.wind.speed} km/h` : '--') },
                    { label: 'Vlaga', value: weather?.weather?.humidity !== undefined ? `${weather.weather.humidity}%` : (weather?.humidity !== undefined ? `${weather.humidity}%` : '--') },
                    { label: 'Počutje', value: weather?.weather?.feelsLike !== undefined ? `${weather.weather.feelsLike}°C` : (weather?.feelsLike !== undefined ? `${weather.feelsLike}°C` : '--') },
                  ].map(({ label, value }) => (
                    <div key={label} style={{
                      background: '#f5f5f5', borderRadius: '12px',
                      padding: '14px 8px', textAlign: 'center'
                    }}>
                      <span style={{ fontSize: '14px', fontWeight: '700', display: 'block', marginBottom: '4px' }}>{value}</span>
                      <span style={{ fontSize: '11px', color: '#666', textTransform: 'uppercase', fontWeight: '600' }}>{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid-column">
            <div className="map-section" style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <h3 className="main-section-title" style={{ margin: 0 }}>Activity Route</h3>
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#385723', backgroundColor: '#e2f0d9', padding: '4px 8px', borderRadius: '12px' }}>{mqttStatus}</span>
              </div>
              <div className="map-container" style={{ height: '240px', borderRadius: '16px', overflow: 'hidden', position: 'relative' }}>
                <MapContainer center={currentCenter} zoom={15} style={{ height: '100%', width: '100%' }}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  {runPositions.length > 0 && <Polyline positions={runPositions} color="#4f46e5" weight={5} opacity={0.8} />}
                  {location.latitude && location.longitude && (
                    <Marker position={[location.latitude, location.longitude]} icon={customMarkerIcon}>
                      <Popup><b>{user?.username || 'User'}</b> is here live!</Popup>
                    </Marker>
                  )}
                  <ChangeMapCenter center={currentCenter} />
                </MapContainer>
              </div>
            </div>

            <div className="section-card" style={{ backgroundColor: '#ffffff', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', padding: '20px' }}>
              <h3 className="section-title" style={{ marginBottom: '15px' }}>
                Dnevnik kalorij za {formatDate(selectedDate)}
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: '#666' }}>Date</label>
                  <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #ccc', width: '100%', boxSizing: 'border-box', height: '40px' }} />
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: '#666' }}>Meal Type</label>
                  <select value={selectedMeal} onChange={(e) => setSelectedMeal(e.target.value)} style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #ccc', width: '100%', boxSizing: 'border-box', height: '40px' }}>
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="dinner">Dinner</option>
                    <option value="snack">Snack</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: '#666' }}>Calories</label>
                  <input type="number" placeholder="Enter amount in kcal" value={inputCalories} onChange={(e) => setInputCalories(e.target.value)} style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #ccc', width: '100%', boxSizing: 'border-box', height: '40px' }} />
                </div>

                <button onClick={handleSaveCalories} style={{ backgroundColor: '#111', color: '#fff', padding: '10px 16px', borderRadius: '8px', cursor: 'pointer', border: 'none', fontWeight: '600', width: '100%', height: '40px', marginTop: '4px' }}>Save Entry</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid #eee', paddingTop: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', padding: '4px 0' }}><span>Breakfast:</span><strong>{calorieLog.breakfast} kcal</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', padding: '4px 0' }}><span>Lunch:</span><strong>{calorieLog.lunch} kcal</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', padding: '4px 0' }}><span>Dinner:</span><strong>{calorieLog.dinner} kcal</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', padding: '4px 0' }}><span>Snack:</span><strong>{calorieLog.snack} kcal</strong></div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: 'bold', borderTop: '2px dashed #111', paddingTop: '10px', marginTop: '5px', color: '#4f46e5' }}>
                  <span>TOTAL INTAKE:</span>
                  <span>{totalCalories} kcal</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="section-card" style={{ marginTop: '20px' }}>
          <h3 className="section-title">Your Running History {totalRuns > 0 && `(${historyRuns.length} of ${totalRuns})`}</h3>
          <RunAnalysis />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '200px', overflowY: 'auto' }}>
            {!loadingRuns && !runsError && historyRuns.length === 0 && <p>No runs recorded yet.</p>}
            {historyRuns.map((run) => {
              const isSelected = selectedRun?._id === run._id;
              return (
                <div key={run._id} onClick={() => setSelectedRun(run)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: '12px', backgroundColor: isSelected ? '#f0f3ff' : '#f9f9f9', border: isSelected ? '2px solid #4f46e5' : '1px solid #eee', cursor: 'pointer' }}>
                  <div><span style={{ fontWeight: '600', display: 'block', color: isSelected ? '#4f46e5' : '#111' }}>Run on {formatDate(run.startTime, true)}</span></div>
                  <div style={{ textAlign: 'right' }}><span style={{ fontSize: '16px', fontWeight: '700', color: '#111', display: 'block' }}>{run.summary?.distanceMeters ? `${(run.summary.distanceMeters / 1000).toFixed(2)} km` : '0.00 km'}</span></div>
                </div>
              );
            })}
          </div>
          {runsError && <p role="alert">Could not load your running history.</p>}
          {nextPage && (
            <button type="button" disabled={loadingRuns} onClick={() => loadRuns(nextPage)}
              style={{ marginTop: 12, padding: '10px 16px', background: '#f0f3ff', color: '#4338ca', border: 0, borderRadius: 10, fontWeight: 600, cursor: loadingRuns ? 'wait' : 'pointer' }}>
              {loadingRuns ? 'Loading runs…' : runsError ? 'Try again' : 'Load more runs'}
            </button>
          )}
        </div>

      </div>
    </div>
  );
}

export default Home;
