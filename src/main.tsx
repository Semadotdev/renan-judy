import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import AdminDashboard from './components/AdminDashboard.tsx'
import './index.css'

const isAdmin = window.location.pathname.replace(/\/$/, '') === '/admin'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isAdmin ? <AdminDashboard /> : <App />}
  </React.StrictMode>,
)
