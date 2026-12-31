import apiClient from '../api/apiClient';

const BASE = '/admin/transport';

function cleanParams(params) {
  const cleaned = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    const text = String(value).trim();
    if (!text || text === 'all') return;
    cleaned[key] = text;
  });
  return cleaned;
}

// ---------------- Routes ----------------
export async function listAdminRoutes(params = {}) {
  const response = await apiClient.get(`${BASE}/routes`, { params: cleanParams(params) });
  return Array.isArray(response.data) ? response.data : [];
}

export async function getAdminRoute(id) {
  const response = await apiClient.get(`${BASE}/routes/${id}`);
  return response.data;
}

export function createRoute(payload) {
  return apiClient.post(`${BASE}/routes`, payload);
}

export function updateRoute(id, payload) {
  return apiClient.put(`${BASE}/routes/${id}`, payload);
}

export function setRouteStatus(id, isActive) {
  return apiClient.patch(`${BASE}/routes/${id}/status`, { isActive });
}

export function deleteRoute(id) {
  return apiClient.delete(`${BASE}/routes/${id}`);
}

// ---------------- Stops ----------------
export function createStop(payload) {
  return apiClient.post(`${BASE}/stops`, payload);
}

export function updateStop(id, payload) {
  return apiClient.put(`${BASE}/stops/${id}`, payload);
}

export function deleteStop(id) {
  return apiClient.delete(`${BASE}/stops/${id}`);
}

// ---------------- Schedules ----------------
export function createSchedule(payload) {
  return apiClient.post(`${BASE}/schedules`, payload);
}

export function updateSchedule(id, payload) {
  return apiClient.put(`${BASE}/schedules/${id}`, payload);
}

export function deleteSchedule(id) {
  return apiClient.delete(`${BASE}/schedules/${id}`);
}

// ---------------- Fares ----------------
export function createFare(payload) {
  return apiClient.post(`${BASE}/fares`, payload);
}

export function updateFare(id, payload) {
  return apiClient.put(`${BASE}/fares/${id}`, payload);
}

export function deleteFare(id) {
  return apiClient.delete(`${BASE}/fares/${id}`);
}

// Turns the server's validation errors into { fieldName: message } for the forms
export function getFieldErrors(error) {
  const result = {};
  if (!error || !Array.isArray(error.errors)) return result;
  error.errors.forEach((item) => {
    if (!item || !item.field) return;
    const key = String(item.field).replace(/\[\d+\]/g, '').split('.').pop();
    if (!result[key]) result[key] = item.message;
  });
  return result;
}