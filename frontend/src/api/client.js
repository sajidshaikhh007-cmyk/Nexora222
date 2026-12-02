import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8000',
  timeout: 30000,
})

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
  uploadDoc: (sessionId, formData) => api.post(`/api/chat/upload-doc?session_id=${sessionId}`, formData),
  sendMessage: (data) => api.post('/api/chat/message', data),
  getHistory: (sessionId) => api.get(`/api/chat/history/${sessionId}`),
}

export const dashboardApi = {
  getStats: () => api.get('/api/dashboard/stats'),
  analyzeFile: (formData) => api.post('/api/dashboard/analyze', formData),
}

export default api
