import axios from 'axios'

export const AUTH_TOKEN_KEY = 'nexora-auth-token'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 30000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const authApi = {
  getConfig: () => api.get('/api/auth/config'),
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  me: () => api.get('/api/auth/me'),
  updateMe: (data) => api.patch('/api/auth/me', data),
  listProfiles: () => api.get('/api/auth/profiles'),
  updateRole: (userId, role) => api.patch(`/api/auth/profiles/${userId}/role`, { role }),
}

export const employeesApi = {
  getAll: () => api.get('/api/employees/'),
  create: (data) => api.post('/api/employees/', data),
  update: (id, data) => api.put(`/api/employees/${id}`, data),
  delete: (id) => api.delete(`/api/employees/${id}`),
  upload: (formData) => api.post('/api/employees/upload', formData),
}

export const rosterApi = {
  generate: (data) => api.post('/api/roster/generate', data),
  getSchedules: (weekStart) => api.get('/api/roster/schedules', { params: weekStart ? { week_start: weekStart } : {} }),
  getWeeks: () => api.get('/api/roster/weeks'),
}

export const alertsApi = {
  getAll: (unreadOnly = false) => api.get('/api/alerts/', { params: { unread_only: unreadOnly } }),
  create: (data) => api.post('/api/alerts/', data),
  markRead: (id) => api.patch(`/api/alerts/${id}/read`),
  delete: (id) => api.delete(`/api/alerts/${id}`),
}

export const chatApi = {
  createSession: () => api.post('/api/chat/session'),
  listSessions: () => api.get('/api/chat/sessions'),
  deleteSession: (sessionId) => api.delete(`/api/chat/session/${sessionId}`),
  getMemory: (sessionId) => api.get(`/api/chat/memory/${sessionId}`),
  uploadDoc: (sessionId, formData) => api.post(`/api/chat/upload-doc?session_id=${sessionId}`, formData),
  sendMessage: (data) => api.post('/api/chat/message', data),
  getHistory: (sessionId) => api.get(`/api/chat/history/${sessionId}`),
}

export const dashboardApi = {
  getStats: () => api.get('/api/dashboard/stats'),
  analyzeFile: (formData) => api.post('/api/dashboard/analyze', formData),
}

export default api
