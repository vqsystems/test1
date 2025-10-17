import React from 'react'
import './Dashboard.css'

function Dashboard({ user, onLogout }) {
  return (
    <div className="dashboard-container">
      <div className="dashboard-card">
        <div className="dashboard-header">
          <h1>Welcome, {user?.name}! 🎉</h1>
          <button onClick={onLogout} className="logout-button">
            Logout
          </button>
        </div>

        <div className="user-info">
          <h2>Your Profile</h2>
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Name:</span>
              <span className="info-value">{user?.name}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Email:</span>
              <span className="info-value">{user?.email}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Phone:</span>
              <span className="info-value">{user?.phone}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Status:</span>
              <span className="info-value verified">✓ Verified</span>
            </div>
          </div>
        </div>

        <div className="dashboard-footer">
          <p>Your account has been successfully verified with OTP authentication.</p>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
