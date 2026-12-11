import api from './api';

const applicationService = {
  async applyToJob({ jobId, coverNote = '' }) {
    const response = await api.post('/applications', { jobId, coverNote });
    return response.data;
  },

  async getMyApplications(params = {}) {
    const response = await api.get('/applications/my-applications', { params });
    return response.data;
  },

  async getApplicationById(id) {
    const response = await api.get(`/applications/${id}`);
    return response.data;
  },

  async withdrawApplication(id) {
    const response = await api.delete(`/applications/${id}/withdraw`);
    return response.data;
  },
};

export default applicationService;
