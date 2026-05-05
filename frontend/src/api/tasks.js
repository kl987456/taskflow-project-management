import api from './axios';

export const tasksApi = {
  getMyTasks: (params) => api.get('/tasks/my-tasks', { params }),
  get:        (id)     => api.get(`/tasks/${id}`),
  update:     (id, data) => api.put(`/tasks/${id}`, data),
  delete:     (id)     => api.delete(`/tasks/${id}`),
};
