import { getSubdomainFromHost } from '../utils/subdomain';

const API_PORT = import.meta.env.VITE_API_PORT || '5000';

export const getApiBaseUrl = () => {
  const subdomain = getSubdomainFromHost();
  if (subdomain) {
    return `http://${subdomain}.localhost:${API_PORT}/api`;
  }
  return `http://localhost:${API_PORT}/api`;
};

export const apiFetch = async (endpoint, options = {}) => {
  const subdomain = getSubdomainFromHost();
  const headers = {
    'Content-Type': 'application/json',
    ...(subdomain ? { 'x-tenant-subdomain': subdomain } : {}),
    ...options.headers,
  };

  const response = await fetch(`${getApiBaseUrl()}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `API Error: ${response.status}`);
  }

  return data;
};