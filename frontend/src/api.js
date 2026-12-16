const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

async function request(path, { key, body, ...options } = {}) {
  let response;
  try {
    response = await fetch(base + path, {
      ...options,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(key ? { Authorization: 'Bearer ' + key } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error('Could not reach the server. Make sure the backend is running.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) {
    throw new Error(result?.message || 'The server did not return a valid response.');
  }
  return result;
}

export const tickets = {
  create: (details) => request('/tickets', { method: 'POST', body: details }),
  find: (reference) => request('/tickets/' + encodeURIComponent(reference.trim())),
  list: (key) => request('/staff/tickets', { key }),
  advance: (reference, expectedStatus, key) => request(
    '/staff/tickets/' + encodeURIComponent(reference) + '/status',
    { method: 'PATCH', key, body: { expectedStatus } },
  ),
};

