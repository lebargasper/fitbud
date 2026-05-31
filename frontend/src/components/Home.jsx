import React from 'react';

function Home() {
  const userProfile = {
    name: "Jan",
    level: "Active Member",
    weight: "78 kg",
    height: "180 cm",
    dailyGoal: "10,000 steps",
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-content">
        
        {/* HEADER */}
        <header className="dashboard-header">
          <div>
            <span className="welcome-text">Welcome back,</span>
            <h1 className="user-name">{userProfile.name} 👋</h1>
          </div>
          <div className="profile-badge">
            {userProfile.level}
          </div>
        </header>

        {/* REŠITEV ZA WEB: MREŽA Z DVEMA STOLPCEMA */}
        <div className="dashboard-grid">
          
          {/* LEVI STOLPEC: Podatki in Statistika */}
          <div className="grid-column">
            <div className="stats-row">
              <div className="stat-card dark-card">
                <span className="stat-value">6,432</span>
                <span className="stat-label">Steps</span>
              </div>
              <div className="stat-card light-card">
                <span className="stat-value">420</span>
                <span className="stat-label">Kcal Burned</span>
              </div>
            </div>

            <div className="section-card">
              <h3 className="section-title">Your Bio & Goals</h3>
              <div className="bio-grid">
                <div className="bio-item">
                  <span className="bio-label">Weight</span>
                  <span className="bio-value">{userProfile.weight}</span>
                </div>
                <div className="bio-item">
                  <span className="bio-label">Height</span>
                  <span className="bio-value">{userProfile.height}</span>
                </div>
                <div className="bio-item">
                  <span className="bio-label">Daily Goal</span>
                  <span className="bio-value">{userProfile.dailyGoal}</span>
                </div>
              </div>
            </div>
          </div>

          {/* DESNI STOLPEC: Zemljevid in Gumb za akcijo */}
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

              <button className="main-button" onClick={() => alert('Workout started!')}>
                Start New Workout
              </button>
            </div>
          </div>

        </div> {/* Konec mrežnega sistema */}

      </div>
    </div>
  );
}

export default Home;