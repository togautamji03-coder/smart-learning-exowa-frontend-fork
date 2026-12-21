import axios from "axios";

const BACKEND_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/+$/, "");
const BASE_URL = `${BACKEND_ORIGIN}/api`;

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

//--------------------------------------------------
// Request Interceptor
//--------------------------------------------------

api.interceptors.request.use(

  (config) => {

    const token = localStorage.getItem("token");

    if (token) {

      config.headers.Authorization = `Bearer ${token}`;

    }

    return config;

  },

  (error) => Promise.reject(error)

);

//--------------------------------------------------
// Response Interceptor
//--------------------------------------------------

api.interceptors.response.use(

  (response) => response,

  (error) => {

    console.error("API Error:", error);

    return Promise.reject(error);

  }

);

export default api;
