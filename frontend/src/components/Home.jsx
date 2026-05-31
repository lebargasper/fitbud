import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('token'); 
        
        if (!token) {
          navigate('/login');
          return;
        }

        const response = await fetch('http://localhost:8081/api/profile', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}` 
          }
        });

        if (response.ok) {
          const data = await response.json();
          setUser(data);
        } else {
          navigate('/login');
        }
      } catch (error) {
        console.error("Napaka pri pridobivanju podatkov iz MongoDB:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.clear(); 
    sessionStorage.clear();
    navigate('/login');
  };

  // Preprosta formula za približne kalorije iz korakov (če podatkov še ni, vrne 0)
  const calculateCalories = (steps) => {
    if (!steps) return 0;
    return Math.round(steps * 0.04); 
  };

  if (loading) {
    return <div className="dashboard-container"><p>Loading live data from Fitbud Database...</p></div>;
  }

  return (
    <div className="dashboard-container">
      
      {/* NAVBAR */}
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
        
        {/* HEADER */}
        <header className="dashboard-header">
          <div>
            <span className="welcome-text">Welcome back,</span>
            <h1 className="user-name">{user?.username || 'User'} 👋</h1>
          </div>
          <div className="profile-badge">
            Live Overview
          </div>
        </header>

        {/* GLAVNI PODATKI IZ MONGO DB */}
        <div className="dashboard-grid">
          
          {/* LEVI STOLPEC: Aktivnost in osebni podatki */}
          <div className="grid-column">
            
            {/* TRENUTNI KORAKI IN KALORIJE */}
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

            {/* BIO PODATKI, STAROST IN CILJI */}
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

            {/* ŠTEVILO TRENINGOV V TEDNU */}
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

          {/* DESNI STOLPEC: Zemljevid in gumb */}
          <div className="grid-column">
            <div className="map-section">
              <h3 className="main-section-title">Latest Activity Route</h3>
              <div className="map-container">
                <div className="map-placeholder">
                  <span className="map-icon">📍</span>
                  <span className="map-placeholder-text">Map View Live Tracking</span>
                  <span className="map-sub-text">Google Maps integration placeholder</span>
                </div>
              </div>

              <button className="main-button" onClick={() => alert('Tracking is managed via Mobile App!')}>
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