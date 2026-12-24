import { reason } from './incident.mjs';

const workerKey = 'mail-worker';
const expiry = 8 * 60_000;
const lease = 90_000;

export async function submitForm(url, inbox, fields) {
  const response = await fetch(new URL('/', url), {
    method: 'POST', redirect: 'manual',
    headers: { 'User-Agent': 'Nouri release integrity alerts' },
    body: new URLSearchParams({ 'form-name': inbox, ...fields }),
    signal: AbortSignal.timeout(4000)
  });
  if (![200, 201, 302, 303].includes(response.status)) throw new Error('Form unavailable');
}

export async function isActive(store) {
  const seen = await store.get(workerKey, { type: 'json' });
  return !!seen && Date.now() - seen.time < expiry;
}

export async function enqueue(store, version, receipt) {
  if (!await isActive(store)) return false;
  const current = await store.getWithMetadata(version, { type: 'json' });
  if (!current || current.data.receipt !== receipt || current.data.accepted) return false;
  // The existing per-version record doubles as a durable queue slot. Its
  // 15-minute cooldown is longer than the worker or fallback interval.
  const result = await store.setJSON(version, {
    ...current.data, accepted: true, delivery: 'waiting'
  }, { onlyIfMatch: current.etag });
  return result.modified;
}

export async function poll(store, version) {
  await store.setJSON(workerKey, { time: Date.now() });
  const current = await store.getWithMetadata(version, { type: 'json' });
  if (!current || current.data.delivery !== 'waiting' || current.data.until > Date.now()) return null;
  const claim = { ...current.data, until: Date.now() + lease };
  const result = await store.setJSON(version, claim, { onlyIfMatch: current.etag });
  return result.modified ? claim : null;
}

export async function delivered(store, version, receipt) {
  const current = await store.getWithMetadata(version, { type: 'json' });
  if (!current || current.data.receipt !== receipt) return false;
  if (current.data.delivery === 'sent') return true;
  if (current.data.delivery !== 'waiting' || !current.data.until) return false;
  const result = await store.setJSON(version, { ...current.data, delivery: 'sent' },
    { onlyIfMatch: current.etag });
  return result.modified;
}

export async function recover(store, version, submit) {
  const item = await store.getWithMetadata(version, { type: 'json' });
  if (!item || item.data.delivery !== 'waiting' || item.data.until > Date.now() ||
      Date.now() - item.data.time < expiry) return;
  const claim = { ...item.data, delivery: 'fallback' };
  const result = await store.setJSON(version, claim, { onlyIfMatch: item.etag });
  if (!result.modified) return;
  try {
    await submit({ version, reason, time: new Date(claim.time).toISOString(), receipt: claim.receipt });
  } catch (error) {
    // Restore the job only if the verified submission webhook hasn't already completed it.
    const check = await store.getWithMetadata(version, { type: 'json' });
    if (check?.data.receipt === claim.receipt && check.data.delivery === 'fallback') {
      await store.setJSON(version, item.data, { onlyIfMatch: check.etag });
    }
    throw error;
  }
}
