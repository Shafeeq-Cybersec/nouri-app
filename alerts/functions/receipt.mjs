import { getStore } from '@netlify/blobs';
import { acknowledge } from '../lib/incident.mjs';
import settings from '../generated/inbox.json' with { type: 'json' };

// Netlify's submission_created webhook echoes the unpredictable receipt.
// Reject anything else, including replays after a later incident.
export default async request => {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const length = Number(request.headers.get('content-length'));
  if (length > 16384) return new Response(null, { status: 413 });
  const event = await request.json().catch(() => null);
  const payload = event?.payload ?? event;
  if (!payload?.data || (payload.form_name && payload.form_name !== settings.inbox)) {
    return new Response(null, { status: 403 });
  }
  const store = getStore({ name: 'alerts', consistency: 'strong' });
  const ok = await acknowledge(store, settings.version, payload.data);
  return new Response(null, { status: ok ? 204 : 403 });
};
export const config = {
  rateLimit: { windowLimit: 12, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};
