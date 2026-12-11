import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

export const getDashboardPathByRole = (role) => {
  switch (role) {
    case 'candidate':
      return '/candidate/dashboard';
    case 'recruiter':
      return '/recruiter/dashboard';
    case 'admin':
      return '/admin/dashboard';
    default:
      return '/login';
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await authService.getMe();
      setUser(res.data?.user || null);
      return res.data?.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const register = async (formData) => {
    const res = await authService.register(formData);
    const createdUser = res.data?.user || null;
    setUser(createdUser);
    return createdUser;
  };

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    const loggedInUser = res.data?.user || null;
    setUser(loggedInUser);
    return loggedInUser;
  };

  const setupAdmin = async (formData) => {
    const res = await authService.setupAdmin(formData);
    const createdAdmin = res.data?.user || null;
    setUser(createdAdmin);
    return createdAdmin;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    register,
    login,
    setupAdmin,
    logout,
    refreshUser,
    getDashboardPathByRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
