import { apiFetch } from './api';

export async function loginRequest({ email, password }) {
  const res = await apiFetch('/auth/login', {
    method: 'POST',
    body: { email, password },
    skipAuth: true,
  });
  return res?.data;
}

export async function registerRequest({ name, email, password, role }) {
  const res = await apiFetch('/auth/register', {
    method: 'POST',
    body: { name, email, password, role },
    skipAuth: true,
  });
  return res?.data;
}

export async function meRequest(tokenOverride) {
  const res = await apiFetch('/auth/me', {
    method: 'GET',
    token: tokenOverride,
  });
  return res?.data;
}
