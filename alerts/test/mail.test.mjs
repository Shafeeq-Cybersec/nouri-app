import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderAlert } from '../mail/render.mjs';
const template = readFileSync(new URL('../mail/template.html', import.meta.url), 'utf8');
const event = { version: '0.22.0', build: 41, time: '2026-12-24T06:01:06Z' };

test('test is clearly labeled and uses the production assets, IST and release', () => {
  const { html, subject, text } = renderAlert(template, { ...event, test: true });
  assert.match(subject, /^\[TEST\]/);
  assert.match(html, /TEST ALERT/);
  assert.match(html, /No action is needed/);
  assert.match(text, /24 Dec 2026 · 11:31 AM IST/);
  assert.match(html, /Build 41/);
  assert.match(html, /cid:coast@nouri/);
  assert.match(html, /cid:shield@nouri/);
  assert.doesNotMatch(html, /{{|<script|<form|src="https:/);
});
test('real notification follows release metadata without hard-coded preview details', () => {
  const { html, subject } = renderAlert(template, { ...event, version: '0.23.0', build: undefined });
  assert.doesNotMatch(html + subject, /TEST|test notification|0\.22\.0|Build 41|{{/i);
  assert.match(html, /releases\/tag\/v0\.23\.0/);
});
test('invalid version, build and date cannot reach the message', () => {
  for (const invalid of [{ version: '<bad>' }, { build: 'x' }, { time: 'bad date' }]) {
    assert.throws(() => renderAlert(template, { ...event, ...invalid }));
  }
});
