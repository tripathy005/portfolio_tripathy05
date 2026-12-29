export async function api(path, options = {}) {
  const { onCleanupPending, ...requestOptions } = options;
  const method = options.method || 'GET';
  const multipart = options.body instanceof FormData;
  const res = await fetch('/api' + path, {
    credentials: 'same-origin',
    ...requestOptions,
    headers: { ...(multipart ? {} : { 'Content-Type': 'application/json' }), ...options.headers },
    body: ['GET', 'HEAD'].includes(method)
      ? undefined
      : multipart
        ? options.body
        : JSON.stringify(options.body ?? {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = Error(data.error || 'Unable to connect. Please try again.');
    error.status = res.status;
    throw error;
  }
  if (res.headers.get('X-Asset-Cleanup-Pending') === 'true') onCleanupPending?.();
  return data;
}
export function uploadAsset(kind, file) {
  const body = new FormData();
  body.append('file', file);
  return api('/admin/assets/' + kind, { method: 'POST', body });
}
