import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import authService from "../services/authService";
import userService from "../services/userService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrateUser = useCallback(async () => {
    try {
      const response = await userService.getCurrentUser();
      setUser(response?.data ?? null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateUser();
  }, [hydrateUser]);

  const login = useCallback(async (credentials) => {
    const response = await authService.login(credentials);
    const loggedInUser = response?.data?.user ?? null;
    setUser(loggedInUser);
    return response;
  }, []);

  const register = useCallback(async (payload) => {
    const response = await authService.register(payload);
    // Google registration logs the user in immediately and returns `data.user`
    if (response?.data?.user) {
      setUser(response.data.user);
    }
    return response;
  }, []);

  const verifyEmail = useCallback(async (payload) => {
    const response = await authService.verifyEmailOtp(payload);
    if (response?.data?.user) {
      setUser(response.data.user);
    }
    return response;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const updateUser = useCallback((updatedUser) => {
    setUser((prev) =>
      typeof updatedUser === "function" ? updatedUser(prev) : updatedUser
    );
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      hydrateUser,
      login,
      register,
      verifyEmail,
      logout,
      updateUser,
    }),
    [user, loading, hydrateUser, login, register, verifyEmail, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
