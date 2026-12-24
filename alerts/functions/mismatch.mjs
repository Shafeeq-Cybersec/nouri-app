import { getStore } from '@netlify/blobs';
import { report } from '../lib/incident.mjs';
import settings from '../generated/inbox.json' with { type: 'json' };

const origin = 'https://shafeeq-cybersec.github.io';
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Vary': 'Origin',
  'Cache-Control': 'no-store'
};

export default async (request, context) => {
  if (request.headers.get('origin') !== origin) return new Response(null, { status: 403 });
  if (request.method !== 'POST') return new Response(null, { status: 405, headers });
  // Only accept the one release and reason, with no user-supplied fields.
  const expected = 'sha256:' + settings.version;
  if (request.headers.get('content-type')?.split(';')[0] !== 'text/plain' ||
      (request.headers.has('content-length') && Number(request.headers.get('content-length')) !== expected.length) ||
      await request.text() !== expected) return new Response(null, { status: 400, headers });

  try {
    const store = getStore({ name: 'alerts', consistency: 'strong' });
    const status = await report(store, settings.version, async fields => {
      const response = await fetch(new URL('/', context.site.url), {
        method: 'POST', redirect: 'manual',
        headers: { 'User-Agent': 'Nouri release integrity alerts' },
        body: new URLSearchParams({ 'form-name': settings.inbox, ...fields }),
        signal: AbortSignal.timeout(4000)
      });
      if (![200, 201, 302, 303].includes(response.status)) throw new Error('Form unavailable');
    });
    return Response.json({ status }, { headers, status: status === 'unconfirmed' ? 503 : 200 });
  } catch {
    return Response.json({ status: 'unconfirmed' }, { status: 503, headers });
  }
};

export const config = {
  path: '/mismatch',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};
