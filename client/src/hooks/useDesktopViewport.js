import { useSyncExternalStore } from 'react';

export const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)';
export const TOUCH_MEDIA_QUERY = '(hover: none) and (pointer: coarse)';

export function isDesktopViewport(wide, touchOnly) {
  return wide && !touchOnly;
}

export function weatherEnabled(desktop, pathname) {
  return desktop && !/^\/admin(?:\/|$)/i.test(pathname);
}

function subscribe(callback) {
  const queries = [DESKTOP_MEDIA_QUERY, TOUCH_MEDIA_QUERY].map((query) => window.matchMedia(query));
  queries.forEach((query) => query.addEventListener('change', callback));
  return () => queries.forEach((query) => query.removeEventListener('change', callback));
}

function getSnapshot() {
  return isDesktopViewport(
    window.matchMedia(DESKTOP_MEDIA_QUERY).matches,
    window.matchMedia(TOUCH_MEDIA_QUERY).matches,
  );
}

export default function useDesktopViewport() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
