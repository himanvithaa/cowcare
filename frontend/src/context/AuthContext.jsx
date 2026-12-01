import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, setStoredToken, getStoredToken } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('cowcare_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(getStoredToken());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function verifyUser() {
      if (token) {
        try {
          const res = await api.getMe();
          setUser(res.user);
          localStorage.setItem('cowcare_user', JSON.stringify(res.user));
        } catch (err) {
          logout();
        }
      }
      setLoading(false);
    }
    verifyUser();
  }, [token]);

  const login = async (username, password) => {
    const res = await api.login({ username, password });
    setStoredToken(res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    localStorage.setItem('cowcare_user', JSON.stringify(res.user));
    return res.user;
  };

  const logout = () => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    localStorage.removeItem('cowcare_user');
  };

  const value = {
    user,
    token,
    role: user?.role,
    isAdmin: user?.role === 'ADMIN',
    isVet: user?.role === 'VETERINARIAN',
    isOwner: user?.role === 'OWNER',
    isStaff: user?.role === 'MONITORING_STAFF',
    login,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
