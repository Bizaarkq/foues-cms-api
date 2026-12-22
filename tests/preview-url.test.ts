import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildPreviewUrl } from '../src/utils/preview-url.ts';

const base = { siteOrigin: 'https://site.test', secret: 's3cret', path: '/posgrado', expires: 1800000000000 };

test('signs the status, the path and the expiry', () => {
  const url = new URL(buildPreviewUrl({ ...base, status: 'draft' }));
  assert.equal(url.origin + url.pathname, 'https://site.test/api/preview');
  assert.equal(url.searchParams.get('path'), '/posgrado');
  assert.equal(url.searchParams.get('status'), 'draft');
  // Keep in sync with foues-cms-frontend/tests/preview.test.ts
  assert.equal(url.searchParams.get('token'), '1800000000000.9587bbd1980bcdfdc75e360b167f9de777934574ed8cc069fd63f098ee16cce6');
});

test('escapes paths with special characters', () => {
  const url = new URL(buildPreviewUrl({ ...base, path: '/a&status=x', status: 'published' }));
  assert.equal(url.searchParams.get('path'), '/a&status=x');
  assert.equal(url.searchParams.get('status'), 'published');
});

test('a published link does not share its signature with the draft link', () => {
  const token = (status: 'draft' | 'published') => new URL(buildPreviewUrl({ ...base, status })).searchParams.get('token');
  assert.notEqual(token('draft'), token('published'));
});
