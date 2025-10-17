import React, { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import SignUp from './components/SignUp'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import './App.css'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState(null)

  const handleAuthSuccess = (userData, sessionId) => {
    setUser(userData)
    setIsAuthenticated(true)
    localStorage.setItem('sessionId', sessionId)
    localStorage.setItem('user', JSON.stringify(userData))
  }

  const handleLogout = () => {
    const sessionId = localStorage.getItem('sessionId')
    
    if (sessionId) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${sessionId}`
        }
      })
    }

    setUser(null)
    setIsAuthenticated(false)
    localStorage.removeItem('sessionId')
    localStorage.removeItem('user')
  }

  // Check for existing session on mount
  React.useEffect(() => {
    const sessionId = localStorage.getItem('sessionId')
    const userData = localStorage.getItem('user')
    
    if (sessionId && userData) {
      setIsAuthenticated(true)
      setUser(JSON.parse(userData))
    }
  }, [])

  return (
    <Router>
      <div className="app">
        <Routes>
          <Route 
            path="/signup" 
            element={
              isAuthenticated ? 
                <Navigate to="/dashboard" /> : 
                <SignUp onSuccess={handleAuthSuccess} />
            } 
          />
          <Route 
            path="/login" 
            element={
              isAuthenticated ? 
                <Navigate to="/dashboard" /> : 
                <Login onSuccess={handleAuthSuccess} />
            } 
          />
          <Route 
            path="/dashboard" 
            element={
              isAuthenticated ? 
                <Dashboard user={user} onLogout={handleLogout} /> : 
                <Navigate to="/login" />
            } 
          />
          <Route path="/" element={<Navigate to="/login" />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App
