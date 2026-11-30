import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_LAB8_API_URL || 'http://127.0.0.1:3008/api',
  timeout: 5000
});

export function errorMessage(error) {
  return error.response?.data?.message || 'Unable to reach the API. Check that the server is running.';
}
