import axios from "axios";

const API = axios.create({
  baseURL: "https://bulkmail-backend-60ew.onrender.com",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token automatically to protected requests.
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("bulkmail_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default API;