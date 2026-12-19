import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { jwtDecode } from 'jwt-decode';
import { toast } from 'react-toastify';
import { startLoading, stopLoading } from '../utils/loader';

const AuthContext = createContext(null);

const clearStoredAuth = () => {
  localStorage.removeItem('isAuthenticated');
  localStorage.removeItem('user');
  localStorage.removeItem('token');
};

const isTokenValid = (token) => {
  if (!token || typeof token !== 'string') return false;
  try {
    const decoded = jwtDecode(token);
    if (!decoded || typeof decoded.exp !== 'number') return false;
    return decoded.exp * 1000 > Date.now();
  } catch {
    return false;
  }
};

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const unauthorizedHandledRef = useRef(false);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setUser(null);
    setToken(null);
    clearStoredAuth();
  }, []);

  useEffect(() => {
    const storedAuth = localStorage.getItem('isAuthenticated');
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');

    if (storedAuth === 'true' && storedUser && isTokenValid(storedToken)) {
      try {
        setUser(JSON.parse(storedUser));
        setToken(storedToken);
        setIsAuthenticated(true);
      } catch {
        clearStoredAuth();
      }
    } else if (storedAuth || storedUser || storedToken) {
      clearStoredAuth();
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      if (unauthorizedHandledRef.current) return;
      unauthorizedHandledRef.current = true;
      logout();
      toast.error('Session expired! Please login again.');
      setTimeout(() => {
        unauthorizedHandledRef.current = false;
      }, 3000);
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [logout]);

  const login = async (userData) => {
    startLoading();
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
      const response = await fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => null);
        throw new Error(errBody?.message || 'Login failed');
      }

      const data = await response.json();

      const loggedInUser = data?.data?.user || data?.user || userData;
      const authToken = data?.data?.token || data?.token;

      if (!authToken) {
        throw new Error('Authentication token missing in response');
      }

      setIsAuthenticated(true);
      setUser(loggedInUser);
      setToken(authToken);
      localStorage.setItem('isAuthenticated', 'true');
      localStorage.setItem('user', JSON.stringify(loggedInUser));
      localStorage.setItem('token', authToken);

      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    } finally {
      stopLoading();
    }
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, token, setUser, login, logout, loading }}>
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
