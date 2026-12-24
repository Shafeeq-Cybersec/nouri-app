# Nouri Android release alerts

Only the GitHub Pages site calls `POST /mismatch` after a full-length live APK has the wrong digest. The request is plain text, for example `sha256:0.22.0`. The function accepts only the configured version and origin. The endpoint is public, so a report is a signal to check the published release. It is never proof of tampering.

The function posts fixed fields to Netlify Forms. A verified submission triggers both an email to the account owner and an HTTPS callback to `/.netlify/functions/receipt`. The callback must match a one-time server reference. The site confirms the report only after receiving this acknowledgement. Inbox delivery and reading cannot be confirmed. A failed alert never enables saving.

The service keeps one small record per version in Netlify Blobs. An atomic update groups duplicate reports for 15 minutes after a confirmed event. A pending slot expires after one minute. IP-based limits restrict incoming requests. No file, digest, user ID, or contact field is collected by the website for this report. Netlify processes connection metadata.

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
