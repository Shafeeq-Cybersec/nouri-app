import { timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { poll, delivered, isActive } from '../lib/delivery.mjs';
import { renderAlert } from '../mail/render.mjs';
import settings from '../generated/inbox.json' with { type: 'json' };
import worker from '../generated/worker.json' with { type: 'json' };
import email from '../generated/email.json' with { type: 'json' };

const json = data => Response.json(data, { headers: { 'Cache-Control': 'no-store' } });
export default async request => {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const key = request.headers.get('x-nouri-mail-key') ?? '';
  if (!/^[a-f0-9]{64}$/.test(key) || !timingSafeEqual(Buffer.from(key), Buffer.from(worker.key))) {
    return new Response(null, { status: 403 });
  }
  const { action, receipt } = await request.json().catch(() => null) ?? {};
  const { version, build } = settings;
  const store = getStore({ name: 'alerts', consistency: 'strong' });
  if (action === 'status') return json({ active: await isActive(store), version });
  if (action === 'delivered') return json({ ok: await delivered(store, version, receipt) });
  if (action !== 'poll' && action !== 'preview') return new Response(null, { status: 400 });
  const test = action === 'preview';
  const item = test ? { time: Date.now() } : await poll(store, version);
  if (!item) return json({ empty: true });
  const message = renderAlert(email.template, { version, build, time: item.time, test });
  return json({ ...message, assets: email.assets, receipt: item.receipt });
};
export const config = {
  path: '/mail',
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};
