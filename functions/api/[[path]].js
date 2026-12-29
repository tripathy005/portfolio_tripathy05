// Cloudflare Pages Function: forward only /api requests to the configured Render service.
// Both credentials and the trusted client-IP header are added server-side, never by React.
const requestHeaders = ['accept', 'content-type', 'origin', 'cookie', 'user-agent'];
const transientStatuses = new Set([502, 503, 504]);
const wakeHeader = 'X-Portfolio-Wake-Url';
const resultHeader = 'X-Portfolio-Proxy-Result';
const secretHeader = 'x-portfolio-proxy-secret';
const clientIpHeader = 'x-portfolio-client-ip';

function errorResponse(status, error, extra = {}) {
  return Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra } });
}

// Advertise only the explicitly public health path on the configured Render origin.
// The client additionally checks the known portfolio host and never sends credentials.
function recoveryHeaders(target, result) {
  return {
    [resultHeader]: result,
    'Retry-After': '5',
    ...(target.hostname.endsWith('.onrender.com') ? { [wakeHeader]: `${target.origin}/api/health` } : {}),
  };
}

function logProxyFailure(request, startedAt, result, upstreamStatus) {
  // Do not log URLs, query strings, bodies, cookies, authorization, IPs or secrets.
  console.warn(JSON.stringify({ event: 'portfolio_proxy_failure', result,
    method: request.method, route: new URL(request.url).pathname === '/api/health' ? 'health' : 'api',
    upstreamStatus, elapsedMs: Date.now() - startedAt }));
}

export async function onRequest({ request, env }) {
  const incoming = new URL(request.url);
  if (incoming.pathname !== '/api' && !incoming.pathname.startsWith('/api/')) {
    return errorResponse(404, 'API route not found');
  }

  let target;
  try {
    target = new URL(env.RENDER_API_ORIGIN);
    if (target.protocol !== 'https:' || target.username || target.password ||
        target.pathname !== '/' || target.search || target.hash ||
        target.origin === incoming.origin || typeof env.API_PROXY_SECRET !== 'string' ||
        env.API_PROXY_SECRET.length < 32) throw Error('Invalid proxy configuration');
  } catch {
    return errorResponse(503, 'API proxy is not configured.');
  }

  // Assign the path, rather than resolving a user-controlled URL against the origin.
  target.pathname = incoming.pathname;
  target.search = incoming.search;
  const headers = new Headers();
  for (const name of requestHeaders) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  headers.set(secretHeader, env.API_PROXY_SECRET);
  const clientIp = request.headers.get('CF-Connecting-IP');
  if (clientIp) headers.set(clientIpHeader, clientIp);
  headers.set('Cache-Control', 'no-store');

  const startedAt = Date.now();
  try {
    const options = { method: request.method, headers, redirect: 'manual', cache: 'no-store' };
    if (request.method !== 'GET' && request.method !== 'HEAD' && request.body !== null) {
      options.body = request.body;
      options.duplex = 'half';
    }
    const upstream = await fetch(target, options);
    // Never forward credentials or cookies to a redirect destination.
    if (upstream.status >= 300 && upstream.status < 400) {
      logProxyFailure(request, startedAt, 'upstream_redirect', upstream.status);
      return errorResponse(502, 'Unexpected API redirect.', recoveryHeaders(target, 'upstream_redirect'));
    }
    // A sleeping or unavailable Render service may return an HTML page instead of API JSON.
    if (upstream.headers.get('content-type')?.includes('text/html')) {
      logProxyFailure(request, startedAt, 'upstream_html', upstream.status);
      return errorResponse(503, 'Backend is starting or unavailable. Please try again shortly.', recoveryHeaders(target, 'upstream_html'));
    }
    const response = new Response(upstream.body, upstream);
    response.headers.set('Cache-Control', 'no-store');
    response.headers.delete('CDN-Cache-Control');
    response.headers.delete('Cloudflare-CDN-Cache-Control');
    // Only this proxy may advertise a recovery target or diagnostic result.
    response.headers.delete(wakeHeader);
    response.headers.delete(resultHeader);
    if (transientStatuses.has(upstream.status)) {
      logProxyFailure(request, startedAt, 'upstream_unavailable', upstream.status);
      for (const [key, value] of Object.entries(recoveryHeaders(target, 'upstream_unavailable'))) response.headers.set(key, value);
    }
    return response;
  } catch {
    logProxyFailure(request, startedAt, 'upstream_fetch_failed');
    return errorResponse(502, 'Unable to connect to the backend. Please try again.', recoveryHeaders(target, 'upstream_fetch_failed'));
  }
}
