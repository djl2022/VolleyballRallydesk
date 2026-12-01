"""Build RallyDesk from the existing standalone page and sign it with the owner's key."""
import argparse
import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parent
DIST = ROOT.parents[1] / "dist"


def run(args):
    subprocess.run([str(item) for item in args], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--jdk", required=True, type=Path, help="JDK 17 home")
    parser.add_argument("--platform", required=True, type=Path, help="Android 35 SDK platform directory")
    parser.add_argument("--build-tools", required=True, type=Path, help="Android SDK build-tools 35 directory")
    parser.add_argument("--keystore", required=True, type=Path, help="Existing private PKCS12 release keystore")
    parser.add_argument("--alias", default="rallydesk")
    parser.add_argument("--output", required=True, type=Path)
    options = parser.parse_args()
    if not os.environ.get("RALLYDESK_SIGN_PASS"):
        parser.error("Set RALLYDESK_SIGN_PASS in the process environment before building.")
    if not options.keystore.is_file():
        parser.error("Provide an existing release keystore.")
    exe = ".exe" if os.name == "nt" else ""
    jbin = options.jdk / "bin"
    tools = options.build_tools
    platform = options.platform / "android.jar"
    output = options.output.resolve()
    page = (DIST / "downloads/RallyDesk.html").read_text(encoding="utf-8")
    if 'data-standalone' not in page or '<script src=' in page or '</head>' not in page:
        raise SystemExit("Build the current standalone Chinese edition with package.py first.")
    bridge = (ROOT / "bridge.js").read_text(encoding="utf-8")
    with tempfile.TemporaryDirectory(prefix="rallydesk-mobile-") as directory:
        work = Path(directory)
        assets, res, classes, dex = (work / n for n in ("assets", "res", "classes", "dex"))
        for folder in (assets, classes, dex):
            folder.mkdir()
        (assets / "index.html").write_bytes(page.replace("</head>", "<script>" + bridge + "</script>\n</head>", 1).encode("utf-8"))
        shutil.copytree(ROOT / "res", res)
        for folder, filename, source in (
            ("drawable-nodpi", "rallydesk_mask.png", "maskable-512.png"),
            ("mipmap-xxxhdpi", "rallydesk.png", "icon-192.png"),
        ):
            (res / folder).mkdir()
            shutil.copyfile(DIST / "app-icons" / source, res / folder / filename)
        run([tools / ("aapt2" + exe), "compile", "--dir", res, "-o", work / "resources.zip"])
        bare = work / "app.apk"
        run([tools / ("aapt2" + exe), "link", "-I", platform, "--manifest", ROOT / "AndroidManifest.xml",
             "-A", assets, "-o", bare, work / "resources.zip"])
        run([jbin / ("javac" + exe), "-encoding", "UTF-8", "-source", "8", "-target", "8",
             "-bootclasspath", platform, "-d", classes, *sorted((ROOT / "src").rglob("*.java"))])
        bytecode = work / "classes.jar"
        with ZipFile(bytecode, "w", ZIP_DEFLATED) as jar:
            for path in sorted(classes.rglob("*.class")):
                jar.write(path, path.relative_to(classes).as_posix())
        java = jbin / ("java" + exe)
        run([java, "-cp", tools / "lib/d8.jar", "com.android.tools.r8.D8", "--min-api", "26",
             "--lib", platform, "--output", dex, bytecode])
        with ZipFile(bare, "a", ZIP_DEFLATED) as apk:
            apk.write(dex / "classes.dex", "classes.dex")
        aligned = work / "aligned.apk"
        run([tools / ("zipalign" + exe), "-f", "4", bare, aligned])
        signer = [java, "-jar", tools / "lib/apksigner.jar"]
        signed = work / "release.apk"
        run([*signer, "sign", "--ks", options.keystore, "--ks-key-alias", options.alias,
             "--ks-pass", "env:RALLYDESK_SIGN_PASS", "--key-pass", "env:RALLYDESK_SIGN_PASS",
             "--v4-signing-enabled", "false", "--out", signed, aligned])
        run([*signer, "verify", "--verbose", "--print-certs", signed])
        run([tools / ("zipalign" + exe), "-c", "4", signed])
        output.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(signed, output)
    print(f"Verified APK: {output}")


if __name__ == "__main__":
    main()
