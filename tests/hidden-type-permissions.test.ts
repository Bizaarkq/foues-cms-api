import assert from 'node:assert/strict';
import { test } from 'node:test';

import extendContentManager from '../src/extensions/content-manager/strapi-server.ts';

const EXPLORER = 'plugin::content-manager.explorer';

/** Mimics Strapi: every explorer action receives the SAME subjects array. */
async function registerWithExtension() {
  const actions = new Map<string, { subjects: string[] }>();
  const strapi = {
    service: () => ({ actionProvider: { get: (id: string) => actions.get(id) } }),
  };
  const plugin = {
    services: {
      permission: () => ({
        canConfigureContentType: () => true,
        async registerPermissions() {
          const subjects = ['api::form.form'];
          actions.set(`${EXPLORER}.read`, { subjects });
          actions.set(`${EXPLORER}.create`, { subjects });
        },
      }),
    },
  };

  const service = extendContentManager(plugin).services.permission({ strapi });
  await service.registerPermissions();
  return { actions, service };
}

test('grants read on the hidden types the admin panels display', async () => {
  const { actions } = await registerWithExtension();
  assert.deepEqual(actions.get(`${EXPLORER}.read`)?.subjects, [
    'api::form.form',
    'api::form-submission.form-submission',
    'api::magazine-stat.magazine-stat',
  ]);
});

test('does not grant any other action on them', async () => {
  const { actions } = await registerWithExtension();
  assert.deepEqual(actions.get(`${EXPLORER}.create`)?.subjects, ['api::form.form']);
});

test('keeps the rest of the service', async () => {
  const { service } = await registerWithExtension();
  assert.equal(service.canConfigureContentType(), true);
});
