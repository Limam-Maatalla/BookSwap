import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import axiosClient from '../api/axiosClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('bookswap_token') || '');
  const [loading, setLoading] = useState(true);

  const saveSession = useCallback((newToken, userData) => {
    localStorage.setItem('bookswap_token', newToken);
    setToken(newToken);
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('bookswap_token');
    setToken('');
    setUser(null);
  }, []);

  useEffect(() => {
    const fetchCurrentUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await axiosClient.get('/auth/me');
        setUser(res.data.user);
      } catch {
        logout();
      } finally {
        setLoading(false);
      }
    };
    fetchCurrentUser();
  }, [token, logout]);

  const register = async (payload) => {
    const res = await axiosClient.post('/auth/register', payload);
    if (!res.data.requiresEmailOtp && res.data.token) {
      saveSession(res.data.token, res.data.user);
    }
    return res.data;
  };

  const verifyRegisterOtp = async (payload) => {
    const res = await axiosClient.post('/auth/verify-register-otp', payload);
    if (res.data.token && res.data.user) {
      saveSession(res.data.token, res.data.user);
    }
    return res.data;
  };

  const registerAdmin = async (payload) => {
    const res = await axiosClient.post('/auth/admin/register', payload);
    if (res.data.token && res.data.user) {
      saveSession(res.data.token, res.data.user);
    }
    return res.data;
  };

  const login = async (payload) => {
    const res = await axiosClient.post('/auth/login', payload);
    if (!res.data.requiresFirstLoginOtp && res.data.token) {
      saveSession(res.data.token, res.data.user);
    }
    return res.data;
  };

  const verifyFirstLoginOtp = async (payload) => {
    const res = await axiosClient.post('/auth/verify-first-login-otp', payload);
    saveSession(res.data.token, res.data.user);
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        register,
        verifyRegisterOtp,
        registerAdmin,
        login,
        verifyFirstLoginOtp,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
