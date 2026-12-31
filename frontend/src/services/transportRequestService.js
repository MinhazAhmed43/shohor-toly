import apiClient from '../api/apiClient';

// ---------------- Logged-in users ----------------
export function submitRouteRequest(payload) {
  return apiClient.post('/transport/requests', payload);
}

export async function fetchMyRouteRequests() {
  const response = await apiClient.get('/transport/requests/mine');
  return Array.isArray(response.data) ? response.data : [];
}

export function withdrawRouteRequest(id) {
  return apiClient.delete(`/transport/requests/${id}`);
}

// ---------------- Admin ----------------
export async function listAdminRouteRequests(status = 'pending') {
  const response = await apiClient.get('/admin/transport/requests', { params: { status } });
  return Array.isArray(response.data) ? response.data : [];
}

export function reviewRouteRequest(id, decision, reason = '') {
  return apiClient.patch(`/admin/transport/requests/${id}/review`, { decision, reason });
}