import api from './api';

const resumeService = {
  async uploadResume(file, { onUploadProgress, overwriteCorrected = false } = {}) {
    const formData = new FormData();
    formData.append('resume', file);
    formData.append('overwriteCorrected', String(overwriteCorrected));

    const response = await api.post('/resumes/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (onUploadProgress && progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onUploadProgress(percent);
        }
      },
    });
    return response.data;
  },

  async getMyResume() {
    const response = await api.get('/resumes/my-resume');
    return response.data;
  },

  async reanalyzeResume(applyToCorrected = false) {
    const response = await api.post('/resumes/analyze', { applyToCorrected });
    return response.data;
  },

  async saveCorrections(data) {
    const response = await api.put('/resumes/correct', data);
    return response.data;
  },

  async deleteResume(id) {
    const response = await api.delete(`/resumes/${id}`);
    return response.data;
  },

  async evaluateResumeFit(payload) {
    const response = await api.post('/resumes/evaluate-fit', payload);
    return response.data;
  },

  getResumeUrl(id, download = false) {
    const base = import.meta.env.VITE_API_URL || '/api';
    return `${base}/resumes/${id}/download${download ? '?download=true' : ''}`;
  },
};

export default resumeService;
