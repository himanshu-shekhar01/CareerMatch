import axios from 'axios';

/**
 * Centralized Axios client configured to send HTTP-only cookies
 * on every request to the CareerMatch Express backend.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
