# Nouri for Android

[![Nouri's dashboard and photo meal review](assets/nouri-preview.jpg)](https://shafeeq-cybersec.github.io/nouri-app/)

**Small habits. Lasting change.** Nouri is a private Android journal for meals, water and workouts. You can start without an account.

**[Download Nouri 0.22.0](https://shafeeq-cybersec.github.io/nouri-app/#get)** · Android 9 or later · 109.5 MB · Build 41

## New in 0.22.0

- Review personal calorie, nutrient and water targets offline, or skip the questions and log meals right away.
- Point the camera at a barcode, choose your portion and confirm. Save a missing product once to recognize it from your diary.
- Set quiet hours, snooze a reminder for 15 minutes and choose precise timing in Android settings.
- Open **Settings → App updates** to check GitHub for new previews or opt in to notifications.

## Nine home screen widgets

[<img src="assets/widgets/balance.png" alt="Daily Balance showing calories, protein, water and a camera shortcut" width="420">](https://shafeeq-cybersec.github.io/nouri-app/#widgets)

[Explore all nine widgets](https://shafeeq-cybersec.github.io/nouri-app/#widgets), including Daily Balance, Quick Capture, Fasting Timer and Weight Journey. Open **Settings → Home screen widgets** to choose a theme and add your favorites.

## Install or update

The download page checks the APK’s size and SHA-256 in your browser before saving it. A mismatch blocks the save. Install over the previous preview to keep your diary. Android asks you to approve installation.

For a direct download, use the [GitHub release](https://github.com/Shafeeq-Cybersec/nouri-app/releases/tag/v0.22.0) and compare the SHA-256 manually. GitHub’s APK count covers requests to its release asset. Website downloads use a separate verified copy on GitHub Pages. No extra counter or tracking script is used.

If a complete download from the live site fails its SHA-256 check, saving is blocked. The browser sends only the release version and failure type to the [alert service](alerts/README.md). The developer receives an email for the first confirmed report in a 15-minute window. This service has no role in approving a download. Interrupted transfers, successful downloads and local checks send no alert.

[Android source code](https://github.com/Shafeeq-Cybersec/nouri-android) · [Installation guide](https://shafeeq-cybersec.github.io/nouri-app/#installation) · [Release notes](https://shafeeq-cybersec.github.io/nouri-app/#release) · [Privacy policy](https://shafeeq-cybersec.github.io/nouri-app/privacy.html) · [SHA-256 checksum](downloads/SHA256SUMS.txt)

Scan to visit the download page on your phone.

<img src="downloads/nouri-qr.png" width="184" alt="QR code for the Nouri download page">

This repository hosts the download website and public Android preview builds. The preview uses a separate package and a debug signing certificate. Screenshots use sample data.

## Publishing the website

Publish the APK to GitHub Releases first. Update the version, byte count and checksum on the page, `downloads/SHA256SUMS.txt`, release notes and screenshots together. The Pages workflow retrieves the versioned release, verifies it against both the manifest and the page, and stages the file under `downloads/<version>/Nouri.apk`. It reuses a cache keyed by SHA-256 to avoid fetching the APK on every deployment. Keep APKs out of Git.
