# Nouri Android release alerts

Only the GitHub Pages site calls `POST /mismatch` after a full-length live APK has the wrong digest. The request is plain text, for example `sha256:0.22.0`. The function accepts only the configured version and origin. The endpoint is public, so a report is a signal to check the published release. It is never proof of tampering.

The function accepts reports in two ways. When the private Google Apps Script worker is active, it persists a job in the developer's Netlify Blobs queue. Otherwise a verified Netlify Forms submission triggers the original plain email and an HTTPS callback to `/.netlify/functions/receipt`. The callback must match a one-time server reference. The browser confirms receipt of the report, which does not establish inbox delivery. A failed alert never enables saving.

The service keeps one small record per version in Netlify Blobs. An atomic update groups duplicate reports for 15 minutes after a confirmed event. A pending slot expires after one minute. IP-based limits restrict incoming requests. No file, digest, user ID, or contact field is collected by the website for this report. Netlify processes connection metadata.

## Branded developer mail

The default Netlify email stays configured as a fallback. No Google account credentials are stored on Netlify. The private script needs permission to send mail, call the service and run every five minutes. It does not read Gmail. Only the configured recipient can receive these alerts through the script.

1. Prepare and deploy the service as described below. Run `node preview.mjs` for a local email preview. It does not send mail.
2. Run `node setup.mjs YOUR_GMAIL_ADDRESS` locally. Open `generated/Setup-Nouri.html` in a browser and follow the instructions. This file contains a private queue key. Never publish or share it.
3. Save the configured script in a private, standalone Google Apps Script project and run `enableNouriAlerts` once. The first authenticated check activates branded mail. A second run does not add another trigger. Keep the project private. No web app deployment is needed.
4. The script polls every five minutes, sends an HTML message with inline images and a plain-text alternative, and acknowledges the receipt. A local last-sent reference prevents another send if acknowledgment fails. Run `stopNouriAlerts` to remove this trigger.

If the last successful check is more than eight minutes old, new reports go straight to Netlify Forms. A separate Netlify scheduled function checks every five minutes for undelivered jobs older than eight minutes and submits them to the original form. If a provider accepts mail but its confirmation is lost, a fallback email may still arrive.

Keep the ignored `generated/worker.json` private and stable across deployments. A fresh installation with a new key requires regenerating the setup page and replacing the script. The `/mail` endpoint requires this key on every request, including previews and delivery confirmations.

## Updating the release

Run these commands from this folder with a current Node.js runtime and the Netlify CLI signed into the Free project. Review the version in the parent page before deployment.

```sh
npm ci
npm test
npm run prepare-site
netlify deploy --site nouri-integrity-shafeeq --no-build --prod
```

The generated inbox name must stay stable across deployments. The existing checkout retains it in the ignored `generated/inbox.json`. On a fresh checkout, recover the existing form name from the project's Forms dashboard and create this file with an `inbox` property before running prepare-site. The script reads the release version from `../index.html`. Keep generated files and credentials out of both Git repositories. The Pages workflow does not publish this folder.

For a new Netlify project, enable form detection, update the endpoint in `../download.js`, and configure two notifications scoped to the generated form. Use the developer email and the project's HTTPS receipt URL. Validate the active hooks, a verified test submission, and the recipient's inbox. Check the Free plan's remaining allowance before deploying. If the service is unavailable the download stays blocked and the browser shows an unconfirmed alert.
