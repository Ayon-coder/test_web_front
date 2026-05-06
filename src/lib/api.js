import axios from 'axios';

// API Base URL - Configure here
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

console.log('🔗 API URL:', API_URL);

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 404) {
      console.error('❌ Resource not found:', error.config.url);
    } else if (error.response?.status === 500) {
      console.error('❌ Server error:', error.response.data?.error);
    } else if (error.message === 'Network Error' || !error.response) {
      console.error('❌ Connection error. Make sure backend is running on', API_URL);
    }
    return Promise.reject(error);
  }
);

// API Methods
export const api = {
  // Get all events
  getEvents: () => apiClient.get('/events'),

  // Get participants for an event
  getParticipants: (eventId) => apiClient.get(`/events/${eventId}/participants`),

  // Get template styling for an event
  getTemplate: (eventId) => apiClient.get(`/events/${eventId}/template`),

  // Search for a student
  searchStudent: (name, eventId) => apiClient.post('/search', { name, eventId }),

  // Health check
  healthCheck: () => apiClient.get('/health'),

  // Export axiosInstance for direct calls if needed
  axiosInstance: apiClient
};

export default apiClient;
