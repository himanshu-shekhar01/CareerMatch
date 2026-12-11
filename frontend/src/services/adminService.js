import api from './api';

const adminService = {
  async getDashboard() {
    const response = await api.get('/admin/dashboard');
    return response.data;
  },

  async getUsers(params = {}) {
    const response = await api.get('/admin/users', { params });
    return response.data;
  },

  async toggleUserStatus(userId, isActive) {
    const response = await api.patch(`/admin/users/${userId}/status`, { isActive });
    return response.data;
  },

  async getJobs(params = {}) {
    const response = await api.get('/admin/jobs', { params });
    return response.data;
  },

  async updateJobStatus(jobId, status) {
    const response = await api.patch(`/admin/jobs/${jobId}/status`, { status });
    return response.data;
  },

  async deleteJob(jobId) {
    const response = await api.delete(`/admin/jobs/${jobId}`);
    return response.data;
  },

  async getApplications(params = {}) {
    const response = await api.get('/admin/applications', { params });
    return response.data;
  },

  async getSkills(params = {}) {
    const response = await api.get('/admin/skills', { params });
    return response.data;
  },

  async createSkill(data) {
    const response = await api.post('/admin/skills', data);
    return response.data;
  },

  async updateSkill(id, data) {
    const response = await api.put(`/admin/skills/${id}`, data);
    return response.data;
  },

  async deleteSkill(id) {
    const response = await api.delete(`/admin/skills/${id}`);
    return response.data;
  },

  async getAnalytics(params = {}) {
    const response = await api.get('/admin/analytics', { params });
    return response.data;
  },
};

export default adminService;
