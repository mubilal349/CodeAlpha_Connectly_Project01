import axios from "axios";
import { getToken, logout } from "../utils/auth";

const api = axios.create({
  baseURL: "http://127.0.0.1:5001/api",
});

// Attach JWT token to outgoing requests
api.interceptors.request.use(
  (config) => {
    const token = getToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Allow Axios/browser to generate the multipart boundary for FormData.
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    } else if (config.data && !config.headers["Content-Type"]) {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Handle authentication errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isPasswordChangeRequest = error.config?.url?.includes(
      "/auth/change-password",
    );

    if (error.response?.status === 401 && !isPasswordChangeRequest) {
      logout();

      if (
        window.location.pathname !== "/" &&
        window.location.pathname !== "/login"
      ) {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  },
);

export default api;
