"""Pack the kit into one file to load on a phone or another browser.

    .venv/Scripts/python tools/pack_kit.py

Reads public/kit/ (made by build_kit.py) and writes wire-kit.zip in the repo
folder, which is git-ignored. Copy that zip to your phone any way you like
(cable, Google Drive, a message to yourself), open the site, tap LOAD YOUR
KIT and pick it. The browser keeps it, so you only do this once per device.

The zip holds the exact files this machine plays, so every chop lands on the
same millisecond. WAV pads are re-encoded as FLAC, which is lossless (each one
is decoded again and checked sample for sample), and roughly halves the size.
The full songs you started from are not in it, only what build_kit.py cut.

    --keep-wav   leave the WAV pads as they are
    --pin        also write this kit's fingerprint into src/audio/kitPin.js,
                 so the site flags any other kit as a different version
    --out PATH   where to write the zip (default: wire-kit.zip)
"""

import argparse
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
KIT = ROOT / "public" / "kit"
PIN = ROOT / "src" / "audio" / "kitPin.js"


def needed(kit):
    """Every audio file the app asks for, in a fixed order."""
    files = []
    for group in ("stems", "pads", "drums"):
        for item in kit.get(group, []):
            f = item.get("file")
            if f and f not in files:
                files.append(f)
    return files


def to_flac(path):
    """The WAV re-encoded as FLAC, or None when FLAC cannot hold it exactly."""
    info = sf.info(path)
    if info.subtype not in ("PCM_16", "PCM_24"):
        return None
    audio, sr = sf.read(path, dtype="int32", always_2d=True)
    buf = io.BytesIO()
    sf.write(buf, audio, sr, format="FLAC", subtype=info.subtype)
    back, _ = sf.read(io.BytesIO(buf.getvalue()), dtype="int32", always_2d=True)
    if back.shape != audio.shape or not np.array_equal(back, audio):
        return None
    return buf.getvalue()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def short(hex_):
    h = hex_[:12].upper()
    return f"{h[:4]}-{h[4:8]}-{h[8:12]}"


def pack(kit_dir, out, keep_wav=False):
    kit_path = kit_dir / "kit.json"
    if not kit_path.exists():
        raise SystemExit(f"no kit in {kit_dir}: run tools/separate.py and tools/build_kit.py first")
    kit = json.loads(kit_path.read_text(encoding="utf-8"))

    payload = {}
    renamed = {}
    for name in needed(kit):
        path = kit_dir / name
        if not path.exists():
            raise SystemExit(f"kit.json names {name}, which is not in {kit_dir}")
        data = None
        if not keep_wav and path.suffix.lower() == ".wav":
            data = to_flac(path)
            if data is not None:
                renamed[name] = path.with_suffix(".flac").name
        payload[renamed.get(name, name)] = data if data is not None else path.read_bytes()

    for group in ("stems", "pads", "drums"):
        for item in kit.get(group, []):
            if item.get("file") in renamed:
                item["file"] = renamed[item["file"]]

    kit_bytes = json.dumps(kit, indent=2).encode("utf-8")
    fingerprint = sha(kit_bytes)
    manifest = {
        "format": "wire-kit",
        "version": 1,
        "kit": fingerprint,
        "files": {n: {"sha256": sha(d), "bytes": len(d)} for n, d in payload.items()},
    }

    # Stored, not deflated: FLAC is already compressed, and a stored zip lets
    # the phone read each file straight out of it.
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_STORED) as z:
        z.writestr("kit.json", kit_bytes)
        z.writestr("wire-kit.json", json.dumps(manifest, indent=2))
        for n, d in payload.items():
            z.writestr(n, d)
    return fingerprint, len(payload), sum(len(d) for d in payload.values())


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--out", default=str(ROOT / "wire-kit.zip"))
    ap.add_argument("--keep-wav", action="store_true")
    ap.add_argument("--pin", action="store_true")
    args = ap.parse_args()

    out = Path(args.out).resolve()
    if ROOT / "public" in out.parents:
        raise SystemExit("not inside public/: everything there is published with the site")
    fingerprint, count, size = pack(KIT, out, args.keep_wav)
    print(f"wrote {out.name}: {count} audio files, {size / 1e6:.0f} MB")
    print(f"kit fingerprint {short(fingerprint)}")
    if args.pin:
        PIN.write_text(
            "// The fingerprint of the one kit this site is meant to play, or null to\n"
            "// accept any kit that checks out. `python tools/pack_kit.py --pin` writes\n"
            "// it. A fingerprint is a hash of kit.json (timings only, no audio).\n"
            f"export const KIT_PIN = '{fingerprint}'\n",
            encoding="utf-8",
        )
        print(f"pinned it in {PIN.relative_to(ROOT)}; commit that file to have the site check for it")
    print("copy the zip to your phone, open the site, tap LOAD YOUR KIT and pick it")


if __name__ == "__main__":
    sys.exit(main())
