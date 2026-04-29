import axios from "axios";
import { apiConfig } from "./apiConfig";
import { toast } from "../shared/utils/toastUtils";

const api = axios.create({
  baseURL: apiConfig.baseURL + apiConfig.routePrefix,
});

// Registered by AuthContext on mount
let logoutHandler = null;
export const setLogoutHandler = (fn) => {
  logoutHandler = fn;
};

// Attach JWT token to every outgoing request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Guard against duplicate toasts when multiple 401s fire simultaneously
let isLoggingOut = false;

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !isLoggingOut) {
      isLoggingOut = true;
      toast.error("Session expired. Please log in again.");
      if (logoutHandler) logoutHandler({ expired: true });
      // Reset guard after a short delay so future sessions can trigger it again
      setTimeout(() => {
        isLoggingOut = false;
      }, 2000);
    }
    return Promise.reject(error);
  }
);

// Separate instance for routes that don't use /finance prefix (e.g., PI Intimations)
export const apiNoPrefix = axios.create({
  baseURL: apiConfig.baseURL,
});

apiNoPrefix.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiNoPrefix.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !isLoggingOut) {
      isLoggingOut = true;
      toast.error("Session expired. Please log in again.");
      if (logoutHandler) logoutHandler({ expired: true });
      setTimeout(() => { isLoggingOut = false; }, 2000);
    }
    return Promise.reject(error);
  }
);

export default api;
