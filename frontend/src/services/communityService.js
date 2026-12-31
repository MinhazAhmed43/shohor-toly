import apiClient from '../api/apiClient';

const url = (id, path) => `/neighborhoods/${id}/${path}`;
export const list = (id, path, params) => apiClient.get(url(id, path), { params });
export const create = (id, path, body) => apiClient.post(url(id, path), body);
export const update = (id, path, body) => apiClient.patch(url(id, path), body);
export const remove = (id, path) => apiClient.delete(url(id, path));