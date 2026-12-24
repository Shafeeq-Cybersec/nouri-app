// Nouri developer alerts. Copy the configured version from the private local setup page.
// This script sends only to the configured recipient and never reads the mailbox.
function enableNouriAlerts() {
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Mail quota unavailable');
  nouriRequest_('status');
  const triggers = ScriptApp.getProjectTriggers();
  if (!triggers.some(t => t.getHandlerFunction() === 'fetchNouriAlert')) {
    ScriptApp.newTrigger('fetchNouriAlert').timeBased().everyMinutes(5).create();
  }
  fetchNouriAlert();
  console.log('Nouri alerts enabled. The next check is in about five minutes.');
}

function fetchNouriAlert() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return;
    const job = nouriRequest_('poll');
    if (job.empty) return;
    if (!/^[a-f0-9-]{36}$/.test(job.receipt)) throw new Error('Invalid receipt');
    const state = PropertiesService.getScriptProperties();
    if (state.getProperty('lastSent') !== job.receipt) {
      nouriSend_(job);
      state.setProperty('lastSent', job.receipt);
    }
    if (!nouriRequest_('delivered', job.receipt).ok) throw new Error('Could not confirm mail');
  } finally {
    lock.releaseLock();
  }
}

function stopNouriAlerts() {
  ScriptApp.getProjectTriggers().forEach(t => {
    if (t.getHandlerFunction() === 'fetchNouriAlert') ScriptApp.deleteTrigger(t);
  });
}

function nouriRequest_(action, receipt) {
  const reply = UrlFetchApp.fetch('https://nouri-integrity-shafeeq.netlify.app/mail', {
    method: 'post', followRedirects: false, muteHttpExceptions: true,
    contentType: 'application/json', headers: { 'X-Nouri-Mail-Key': '__WORKER_KEY__' },
    payload: JSON.stringify({ action: action, receipt: receipt })
  });
  if (reply.getResponseCode() !== 200) throw new Error('Nouri service returned ' + reply.getResponseCode());
  return JSON.parse(reply.getContentText());
}

function nouriSend_(job) {
  const image = (key, type, name) => Utilities.newBlob(Utilities.base64Decode(job.assets[key]), type, name);
  MailApp.sendEmail({
    to: '__RECIPIENT__', name: 'Nouri Alerts', subject: job.subject,
    body: job.text, htmlBody: job.html,
    inlineImages: {
      'coast@nouri': image('coast', 'image/jpeg', 'coast-header.jpg'),
      'shield@nouri': image('shield', 'image/png', 'shield.png')
    }
  });
}
