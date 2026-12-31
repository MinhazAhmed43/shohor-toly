import apiClient from '../api/apiClient';

export const listNeighborhoods = (params) => apiClient.get('/neighborhoods', { params });
export const getNeighborhood = (slug) => apiClient.get(`/neighborhoods/${slug}`);
export const myNeighborhoods = () => apiClient.get('/neighborhoods/my');
export const myNotifications = () => apiClient.get('/neighborhoods/notifications');
export const myMembership = (id) => apiClient.get(`/neighborhoods/${id}/membership`);
export const joinNeighborhood = (id) => apiClient.post(`/neighborhoods/${id}/join`);
export const submitVerification = (id, body) => apiClient.post(`/neighborhoods/${id}/verification`, body);
export const leaveNeighborhood = (id) => apiClient.delete(`/neighborhoods/${id}/membership`);
export const listMemberships = (id, params) => apiClient.get(`/neighborhoods/${id}/admin/memberships`, { params });
export const reviewMembership = (id, membershipId, body) =>
  apiClient.patch(`/neighborhoods/${id}/admin/memberships/${membershipId}`, body);
export const adminList = (params) => apiClient.get('/admin/neighborhoods', { params });
export const adminSave = (id, body) =>
  id ? apiClient.put(`/admin/neighborhoods/${id}`, body) : apiClient.post('/admin/neighborhoods', body);
export const adminStatus = (id, status) => apiClient.patch(`/admin/neighborhoods/${id}/status`, { status });
export const setLocalAdmin = (id, userId, action) =>
  apiClient.patch(`/admin/neighborhoods/${id}/local-admins`, { userId, action });

// Neighborhood insights
export const listMembers = (id, params) => apiClient.get(`/neighborhoods/${id}/members`, { params });
export const setDirectoryPrivacy = (id, showInDirectory) =>
  apiClient.patch(`/neighborhoods/${id}/directory-privacy`, { showInDirectory });
export const getStats = (id) => apiClient.get(`/neighborhoods/${id}/stats`);
export const getActivity = (id) => apiClient.get(`/neighborhoods/${id}/activity`);
export const getAdminStats = (id) => apiClient.get(`/neighborhoods/${id}/admin-stats`);
export const platformStats = () => apiClient.get('/admin/neighborhood-stats');
export const adminHistory = (id, params) => apiClient.get(`/admin/neighborhoods/${id}/admin-history`, { params });
export const readNotifications = () => apiClient.patch('/neighborhoods/notifications/read');
// Neighborhood map
export const getMap = (id) => apiClient.get(`/neighborhoods/${id}/map`);
export const addPlace = (id, body) => apiClient.post(`/neighborhoods/${id}/map/places`, body);
export const updatePlace = (id, placeId, body) => apiClient.put(`/neighborhoods/${id}/map/places/${placeId}`, body);
export const deletePlace = (id, placeId) => apiClient.delete(`/neighborhoods/${id}/map/places/${placeId}`);