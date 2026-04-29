import React, { createContext, useState, useContext, useEffect, useRef } from "react";
import { toast } from "../../shared/utils/toastUtils";
import { apiConfig } from "../../config/apiConfig";
import { setLogoutHandler } from "../../config/axiosInstance";

const AuthContext = createContext();

const SESSION_EXPIRY_MS = 12 * 60 * 60 * 1000; // 12 hours
const REMEMBER_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Always use localStorage — "Remember me" only controls expiry duration
const getActiveStorage = () => localStorage;

const isSessionExpired = () => {
  const storage = getActiveStorage();
  const expiryTime = storage.getItem("expiry");
  if (!expiryTime) return true;
  return new Date().getTime() > new Date(expiryTime).getTime();
};

const clearAuthStorage = () => {
  const keys = ["user", "token", "userId", "expiry"];
  keys.forEach((key) => {
    localStorage.removeItem(key);
  });
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const storage = getActiveStorage();
    const storedUser = storage.getItem("user");
    return storedUser && !isSessionExpired() ? JSON.parse(storedUser) : null;
  });
  const [token, setToken] = useState(() => {
    const storage = getActiveStorage();
    return storage.getItem("token") && !isSessionExpired()
      ? storage.getItem("token")
      : null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const warnedRef = useRef(false);

  useEffect(() => {
    if (isSessionExpired()) {
      setUser(null);
      setToken(null);
      clearAuthStorage();
    }
  }, []);

  // Register logout handler for the axios 401 interceptor
  useEffect(() => {
    setLogoutHandler(logout);
  });

  // Periodic session expiry check (every 60s while logged in)
  useEffect(() => {
    if (!token) return;

    const interval = setInterval(() => {
      const storage = getActiveStorage();
      const expiryTime = storage.getItem("expiry");
      const tokenStillExists = storage.getItem("token");

      // If storage was cleared (e.g. manually or from another tab), treat as expired
      if (!expiryTime || !tokenStillExists) {
        toast.error("Your session has expired. Redirecting to login...");
        logout({ expired: true });
        return;
      }

      const remaining = new Date(expiryTime).getTime() - Date.now();

      if (remaining <= 0) {
        toast.error("Your session has expired. Redirecting to login...");
        logout({ expired: true });
        return;
      }

      // Warn at 5 minutes remaining (once per session)
      if (remaining <= 5 * 60 * 1000 && !warnedRef.current) {
        warnedRef.current = true;
        const mins = Math.ceil(remaining / 60000);
        toast.warning(
          `Your session expires in ${mins} minute${mins !== 1 ? "s" : ""}. Please save your work.`,
          { duration: 15000 }
        );
      }
    }, 60 * 1000);

    return () => clearInterval(interval);
  }, [token]);

  const login = async (credentials, remember = false) => {
    try {
      setLoading(true);
      setError(null);
      sessionStorage.removeItem("sessionExpired");
      warnedRef.current = false;

      const response = await fetch(`${apiConfig.baseURL}${apiConfig.endpoints.login}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(credentials),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      setUser(data.user);
      setToken(data.token);

      // Always persist in localStorage — "Remember me" only extends expiry
      const expiryMs = remember ? REMEMBER_EXPIRY_MS : SESSION_EXPIRY_MS;

      clearAuthStorage();

      localStorage.setItem("rememberMe", String(remember));
      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("userId", JSON.stringify(data.id));
      localStorage.setItem("token", data.token);
      const expiryTime = new Date(new Date().getTime() + expiryMs);
      localStorage.setItem("expiry", expiryTime.toISOString());

      // Save username for pre-filling on next visit
      if (remember) {
        localStorage.setItem("savedUsername", credentials.username);
      } else {
        localStorage.removeItem("savedUsername");
      }

      toast.success("Login successful! Redirecting...");
      setTimeout(() => {
        window.location.href = "/tada-approval";
      }, 1100);

      // Don't set loading=false on success — page is navigating away.
      // Keeps the button in its loading state so the user sees continuous feedback.
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
      setLoading(false);
    }
  };

  const logout = (options = {}) => {
    setUser(null);
    setToken(null);

    // Mark session as expired so Login page can show a banner
    if (options.expired) {
      sessionStorage.setItem("sessionExpired", "true");
    }

    // Clear auth data from both storages
    clearAuthStorage();
    localStorage.removeItem("rememberMe");

    // Clear app-specific caches
    localStorage.removeItem("InstallationCallsData");
    localStorage.removeItem("OutOfWarrantyCallsData");
    localStorage.removeItem("serviceCallsData");
    localStorage.removeItem("ClosedActivitiesData");
    localStorage.removeItem("InstallationActivitiesData");
    localStorage.removeItem("OutOfWarrantyActivitiesData");
    localStorage.removeItem("RadiologyActivitiesData");
    localStorage.removeItem("RadiologyCallsData");
    localStorage.removeItem("WaitingCallsData");
    localStorage.removeItem("serviceCallsActivitiesData");
    localStorage.removeItem("ClosedServiceCallsData");

    if (options.expired) {
      window.location.href = "/";
    } else {
      toast.remove("Logged out successfully");
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, token, login, logout, loading, error }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use the auth context
export const useAuth = () => useContext(AuthContext);
