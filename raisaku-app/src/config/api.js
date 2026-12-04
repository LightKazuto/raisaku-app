// Base URL backend diambil dari env (lihat .env.development / .env.production)
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

export const API_URL = `${API_BASE_URL}/api`;
