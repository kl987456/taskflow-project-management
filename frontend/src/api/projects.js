import api from './axios';

export const projectsApi = {
  list:         (params)           => api.get('/projects', { params }),
  get:          (id)               => api.get(`/projects/${id}`),
  create:       (data)             => api.post('/projects', data),
  update:       (id, data)         => api.put(`/projects/${id}`, data),
  delete:       (id)               => api.delete(`/projects/${id}`),
  getMembers:   (id)               => api.get(`/projects/${id}/members`),
  addMember:    (id, data)         => api.post(`/projects/${id}/members`, data),
  removeMember: (id, userId)       => api.delete(`/projects/${id}/members/${userId}`),
  listTasks:    (id, params)       => api.get(`/projects/${id}/tasks`, { params }),
  createTask:   (id, data)         => api.post(`/projects/${id}/tasks`, data),
};
