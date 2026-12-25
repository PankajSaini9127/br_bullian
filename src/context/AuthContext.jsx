import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { jwtDecode } from 'jwt-decode';
import { toast } from 'react-toastify';
import { startLoading, stopLoading } from '../utils/loader';

const AuthContext = createContext(null);

const clearStoredAuth = () => {
  localStorage.removeItem('isAuthenticated');
  localStorage.removeItem('user');
  localStorage.removeItem('token');
  localStorage.removeItem('activeCompanyId');
  localStorage.removeItem('activeCompanyName');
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
  const [activeCompanyId, setActiveCompanyId] = useState(() => localStorage.getItem('activeCompanyId') || '');
  const [activeCompanyName, setActiveCompanyName] = useState(() => localStorage.getItem('activeCompanyName') || '');
  const [loading, setLoading] = useState(true);
  const unauthorizedHandledRef = useRef(false);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setUser(null);
    setToken(null);
    setActiveCompanyId('');
    setActiveCompanyName('');
    clearStoredAuth();
  }, []);

  const switchCompany = useCallback((companyId, companyName) => {
    const idStr = companyId ? String(companyId) : '';
    const nameStr = companyName || '';
    setActiveCompanyId(idStr);
    setActiveCompanyName(nameStr);
    if (idStr) {
      localStorage.setItem('activeCompanyId', idStr);
    } else {
      localStorage.removeItem('activeCompanyId');
    }
    if (nameStr) {
      localStorage.setItem('activeCompanyName', nameStr);
    } else {
      localStorage.removeItem('activeCompanyName');
    }
  }, []);

  useEffect(() => {
    const storedAuth = localStorage.getItem('isAuthenticated');
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');

    if (storedAuth === 'true' && storedUser && isTokenValid(storedToken)) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        setToken(storedToken);
        setIsAuthenticated(true);
        const storedCompanyId = localStorage.getItem('activeCompanyId') || parsedUser?.companyId || '';
        const storedCompanyName = localStorage.getItem('activeCompanyName') || parsedUser?.companyName || '';
        if (storedCompanyId) {
          setActiveCompanyId(storedCompanyId);
          localStorage.setItem('activeCompanyId', storedCompanyId);
        }
        if (storedCompanyName) {
          setActiveCompanyName(storedCompanyName);
          localStorage.setItem('activeCompanyName', storedCompanyName);
        }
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
      if (loggedInUser?.companyId) {
        setActiveCompanyId(String(loggedInUser.companyId));
        localStorage.setItem('activeCompanyId', String(loggedInUser.companyId));
      } else {
        setActiveCompanyId('');
        localStorage.removeItem('activeCompanyId');
      }
      if (loggedInUser?.companyName) {
        setActiveCompanyName(loggedInUser.companyName);
        localStorage.setItem('activeCompanyName', loggedInUser.companyName);
      } else {
        setActiveCompanyName('');
        localStorage.removeItem('activeCompanyName');
      }

      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    } finally {
      stopLoading();
    }
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, token, setUser, login, logout, loading, activeCompanyId, activeCompanyName, switchCompany }}>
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
