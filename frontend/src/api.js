/**
 * Unified API Client for CowCare AI
 */

const API_BASE = '/api';

export function getStoredToken() {
  return localStorage.getItem('cowcare_token');
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('cowcare_token', token);
  } else {
    localStorage.removeItem('cowcare_token');
  }
}

async function request(endpoint, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Handle FormData (multipart for video upload)
  if (options.body instanceof FormData) {
    delete headers['Content-Type'];
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  if (response.status === 401) {
    // If unauthorized, clear token and optionally redirect
    if (token && !endpoint.includes('/auth/login')) {
      localStorage.removeItem('cowcare_token');
      localStorage.removeItem('cowcare_user');
      window.location.href = '/login';
    }
  }

  // For CSV downloads or binary streams
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('text/csv')) {
    const blob = await response.blob();
    return blob;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || data.message || `Request failed with status ${response.status}`);
  }

  return data;
}

export const api = {
  // Auth
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (userData) => request('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
  getMe: () => request('/auth/me'),

  // Cows
  getCows: (params = '') => request(`/cows${params ? `?${params}` : ''}`),
  getCow: (id) => request(`/cows/${id}`),
  registerCow: (cowData) => request('/cows', { method: 'POST', body: JSON.stringify(cowData) }),
  updateCow: (id, cowData) => request(`/cows/${id}`, { method: 'PUT', body: JSON.stringify(cowData) }),
  deleteCow: (id) => request(`/cows/${id}`, { method: 'DELETE' }),

  // BCS & Weight
  recordBCS: (cowId, data) => request(`/cows/${cowId}/bcs`, { method: 'POST', body: JSON.stringify(data) }),
  recordWeight: (cowId, data) => request(`/cows/${cowId}/weights`, { method: 'POST', body: JSON.stringify(data) }),

  // Nutrition Engine
  calculateNutrition: (cowId, params) => request(`/cows/${cowId}/nutrition/calculate`, { method: 'POST', body: JSON.stringify(params) }),

  // Feed & Water Intake
  getFeedIntake: (cowId) => request(`/cows/${cowId}/feed-intake`),
  recordManualFeed: (data) => request('/intake/feed/manual', { method: 'POST', body: JSON.stringify(data) }),
  getWaterIntake: (cowId) => request(`/cows/${cowId}/water-intake`),
  recordManualWater: (data) => request('/intake/water/manual', { method: 'POST', body: JSON.stringify(data) }),
  simulateSensors: (params) => request('/intake/simulate', { method: 'POST', body: JSON.stringify(params) }),

  // Video & Behaviour
  analyzeVideo: (formData) => request('/video/analyze', { method: 'POST', body: formData }),

  // Health Anomalies
  runScreening: () => request('/anomalies/screen', { method: 'POST' }),
  getAnomalies: (params = '') => request(`/anomalies${params ? `?${params}` : ''}`),
  reviewAnomaly: (alertId, data) => request(`/anomalies/${alertId}/review`, { method: 'PUT', body: JSON.stringify(data) }),

  // Emergency SOS
  triggerSOS: (sosData) => request('/emergencies/sos', { method: 'POST', body: JSON.stringify(sosData) }),
  getEmergencies: (params = '') => request(`/emergencies${params ? `?${params}` : ''}`),
  getEmergencyDetail: (id) => request(`/emergencies/${id}`),
  acknowledgeSOS: (id, data) => request(`/emergencies/${id}/acknowledge`, { method: 'POST', body: JSON.stringify(data) }),
  resolveSOS: (id, data) => request(`/emergencies/${id}/resolve`, { method: 'POST', body: JSON.stringify(data) }),
  cancelSOS: (id, data) => request(`/emergencies/${id}/cancel`, { method: 'POST', body: JSON.stringify(data) }),
  runEscalation: () => request('/emergencies/escalate', { method: 'POST' }),

  // Dashboard Metrics & Charts
  getDashboardStats: () => request('/dashboard/stats'),
  getDashboardCharts: () => request('/dashboard/charts'),

  // Consultations & Appointments
  addConsultation: (cowId, data) => request(`/cows/${cowId}/consultations`, { method: 'POST', body: JSON.stringify(data) }),
  getAppointments: () => request('/appointments'),
  requestAppointment: (data) => request('/appointments', { method: 'POST', body: JSON.stringify(data) }),
  updateAppointment: (id, data) => request(`/appointments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Master Metadata
  getFacilities: () => request('/facilities'),
  getOwners: () => request('/owners'),
  getVets: () => request('/vets'),
  getFeedTypes: () => request('/feed-types'),

  // CSV Exports
  exportCowCSV: (cowId) => request(`/reports/cow/${cowId}/csv`),
  exportEmergenciesCSV: () => request('/reports/emergencies/csv')
};
