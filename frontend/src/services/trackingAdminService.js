import apiClient from '../api/apiClient';

const BASE = '/admin/transport';

const cleanParams = (params) => {
  const cleaned = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === 'all') return;
    cleaned[key] = value;
  });
  return cleaned;
};

// Vehicles. Answers: { success, data, pagination }
export function listVehicles(params = {}) {
  return apiClient.get(`${BASE}/vehicles`, { params: cleanParams(params) });
}

export async function getVehicle(id) {
  const response = await apiClient.get(`${BASE}/vehicles/${id}`);
  return response.data;
}

// Answer data: { vehicle, deviceKey } (deviceKey is only present once, when a key was created)
export async function registerVehicle(payload) {
  const response = await apiClient.post(`${BASE}/vehicles`, payload);
  return response;
}

export function updateVehicle(id, payload) {
  return apiClient.put(`${BASE}/vehicles/${id}`, payload);
}

export function setVehicleStatus(id, payload) {
  return apiClient.patch(`${BASE}/vehicles/${id}/status`, payload);
}

// Returns the new key. It is shown to the admin once and never stored by the page.
export async function rotateDeviceKey(id) {
  const response = await apiClient.post(`${BASE}/vehicles/${id}/device-key`);
  return response.data.deviceKey;
}

export function revokeDeviceKey(id) {
  return apiClient.delete(`${BASE}/vehicles/${id}/device-key`);
}

// History of GPS positions and manual updates. Answer: { success, data, pagination }
export function getVehicleHistory(id, params = {}) {
  return apiClient.get(`${BASE}/vehicles/${id}/history`, { params: cleanParams(params) });
}

export function createManualUpdate(payload) {
  return apiClient.post(`${BASE}/manual-updates`, payload);
}

// Corrects a manual update, or voids it with { voided: true, voidReason }
export function correctManualUpdate(id, payload) {
  return apiClient.patch(`${BASE}/manual-updates/${id}`, payload);
}