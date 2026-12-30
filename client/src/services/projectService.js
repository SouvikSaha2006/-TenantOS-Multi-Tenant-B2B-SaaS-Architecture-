import { apiFetch } from './api';

export async function listProjects({ status } = {}) {
  const query = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
  const res = await apiFetch(`/projects${query}`, { method: 'GET' });
  return {
    items: Array.isArray(res?.data) ? res.data : [],
    count: typeof res?.count === 'number' ? res.count : Array.isArray(res?.data) ? res.data.length : 0,
  };
}

export async function getProject(id) {
  const res = await apiFetch(`/projects/${encodeURIComponent(id)}`, { method: 'GET' });
  return res?.data ?? null;
}

export async function createProject({ name, description, status = 'active' }) {
  const res = await apiFetch('/projects', {
    method: 'POST',
    body: { name, description, status },
  });
  return res?.data ?? null;
}

export async function updateProject(id, payload) {
  const res = await apiFetch(`/projects/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
  return res?.data ?? null;
}

export async function deleteProject(id) {
  return apiFetch(`/projects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
