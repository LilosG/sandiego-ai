/**
 * Cloudflare Worker entry. Only /api/* reaches this script (see run_worker_first
 * in wrangler.jsonc); every other route is served straight from ./dist.
 */
import { onRequestPost } from '../functions/api/book.js';

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/book') return env.ASSETS.fetch(request);
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
    }
    return onRequestPost({ request, env });
  },
};
