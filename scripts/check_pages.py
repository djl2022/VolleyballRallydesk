"""Check the public artifact at GitHub Pages' project URL using only the standard library."""
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
BASE = "https://djl2022.github.io/VolleyballRallydesk/"
DOWNLOADS = {"downloads/RallyDesk.html", "downloads/RallyDesk-EN.html", "downloads/RallyDesk-LAN.zip"}


def asset(ref, parent="index.html"):
    url = urljoin(urljoin(BASE, parent), ref)
    if not url.startswith(BASE) or ref.startswith("/"):
        raise ValueError(f"Reference escapes the project path: {parent} -> {ref}")
    name = urlsplit(url[len(BASE):]).path
    if not (DIST / name).is_file():
        raise ValueError(f"Missing asset: {parent} -> {ref}")
    return name


class Entry(HTMLParser):
    def __init__(self):
        super().__init__()
        self.assets = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ("src", "href"):
            ref = attrs.get(key)
            if ref and not ref.startswith(("#", "mailto:")):
                self.assets.add(asset(ref))


def main():
    entry = Entry()
    entry.feed((DIST / "index.html").read_text(encoding="utf-8"))
    assets = {"index.html", *entry.assets}
    manifest = json.loads((DIST / "manifest.webmanifest").read_text(encoding="utf-8"))
    for field in ("id", "scope", "start_url"):
        if urljoin(BASE, manifest[field]) != BASE:
            raise ValueError(f"Invalid manifest {field}")
    for icon in manifest["icons"]:
        assets.add(asset(icon["src"], "manifest.webmanifest"))
    for css in DIST.glob("*.css"):
        for ref in re.findall(r"url\(\s*['\"]?([^)'\"]+)", css.read_text(encoding="utf-8")):
            if not ref.startswith(("data:", "#")):
                assets.add(asset(ref.strip(), css.name))
    worker = (DIST / "sw.js").read_text(encoding="utf-8")
    precache = re.search(r"const ASSETS = \[(.*?)\];", worker, re.S)
    cached = {asset(ref) for ref in re.findall(r"'([^']+)'", precache.group(1))}
    if cached != assets:
        raise ValueError(f"Offline assets differ from entry/manifest: {assets ^ cached}")
    allowed = assets | DOWNLOADS | {"sw.js"}
    public = {p.relative_to(DIST).as_posix() for p in DIST.rglob("*") if p.is_file()}
    if public != allowed or any(p.is_symlink() for p in DIST.rglob("*")):
        raise ValueError(f"Unexpected or missing public files: {public ^ allowed}")
    with ZipFile(DIST / "downloads/RallyDesk-LAN.zip") as archive:
        pages = ("RallyDesk.html", "RallyDesk-EN.html")
        expected = {*pages, "rallydesk_server.py", "使用说明.txt", "README-English.txt", "启动联机.cmd", "Start LAN.cmd"}
        if sorted(archive.namelist()) != sorted(expected) or archive.testzip():
            raise ValueError("Invalid LAN archive contents")
        for page in pages:
            if archive.read(page) != (DIST / "downloads" / page).read_bytes():
                raise ValueError(f"Stale LAN edition: {page}")
        if archive.read("rallydesk_server.py") != (ROOT / "联机记分.py").read_text(encoding="utf-8").encode("utf-8"):
            raise ValueError("Stale LAN server")
    print(f"Verified {len(public)} public files and {len(cached)} offline assets under {BASE}")


if __name__ == "__main__":
    main()
