import { test } from 'node:test';
import assert from 'node:assert/strict';
import { report, acknowledge } from '../lib/incident.mjs';

const version = '0.22.0';
const immediate = async () => {};
function memory() {
  let saved;
  return {
    get: async () => saved?.data,
    getWithMetadata: async () => saved,
    async setJSON(key, data, options) {
      if (options.onlyIfNew ? saved : saved?.etag !== options.onlyIfMatch) return { modified: false };
      saved = { data, etag: crypto.randomUUID() };
      return { modified: true };
    }
  };
}

test('the form response alone cannot confirm the email event', async () => {
  const db = memory();
  assert.equal(await report(db, version, immediate, immediate), 'unconfirmed');
  assert.equal(await report(db, version, assert.fail, immediate), 'unconfirmed');
});

test('accept a verified receipt once, group retries, expire after 15 minutes', async () => {
  const db = memory();
  let count = 0;
  async function submit(fields) {
    count++;
    assert.deepEqual(Object.keys(fields).sort(), ['reason', 'receipt', 'time', 'version']);
    assert.equal(await acknowledge(db, version, { ...fields, receipt: crypto.randomUUID() }), false);
    assert.equal(await acknowledge(db, version, fields), true);
  }
  assert.equal(await report(db, version, submit, immediate), 'accepted');
  assert.equal(await report(db, version, submit, immediate), 'duplicate');
  const old = await db.get();
  old.time -= 900001;
  assert.equal(await report(db, version, submit, immediate), 'accepted');
  assert.equal(count, 2);
});

test('simultaneous reports cannot send two alerts', async () => {
  const db = memory();
  let count = 0;
  const start = () => report(db, version, async fields => {
    count++;
    await acknowledge(db, version, fields);
  }, immediate);
  const results = await Promise.all([start(), start(), start()]);
  assert.equal(count, 1);
  assert.equal(results.filter(s => s === 'accepted').length, 1);
});
