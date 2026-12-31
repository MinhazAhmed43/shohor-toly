import apiClient from '../api/apiClient';

export const getOptions = () => apiClient.get('/marketplace/options');
export const listListings = (params) => apiClient.get('/marketplace/listings', { params });
export const getListing = (id) => apiClient.get(`/marketplace/listings/${id}`);
export const myListings = (params) => apiClient.get('/marketplace/my-listings', { params });
export const createListing = (body) => apiClient.post('/marketplace/listings', body);
export const updateListing = (id, body) => apiClient.put(`/marketplace/listings/${id}`, body);
export const setListingStatus = (id, status) => apiClient.patch(`/marketplace/listings/${id}/status`, { status });
export const deleteListing = (id) => apiClient.delete(`/marketplace/listings/${id}`);
export const reportListing = (id, body) => apiClient.post(`/marketplace/listings/${id}/reports`, body);
export const getSeller = (userId) => apiClient.get(`/marketplace/sellers/${userId}`);

// Moderation
export const moderationReports = (params) => apiClient.get('/marketplace/moderation/reports', { params });
export const reviewReport = (id, body) => apiClient.patch(`/marketplace/moderation/reports/${id}`, body);
export const moderationListings = (params) => apiClient.get('/marketplace/moderation/listings', { params });
export const moderateListing = (id, body) => apiClient.patch(`/marketplace/moderation/listings/${id}`, body);