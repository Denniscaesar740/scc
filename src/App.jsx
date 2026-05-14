import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './lib/AuthContext';
import { ProtectedRoute, PublicRoute, AdminRoute } from './lib/RouteGuards';
import Header from './components/Header/Header';
import Footer from './components/Footer/Footer';
import CookieConsent from './components/CookieConsent/CookieConsent';
import Home from './pages/Home';
import PrivateBanking from './pages/PrivateBanking';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import './index.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public login — redirect to dashboard if already signed in */}
          <Route
            path="/login/pvb"
            element={
              <PublicRoute>
                <PrivateBanking />
              </PublicRoute>
            }
          />

          {/* Protected dashboard — redirect to login if not signed in */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          {/* Admin Dashboard */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />

          {/* Main marketing site */}
          <Route
            path="/*"
            element={
              <div className="app-wrapper">
                <Header />
                <Home />
                <Footer />
              </div>
            }
          />
        </Routes>
      </BrowserRouter>
      <CookieConsent />
    </AuthProvider>
  );
}

export default App;
