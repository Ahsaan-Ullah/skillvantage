export class ApiError extends Error {
  constructor(message, errors = []) {
    super(message);
    this.errors = errors;
  }
}

// Mutations broadcast a window event so independent widgets (navbar bell, dashboard,
// search) can refresh without a global store.
export const EXCHANGES_CHANGED = 'skillvantage:exchanges-changed';
export const STUDENTS_CHANGED = 'skillvantage:students-changed';
const emit = (name) => (data) => { window.dispatchEvent(new Event(name)); return data; };

async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, data.errors || []);
  return data;
}

export const api = {
  meta: () => request('/meta'),
  students: () => request('/students'),
  student: (id) => request(`/students/${id}`),
  createStudent: (body) => request('/students', { method: 'POST', body }).then(emit(STUDENTS_CHANGED)),
  updateStudent: (id, body) => request(`/students/${id}`, { method: 'PUT', body }).then(emit(STUDENTS_CHANGED)),
  matches: (userId) => request(`/matches/${userId}`),
  exchanges: (userId) => request(userId ? `/exchanges?userId=${encodeURIComponent(userId)}` : '/exchanges'),
  dashboard: (userId) => request(`/exchanges/dashboard/${userId}`),
  createExchange: (body) => request('/exchanges', { method: 'POST', body }).then(emit(EXCHANGES_CHANGED)),
  setExchangeStatus: (id, status, actorId) =>
    request(`/exchanges/${id}/status`, { method: 'PATCH', body: { status, actorId } }).then(emit(EXCHANGES_CHANGED)),
  aiChat: (userId, message, history) => request('/ai/chat', { method: 'POST', body: { userId, message, history } }),
  aiPlan: (exchangeId, actorId) =>
    request(`/ai/plan/${exchangeId}`, { method: 'POST', body: { actorId } }).then(emit(EXCHANGES_CHANGED)),
  aiSuggestSkills: (userId, about) => request('/ai/suggest-skills', { method: 'POST', body: { userId, about } }),
  aiMessage: (body) => request('/ai/message', { method: 'POST', body }),
};
