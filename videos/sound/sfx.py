"""Every sound effect, made from scratch here. Nothing is a recording, so there's nothing to license."""
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
_rng = np.random.default_rng(7)


def T(d): return np.arange(int(d * SR)) / SR
def noise(d): return _rng.standard_normal(int(d * SR))
def band(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x)
def low(x, f, order=2): return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x)
def high(x, f, order=2): return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x)
def decay(t, k): return np.exp(-t * k)
def sweep(t, f0, f1, k): return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * k)) / SR)
def ends(x, a=0.003, r=0.02):
    a, r = min(int(a * SR), len(x) // 3), min(int(r * SR), len(x) // 2)
    x = x.copy(); x[:a] *= np.linspace(0, 1, a); x[-r:] *= np.linspace(1, 0, r)
    return x
def at(total, *parts):
    out = np.zeros(int(total * SR))
    for t, x in parts:
        i = int(t * SR); x = x[: max(0, len(out) - i)]; out[i:i + len(x)] += x
    return out
def bell(f, d, k=5, parts=((1, 1), (2.76, .35), (5.4, .16), (8.9, .07))):
    t = T(d); return ends(sum(a * np.sin(2 * np.pi * f * m * t) * decay(t, k * (1 + i * .7)) for i, (m, a) in enumerate(parts)))
def room(x, d=0.5, wet=0.22):
    """A little air around a sound."""
    ir = high(noise(d), 300) * decay(T(d), 9); ir /= np.sqrt((ir ** 2).sum())
    n = len(x) + len(ir); y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)
    return np.concatenate([x, np.zeros(len(ir))]) + wet * y


def pop(): t = T(.16); return ends(sweep(t, 900, 330, 38) * decay(t, 26)) * .8 + ends(high(noise(.16), 3000) * decay(t, 160)) * .08
def click(): t = T(.09); return ends(sweep(t, 1500, 500, 90) * decay(t, 70)) * .5 + ends(band(noise(.09), 1500, 6000) * decay(t, 120)) * .5
def mark(): t = T(.24); x = band(noise(.24), 2200, 7000) * np.sin(np.pi * np.minimum(1, t / .2)) ** 1.5 * .16; return ends(x + bell(1318, .24, 14) * .16)
def whoosh():
    d = .55; t = T(d); e = np.sin(np.pi * t / d) ** 2.2; n = noise(d); a = band(n, 250, 900); b = band(n, 900, 3200)
    k = t / d; return ends((a * (1 - k) + b * k) * e) * .55
def hit(): t = T(.5); return ends(sweep(t, 190, 52, 24) * decay(t, 9) + low(noise(.5), 900) * decay(t, 45) * .7) * .85
def stamp(): t = T(.42); return room(ends(sweep(t, 240, 68, 40) * decay(t, 13) + band(noise(.42), 300, 2600) * decay(t, 60) * .8), .35, .16) * .9
def thud(): t = T(.6); return room(at(.6, (0, ends(sweep(t, 130, 44, 22) * decay(t, 9))), (.0, ends(low(noise(.4), 500) * decay(T(.4), 18) * .9)), (.13, ends(band(noise(.12), 900, 3000) * decay(T(.12), 40) * .25))), .4, .2) * .9
def receive(): return room(at(.5, (0, bell(784, .3, 11) * .5), (.09, bell(1175, .4, 9) * .55)), .4, .16) * .55
def send(): t = T(.2); return ends(sweep(t, 420, 980, 16) * np.sin(np.pi * t / .2) ** 1.2) * .3
def blip(): return room(bell(1568, .45, 8) * .4, .5, .3) * .7
def sonar(): t = T(1.9); return room(ends(np.sin(2 * np.pi * 620 * t) * decay(t, 2.6) * .5 + np.sin(2 * np.pi * 1240 * t) * decay(t, 5) * .12, .01), .9, .4) * .45
def chime(): return room(at(1.7, *[(i * .075, bell(f, 1.3, 3.4) * .34) for i, f in enumerate((587.3, 740, 880, 1174.7))]), .9, .32) * .75
def light(): return at(.5, (0, click() * .5), (.02, bell(1046, .45, 9) * .28))
def lights():
    fs = (587, 659, 740, 880, 988, 1175, 1319, 1480, 1760)
    return room(at(1.9, *[(i * .1, click() * .28) for i in range(10)], *[(.03 + i * .1, bell(f, .8, 6) * .2) for i, f in enumerate(fs)]), .8, .3)
