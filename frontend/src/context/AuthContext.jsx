import { createContext, useState, useEffect, useCallback } from 'react';
import * as authApi from '../api/auth';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const fetchUser = useCallback(async () => {
    try {
      const { data } = await authApi.getUser();
      setUser(data.data || data);
      setSessionExpired(false);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      setSessionExpired(true);
    };
    window.addEventListener('auth:session-expired', handleExpired);
    return () =>
      window.removeEventListener('auth:session-expired', handleExpired);
  }, []);

  const login = async (email, password) => {
    const res = await authApi.login(email, password);
    setSessionExpired(false);
    const loggedInUser = res.data?.user?.data || res.data?.user || null;
    if (loggedInUser) {
      setUser(loggedInUser);
    } else {
      await fetchUser();
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setSessionExpired(false);
    }
  };

  const isAdmin = user?.role === 'admin';
  const isAssessor = user?.role === 'assessor';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionExpired,
        login,
        logout,
        isAdmin,
        isAssessor,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
