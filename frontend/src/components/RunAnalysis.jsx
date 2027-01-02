import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function formatTime(seconds) {
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const pad = n => String(n).padStart(2, '0');
  return hours ? `${hours}:${pad(minutes)}:${pad(total % 60)}` : `${minutes}:${pad(total % 60)}`;
}

export default function RunAnalysis() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  async function analyze() {
    setLoading(true);
    setResult(null);
    setError('');
    try {
      const token = localStorage.getItem('userToken');
      const response = await fetch('http://localhost:3000/api/analysis', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.status === 401) return navigate('/login');
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (![data.distanceMeters, data.durationSeconds, data.maxSpeedKmh].every(Number.isFinite) ||
          !(data.bestKmSeconds === null || Number.isFinite(data.bestKmSeconds))) {
        setError('Unexpected results. Check that the latest analysis program is installed.');
        return;
      }
      setResult(data);
    } catch {
      setError('Could not analyze your runs. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <button type="button" disabled={loading} onClick={analyze}
        style={{ background: '#4f46e5', color: 'white', border: 0, borderRadius: 10, padding: '11px 16px', fontWeight: 600, cursor: loading ? 'wait' : 'pointer' }}>
        {loading ? 'Analyzing…' : 'Analyze all finished runs'}
      </button>
      <div role="status">
        {error && <p style={{ color: '#b42318' }}>{error}</p>}
        {result && (
          <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
            {[
              ['Total distance', (result.distanceMeters / 1000).toFixed(2) + ' km'],
              ['Total time', formatTime(result.durationSeconds)],
              ['Top speed', result.maxSpeedKmh.toFixed(1) + ' km/h'],
              ['Fastest kilometre', result.bestKmSeconds === null ? 'No full km' : formatTime(result.bestKmSeconds)]
            ].map(([label, value]) => (
              <div key={label} style={{ background: '#f0f3ff', padding: 14, borderRadius: 12 }}>
                <dt style={{ fontSize: 13, color: '#475569' }}>{label}</dt>
                <dd style={{ margin: '6px 0 0', fontSize: 18, fontWeight: 600, color: '#312e81' }}>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}
