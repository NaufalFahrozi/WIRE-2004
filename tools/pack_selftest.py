"""Check pack_kit.py on a made-up kit. Needs no recordings.

    python tools/pack_selftest.py

Writes a small kit of sine tones, packs it, and checks that every pad comes
out of the zip sample for sample, that the manifest's hashes match, and that
kit.json points at the files that are really there.
"""

import hashlib
import io
import json
import sys
import tempfile
import zipfile
from pathlib import Path

import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pack_kit  # noqa: E402


def tone(seconds, hz, sr=44100, ch=2):
    t = np.arange(int(seconds * sr)) / sr
    x = (0.5 * np.sin(2 * np.pi * hz * t))[:, None].repeat(ch, 1)
    return (x * 32767).astype(np.int16)


def main():
    with tempfile.TemporaryDirectory() as tmp:
        kit_dir = Path(tmp) / "kit"
        kit_dir.mkdir()
        sf.write(kit_dir / "full.flac", tone(3, 220), 44100, subtype="PCM_16")
        sf.write(kit_dir / "loop_drums.wav", tone(1.5, 110), 44100, subtype="PCM_16")
        sf.write(kit_dir / "source_chop01.wav", tone(0.7, 440), 44100, subtype="PCM_16")
        sf.write(kit_dir / "kick.wav", tone(0.2, 60, ch=1), 44100, subtype="PCM_16")
        sf.write(kit_dir / "float.wav", tone(0.2, 60).astype(np.float32) / 32768, 44100, subtype="FLOAT")
        kit = {
            "title": "Through the Wire", "bpm": 83.0, "firstBeat": 0.1, "duration": 3.0, "start": 0.1,
            "stems": [{"id": "full", "label": "FULL MIX", "file": "full.flac"}],
            "pads": [
                {"name": "DRUMS", "kind": "loop", "file": "loop_drums.wav", "bars": 1},
                {"name": "", "kind": "empty"},
                {"name": "CHOP 01", "kind": "shot", "file": "source_chop01.wav"},
                {"name": "ODD", "kind": "shot", "file": "float.wav"},
            ],
            "drums": [{"name": "KICK", "file": "kick.wav"}],
        }
        (kit_dir / "kit.json").write_text(json.dumps(kit))
        (kit_dir / "drums.flac").write_bytes(b"not needed, must stay out")

        out = Path(tmp) / "wire-kit.zip"
        fingerprint, count, _ = pack_kit.pack(kit_dir, out)

        z = zipfile.ZipFile(out)
        names = set(z.namelist())
        assert all(i.compress_type == zipfile.ZIP_STORED for i in z.infolist())
        packed_kit = json.loads(z.read("kit.json"))
        manifest = json.loads(z.read("wire-kit.json"))
        assert manifest["kit"] == hashlib.sha256(z.read("kit.json")).hexdigest() == fingerprint
        assert "drums.flac" not in names, "packed a file kit.json does not use"
        assert count == 5
        for n, entry in manifest["files"].items():
            assert hashlib.sha256(z.read(n)).hexdigest() == entry["sha256"], n

        files = pack_kit.needed(packed_kit)
        assert set(files) == set(manifest["files"]) and set(files) <= names
        assert "loop_drums.flac" in files and "kick.flac" in files and "float.wav" in files
        for wav, flac in [("loop_drums.wav", "loop_drums.flac"), ("source_chop01.wav", "source_chop01.flac"), ("kick.wav", "kick.flac")]:
            a, _ = sf.read(kit_dir / wav, dtype="int32", always_2d=True)
            b, _ = sf.read(io.BytesIO(z.read(flac)), dtype="int32", always_2d=True)
            assert np.array_equal(a, b), f"{flac} is not sample for sample {wav}"
        print(f"ok: {count} files packed, FLAC lossless, fingerprint {pack_kit.short(fingerprint)}")


if __name__ == "__main__":
    main()
