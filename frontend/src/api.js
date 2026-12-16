/**
 * Shared Axios instance for communicating with the FastAPI backend.
 * Automatically attaches the JWT from localStorage and handles 401 responses.
 */

import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
});

// Attach Bearer token to every outgoing request if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Clear stored session and redirect to /login on 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";

    // Do not redirect during a failed /auth/login attempt so the form can show the error
    if (status === 401 && !requestUrl.includes("/auth/login")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Extract a human-readable error message from an Axios/FastAPI error response.
 * Handles both string `detail` and FastAPI 422 validation error arrays.
 */
export function getApiErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d?.msg || "Invalid input").join(", ");
  }
  if (err?.message === "Network Error") {
    return "Cannot connect to server. Please make sure the backend is running.";
  }
  return fallback;
}

export default api;
