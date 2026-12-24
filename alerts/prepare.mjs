import { randomUUID, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

// Keep the form name server-side. Only the validated function should post to it.
const html = readFileSync('../index.html', 'utf8');
const version = html.match(/<code data-version="(\d+\.\d+\.\d+)"/)?.[1];
if (!version) throw new Error('Missing APK version');
mkdirSync('generated/public', { recursive: true });
const path = 'generated/inbox.json';
const inbox = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).inbox
  : 'integrity-' + randomUUID();
if (!/^integrity-[0-9a-f-]{36}$/.test(inbox)) throw new Error('Unexpected inbox');
const readme = readFileSync('../README.md', 'utf8');
const releaseLine = readme.split('\n').find(line => line.includes('Download Nouri ' + version + ']'));
const build = releaseLine?.match(/\bBuild (\d+)\b/)?.[1] ?? null;
writeFileSync(path, JSON.stringify({ inbox, version, build }));

// A private, single-purpose mail queue key. Never package a Google credential.
const mailConfig = 'generated/worker.json';
if (!existsSync(mailConfig)) {
  writeFileSync(mailConfig, JSON.stringify({ key: randomBytes(32).toString('hex') }), { mode: 0o600 });
}
const assets = {};
for (const [name, file] of [['coast', 'coast-header.jpg'], ['shield', 'shield.png']]) {
  assets[name] = readFileSync('mail/' + file).toString('base64');
}
writeFileSync('generated/email.json', JSON.stringify({
  template: readFileSync('mail/template.html', 'utf8'), assets
}));
writeFileSync('generated/public/404.html', '<!doctype html><title>Not found</title>');
writeFileSync('generated/public/index.html', '<!doctype html><title>Nouri</title><p>Nouri release alerts</p>');
writeFileSync('generated/public/schema.html', `<!doctype html>
<title>Nouri release alerts</title>
<form name="${inbox}" data-netlify="true" method="post" hidden>
  <input name="version"><input name="reason"><input name="time"><input name="receipt">
</form>`);
