import api from './api';

const recruiterService = {
  async getDashboardSummary() {
    const response = await api.get('/recruiter/dashboard');
    return response.data;
  },

  async getCompanyProfile() {
    const response = await api.get('/recruiter/company');
    return response.data;
  },

  async saveCompanyProfile(data) {
    const response = await api.put('/recruiter/company', data);
    return response.data;
  },

  async uploadCompanyLogo(file) {
    const formData = new FormData();
    formData.append('avatar', file);
    const response = await api.post('/recruiter/company/logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  async getApplicants(params = {}) {
    const response = await api.get('/recruiter/applicants', { params });
    return response.data;
  },

  async updateApplicationStatus(applicationId, data) {
    const response = await api.patch(`/recruiter/applications/${applicationId}/status`, data);
    return response.data;
  },

  async searchCandidates(params = {}) {
    const response = await api.get('/recruiter/candidates', { params });
    return response.data;
  },

  async getAnalytics(params = {}) {
    const response = await api.get('/recruiter/analytics', { params });
    return response.data;
  },
};

export default recruiterService;
