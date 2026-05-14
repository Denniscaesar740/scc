import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import Logo from '../components/Logo/Logo';

/* ── Premium branded loading screen ──
   SC logo with pulsing glow + "Standard Chartered" text that breathes. */
function AuthLoader() {
  return (
    <div className="sc-loader">
      <div className="sc-loader__content">
        <div className="sc-loader__logo-wrap">
          <Logo className="sc-loader__logo" />
        </div>
        <h1 className="sc-loader__title">
          <span className="sc-loader__title-line">Standard</span>
          <span className="sc-loader__title-line">Chartered</span>
        </h1>
        <p className="sc-loader__sub">Global Private Bank</p>
        <div className="sc-loader__dots">
          <span className="sc-loader__dot" />
          <span className="sc-loader__dot" />
          <span className="sc-loader__dot" />
        </div>
      </div>

      <style>{`
        .sc-loader {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          background: linear-gradient(135deg, #0a1628 0%, #0d2137 40%, #0a1628 100%);
          overflow: hidden;
          position: relative;
        }
        /* Subtle radial glow behind logo */
        .sc-loader::before {
          content: '';
          position: absolute;
          width: 420px;
          height: 420px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(56,210,0,0.12) 0%, rgba(4,115,234,0.08) 40%, transparent 70%);
          animation: sc-glow-bg 3s ease-in-out infinite;
        }
        @keyframes sc-glow-bg {
          0%, 100% { transform: scale(1); opacity: 0.6; }
          50%      { transform: scale(1.15); opacity: 1; }
        }

        .sc-loader__content {
          display: flex;
          flex-direction: column;
          align-items: center;
          z-index: 1;
          animation: sc-entrance 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @keyframes sc-entrance {
          from { opacity: 0; transform: scale(0.85) translateY(20px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }

        /* Logo wrapper — breathe animation */
        .sc-loader__logo-wrap {
          width: 120px;
          height: auto;
          margin-bottom: 28px;
          animation: sc-breathe 2.4s ease-in-out infinite;
          filter: drop-shadow(0 0 24px rgba(56,210,0,0.35)) drop-shadow(0 0 48px rgba(4,115,234,0.2));
        }
        .sc-loader__logo {
          width: 100%;
          height: auto;
        }
        /* Override SVG fill for the lettering to white on dark bg */
        .sc-loader__logo .logo-lettering {
          fill: #ffffff;
        }
        @keyframes sc-breathe {
          0%, 100% { transform: scale(1);    filter: drop-shadow(0 0 24px rgba(56,210,0,0.35)) drop-shadow(0 0 48px rgba(4,115,234,0.2)); }
          50%      { transform: scale(0.88); filter: drop-shadow(0 0 16px rgba(56,210,0,0.2))  drop-shadow(0 0 32px rgba(4,115,234,0.12)); }
        }

        /* Title */
        .sc-loader__title {
          margin: 0;
          text-align: center;
          font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
          font-weight: 300;
          font-size: 32px;
          letter-spacing: 6px;
          text-transform: uppercase;
          line-height: 1.25;
          color: #ffffff;
          animation: sc-text-glow 2.4s ease-in-out infinite;
        }
        .sc-loader__title-line {
          display: block;
        }
        @keyframes sc-text-glow {
          0%, 100% { opacity: 1;   text-shadow: 0 0 20px rgba(255,255,255,0.15), 0 0 40px rgba(56,210,0,0.1); }
          50%      { opacity: 0.7; text-shadow: 0 0 8px rgba(255,255,255,0.05),  0 0 16px rgba(56,210,0,0.05); }
        }

        /* Subtitle */
        .sc-loader__sub {
          margin: 14px 0 0;
          font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
          font-weight: 400;
          font-size: 13px;
          letter-spacing: 3px;
          text-transform: uppercase;
          color: rgba(255,255,255,0.45);
          animation: sc-sub-fade 2.4s ease-in-out infinite;
        }
        @keyframes sc-sub-fade {
          0%, 100% { opacity: 0.45; }
          50%      { opacity: 0.25; }
        }

        /* Loading dots */
        .sc-loader__dots {
          display: flex;
          gap: 8px;
          margin-top: 36px;
        }
        .sc-loader__dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #38D200;
          animation: sc-dot-pulse 1.4s ease-in-out infinite;
        }
        .sc-loader__dot:nth-child(2) { animation-delay: 0.2s; }
        .sc-loader__dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes sc-dot-pulse {
          0%, 80%, 100% { transform: scale(0.4); opacity: 0.3; }
          40%           { transform: scale(1);   opacity: 1; }
        }
      `}</style>
    </div>
  );
}

/* Redirect unauthenticated users to login */
export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <AuthLoader />;

  if (!user) {
    return <Navigate to="/login/pvb" state={{ from: location }} replace />;
  }

  return children;
}

/* Restrict route to admin profiles only */
export function AdminRoute({ children }) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) return <AuthLoader />;

  if (!user) {
    return <Navigate to="/login/pvb" state={{ from: location }} replace />;
  }

  if (!profile?.is_admin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

/* Redirect authenticated users away from login.
   While loading, show the login page content — avoids a flash spinner. */
export function PublicRoute({ children }) {
  const { user, profile, loading } = useAuth();

  // Still resolving auth — show the login page (feels instant, no flash).
  if (loading) return children;

  if (user && profile) {
    // profile.is_admin comes from the DB; non-admins always go to /dashboard.
    return <Navigate to={profile.is_admin ? '/admin' : '/dashboard'} replace />;
  }

  // Authenticated but profile stub not yet in state (extremely brief window).
  // Redirect to /dashboard — ProtectedRoute handles from there.
  if (user && !profile) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
