import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildPreviewUrl } from '../src/utils/preview-url.ts';

const base = { siteOrigin: 'https://site.test', secret: 's3cret', path: '/posgrado', expires: 1800000000000 };

test('signs the path and the expiry', () => {
  const url = new URL(buildPreviewUrl({ ...base, status: 'draft' }));
  assert.equal(url.origin + url.pathname, 'https://site.test/api/preview');
  assert.equal(url.searchParams.get('path'), '/posgrado');
  assert.equal(url.searchParams.get('status'), 'draft');
  // Keep in sync with foues-cms-frontend/tests/preview.test.ts
  assert.equal(url.searchParams.get('token'), '1800000000000.6696d72d4e8d112b5f7b3e07910f86bda1d64ccc5030af833306e28f29362bb6');
});

test('escapes paths with special characters', () => {
  const url = new URL(buildPreviewUrl({ ...base, path: '/a&status=x', status: 'published' }));
  assert.equal(url.searchParams.get('path'), '/a&status=x');
  assert.equal(url.searchParams.get('status'), 'published');
});
