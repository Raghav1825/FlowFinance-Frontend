import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "./AuthContext";
import userService from "../services/userService";

const STORAGE_KEY = "expenseflow-theme";
const ThemeContext = createContext(null);

function getInitialTheme() {
  if (typeof window === "undefined") return "light";
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === "dark" || saved === "light") return saved;
  return "light";
}

export function ThemeProvider({ children }) {
  const { user, updateUser } = useAuth();
  const [theme, setThemeState] = useState(getInitialTheme);

  // Sync theme from backend user.preferences.theme when available
  useEffect(() => {
    const preferredTheme = user?.preferences?.theme;
    if (preferredTheme === "dark" || preferredTheme === "light") {
      setThemeState(preferredTheme);
      window.localStorage.setItem(STORAGE_KEY, preferredTheme);
    }
  }, [user?.preferences?.theme]);

  // Apply/remove Tailwind's `dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const setTheme = useCallback(
    async (nextTheme) => {
      if (nextTheme !== "light" && nextTheme !== "dark") return;
      setThemeState(nextTheme);

      if (user) {
        updateUser((prev) =>
          prev
            ? {
                ...prev,
                preferences: {
                  ...prev.preferences,
                  theme: nextTheme,
                },
              }
            : prev
        );

        try {
          await userService.updatePreferences({ theme: nextTheme });
        } catch {
          // Keep local theme active even if backend sync fails
        }
      }
    },
    [user, updateUser]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === "dark",
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
