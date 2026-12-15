import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api';

const KEY = 'skillswap.userId';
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
