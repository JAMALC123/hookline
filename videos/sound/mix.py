"""Puts the voice, music and sound effects together: python sound/mix.py out/<film>  ->  out/<film>/mix.wav"""
import json, sys
import numpy as np, soundfile as sf
import music, sfx
from scipy.signal import butter, sosfilt
SR = 48000


def smooth(x, attack, release):
    """Follows how loud something is: quick to rise, slow to fall."""
    n = 240; e = np.sqrt(np.mean(x[: len(x) // n * n].reshape(-1, n) ** 2, axis=1)); out = np.zeros_like(e); v = 0
    a, r = np.exp(-n / SR / attack), np.exp(-n / SR / release)
    for i, y in enumerate(e): v = y + (v - y) * (a if y > v else r); out[i] = v
    return np.interp(np.arange(len(x)), np.arange(len(out)) * n + n / 2, out)


def main():
    out = sys.argv[1]; info = json.load(open(f"{out}/cues.json")); dur = info["duration"]; size = int((dur + .5) * SR)
    voice, _ = sf.read(f"{out}/voice.wav"); voice = np.pad(voice, (0, max(0, size - len(voice))))[:size]
    # Voice: take out the rumble, add a little presence, even out loud and quiet words.
    voice = sosfilt(butter(2, 75, "high", fs=SR, output="sos"), voice)
    voice = voice + .16 * sosfilt(butter(2, [2600, 6500], "band", fs=SR, output="sos"), voice)
    lev = smooth(voice, .008, .14); voice *= np.minimum(1, (np.maximum(lev, .09) / .09) ** -.42) * 1.45
    fx = np.zeros(size + SR * 4)
    for c in info["cues"]:
        x = getattr(sfx, c["name"])() * c["gain"]; i = int(c["t"] * SR); fx[i:i + len(x)] += x[: len(fx) - i]
    fx = fx[:size]
    tune = music.compose(info["moods"], dur, f"{out}/_music.wav")[:size]
    tune *= .078 / np.sqrt(np.mean(tune[: int(dur * SR)] ** 2))
    duck = 1 - .7 * np.clip(smooth(voice, .05, .45) / .1, 0, 1)
    fxduck = 1 - .3 * np.clip(smooth(voice, .03, .25) / .1, 0, 1)
    mix = tune * duck[:, None] + (voice + fx * fxduck * .34)[:, None]
    sf.write(f"{out}/mix.wav", mix / max(1, np.abs(mix).max() / .97), SR, subtype="PCM_24")
    v = np.sqrt(np.mean(voice[np.abs(voice) > .01] ** 2)); m = np.sqrt(np.mean((tune * duck[:, None]) ** 2)); print(f"{len(info['cues'])} sounds; voice {20*np.log10(v):.1f} dB, music under it {20*np.log10(m):.1f} dB")


main()
