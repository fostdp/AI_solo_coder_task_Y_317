const API_BASE = '/api';

class ApiClient {
  async request(endpoint, options = {}) {
    try {
      const response = await fetch(API_BASE + endpoint, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        },
        ...options
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error);
      throw error;
    }
  }

  async getHealth() {
    return this.request('/health');
  }

  async getHydrologicalParams() {
    return this.request('/hydrological');
  }

  async getHydrologicalParam(id) {
    return this.request(`/hydrological/${id}`);
  }

  async createHydrologicalParam(data) {
    return this.request('/hydrological', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async updateHydrologicalParam(id, data) {
    return this.request(`/hydrological/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  async deleteHydrologicalParam(id) {
    return this.request(`/hydrological/${id}`, {
      method: 'DELETE'
    });
  }

  async getSnapshots() {
    return this.request('/snapshots');
  }

  async getSnapshot(id) {
    return this.request(`/snapshots/${id}`);
  }

  async createSnapshot(data) {
    return this.request('/snapshots', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async deleteSnapshot(id) {
    return this.request(`/snapshots/${id}`, {
      method: 'DELETE'
    });
  }

  async getAncientProjects() {
    return this.request('/ancient-projects');
  }

  async getEmpiricalParams() {
    return this.request('/empirical-params');
  }

  async computeScourAnalysis(params) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/scour-analysis/compute?${query}`);
  }

  async createScourAnalysis(data) {
    return this.request('/scour-analysis', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async getScourAnalyses(snapshotId) {
    const query = snapshotId ? `?snapshot_id=${snapshotId}` : '';
    return this.request(`/scour-analysis${query}`);
  }
}

window.api = new ApiClient();
