import { createHmac } from 'node:crypto';

interface PreviewUrlOptions {
  siteOrigin: string;
  secret: string;
  path: string;
  status: 'draft' | 'published';
  /** Epoch milliseconds after which the link stops working. */
  expires: number;
}

/**
 * Link that opens a page of the public site in preview mode. The frontend
 * checks it in `lib/preview-token.ts`; both sides must sign the same string.
 */
export function buildPreviewUrl({ siteOrigin, secret, path, status, expires }: PreviewUrlOptions): string {
  const signature = createHmac('sha256', secret).update(`${status}\n${path}\n${expires}`).digest('hex');
  const url = new URL('/api/preview', siteOrigin);
  url.search = new URLSearchParams({ path, status, token: `${expires}.${signature}` }).toString();
  return url.toString();
}
