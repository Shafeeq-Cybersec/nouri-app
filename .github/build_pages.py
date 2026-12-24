"""Stage public files only after checking the pinned GitHub release."""
import hashlib
from pathlib import Path
import re
import shutil
import subprocess

page = Path("index.html").read_text(encoding="utf-8")
record = re.search(
    r'<code data-version="(\d+\.\d+\.\d+)" data-bytes="(\d+)">([a-f0-9]{64})</code>',
    page,
)
if not record:
    raise SystemExit("Missing release metadata")
version, length, expected = record.groups()
manifest = Path("downloads/SHA256SUMS.txt")
if manifest.read_text().split() != [expected, "Nouri.apk"]:
    raise SystemExit("Page checksum differs from the release manifest")
if f"releases/tag/v{version}" not in page or f"v{version} · " not in page:
    raise SystemExit("Release links and download metadata disagree")

apk = Path(".release/Nouri.apk")
if not apk.is_file():
    apk.parent.mkdir(exist_ok=True)
    url = f"https://github.com/Shafeeq-Cybersec/nouri-app/releases/download/v{version}/Nouri.apk"
    subprocess.run([
        "curl", "--fail", "--location", "--proto", "=https", "--proto-redir", "=https",
        "--silent", "--show-error", "--retry", "2", "--max-time", "300",
        "--output", str(apk), url,
    ], check=True)

if apk.stat().st_size != int(length):
    raise SystemExit("Unexpected APK size")
with apk.open("rb") as source:
    digest = hashlib.file_digest(source, "sha256").hexdigest()
if digest != expected:
    raise SystemExit("APK checksum mismatch")
print(f"Verified Nouri {version} ({length} bytes) {digest}")

site = Path("_site")
site.mkdir()
for name in ["index.html", "privacy.html", "theme.js", "site.js", "style.css",
             "download.js", "download.css", ".nojekyll"]:
    shutil.copyfile(name, site / name)
shutil.copytree("assets", site / "assets")
folder = site / "downloads" / version
folder.mkdir(parents=True)
for name in ["SHA256SUMS.txt", "nouri-qr.png", "nouri-apk-qr.png"]:
    shutil.copyfile(Path("downloads") / name, folder.parent / name)
shutil.copyfile(apk, folder / "Nouri.apk")
