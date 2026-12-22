import type { Core } from '@strapi/strapi';

import { buildPreviewUrl } from '../src/utils/preview-url';

const PREVIEW_LINK_TTL_MS = 10 * 60 * 1000;

/**
 * "Preview" button on pages: opens the entry on the public site. Disabled
 * until PREVIEW_SECRET is set (same value in the frontend).
 */
function previewConfig(siteOrigin?: string, secret?: string) {
  return {
    enabled: Boolean(siteOrigin && secret),
    config: {
      allowedOrigins: [siteOrigin],
      async handler(
        uid: string,
        { documentId, status }: { documentId?: string; status?: string }
      ) {
        if (uid !== 'api::page.page' || !documentId) return null;

        const page = await strapi
          .documents('api::page.page')
          .findOne({
            documentId,
            status: 'draft',
            // Conditions such as "is creator" are checked against the entry.
            populate: { route: true, createdBy: { populate: ['roles'] } },
          });
        if (!page) return null;

        // Strapi only checks that someone is signed in to the admin.
        const userAbility = strapi.requestContext.get()?.state?.userAbility;
        if (!userAbility) return null;
        const permissions = strapi
          .plugin('content-manager')
          .service('permission-checker')
          .create({ userAbility, model: uid });
        if (permissions.cannot.read(page)) return null;

        const path = (page as { route?: { path?: string } }).route?.path;
        // A page without a route has no address to open.
        if (!path) return null;

        return buildPreviewUrl({
          siteOrigin,
          secret,
          path,
          status: status === 'published' ? 'published' : 'draft',
          expires: Date.now() + PREVIEW_LINK_TTL_MS,
        });
      },
    },
  };
}

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Admin => ({
  auth: {
    secret: env('ADMIN_JWT_SECRET'),
  },
  apiToken: {
    salt: env('API_TOKEN_SALT'),
  },
  transfer: {
    token: {
      salt: env('TRANSFER_TOKEN_SALT'),
    },
  },
  secrets: {
    encryptionKey: env('ENCRYPTION_KEY'),
  },
  preview: previewConfig(env('SITE_ORIGIN'), env('PREVIEW_SECRET')),
  flags: {
    nps: env.bool('FLAG_NPS', true),
    promoteEE: env.bool('FLAG_PROMOTE_EE', true),
  },
});

export default config;
