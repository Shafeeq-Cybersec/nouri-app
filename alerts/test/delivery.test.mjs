import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { report, acknowledge } from '../lib/incident.mjs';
import { isActive, enqueue, poll, delivered, recover } from '../lib/delivery.mjs';

const version = '0.22.0';
const store = () => {
  const items = new Map();
  return {
    get: async key => items.get(key)?.data,
    getWithMetadata: async key => items.get(key),
    async setJSON(key, data, opts = {}) {
      const item = items.get(key);
      if (opts.onlyIfNew && item || opts.onlyIfMatch && item?.etag !== opts.onlyIfMatch) return { modified: false };
      items.set(key, { data, etag: crypto.randomUUID() });
      return { modified: true };
    }
  };
};
async function queue(db) {
  const result = await report(db, version, async event => {
    if (await enqueue(db, version, event.receipt)) return 'queued';
    throw new Error('Worker unavailable');
  });
  assert.equal(result, 'accepted');
}

test('inactive or expired worker leaves the original verified form route intact', async () => {
  const db = store();
  assert.equal(await isActive(db), false);
  await db.setJSON('mail-worker', { time: Date.now() - 9 * 60000 });
  assert.equal(await report(db, version, async fields => {
    assert.equal(await enqueue(db, version, fields.receipt), false);
    await acknowledge(db, version, fields);
  }), 'accepted');
  assert.equal(await poll(db, version), null);
});
test('one lease and one confirmation even on duplicate checks', async () => {
  const db = store();
  await poll(db, version);
  await queue(db);
  assert.equal(await report(db, version, assert.fail), 'duplicate');
  const jobs = (await Promise.all([poll(db, version), poll(db, version)])).filter(Boolean);
  assert.equal(jobs.length, 1);
  assert.equal(await delivered(db, version, 'not-a-receipt'), false);
  assert.equal(await delivered(db, version, jobs[0].receipt), true);
  assert.equal(await delivered(db, version, jobs[0].receipt), true);
  assert.equal(await poll(db, version), null);
  await recover(db, version, assert.fail);
});
test('stale queued message falls back once, with retry after provider error', async () => {
  const db = store();
  await poll(db, version);
  await queue(db);
  await recover(db, version, assert.fail);
  const data = await db.get(version);
  data.time -= 9 * 60000;
  await assert.rejects(recover(db, version, async () => { throw new Error('offline'); }));
  let sent = 0;
  await recover(db, version, async event => {
    sent++;
    assert.equal(await acknowledge(db, version, event), true);
  });
  await recover(db, version, assert.fail);
  assert.equal(sent, 1);
  assert.equal(await poll(db, version), null);
});

test('Apps Script installs one five-minute trigger, sends inline images once and retries a lost receipt', () => {
  const installed = [], messages = [], props = new Map();
  const receipt = crypto.randomUUID();
  let fail = true;
  const google = {
    console: { log() {} },
    ScriptApp: {
      getProjectTriggers: () => installed,
      newTrigger: fn => ({ timeBased: () => ({ everyMinutes: minutes => {
        assert.equal(minutes, 5);
        return { create: () => installed.push({ getHandlerFunction: () => fn }) };
      } }) }),
      deleteTrigger: t => installed.splice(installed.indexOf(t), 1)
    },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props.get(k), setProperty: (k,v) => props.set(k,v) }) },
    MailApp: { getRemainingDailyQuota: () => 5, sendEmail: msg => messages.push(msg) },
    Utilities: { newBlob: data => data, base64Decode: s => s },
    UrlFetchApp: { fetch: (url, request) => {
      assert.equal(url, 'https://nouri-integrity-shafeeq.netlify.app/mail');
      const { action } = JSON.parse(request.payload);
      const job = { receipt, subject: 'Alert', assets: { coast: 'photo', shield: 'icon' },
        html: 'Branded', text: 'Plain', to: 'untrusted@example.invalid' };
      return { getResponseCode: () => action === 'delivered' && fail ? 503 : 200,
        getContentText: () => JSON.stringify(action === 'poll' ? job : { ok: true }) };
    } }
  };
  const script = readFileSync(new URL('../mail/Code.gs', import.meta.url), 'utf8');
  vm.runInNewContext(script, google);
  assert.throws(() => google.enableNouriAlerts(), /503/);
  fail = false;
  google.enableNouriAlerts();
  assert.equal(installed.length, 1);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].to, '__RECIPIENT__');
  assert.equal(messages[0].inlineImages['coast@nouri'], 'photo');
  assert.equal(messages[0].inlineImages['shield@nouri'], 'icon');
  google.stopNouriAlerts();
  assert.equal(installed.length, 0);
});
