import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DESKTOP_MEDIA_QUERY,
  TOUCH_MEDIA_QUERY,
  isDesktopViewport,
  weatherEnabled,
} from '../src/hooks/useDesktopViewport.js';

test('weather is enabled only on desktop-width public routes', () => {
  assert.equal(DESKTOP_MEDIA_QUERY, '(min-width: 1024px)');
  for (const path of ['/', '/projects', '/projects/test-project', '/resume']) {
    assert.equal(weatherEnabled(true, path), true);
    assert.equal(weatherEnabled(false, path), false);
  }
  for (const path of ['/admin', '/admin/profile', '/ADMIN']) {
    assert.equal(weatherEnabled(true, path), false);
    assert.equal(weatherEnabled(false, path), false);
  }
});

test('wide touch-only tablets keep the compact viewport behavior', () => {
  assert.equal(TOUCH_MEDIA_QUERY, '(hover: none) and (pointer: coarse)');
  assert.equal(isDesktopViewport(true, true), false);
  assert.equal(isDesktopViewport(true, false), true);
  assert.equal(isDesktopViewport(false, false), false);
});
