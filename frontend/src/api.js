const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export class ApiError extends Error {
  constructor(message, status, details) { super(message); this.status = status; this.details = details; }
}
export async function request(path, { token, ...options } = {}) {
  if (!base) throw new ApiError('Set VITE_API_URL in your .env file to connect the API.', 0);
  let response;
  try { response = await fetch(`${base}${path}`, { ...options, headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } }); }
  catch { throw new ApiError('Could not reach the TutorConnect API. Check that it is running and its URL is correct.', 0); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.error || data.message || `Request failed (${response.status}).`, response.status, data.details);
  return data;
}
export const api = {
  login: body => request('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: body => request('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  tutors: params => request(`/api/tutors${params?.toString() ? `?${params}` : ''}`),
  tutor: id => request(`/api/tutors/${encodeURIComponent(id)}`),
  student: token => request('/api/students/me', { token }),
  updateStudent: (token, body) => request('/api/students/me', { token, method: 'PATCH', body: JSON.stringify(body) }),
  bookings: token => request('/api/bookings', { token }),
  createBooking: (token, body) => request('/api/bookings', { token, method: 'POST', body: JSON.stringify(body) }),
  updateBooking: (token, id, status) => request(`/api/bookings/${encodeURIComponent(id)}/status`, { token, method: 'PATCH', body: JSON.stringify({ status }) })
};
