import React, { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PreferencesProvider } from './context/PreferencesContext';
import axiosClient from './api/axiosClient';
import { createAdminSocket } from './api/socketClient';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import PolicyPage from './pages/PolicyPage';
import SwapInboxPage from './pages/SwapInboxPage';

const AppShell = () => {
  const { isAuthenticated, isAdmin, token } = useAuth();
  const [toast, setToast] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [swapInboxCount, setSwapInboxCount] = useState(0);

  const notify = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  useEffect(() => {
    let active = true;
    const fetchUnread = async () => {
      if (!isAuthenticated || !isAdmin) {
        if (active) setUnreadCount(0);
        return;
      }
      try {
        const res = await axiosClient.get('/admin/overview');
        if (active) setUnreadCount(res.data.stats?.unreadNotifications || 0);
      } catch {
        // Ignore transient errors
      }
    };
    const fetchSwapInboxCount = async () => {
      if (!isAuthenticated) {
        if (active) setSwapInboxCount(0);
        return;
      }
      try {
        const res = await axiosClient.get('/books/swap-inbox');
        if (active) setSwapInboxCount(res.data.pendingIncomingCount || 0);
      } catch {
        // Ignore
      }
    };
    fetchUnread();
    fetchSwapInboxCount();

    const socket = isAuthenticated && isAdmin && token ? createAdminSocket(token) : null;
    if (socket) {
      socket.on('admin:new-activity', (payload) => {
        if (!active) return;
        if (typeof payload?.unreadNotifications === 'number') {
          setUnreadCount(payload.unreadNotifications);
        }
        if (payload?.activity?.summary) {
          notify(`إشعار فوري للمدير: ${payload.activity.summary}`, 'success');
        }
      });
    }

    return () => {
      active = false;
      if (socket) socket.disconnect();
    };
  }, [isAuthenticated, isAdmin, token, notify]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Navbar unreadCount={unreadCount} swapInboxCount={swapInboxCount} />

      {toast && (
        <div
          className={`fixed bottom-5 left-5 z-50 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-lg ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          {toast.message}
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-8">
        <Routes>
          <Route path="/" element={<HomePage onNotify={notify} />} />
          <Route path="/login" element={<LoginPage onNotify={notify} adminOnly={false} />} />
          <Route path="/admin/login" element={<LoginPage onNotify={notify} adminOnly={true} />} />
          <Route path="/register" element={<RegisterPage onNotify={notify} />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage onNotify={notify} />} />
          <Route
            path="/admin"
            element={
              isAuthenticated && isAdmin ? (
                <AdminDashboardPage onNotify={notify} onUnreadChange={setUnreadCount} />
              ) : (
                <Navigate to="/admin/login" replace />
              )
            }
          />
          <Route path="/swap-inbox" element={<SwapInboxPage onNotify={notify} onInboxCountChange={setSwapInboxCount} />} />
          <Route path="/policy" element={<PolicyPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <PreferencesProvider>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </PreferencesProvider>
    </BrowserRouter>
  );
}
