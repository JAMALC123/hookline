"""Writes the music for a film: original tunes, played by free sampled instruments (MuseScore General, MIT licence).

A film says which mood starts when. Each mood is stretched very slightly so it changes on a beat.
"""
import os, random, subprocess, sys, tempfile
import mido, numpy as np, soundfile as sf

FONT = os.environ.get("SOUNDFONT", "/usr/share/sounds/sf3/MuseScore_General_Full.sf3")
SR = 48000
PROGRAMS = dict(pizz=45, bass=32, bassoon=70, clarinet=71, vibes=11, strings=48, trem=44, guitar=24, marimba=12, glock=9, piano=0, pad=89, cello=42, harp=46, timp=47, celesta=8)
CH = {n: i if i < 9 else i + 1 for i, n in enumerate(PROGRAMS) if i < 15}
N = {"C": 0, "C#": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "Bb": 10, "B": 11}


def n(name): return N[name[:-1]] + 12 * (int(name[-1]) + 1)


class Score:
    def __init__(self): self.ev = []; self.rnd = random.Random(4)
    def note(self, inst, pitch, t, d, v):
        t = max(0, t + self.rnd.uniform(-.006, .006)); v = max(1, min(127, int(v + self.rnd.uniform(-5, 5))))
        ch = 9 if inst == "drum" else CH[inst]
        p = n(pitch) if isinstance(pitch, str) else pitch
        self.ev += [(t, 1, mido.Message("note_on", channel=ch, note=p, velocity=v)), (t + d, 0, mido.Message("note_off", channel=ch, note=p, velocity=0))]
    def chord(self, inst, ps, t, d, v, roll=0): [self.note(inst, p, t + i * roll, d, v) for i, p in enumerate(ps)]


SNEAK_BASS = [["D2", "A2"], ["D2", "G#2"], ["Bb1", "F2"], ["A1", "E2"]]
SNEAK_TUNE = [  # beat, note, length: a tiptoe tune in D minor
    [(0, "D4", .4), (1, "F4", .3), (1.5, "E4", .3), (2, "D4", .4), (3, "C#4", .3), (3.5, "D4", .3)],
    [(0, "A4", .4), (1.5, "G#4", .3), (2, "A4", .4), (3, "F4", .4)],
    [(0, "Bb4", .4), (1, "A4", .3), (1.5, "G4", .3), (2, "F4", .4), (3, "D4", .3), (3.5, "F4", .3)],
    [(0, "E4", .4), (1, "C#4", .4), (2, "A3", .4), (3, "C#4", .3), (3.5, "E4", .3)],
]
SNEAK_STAB = [["F3", "A3", "D4"], ["F3", "G#3", "D4"], ["F3", "Bb3", "D4"], ["G3", "A3", "C#4"]]
BRIGHT = [("D2", ["D3", "A3", "D4", "F#4"]), ("C#2", ["E3", "A3", "C#4", "E4"]), ("B1", ["D3", "F#3", "B3", "D4"]), ("G1", ["D3", "G3", "B3", "D4"]),
          ("D2", ["D3", "A3", "D4", "F#4"]), ("A1", ["E3", "A3", "C#4", "E4"]), ("G1", ["D3", "G3", "B3", "D4"]), ("A1", ["E3", "A3", "C#4", "E4"])]
BRIGHT_TUNE = [[(0, "F#5"), (1.5, "E5"), (2, "D5"), (3, "A4")], [(0, "E5"), (1.5, "C#5"), (2, "A4")], [(0, "D5"), (1, "F#5"), (2, "B4"), (3.5, "D5")], [(0, "B4"), (1.5, "D5"), (2, "G5"), (3, "F#5")],
               [(0, "A5"), (1.5, "F#5"), (2, "D5"), (3, "E5")], [(0, "C#5"), (1, "E5"), (2.5, "A5")], [(0, "G5"), (1, "F#5"), (2, "D5"), (3, "B4")], [(0, "C#5"), (1.5, "E5"), (2, "A5"), (3, "G5")]]
