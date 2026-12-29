#!/bin/bash
# Makes a finished film: ./make.sh 01-hook [--wide]   (needs the voice model, see README.md)
set -euo pipefail
cd "$(dirname "$0")"
film=$1; shape=tall; [ "${2:-}" = "--wide" ] && shape=wide
py=${TTS_HOME:-/home/user/tts}/venv/bin/python
node lines.mjs "$film" | $py sound/voice.py "out/$film"
[ -n "${SOUND_ONLY:-}" ] || node render.mjs "$film" ${2:-}
(cd sound && $py mix.py "../out/$film")
# -14 LUFS is the loudness TikTok, YouTube and Instagram play at.
loud=$(ffmpeg -hide_banner -i "out/$film/mix.wav" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$loud" | sed -n "s/.*\"$1\" : \"\(.*\)\".*/\1/p"; }
ffmpeg -y -loglevel error -i "out/$film/$shape.silent.mp4" -i "out/$film/mix.wav" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true,aresample=48000" \
  -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -profile:v high -c:a aac -b:a 192k -shortest -movflags +faststart "out/$film/$film-$shape.mp4"
ls -la "out/$film/$film-$shape.mp4"
