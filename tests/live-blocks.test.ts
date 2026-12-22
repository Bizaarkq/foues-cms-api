import assert from 'node:assert/strict';
import { test } from 'node:test';

import { toLiveBlocks } from '../src/plugins/visual-editor/admin/src/liveBlocks.ts';

const saved = [
  { __component: 'blocks.cta', id: 7, title: 'A' },
  { __component: 'blocks.form', id: 7, title: 'B' },
];

test('sends each block with its position in the saved draft', () => {
  const typed = [
    { __component: 'blocks.form', id: 7, __temp_key__: 'a1', title: 'B2' },
    { __component: 'blocks.cta', id: 7, __temp_key__: 'a0', title: 'A' },
  ];
  assert.deepEqual(toLiveBlocks(typed, saved), [
    { component: 'blocks.form', saved: 1, fields: { title: 'B2' } },
    { component: 'blocks.cta', saved: 0, fields: { title: 'A' } },
  ]);
});

test('marks blocks that are not saved yet', () => {
  const typed = [{ __component: 'blocks.cta', __temp_key__: 'a2', title: 'New' }];
  assert.deepEqual(toLiveBlocks(typed, saved), [{ component: 'blocks.cta', saved: null, fields: { title: 'New' } }]);
});

test('accepts a page without content', () => {
  assert.deepEqual(toLiveBlocks(undefined, undefined), []);
});
