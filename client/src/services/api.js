/**
 * Smart Campus Navigation System - API Client Service
 * Course: MM0705 Discrete Mathematics
 */

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const defaultHeaders = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, config);
    const rawText = await response.text();
    let data = {};
    if (rawText) {
      try {
        data = JSON.parse(rawText);
      } catch {
        if (!response.ok) {
          throw new Error(`Server returned HTTP ${response.status} (non-JSON response).`);
        }
        throw new Error('Server returned invalid JSON response.');
      }
    }
    if (!response.ok) {
      throw new Error(data.error || `Request failed with status ${response.status}`);
    }
    return data;
  } catch (error) {
    console.error(`API Error on ${endpoint}:`, error);
    throw error;
  }
}

export const CampusAPI = {
  // Get health status
  getHealth: () => request('/health'),

  // Get all campus locations (with optional category filter)
  getLocations: (category = null) => {
    const query = category ? `?category=${encodeURIComponent(category)}` : '';
    return request(`/locations${query}`);
  },

  // Get full campus graph data (locations, walkways, blocked state)
  getGraph: () => request('/graph'),

  // Calculate shortest path route
  calculateRoute: ({ source, destination, weight_metric = 'distance', accessible_only = false }) => {
    return request('/route', {
      method: 'POST',
      body: JSON.stringify({
        source,
        destination,
        weight_metric,
        accessible_only,
      }),
    });
  },

  // Calculate primary and alternative routes (Yen's K-Shortest Paths)
  calculateAlternativeRoutes: ({ source, destination, weight_metric = 'distance', accessible_only = false }) => {
    return request('/alternative-routes', {
      method: 'POST',
      body: JSON.stringify({
        source,
        destination,
        weight_metric,
        accessible_only,
      }),
    });
  },

  // Calculate accessible-only route
  calculateAccessibilityRoute: ({ source, destination, weight_metric = 'distance' }) => {
    return request('/accessibility-route', {
      method: 'POST',
      body: JSON.stringify({ source, destination, weight_metric }),
    });
  },

  // Block a walkway
  blockWalkway: (walkway_id) => {
    return request('/walkways/block', {
      method: 'POST',
      body: JSON.stringify({ walkway_id }),
    });
  },

  // Unblock a walkway
  unblockWalkway: (walkway_id) => {
    return request('/walkways/unblock', {
      method: 'POST',
      body: JSON.stringify({ walkway_id }),
    });
  },

  // Reset all walkways to open
  resetWalkways: () => {
    return request('/walkways/reset', {
      method: 'POST',
    });
  },

  // Get graph analysis metrics (degrees, matrix, list, components)
  getGraphAnalysis: () => request('/graph/analysis'),

  // Enumerate simple paths between two nodes (Unit 2 Combinatorics)
  countSimplePaths: ({ source, destination, max_depth = 6 }) => {
    return request('/graph/paths', {
      method: 'POST',
      body: JSON.stringify({ source, destination, max_depth }),
    });
  },

  // Get Discrete Math educational demos
  getDiscreteMathDemos: () => request('/discrete-math/demos'),
};

export default CampusAPI;
