const release = 'https://github.com/Shafeeq-Cybersec/nouri-app/releases/tag/v';
const manifest = 'https://shafeeq-cybersec.github.io/nouri-app/downloads/SHA256SUMS.txt';

export function renderAlert(template, { version, build, time, test = false }) {
  if (!/^\d+\.\d+\.\d+$/.test(version) || (build != null && !/^[1-9]\d*$/.test(String(build)))) {
    throw new Error('Invalid release');
  }
  const at = new Date(time);
  if (!Number.isFinite(at.valueOf())) throw new Error('Invalid alert time');
  const date = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata'
  }).format(at);
  const hour = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata', hour12: true
  }).format(at).replace(/\s+/g, ' ');
  const stamp = date + ' · ' + hour + ' IST';
  const headline = test ? 'Download blocked in test' : 'Download blocked';
  const detail = test
    ? 'This is a test of Nouri’s SHA-256 alert. It simulates a blocked download. No action is needed.'
    : 'A browser reported that the APK didn’t match the published checksum and blocked the download. Check the release before making changes.';
  const subject = (test ? '[TEST] ' : '') + 'Nouri Android | SHA-256 mismatch · ' + version;
  const text = [headline, detail, 'Android ' + version + (build ? ' · Build ' + build : ''),
    'Nouri.apk', stamp, 'Review release on GitHub', release + version,
    'Published checksum', manifest, 'Repeat reports are grouped for 15 minutes.'].join('\n\n');
  const values = {
    version, headline, detail, time: date + ' &nbsp;·&nbsp; ' + hour + ' IST',
    build: build ? ' &nbsp;·&nbsp; Build ' + build : '',
    label: test ? 'TEST ALERT' : 'ANDROID',
    preheader: test ? 'Test notification only. No action needed.' : 'A browser blocked Nouri ' + version + ' after a checksum mismatch.',
    timeLabel: test ? 'Tested' : 'Reported'
  };
  const html = template.replace(/{{(\w+)}}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error('Unknown mail field');
    return values[key];
  });
  return { html, subject, text };
}
