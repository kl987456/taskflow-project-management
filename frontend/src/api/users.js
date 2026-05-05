import api from './axios';

export const usersApi = {
  list:   (params)     => api.get('/users', { params }),
  get:    (id)         => api.get(`/users/${id}`),
  update: (id, data)   => api.put(`/users/${id}`, data),
};
