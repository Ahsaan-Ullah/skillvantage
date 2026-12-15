import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api';

const KEY = 'skillvantage.userId';
const LEGACY_KEY = 'skillswap.userId'; // pre-rebrand sessions

// Carry over a login saved before the rebrand.
try {
  const legacy = localStorage.getItem(LEGACY_KEY);
  if (legacy && !localStorage.getItem(KEY)) localStorage.setItem(KEY, legacy);
  localStorage.removeItem(LEGACY_KEY);
} catch { /* storage unavailable */ }

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => !!localStorage.getItem(KEY));

  useEffect(() => {
    const id = localStorage.getItem(KEY);
    if (!id) return;
    api.student(id)
      .then(setUser)
      .catch(() => localStorage.removeItem(KEY))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback((student) => {
    localStorage.setItem(KEY, student.id);
    setUser(student);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(KEY);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
