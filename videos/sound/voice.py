"""Speaks a film's script and works out when each word is said.

Reads the script as JSON on stdin; writes voice.wav and timing.json to the folder given.
The voices are Kokoro (Apache 2.0): computer voices, not recordings of anyone. See README.md for where the model comes from.

In a script, {159|one five nine} shows 159 and says "one five nine", *word* picks a word out in the captions,
and a / on its own starts a new caption.
"""
import hashlib, json, os, re, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt
from kokoro_onnx import Kokoro
from pocketsphinx import Decoder

SR = 48000
HOME = os.environ.get("TTS_HOME", "/home/user/tts")
CACHE = os.path.join(HOME, "cache")
os.makedirs(CACHE, exist_ok=True)

VOICES = {
    "narrator": dict(voice="bf_emma", speed=1.0),
    "caller": dict(voice="bm_george", speed=1.12),
    "clone": dict(voice="bf_lily", speed=1.02),
    "nan": dict(voice="bf_isabella", speed=0.9),
    "man": dict(voice="bm_fable", speed=1.0),
}

IPA = [("tʃ", "CH"), ("dʒ", "JH"), ("eɪ", "EY"), ("aɪ", "AY"), ("ɔɪ", "OY"), ("əʊ", "OW"), ("oʊ", "OW"), ("aʊ", "AW"), ("iː", "IY"), ("uː", "UW"), ("ɑː", "AA"),
       ("ɔː", "AO"), ("ɜː", "ER"), ("ɛː", "EH"), ("ɪ", "IH"), ("i", "IY"), ("ɛ", "EH"), ("e", "EH"), ("æ", "AE"), ("a", "AE"), ("ɒ", "AA"), ("ʊ", "UH"), ("u", "UW"), ("ʌ", "AH"),
       ("ə", "AH"), ("ɐ", "AH"), ("ᵻ", "IH"), ("ʃ", "SH"), ("ʒ", "ZH"), ("ŋ", "NG"), ("θ", "TH"), ("ð", "DH"), ("ɹ", "R"), ("r", "R"), ("j", "Y"), ("ɡ", "G"), ("g", "G"), ("ɾ", "T"),
       ("ʔ", "T"), ("ɫ", "L"), ("x", "K")] + [(c, c.upper()) for c in "bdfklmnpstvwz"] + [("h", "HH"), ("ɔ", "AO"), ("o", "OW")]


def arpa(ipa):
    out, i = [], 0
    ipa = re.sub(r"[ˈˌ.\s,!?]", "", ipa)
    while i < len(ipa):
        for k, v in IPA:
            if ipa.startswith(k, i):
                out.append(v); i += len(k); break
        else:
            i += 1
    return " ".join(out) or "AH"


def parse(text):
    """Caption words, each with the words spoken for it."""
    out = []
    for m in re.finditer(r"\*?\{([^|}]+)\|([^}]+)\}\*?([.,?!:;”\"']*)|(\S+)", text):
        if m.group(1):
            key = m.group(0).startswith("*")
            shown = m.group(1).split()
            for i, w in enumerate(shown):
                out.append(dict(text=w + (m.group(3) if i == len(shown) - 1 else ""), say=m.group(2) + m.group(3) if i == 0 else "", key=key, joined=i > 0))
        else:
            w = m.group(4)
            if w == "/":  # start a new caption here
                out[-1]["brk"] = True
                continue
            out.append(dict(text=w.replace("*", ""), say=w.replace("*", ""), key="*" in w, joined=False))
    return out


_k = _d = None


def kokoro():
    global _k
    _k = _k or Kokoro(f"{HOME}/kokoro-q8.onnx", f"{HOME}/voices.npz")
    return _k


