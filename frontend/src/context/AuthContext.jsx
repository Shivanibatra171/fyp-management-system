import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import api, { clearApiCache } from '../services/api';
import { prefetchRoleWorkspace } from '../utils/prefetch';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('fyp_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('fyp_token') || null);
  // Render immediately if cached user + token already exist; verify silently in background
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('fyp_token') && !localStorage.getItem('fyp_user')));
  const skipInitialVerifyRef = useRef(false);

  // Initialize and verify authentication on app load
  useEffect(() => {
    const verifyAuth = async () => {
      const savedToken = localStorage.getItem('fyp_token');
      if (savedToken && !skipInitialVerifyRef.current) {
        try {
          const res = await api.get('/auth/me');
          if (res.data?.success && res.data?.user) {
            setUser(res.data.user);
            localStorage.setItem('fyp_user', JSON.stringify(res.data.user));
          }
        } catch (error) {
          console.warn('[AuthContext] Token verification notice:', error.message);
          if (error.response?.status === 401) {
            clearApiCache();
            localStorage.removeItem('fyp_token');
            localStorage.removeItem('fyp_user');
            setUser(null);
            setToken(null);
          }
        }
      }
      setLoading(false);
    };

    verifyAuth();
  }, []);

  // Login handler
  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data?.success && res.data?.token) {
      const authToken = res.data.token;
      const authUser = res.data.user;

      skipInitialVerifyRef.current = true;
      localStorage.setItem('fyp_token', authToken);
      localStorage.setItem('fyp_user', JSON.stringify(authUser));

      setToken(authToken);
      setUser(authUser);
      prefetchRoleWorkspace(authUser.role);
      return authUser;
    }
    throw new Error(res.data?.message || 'Login failed');
  };

  // Register handler (students, supervisors, admins)
  const register = async (userData) => {
    const res = await api.post('/auth/register', userData);
    if (res.data?.success && res.data?.token) {
      const authToken = res.data.token;
      const authUser = res.data.user;

      skipInitialVerifyRef.current = true;
      localStorage.setItem('fyp_token', authToken);
      localStorage.setItem('fyp_user', JSON.stringify(authUser));

      setToken(authToken);
      setUser(authUser);
      prefetchRoleWorkspace(authUser.role);
      return authUser;
    }
    throw new Error(res.data?.message || 'Registration failed');
  };

  // Google Login / Single Sign-On handler
  const googleLogin = async ({ email, name, role }) => {
    const res = await api.post('/auth/google', { email, name, role });
    if (res.data?.success && res.data?.token) {
      const authToken = res.data.token;
      const authUser = res.data.user;

      skipInitialVerifyRef.current = true;
      localStorage.setItem('fyp_token', authToken);
      localStorage.setItem('fyp_user', JSON.stringify(authUser));

      setToken(authToken);
      setUser(authUser);
      prefetchRoleWorkspace(authUser.role);
      return authUser;
    }
    throw new Error(res.data?.message || 'Google authentication failed');
  };

  // Refresh user data from server
  const refreshUser = async () => {
    try {
      const res = await api.get('/auth/me', { fresh: true });
      if (res.data?.success && res.data?.user) {
        setUser(res.data.user);
        localStorage.setItem('fyp_user', JSON.stringify(res.data.user));
        return res.data.user;
      }
    } catch (error) {
      console.error('[AuthContext] Refresh user error:', error.message);
    }
  };

  // Logout handler
  const logout = () => {
    clearApiCache();
    localStorage.removeItem('fyp_token');
    localStorage.removeItem('fyp_user');
    setUser(null);
    setToken(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!token && !!user,
        login,
        register,
        googleLogin,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
