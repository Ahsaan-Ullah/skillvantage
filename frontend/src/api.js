export class ApiError extends Error {
  constructor(message, errors = []) {
    super(message);
    this.errors = errors;
  }
}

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
  createStudent: (body) => request('/students', { method: 'POST', body }),
  updateStudent: (id, body) => request(`/students/${id}`, { method: 'PUT', body }),
  matches: (userId) => request(`/matches/${userId}`),
  dashboard: (userId) => request(`/exchanges/dashboard/${userId}`),
  createExchange: (body) => request('/exchanges', { method: 'POST', body }),
  setExchangeStatus: (id, status, actorId) =>
    request(`/exchanges/${id}/status`, { method: 'PATCH', body: { status, actorId } }),
};