def align(audio, spoken):
    """Start and end of each spoken word, by matching the sound against the words we know were said."""
    global _d
    _d = _d or Decoder(samprate=16000, lm=None, logfn=os.devnull)
    words = []
    for w in spoken:
        name = re.sub(r"[^a-z']", "", w.lower().replace("’", "'")) or "uh"
        _d.add_word(f"{name}_x", arpa(kokoro().tokenizer.phonemize(w.strip(".,?!:;“”\""), "en-gb")), True) if _d.lookup_word(f"{name}_x") is None else None
        words.append(f"{name}_x")
    pcm = resample_poly(audio, 1, SR // 16000)
    pcm = np.concatenate([np.zeros(3200), pcm, np.zeros(4800)])
    pcm = (pcm / max(1e-6, np.abs(pcm).max()) * 26000).astype(np.int16)
    _d.set_align_text(" ".join(words))
    _d.start_utt(); _d.process_raw(pcm.tobytes(), full_utt=True); _d.end_utt()
    seg = [(s.word, s.start_frame / 100 - 0.2, (s.end_frame + 1) / 100 - 0.2) for s in (_d.seg() or []) if s.word.split("(")[0].endswith("_x")]
    if len(seg) != len(words):
        raise RuntimeError(f"alignment gave {len(seg)} of {len(words)} words: {spoken}")
    return [(max(0, a), b) for _, a, b in seg]


def speak(line):
    v = VOICES[line.get("voice", "narrator")]
    speed = v["speed"] * line.get("speed", 1)
    units = parse(line["say"])
    text = " ".join(u["say"] for u in units if u["say"])
    key = hashlib.sha256(json.dumps([text, v["voice"], speed, "v3"]).encode()).hexdigest()[:20]
    path = f"{CACHE}/{key}"
    if not os.path.exists(path + ".json"):
        a, sr = kokoro().create(text, voice=v["voice"], speed=speed, lang="en-gb")
        a = resample_poly(a.astype(np.float64), SR // sr, 1)
        loud = np.convolve(np.abs(a), np.ones(480) / 480, "same") > 0.006
        i, j = np.argmax(loud), len(loud) - np.argmax(loud[::-1])
        a = a[max(0, i - 960): j + 2400]
        a[:240] *= np.linspace(0, 1, 240); a[-1440:] *= np.linspace(1, 0, 1440)
        spoken = text.replace("-", " ").split()
        json.dump(align(a, spoken), open(path + ".json", "w"))
        sf.write(path + ".wav", a, SR, subtype="PCM_24")
    a, _ = sf.read(path + ".wav")
    times = json.load(open(path + ".json"))
    i, words = 0, []
    for u in units:
        n = len(u["say"].replace("-", " ").split())
        if n:
            words.append(dict(text=u["text"], key=u["key"], brk=u.get("brk", False), start=times[i][0], end=times[i + n - 1][1]))
            i += n
        else:
            prev = words[-1]
            words.append(dict(text=u["text"], key=u["key"], brk=u.get("brk", False), start=prev["start"] + 0.12, end=prev["end"]))
    rms = np.sqrt(np.mean(a**2))
    a = a / rms * 0.1
    fx = line.get("fx")
    if fx == "phone":
        a = sosfilt(butter(4, [380, 3200], "band", fs=SR, output="sos"), a)
        a = np.tanh(a * 5) / 5 * 1.6
    return a * line.get("gain", 1), words, text


def main():
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    film = json.load(sys.stdin)
    t, lines, clips = film.get("lead", 0.35), [], []
    for i, line in enumerate(film["lines"]):
        a, words, text = speak(line)
        t += line.get("gap", 0.28 if i else 0)
        n = SR // 30
        env = [float(np.sqrt(np.mean(a[k:k + n] ** 2))) for k in range(0, len(a), n)]
        top = max(env) or 1
        lines.append(dict(id=line["id"], start=round(t, 3), end=round(t + len(a) / SR, 3), label=line.get("label"), cap=line.get("cap", True), voice=line.get("voice", "narrator"),
                          words=[dict(text=w["text"], key=w["key"], brk=w["brk"], start=round(t + w["start"], 3), end=round(t + w["end"], 3)) for w in words], env=[round(e / top, 2) for e in env], spoken=text))
        clips.append((t, a))
        t += len(a) / SR
    voice = np.zeros(int((t + 1) * SR))
    for at, a in clips:
        i = int(at * SR)
        voice[i:i + len(a)] += a
    sf.write(f"{out}/voice.wav", voice, SR, subtype="PCM_24")
    json.dump(dict(lines=lines), open(f"{out}/timing.json", "w"), ensure_ascii=False, indent=1)
    print(f"{len(lines)} lines, {t:.1f} s of speech, {sum(len(l['words']) for l in lines)} words")


if __name__ == "__main__":
    main()
