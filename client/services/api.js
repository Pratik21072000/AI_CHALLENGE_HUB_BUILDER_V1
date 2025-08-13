const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3002/api';

class ApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error || errorData.message || `HTTP error! status: ${response.status}`;
        const error = new Error(errorMessage);
        error.status = response.status;
        error.details = errorData.details;
        throw error;
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', {
        url,
        error: error.message,
        status: error.status,
        details: error.details
      });
      throw error;
    }
  }

  // Challenge endpoints
  async getChallenges() {
    return this.request('/challenges');
  }

  async getChallenge(id) {
    return this.request(`/challenges/${id}`);
  }

  async createChallenge(challengeData) {
    return this.request('/challenges', {
      method: 'POST',
      body: JSON.stringify(challengeData),
    });
  }

  async acceptChallenge(challengeId, username, committedDate) {
    return this.request('/challenges/accept', {
      method: 'POST',
      body: JSON.stringify({ challengeId, username, committedDate }),
    });
  }

  async withdrawChallenge(acceptanceId, username) {
    return this.request(`/challenges/accept/${acceptanceId}`, {
      method: 'DELETE',
      body: JSON.stringify({ username }),
    });
  }

  async getUserAcceptances(username) {
    return this.request(`/challenges/acceptances/${username}`);
  }

  async getChallengeAcceptances(challengeId) {
    return this.request(`/challenges/${challengeId}/acceptances`);
  }

  async getAllChallengeAcceptances() {
    return this.request('/challenges/acceptances');
  }

  async getChallengeAcceptanceStatus(challengeId, username) {
    return this.request(`/challenges/${challengeId}/acceptance-status?username=${encodeURIComponent(username)}`);
  }

  async updateChallenge(id, challengeData) {
    return this.request(`/challenges/${id}`, {
      method: 'PUT',
      body: JSON.stringify(challengeData),
    });
  }

  async deleteChallenge(id) {
    return this.request(`/challenges/${id}`, {
      method: 'DELETE',
    });
  }

  // Submission endpoints
  async getSubmissions() {
    return this.request('/submissions');
  }

  async getSubmission(id) {
    return this.request(`/submissions/${id}`);
  }

  async submitSolution(submissionData) {
    return this.request('/submissions', {
      method: 'POST',
      body: JSON.stringify(submissionData),
    });
  }

  async getUserSubmissions(username) {
    return this.request(`/submissions/user/${encodeURIComponent(username)}`);
  }

  async getChallengeSubmissions(challengeId) {
    return this.request(`/submissions/challenge/${challengeId}`);
  }

  async reviewSubmission(submissionId, reviewData) {
    return this.request(`/submissions/${submissionId}/review`, {
      method: 'PATCH',
      body: JSON.stringify(reviewData),
    });
  }

  async getReviews() {
    return this.request('/submissions/reviews');
  }

  async getAuditLog(challengeId) {
    return this.request(`/submissions/audit/${challengeId}`);
  }

  // User endpoints
  async getUsers() {
    return this.request('/users');
  }

  async getUser(username) {
    return this.request(`/users/${encodeURIComponent(username)}`);
  }

  async createUser(userData) {
    return this.request('/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async updateUserPoints(username, points, reason) {
    return this.request(`/users/${encodeURIComponent(username)}/points`, {
      method: 'PATCH',
      body: JSON.stringify({ points, reason }),
    });
  }

  async getLeaderboard() {
    return this.request('/users/leaderboard');
  }

  // Demo endpoints
  async initDemoData() {
    return this.request('/demo/init', {
      method: 'POST',
    });
  }

  async clearDemoData() {
    return this.request('/demo/clear', {
      method: 'DELETE',
    });
  }

  // Health check
  async ping() {
    return this.request('/ping');
  }
}

export const apiService = new ApiService();
export default apiService;
