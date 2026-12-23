import assert from 'node:assert/strict';
import { test } from 'node:test';

import { copyBlock, newBlock, relationFields } from '../src/plugins/visual-editor/admin/src/blockData.ts';
import { clampWidth } from '../src/plugins/visual-editor/admin/src/splitWidth.ts';

const components = {
  'blocks.hours': {
    attributes: {
      title: { type: 'string', default: 'Horario' },
      open: { type: 'boolean', default: false },
      note: { type: 'text' },
      rows: { type: 'component', component: 'elements.row', repeatable: true, required: true },
      main: { type: 'component', component: 'elements.row', required: true },
      photo: { type: 'media' },
      form: { type: 'relation' },
    },
  },
  'elements.row': { attributes: { day: { type: 'string', default: 'Lunes' }, link: { type: 'component', component: 'elements.link' } } },
  'elements.link': { attributes: { url: { type: 'string' } } },
};

test('a new block starts with the defaults of its schema', () => {
  assert.deepEqual(newBlock('blocks.hours', components), {
    __component: 'blocks.hours',
    title: 'Horario',
    open: false,
    rows: [],
    main: { day: 'Lunes' },
  });
});

test('a copy is a new block: no ids of saved components, but the same content', () => {
  const block = {
    __component: 'blocks.hours',
    __temp_key__: 'a0',
    id: 7,
    title: 'Clínica',
    rows: [{ id: 3, __temp_key__: 'a0', day: 'Martes', link: { id: 9, url: '/x' } }],
    main: { id: 4, day: 'Lunes', link: null },
    photo: { id: 12, name: 'foto.jpg' },
    form: { connect: [{ id: 5 }], disconnect: [{ id: 6 }] },
  };
  const before = structuredClone(block);

  assert.deepEqual(copyBlock(block, components), {
    __component: 'blocks.hours',
    title: 'Clínica',
    rows: [{ __temp_key__: 'a0', day: 'Martes', link: { url: '/x' } }],
    main: { day: 'Lunes', link: null },
    photo: { id: 12, name: 'foto.jpg' },
    form: { connect: [{ id: 5 }], disconnect: [] },
  });
  assert.deepEqual(block, before);
});

test('names the relations of a block, which a copy cannot bring along', () => {
  assert.deepEqual(relationFields('blocks.hours', components), ['form']);
  assert.deepEqual(relationFields('elements.row', components), []);
});

test('the live view keeps a usable width, whatever was stored', () => {
  assert.equal(clampWidth('48'), 48);
  assert.equal(clampWidth(5), 30);
  assert.equal(clampWidth(95), 70);
  assert.equal(clampWidth(null), 55);
  assert.equal(clampWidth('x'), 55);
});
