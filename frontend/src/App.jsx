import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Logout from './pages/Logout'
import Signup from './pages/Signup'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import SplashLoader from './components/SplashLoader'

import AdminLayout from './layouts/AdminLayout'
import Overview from './pages/admin/Overview'
import SystemSettings from './pages/admin/SystemSettings'
import ClientRoster from './pages/admin/ClientRoster'
import ClientDetail from './pages/admin/ClientDetail'
import BulkNotifications from './pages/admin/BulkNotifications'
import TariffManagement from './pages/admin/TariffManagement'

import ClientLayout from './layouts/ClientLayout'
import DashboardHome from './pages/client/DashboardHome'
import Billing from './pages/client/Billing'
import Profile from './pages/client/Profile'

function App() {
  const [isInitialLoad, setIsInitialLoad] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialLoad(false)
    }, 2000)
    return () => clearTimeout(timer)
  }, [])

  if (isInitialLoad) {
    return <SplashLoader text="Synchronizing Data..." />
  }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/logout" element={<Logout />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="overview" element={<Overview />} />
          <Route path="roster" element={<ClientRoster />} />
          <Route path="client/:id" element={<ClientDetail />} />
          <Route path="notifications" element={<BulkNotifications />} />
          <Route path="tariffs" element={<TariffManagement />} />
          <Route path="settings" element={<SystemSettings />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        
        <Route path="/dashboard" element={<ClientLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="billing" element={<Billing />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Routes>
    </Router>
  )
}

export default App