CALM = [("G2", ["B3", "D4", "G4", "A4"]), ("E2", ["B3", "E4", "G4", "B4"]), ("C2", ["G3", "C4", "E4", "G4"]), ("D2", ["A3", "D4", "F#4", "A4"])]
CALM_TUNE = [[(0, "D5", 1.8), (2, "B4", 1.8)], [(0, "G5", 2.6), (3, "F#5", .9)], [(0, "E5", 1.8), (2, "G5", 1.8)], [(0, "F#5", 1.6), (2, "D5", 1.8)]]


def sneaky(s, t0, b, beats):
    for k in range(beats):
        bar, i = k // 4, k % 4; t = t0 + k * b; c = bar % 4
        sw = lambda x: t + (.62 if x else 0) * b
        if i % 2 == 0: s.note("bass", SNEAK_BASS[c][i // 2], t, b * .7, 82)
        else: s.chord("pizz", SNEAK_STAB[c], t, b * .3, 50)
        s.note("drum", 42, t, .1, 30); s.note("drum", 42, sw(1), .1, 18)
        if i % 2: s.note("drum", 37, t, .1, 40)
    for bar in range((beats + 3) // 4):
        for at, p, d in SNEAK_TUNE[bar % 4]:
            if bar * 4 + at >= beats: continue
            f = at % 1; t = t0 + (bar * 4 + at - f + (.62 if f else 0)) * b
            s.note("pizz", p, t, d * b, 84); s.note("bassoon", n(p) - 12, t, d * b * .8, 46)
        if bar % 2 == 1 and bar * 4 + 3 < beats: s.note("vibes", SNEAK_STAB[bar % 4][2], t0 + (bar * 4 + 2) * b, b * 2, 40)


def tense(s, t0, b, beats):
    s.chord("trem", ["D2", "A2", "D3", "Eb3"], t0, b * beats, 74); s.note("cello", "D2", t0, b * beats, 66)
    for k in range(beats): s.note("timp", "D2", t0 + k * b, .3, 58 + min(40, k * 5)); s.note("timp", "D2", t0 + (k + .32) * b, .3, 42 + min(40, k * 5))


def hush(s, t0, b, beats): s.chord("pad", ["A2", "E3", "A3"], t0, b * beats, 40)


def bright(s, t0, b, beats, tune=True, drums=True):
    for k in range(beats):
        bar, i = k // 4, k % 4; root, ch = BRIGHT[bar % 8]; t = t0 + k * b; left = (beats - k) * b
        if i == 0: s.chord("strings", ch[1:], t, min(4 * b, left) * .98, 44)
        if i in (0, 2): s.note("bass", n(root) + (7 if i == 2 and bar % 2 else 0), t, b * 1.3, 84)
        if i == 3: s.note("bass", n(root) + 12, t + b * .5, b * .4, 60)
        s.chord("guitar", ch, t, b * .8, 62 if i % 2 == 0 else 52, .012); s.chord("guitar", ch[1:], t + b * .5, b * .35, 44, .006)
        if drums:
            if i in (0, 2): s.note("drum", 36, t, .2, 62)
            if i in (1, 3): s.note("drum", 39, t, .2, 36); s.note("drum", 37, t, .2, 34)
            s.note("drum", 70, t, .1, 38); s.note("drum", 70, t + b * .5, .1, 28)
    if tune:
        for bar in range((beats + 3) // 4):
            for at, p in BRIGHT_TUNE[bar % 8]:
                if bar * 4 + at < beats: s.note("marimba", n(p) - 12, t0 + (bar * 4 + at) * b, b * .8, 66); s.note("glock", p, t0 + (bar * 4 + at) * b, b * .8, 26)


def warm(s, t0, b, beats): bright(s, t0, b, beats, tune=False, drums=False); [s.note("vibes", p, t0 + (bar * 4 + at) * b, b * 1.6, 46) for bar in range((beats + 3) // 4) for at, p in BRIGHT_TUNE[bar % 8][::2] if bar * 4 + at < beats]


def calm(s, t0, b, beats):
    for k in range(beats):
        bar, i = k // 4, k % 4; root, ch = CALM[bar % 4]; t = t0 + k * b; left = (beats - k) * b
        if i == 0: s.note("piano", root, t, min(4 * b, left), 52); s.chord("pad", ch[:3], t, min(4 * b, left), 40); s.note("cello", n(root) + 12, t, min(4 * b, left), 30)
        s.note("piano", ch[[0, 2, 1, 3][i]], t, b * 1.8, 44); s.note("piano", ch[[1, 3, 2, 1][i]], t + b * .5, b * 1.4, 36)
    for bar in range((beats + 3) // 4):
        for at, p, d in CALM_TUNE[bar % 4]:
            if bar % 2 == (0 if bar < 8 else 1) or bar > 3:
                if bar * 4 + at < beats: s.note("piano", p, t0 + (bar * 4 + at) * b, d * b, 54)


def end(s, t0, b, beats):
    for at, root, ch in ((0, "G1", ["G3", "B3", "D4", "G4"]), (1, "A1", ["A3", "C#4", "E4", "A4"])): s.note("bass", root, t0 + at * b, b, 82); s.chord("guitar", ch, t0 + at * b, b, 60, .02); s.chord("strings", ch, t0 + at * b, b, 50)
    t = t0 + 2 * b; hold = max(2.2, (beats - 2) * b)
    s.note("bass", "D2", t, hold, 84); s.chord("guitar", ["D3", "A3", "D4", "F#4", "A4"], t, hold, 62, .03); s.chord("strings", ["D3", "A3", "D4", "F#4"], t, hold * .9, 50); s.note("drum", 36, t, .2, 60)
    for i, p in enumerate(("D5", "F#5", "A5", "D6")): s.note("glock", p, t + i * .11, 1.6, 40); s.note("harp", n(p) - 12, t + i * .11, 1.6, 50)


BPM = dict(sneaky=112, tense=92, hush=80, bright=112, warm=100, calm=74, end=104)
LEVEL = dict(sneaky=1.0, tense=.95, hush=.8, bright=.82, warm=.95, calm=1.0, end=.95)


def compose(moods, length, path):
    s = Score(); gains = []
    for i, m in enumerate(moods):
        t0, t1 = m["t"], moods[i + 1]["t"] if i + 1 < len(moods) else length
        name = m["name"]; beats = max(1, round((t1 - t0) * BPM[name] / 60)); b = (t1 - t0) / beats
        if name == "end": beats = max(4, beats)
        globals()[name](s, t0, b, beats); gains.append((t0, LEVEL[name]))
    mid = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=500000))
    for name, ch in CH.items(): tr.append(mido.Message("program_change", channel=ch, program=PROGRAMS[name]))
    now = 0
    for t, _, msg in sorted(s.ev, key=lambda e: (e[0], e[1])):
        tick = round(t * 1920); tr.append(msg.copy(time=max(0, tick - now))); now = max(now, tick)
    with tempfile.NamedTemporaryFile(suffix=".mid") as f:
        mid.save(f.name)
        subprocess.run(["fluidsynth", "-ni", "-q", "-g", "0.6", "-r", str(SR), "-o", "synth.reverb.room-size=0.5", "-o", "synth.reverb.level=0.35", "-o", "synth.chorus.active=0", "-F", path, FONT, f.name], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    a, _ = sf.read(path); want = int((length + .5) * SR)
    a = np.pad(a, ((0, max(0, want - len(a))), (0, 0)))[:want]
    g = np.ones(want) * gains[0][1]
    for t, v in gains[1:]: g[int(t * SR):] = v
    k = int(.12 * SR); g = np.convolve(np.pad(g, k, mode="edge"), np.ones(k) / k, "same")[k:-k]
    fade = int(1.2 * SR); g[-fade - int(.5 * SR):-int(.5 * SR)] *= np.linspace(1, 0, fade); g[-int(.5 * SR):] = 0
    return a * g[:, None]
