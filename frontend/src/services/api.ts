import axios from 'axios';

const API_BASE_URL = window.location.hostname === 'localhost' 
  ? 'http://localhost:8000' 
  : `${window.location.protocol}//${window.location.hostname}:8000`;

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Automatically inject JWT token into requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export const authService = {
  async signup(name: string, email: string, password: string) {
    const response = await api.post('/api/auth/signup', { name, email, password });
    return response.data;
  },

  async login(email: string, password: string) {
    const response = await api.post('/api/auth/login', { email, password });
    if (response.data.access_token) {
      localStorage.setItem('token', response.data.access_token);
    }
    return response.data;
  },

  logout() {
    localStorage.removeItem('token');
  },

  isAuthenticated() {
    return !!localStorage.getItem('token');
  }
};

export const videoService = {
  async upload(file: File, language: string) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('language', language);
    const response = await api.post('/api/videos/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  async importUrl(url: string, language: string) {
    const response = await api.post('/api/videos/import-url', { url, language });
    return response.data;
  },

  async getHistory() {
    const response = await api.get('/api/videos/history');
    return response.data;
  },

  async getStatus(id: number) {
    const response = await api.get(`/api/videos/status/${id}`);
    return response.data;
  },

  async deleteVideo(id: number) {
    const response = await api.delete(`/api/videos/${id}`);
    return response.data;
  },

  getDownloadUrl(id: number) {
    return `${API_BASE_URL}/api/videos/download/${id}`;
  },

  getVideoFileUrl(relativePath: string) {
    if (!relativePath) return '';
    // If it's already an absolute URL, return it
    if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
      return relativePath;
    }
    // Normalize path separator and point to static mount
    const normalized = relativePath.replace('uploads/', '').replace('outputs/', '');
    if (relativePath.startsWith('uploads') || relativePath.includes('/uploads/')) {
      return `${API_BASE_URL}/static/uploads/${normalized.split('/').pop()}`;
    }
    return `${API_BASE_URL}/static/outputs/${normalized.split('/').pop()}`;
  }
};

export default api;
