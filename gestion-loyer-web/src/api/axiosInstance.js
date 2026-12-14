import axios from "axios";

const apiHost = window.location.hostname || "localhost";
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || `http://${apiHost}:8080/api`;

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${token}`,
    };
  }

  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    // Session expiree ou absente : on repart de la page de connexion.
    if (error?.response?.status === 401 && !String(error.config?.url || "").startsWith("/auth/")) {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      if (window.location.pathname !== "/login") window.location.assign("/login");
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;