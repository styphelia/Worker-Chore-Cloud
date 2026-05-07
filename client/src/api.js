import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

export const getMembers = () => api.get('/members').then(r => r.data);
export const addMember = (data) => api.post('/members', data).then(r => r.data);
export const deleteMember = (id) => api.delete(`/members/${id}`);

export const getChores = (start, end) =>
  api.get('/chores', { params: { start, end } }).then(r => r.data);

export const createChore = (data) => api.post('/chores', data).then(r => r.data);
export const updateChore = (id, data) => api.put(`/chores/${id}`, data).then(r => r.data);
export const deleteChore = (id) => api.delete(`/chores/${id}`);

export const createException = (choreId, data) =>
  api.post(`/chores/${choreId}/exceptions`, data).then(r => r.data);
