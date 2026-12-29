export const RECOVERY_WINDOW_MS = 90_000;
const READ_TIMEOUT_MS = 15_000;
const RETRY_DELAY_MS = 5_000;
const RETRY_STATUSES = new Set([502, 503, 504]);

function apiError(message, status) {
  const error = Error(message);
  error.status = status;
  return error;
}

export function isTemporaryApiError(error) {
  return RETRY_STATUSES.has(error.status) ||
    error.name === 'TimeoutError' ||
    error instanceof TypeError;
}

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, ms);
    function abort() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal?.addEventListener('abort', abort, { once: true });
  });
}

async function request(path, options, signal) {
  const { onCleanupPending, onRetry, onBackendReady, deadline, ...requestOptions } = options;
  const method = (options.method || 'GET').toUpperCase();
  const multipart = options.body instanceof FormData;
  const headers = new Headers(options.headers);
  if (!multipart && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const res = await fetch('/api' + path, {
    credentials: 'same-origin',
    ...requestOptions,
    method,
    signal,
    headers,
    body: ['GET', 'HEAD'].includes(method)
      ? undefined
      : multipart
        ? options.body
        : JSON.stringify(options.body ?? {}),
  });

  let data = {};
  if (method !== 'HEAD' && res.status !== 204) {
    try {
      data = await res.json();
    } catch (error) {
      if (signal?.aborted) throw signal.reason;
      if (res.ok) throw apiError('The backend returned an invalid response.', 502);
    }
  }
  if (!res.ok) {
    throw apiError(data?.error || 'Unable to connect. Please try again.', res.status);
  }
  if (path === '/health' && method === 'GET' && data?.status !== 'ok') {
    throw apiError('Backend is not ready yet.', 503);
  }
  if (res.headers.get('X-Asset-Cleanup-Pending') === 'true') onCleanupPending?.();
  return data;
}

async function readWithRecovery(path, options) {
  const { signal, onRetry, deadline = Date.now() + RECOVERY_WINDOW_MS } = options;
  let lastError;
  while (Date.now() < deadline) {
    if (signal?.aborted) throw signal.reason;
    const timeout = AbortSignal.timeout(Math.max(1, Math.min(READ_TIMEOUT_MS, deadline - Date.now())));
    const attemptSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    try {
      return await request(path, options, attemptSignal);
    } catch (error) {
      if (signal?.aborted) throw signal.reason;
      if (!isTemporaryApiError(error)) throw error;
      lastError = error;
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;
      onRetry?.();
      await delay(Math.min(RETRY_DELAY_MS, remaining), signal);
    }
  }
  throw apiError('The server is still unavailable. Please try again shortly.', lastError?.status || 503);
}

export async function api(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  if (['GET', 'HEAD'].includes(method)) return readWithRecovery(path, options);

  // Wake the backend using a read-only request before submitting a mutation.
  // Once submitted, the mutation is never automatically replayed.
  await readWithRecovery('/health', { signal: options.signal, onRetry: options.onRetry });
  if (options.signal?.aborted) throw options.signal.reason;
  options.onBackendReady?.();
  return request(path, options, options.signal);
}

export function uploadAsset(kind, file) {
  const body = new FormData();
  body.append('file', file);
  return api('/admin/assets/' + kind, { method: 'POST', body });
}
