// FILE: frontend/src/services/civicService.js (NEW)
import apiClient from '../api/apiClient';

// apiClient already returns the response body: { success, data, pagination }

export const listRecords = (resource, params, signal) =>
  apiClient.get(`/${resource}`, { params, signal });
export const getRecord = (resource, id, signal) =>
  apiClient.get(`/${resource}/${id}`, { signal }).then((body) => body.data);

export const createReport = (body) => apiClient.post('/reports', body).then((body) => body.data);
export const listMyReports = () => apiClient.get('/reports/my').then((body) => body.data);
export const updateMyReport = (id, body) => apiClient.patch(`/reports/${id}`, body).then((body) => body.data);
export const withdrawReport = (id) => apiClient.delete(`/reports/${id}`);

export const adminList = (type, params) =>
  apiClient.get(`/admin/civic/${type}`, { params });
export const adminCreate = (type, body) => apiClient.post(`/admin/civic/${type}`, body);
export const adminUpdate = (type, id, body) => apiClient.patch(`/admin/civic/${type}/${id}`, body);
export const adminDelete = (type, id) => apiClient.delete(`/admin/civic/${type}/${id}`);

export const listReportNotifications = () => apiClient.get('/reports/notifications').then((body) => body.data);
export const readReportNotification = (id) => apiClient.patch(`/reports/notifications/${id}/read`);