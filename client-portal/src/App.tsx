import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Profile from './pages/Profile';
import ExploreProducts from './pages/ExploreProducts';
import MyProducts from './pages/MyProducts';
import Subscriptions from './pages/Subscriptions';
import Billing from './pages/Billing';
import NotFound from './pages/NotFound';
import SidebarLayout from './components/Layout/SidebarLayout';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { ToastProvider } from './components/Layout/ToastProvider';
import { SkeletonReveal, useGlobalMotion } from './components/UI';
import './App.css';

const MAIN_SITE_SIGNIN =
  import.meta.env.VITE_MAIN_SITE_URL ||
  (window.location.hostname === 'localhost' ? 'http://localhost:8080' : 'https://originyx.in');

function GlobalLoader({ message = 'Loading workspace…' }: { message?: string }) {
  return (
    <div className="min-h-screen w-full flex bg-bg-primary p-6 gap-6">
      <div style={{ width: 220, flexShrink: 0 }} className="hidden md:block">
        <SkeletonReveal loading durationMs={400} ariaLabel={message}>
          <div style={{ height: 'calc(100vh - 48px)' }} />
        </SkeletonReveal>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <SkeletonReveal loading durationMs={400} ariaLabel={message} skeleton={
          <div style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="ox-skeleton-default__line" style={{ width: 180, height: 20 }} />
            <div className="ox-skeleton-default__line" style={{ width: 110, height: 32, borderRadius: 9999 }} />
          </div>
        }>
          <div style={{ height: 72 }} />
        </SkeletonReveal>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          {[0, 1, 2].map((i) => (
            <SkeletonReveal key={i} loading durationMs={400} ariaLabel={message}>
              <div style={{ height: 120 }} />
            </SkeletonReveal>
          ))}
        </div>
        <SkeletonReveal loading durationMs={400} ariaLabel={message}>
          <div style={{ height: 260 }} />
        </SkeletonReveal>
        <span className="sr-only">{message}</span>
      </div>
    </div>
  );
}

/**
 * Route guard that requires a valid authenticated Supabase session.
 * If unauthenticated, safely redirects to the Originyx sign-in modal
 * with the intended return destination encoded.
 */
function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading, isLoggingOut } = useAuth();
  const location = useLocation();

  useEffect(() => {
    // Only redirect when initialization is complete, not logging out, and no user session exists
    if (!loading && !isLoggingOut && !user) {
      const intended = encodeURIComponent(
        window.location.origin + location.pathname + location.search
      );
      window.location.replace(`${MAIN_SITE_SIGNIN}?next=${intended}`);
    }
  }, [user, loading, isLoggingOut, location]);

  if (loading) {
    return <GlobalLoader message="Loading workspace…" />;
  }

  if (isLoggingOut) {
    return <GlobalLoader message="Signing out…" />;
  }

  if (!user) {
    return <GlobalLoader message="Sign in required, redirecting please wait..." />;
  }

  return <>{children}</>;
}

/**
 * Handles the OAuth callback from Supabase.
 * Supabase redirects back to the Client Portal after OAuth.
 * This component waits for the session to be established, then
 * sends the user to /dashboard (or a stored next destination).
 */
function AuthCallback() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (user) {
      const stored = sessionStorage.getItem('cp_return_path');
      sessionStorage.removeItem('cp_return_path');
      navigate(stored || '/dashboard', { replace: true });
    }
  }, [user, loading, navigate]);

  return <GlobalLoader message="Authenticating…" />;
}

export default function App() {
  useGlobalMotion();
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter basename="/">
          <Routes>
            {/* Local login page — used for OAuth callback (Supabase redirects here) */}
            <Route path="/login" element={<Login />} />
            <Route path="/auth/callback" element={<AuthCallback />} />

            {/* Public routes — accessible without authentication */}
            <Route
              path="/explore"
              element={
                <SidebarLayout>
                  <ExploreProducts />
                </SidebarLayout>
              }
            />

            {/* Protected routes — require a valid Supabase session */}
            <Route
              path="/dashboard"
              element={
                <Protected>
                  <SidebarLayout>
                    <Dashboard />
                  </SidebarLayout>
                </Protected>
              }
            />

            <Route
              path="/my-products"
              element={
                <Protected>
                  <SidebarLayout>
                    <MyProducts />
                  </SidebarLayout>
                </Protected>
              }
            />
            
            <Route
              path="/subscriptions"
              element={
                <Protected>
                  <SidebarLayout>
                    <Subscriptions />
                  </SidebarLayout>
                </Protected>
              }
            />
            
            <Route
              path="/billing"
              element={
                <Protected>
                  <SidebarLayout>
                    <Billing />
                  </SidebarLayout>
                </Protected>
              }
            />

            <Route
              path="/account"
              element={
                <Protected>
                  <SidebarLayout>
                    <Profile />
                  </SidebarLayout>
                </Protected>
              }
            />

            {/* Default: redirect root to dashboard (Protected will handle auth) */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* 404 Not Found Page for unknown application routes */}
            <Route
              path="*"
              element={
                <SidebarLayout>
                  <NotFound />
                </SidebarLayout>
              }
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
