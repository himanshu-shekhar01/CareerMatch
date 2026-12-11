import api from './api';

const jobService = {
  async getJobs(params = {}) {
    const response = await api.get('/jobs', { params });
    return response.data;
  },

  async getJobById(id) {
    const response = await api.get(`/jobs/${id}`);
    return response.data;
  },

  async getRecommendedJobs() {
    const response = await api.get('/jobs/recommended');
    return response.data;
  },

  async getSavedJobs() {
    const response = await api.get('/jobs/saved');
    return response.data;
  },

  async getMyRecruiterJobs() {
    const response = await api.get('/jobs/my-jobs');
    return response.data;
  },

  async createJob(data) {
    const response = await api.post('/jobs', data);
    return response.data;
  },

  async updateJob(id, data) {
    const response = await api.put(`/jobs/${id}`, data);
    return response.data;
  },

  async deleteJob(id) {
    const response = await api.delete(`/jobs/${id}`);
    return response.data;
  },

  async toggleSaveJob(id) {
    const response = await api.post(`/jobs/${id}/save`);
    return response.data;
  },

  async getExternalSources() {
    const response = await api.get('/jobs/external/sources');
    return response.data;
  },

  async syncExternalJobs(data = {}) {
    const response = await api.post('/jobs/external/sync', data);
    return response.data;
  },
};

export default jobService;
