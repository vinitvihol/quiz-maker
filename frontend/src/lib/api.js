const TOKEN_KEY = 'quiz_maker_jwt';

const RAW_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearToken() {
  setToken(null);
}

export async function apiFetch(path, options = {}) {
  const { body, headers: customHeaders = {}, token: explicitToken, ...rest } = options;
  const token = explicitToken !== undefined ? explicitToken : getToken();

  const headers = {
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...customHeaders,
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
    body: body !== undefined && typeof body !== 'string' ? JSON.stringify(body) : body,
  });

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => '');
    payload = text ? { error: text } : null;
  }

  if (!response.ok) {
    const err = new Error(payload?.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

export const authApi = {
  register: (data) => apiFetch('/api/auth/register', { method: 'POST', body: data }),
  login: (data) => apiFetch('/api/auth/login', { method: 'POST', body: data }),
  guest: (displayName) =>
    apiFetch('/api/auth/guest', {
      method: 'POST',
      body: displayName ? { displayName } : {},
    }),
  me: () => apiFetch('/api/auth/me'),
};

export const quizApi = {
  health: () => apiFetch('/api/health'),
  generateFromText: (data) => apiFetch('/api/generate-quiz', { method: 'POST', body: data }),
  generateFromTopic: (data) => apiFetch('/api/generate-quiz-topic', { method: 'POST', body: data }),
  getBySlug: (shareSlug) => apiFetch(`/api/quizzes/${encodeURIComponent(shareSlug)}`),
  submit: (quizId, data) => apiFetch(`/api/quizzes/${encodeURIComponent(quizId)}/submit`, { method: 'POST', body: data }),
  getDashboard: () => apiFetch('/api/dashboard'),
  getWeakSpots: () => apiFetch('/api/weak-spots'),
  getHistory: () => apiFetch('/api/history'),
  getLeaderboard: (quizId) =>
    apiFetch(quizId ? `/api/leaderboard?quizId=${encodeURIComponent(quizId)}` : '/api/leaderboard'),
};
