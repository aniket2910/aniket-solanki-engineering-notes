export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export const METHODS: Record<Method, { safe: boolean; idempotent: boolean; cacheable: boolean; body: boolean; use: string }> = {
  GET: { safe: true, idempotent: true, cacheable: true, body: false, use: 'Read a resource or a collection.' },
  POST: { safe: false, idempotent: false, cacheable: false, body: true, use: 'Create a resource or trigger an action. Add an Idempotency-Key to make retries safe.' },
  PUT: { safe: false, idempotent: true, cacheable: false, body: true, use: 'Replace the whole resource at a known URL. Sending it twice leaves the same state.' },
  PATCH: { safe: false, idempotent: false, cacheable: false, body: true, use: 'Change some fields. Idempotent only if the patch sets values rather than increments.' },
  DELETE: { safe: false, idempotent: true, cacheable: false, body: false, use: 'Remove a resource. A second DELETE returns 404 or 204 — same server state.' },
};

export interface Outcome {
  id: string;
  label: string;
  status: string;
  why: string;
}

export const OUTCOMES: Outcome[] = [
  { id: 'ok', label: 'Success', status: '', why: '' },
  { id: 'bad', label: 'Invalid input', status: '400 Bad Request', why: 'The client sent something malformed (missing field, wrong type). Fix the request; retrying won’t help.' },
  { id: 'auth', label: 'No / bad token', status: '401 Unauthorized', why: 'Not authenticated. 403 Forbidden is different: authenticated, but not allowed.' },
  { id: 'missing', label: 'Not found', status: '404 Not Found', why: 'No resource at that URL (or you are not allowed to know it exists).' },
  { id: 'conflict', label: 'State conflict', status: '409 Conflict', why: 'Valid request, but the resource is in the wrong state — e.g. the driver was already assigned.' },
  { id: 'limit', label: 'Rate limited', status: '429 Too Many Requests', why: 'Client is over its quota. Respect the Retry-After header and back off.' },
  { id: 'error', label: 'Server bug', status: '500 Internal Server Error', why: 'Our fault. Safe to retry only if the method is idempotent (or has an idempotency key).' },
  { id: 'down', label: 'Dependency down', status: '503 Service Unavailable', why: 'Overloaded or a dependency is down. Retry with exponential backoff and jitter.' },
];

export function successStatus(m: Method) {
  if (m === 'POST') return '201 Created';
  if (m === 'DELETE') return '204 No Content';
  return '200 OK';
}

export function requestText(m: Method) {
  const url = m === 'POST' ? '/v1/rides' : '/v1/rides/42';
  const body = METHODS[m].body ? `\nContent-Type: application/json\n\n${m === 'PATCH' ? '{ "dropoff": "Airport T2" }' : '{ "pickup": "MG Road", "dropoff": "Airport T2" }'}` : '';
  const key = m === 'POST' ? '\nIdempotency-Key: 6f1c…' : '';
  return `${m} ${url} HTTP/1.1\nHost: api.example.com\nAuthorization: Bearer eyJ…${key}${body}`;
}
