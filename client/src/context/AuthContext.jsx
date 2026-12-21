import { createContext, useContext, useState } from 'react';
import { getPermissionsForRole } from '../utils/permissions';

const AuthContext = createContext(null);

const STORAGE_KEY = 'tenantos_auth_user';

const loadInitialUser = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(loadInitialUser);

  // Standalone login (backend JWT ready hone par apiFetch se replace karein)
  const login = ({ email, role = 'Admin' }) => {
    const authUser = {
      name: email.split('@')[0] || 'Tenant User',
      email,
      role,
      permissions: getPermissionsForRole(role),
    };
    setUser(authUser);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(authUser));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const switchRole = (newRole) => {
    if (!user) return;
    const updated = {
      ...user,
      role: newRole,
      permissions: getPermissionsForRole(newRole),
    };
    setUser(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const hasPermission = (permission) => {
    if (!permission) return true;
    return user?.permissions?.includes(permission) ?? false;
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, switchRole, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);