// This generator writes a private local file. It is never served by Netlify or GitHub Pages.
import { readFileSync, writeFileSync } from 'node:fs';

const to = process.argv[2] ?? '';
if (!/^[a-z0-9.]+@gmail\.com$/i.test(to)) throw new Error('Supply the Gmail address for this installation');
const { key } = JSON.parse(readFileSync('generated/worker.json', 'utf8'));
if (!/^[0-9a-f]{64}$/.test(key)) throw new Error('Prepare the service before installing');
const script = readFileSync('mail/Code.gs', 'utf8')
  .replace('__WORKER_KEY__', key).replace('__RECIPIENT__', to);
const banner = readFileSync('mail/coast-header.jpg').toString('base64');
const code = script.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const page = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>Nouri · Private email setup</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#eef6ff;color:#10294b;font:15px/1.52 Arial,sans-serif;padding:clamp(8px,4vw,38px) 10px}
main{max-width:600px;margin:auto;background:white;border-radius:26px;overflow:hidden;box-shadow:0 10px 50px #19365d15}
img{display:block;width:100%}article{padding:12px clamp(18px,6vw,36px) 26px}h1{margin:5px 0 8px;letter-spacing:-1.1px;font-size:29px;line-height:1.12}
p{color:#415f80;margin:8px 0 16px}strong{color:#082953}ol{padding-left:22px}li::marker{font-weight:bold;color:#065fc4}li{margin-bottom:15px}
nav{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}button,a{font:bold 14px Arial,sans-serif;cursor:pointer;border-radius:30px;border:0;padding:13px 17px;text-decoration:none}
button{background:#0563d5;color:white}a{color:#004caa;background:#e4f1ff}code{font-weight:600}textarea{width:100%;height:200px;padding:12px}details{border-top:1px solid #d8e8f8;color:#3e5980;padding-top:14px;font-size:13px}summary{cursor:pointer}
aside{font-size:13px;letter-spacing:.03em;font-weight:bold;color:#035cb6}small{font-size:13px;display:block;color:#526583;margin:14px 0}#status{display:block;color:#07574c;font-size:14px;margin-top:6px}
</style>
<main><img src="data:image/jpeg;base64,${banner}" alt="Nouri">
<article><aside>PRIVATE SETUP &nbsp; / &nbsp; DEVELOPER ALERTS</aside>
<h1>Connect your Google account</h1>
<p>Enable branded emails for <strong>${to}</strong>. The existing Netlify notification stays active until the script checks in.</p>
<ol>
<li><strong>Copy the script and open Google Apps Script.</strong> Use the Google account above.
<nav><button id="copy">Copy private script</button><a target="_blank" rel="noreferrer noopener" href="https://script.google.com/home/projects/create?authuser=${encodeURIComponent(to)}">Open Apps Script ↗</a></nav>
<span id="status" role="status"></span></li>
<li><strong>Replace the starter code.</strong> In the new project, click inside <code>Code.gs</code>, select all, paste, and save. Name the project “Nouri Alerts”.</li>
<li><strong>Run <code>enableNouriAlerts</code> once.</strong> Select it in the toolbar and click Run. Review Google's permissions to send email, contact the Nouri service and run on a schedule. The execution log should say “Nouri alerts enabled.”</li>
</ol>
<small>Keep this file and the Google project private. The script contains a key for Nouri’s alert queue. No Gmail password is needed. The script checks every five minutes and never reads your mailbox. Run <code>stopNouriAlerts</code> to stop these checks.</small>
<details><summary>Inspect the script or copy it manually</summary><textarea spellcheck="false" readonly>${code}</textarea></details>
</article></main>
<script>
document.getElementById('copy').onclick=async()=>{
 const t=document.querySelector('textarea'), status=document.getElementById('status');
 try {await navigator.clipboard.writeText(t.value);status.textContent='Copied. Paste into the new Google project only.'}
 catch {document.querySelector('details').open=true;t.focus();t.select();status.textContent='Script selected. Press Ctrl+C to copy it.'}
};
</script></html>`;
writeFileSync('generated/Setup-Nouri.html', page, { mode: 0o600 });
