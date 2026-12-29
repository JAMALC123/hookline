#!/bin/bash
# Gets what the films need on a new Linux machine: the voice, its Python tools, the music player and its instruments.
# About 250 MB, kept outside the repository. Run once: ./setup.sh   (Node, ffmpeg and Playwright's Chromium are needed too.)
set -euo pipefail
home=${TTS_HOME:-/home/user/tts}
mkdir -p "$home" && cd "$home"
command -v fluidsynth >/dev/null && [ -f /usr/share/sounds/sf3/MuseScore_General_Full.sf3 ] || { apt-get update -qq; apt-get install -y -qq fluidsynth musescore-general-soundfont ffmpeg; }
[ -d venv ] || python3 -m venv venv
venv/bin/pip install -q kokoro-onnx==0.7.0 pocketsphinx==5.1.1 soundfile==0.14.0 scipy==1.18.1 mido==1.3.3
# The voice model is Kokoro-82M (Apache 2.0). These npm packages carry copies of its files; the check below makes sure
# the model is the exact file we used, because the package isn't from Kokoro's own author.
tmp=$(mktemp -d)
(cd "$tmp" && npm pack --silent kokoro-js@1.2.1 kokoro-q8-shards@1.0.0 >/dev/null && for p in *.tgz; do mkdir "${p%.tgz}" && tar xzf "$p" -C "${p%.tgz}"; done)
cat "$tmp"/kokoro-q8-shards*/package/kokoro-q8.part*.bin > kokoro-q8.onnx
echo "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478  kokoro-q8.onnx" | sha256sum -c -
venv/bin/python - "$tmp"/kokoro-js*/package/voices <<'PY'
import glob, os, sys
import numpy as np
np.savez("voices.npz", **{os.path.basename(f)[:-4]: np.fromfile(f, np.float32).reshape(510, 1, 256) for f in glob.glob(sys.argv[1] + "/b*.bin")})
PY
rm -r "$tmp"
echo "Ready. Make a film with ./make.sh 01-hook"