def reel():
    parts = []; t = 0
    for i in range(20): parts.append((t, ends(band(noise(.018), 1800, 6500) * decay(T(.018), 220)) * (.5 + .5 * (i % 2)))); t += .05 - .0014 * i
    return at(.85, *parts) * 1.3
def snip():
    a = ends(band(noise(.07), 3000, 11000) * np.linspace(.3, 1, int(.07 * SR)) ** 2) * .5
    b = ends(band(noise(.06), 2500, 9000) * decay(T(.06), 70)) + bell(3100, .06, 40) * .35
    return room(at(.32, (0, a), (.075, b)), .3, .2)
def whistle(): t = T(1.05); f = 1500 - 950 * (t / 1.05) ** 1.3; v = np.sin(2 * np.pi * np.cumsum(f * (1 + .012 * np.sin(2 * np.pi * 7 * t))) / SR); return room(ends(v * np.minimum(1, t / .06) * (1 - (t / 1.05) ** 4) + band(noise(1.05), 1000, 3000) * .02, .02, .08), .5, .25) * .3
def scan(): t = T(1.15); e = np.sin(np.pi * t / 1.15); return ends((np.sin(2 * np.pi * np.cumsum(420 + 620 * t) / SR) * .22 + np.sin(2 * np.pi * np.cumsum(842 + 1240 * t) / SR) * .1) * e * (1 + .3 * np.sin(2 * np.pi * 13 * t)) + band(noise(1.15), 3000, 8000) * e * .035) * .6
def page(): t = T(.34); return ends(band(noise(.34), 900, 5200) * np.sin(np.pi * np.minimum(1, t / .3)) ** 2) * .32 + at(.34, (.02, pop() * .5))
def buzz():
    t = T(.36); x = np.sign(np.sin(2 * np.pi * 172 * t)) * .22 + np.sin(2 * np.pi * 86 * t) * .4
    b = ends(low(x, 900) * (1 + .3 * np.sin(2 * np.pi * 31 * t)), .02, .05)
    return at(.95, (0, b), (.5, b)) * .8
def ring():
    seq = [(0, 880), (.13, 1109), (.26, 1319), (.39, 1109), (.52, 880), (.65, 1109), (.78, 1319)]
    return room(at(1.5, *[(t, bell(f, .5, 9, ((1, 1), (2, .3), (3, .12))) * .4) for t, f in seq]), .4, .15) * .8
def hangup(): t = T(.16); b = ends(np.sin(2 * np.pi * 425 * t), .01, .02) * .3; return at(.95, (0, click()), (.12, b), (.42, b), (.72, b))
def type(): return at(.5, *[(i * .085 + (i % 3) * .012, click() * (.18 + .05 * (i % 2))) for i in range(5)])
def heart(): t = T(.3); b = ends(sweep(t, 90, 42, 26) * decay(t, 12)); return at(.75, (0, b), (.24, b * .75))
def wrong(): t = T(.5); return ends(low(np.sign(np.sin(2 * np.pi * np.cumsum(196 - 60 * t) / SR)), 1200) * decay(t, 4.5)) * .22
def win(): return room(at(1.5, *[(i * .09, bell(f, .9, 5, ((1, 1), (2, .4), (3, .2), (4, .1))) * .32) for i, f in enumerate((523, 659, 784, 1047, 1319))]), .8, .28) * .85
def poof(): t = T(.6); return ends(low(band(noise(.6), 200, 4000), 2600) * decay(t, 7) * np.minimum(1, t / .02), .01, .1) * .7 + at(.6, (.03, bell(1760, .5, 8) * .15), (.1, bell(2217, .45, 8) * .13))
def tick(): return click() * .45
def kettle(): t = T(.8); return ends(band(noise(.8), 400, 1800) * np.sin(np.pi * t / .8)) * .1


NAMES = [k for k, v in list(globals().items()) if callable(v) and v.__module__ == __name__ and k not in {"T", "noise", "band", "low", "high", "decay", "sweep", "ends", "at", "bell", "room"}]
