export const reason = 'SHA-256 mismatch';
const cooldown = 15 * 60 * 1000;
const pending = 60 * 1000;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// One slot per release. Only the provider can echo the server-issued receipt.
// No client identifiers, IP addresses, file bytes or actual digests are stored.
export async function report(store, version, submit, wait = sleep) {
  const previous = await store.getWithMetadata(version, { type: 'json' });
  const now = Date.now();
  if (previous && now - previous.data.time < (previous.data.accepted ? cooldown : pending)) {
    return previous.data.accepted ? 'duplicate' : 'unconfirmed';
  }

  const incident = { time: now, receipt: crypto.randomUUID(), accepted: false };
  const lock = await store.setJSON(version, incident,
    previous ? { onlyIfMatch: previous.etag } : { onlyIfNew: true });
  if (!lock.modified) return 'unconfirmed';

  const route = await submit({ version, reason, time: new Date(now).toISOString(), receipt: incident.receipt });
  if (route === 'queued') return 'accepted';
  // A form HTTP success alone doesn't mean it passed spam filtering. Wait for
  // the verified submission event that triggers the developer email as well.
  for (const delay of [0, 300, 500, 800, 1200, 1800, 2200]) {
    if (delay) await wait(delay);
    const saved = await store.get(version, { type: 'json' });
    if (saved?.receipt === incident.receipt && saved.accepted) return 'accepted';
  }
  return 'unconfirmed';
}

export async function acknowledge(store, version, fields) {
  if (fields?.version !== version || fields.reason !== reason ||
      typeof fields.receipt !== 'string' || fields.receipt.length !== 36) return false;
  const item = await store.getWithMetadata(version, { type: 'json' });
  if (!item || item.data.receipt !== fields.receipt) return false;
  if (item.data.accepted && item.data.delivery !== 'fallback') return true;
  const complete = { ...item.data, accepted: true };
  if (complete.delivery === 'fallback') complete.delivery = 'netlify';
  const result = await store.setJSON(version, complete, { onlyIfMatch: item.etag });
  return result.modified;
}
