import { createContext, useContext, useEffect, useState } from "react";

import {
  saveAuth,
  getToken,
  getStoredUser,
  logout as clearAuth,
} from "../utils/auth";

import {
  registerUser,
  loginUser,
  getCurrentUser,
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore and verify the user's session
  useEffect(() => {
    const restoreSession = async () => {
      const token = getToken();

      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const response = await getCurrentUser();
        const currentUser = response.user;

        if (!currentUser) {
          throw new Error("Invalid user session.");
        }

        setUser(currentUser);
        saveAuth(token, currentUser);
      } catch (error) {
        clearAuth();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  // Register a new account
  const register = async (userData) => {
    return await registerUser(userData);
  };

  // Login an existing user
  const login = async (credentials) => {
    const response = await loginUser(credentials);

    if (!response.token || !response.user) {
      throw new Error("Invalid login response from server.");
    }

    saveAuth(response.token, response.user);
    setUser(response.user);

    return response;
  };

  // Logout the current user
  const logout = () => {
    clearAuth();
    setUser(null);
  };

  // Refresh current user information

  const refreshUser = async () => {
    const response = await getCurrentUser();

    if (!response?.user) {
      throw new Error("Unable to retrieve user information.");
    }

    const updatedUser = response.user;

    setUser(updatedUser);
    saveAuth(getToken(), updatedUser);

    return updatedUser;
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    register,
    login,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Custom authentication hook
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return context;
}
