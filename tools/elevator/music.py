"""موسيقى المصعد: بوسا نوفا أصلية ١٦ مقياس، مولّدة بالكامل. الناتج assets/elevator-music.mp3
كل نغمة تلتف حول نهاية المقطع، فالتكرار بلا فاصل مسموع. المشغّل يكرر من LEAD إلى LEAD + طول المقطع."""
import os
import numpy as np, lameenc
from scipy.signal import lfilter, butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__))
SR = 32000; BPM = 116; BEAT = 60 / BPM; BARS = 16; LEAD = 0.25
N = round(BARS * 4 * BEAT * SR)
rng = np.random.default_rng(2008)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
tracks = {}

def add(name, beat, sound, gain=1.0):
    t = tracks.setdefault(name, np.zeros(N))
    np.add.at(t, (round(beat * BEAT * SR) + np.arange(len(sound))) % N, sound * gain)

def env(n, attack, release):
    e = np.ones(n); a = max(1, int(attack * SR)); r = min(n, max(1, int(release * SR)))
    e[:a] = np.linspace(0, 1, a); e[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return e

def flute(m, dur):
    n = int((dur * BEAT + 0.09) * SR); t = np.arange(n) / SR
    vib = 0.0045 * np.clip((t - 0.22) / 0.3, 0, 1) * np.sin(2 * np.pi * 5.1 * t)
    ph = 2 * np.pi * np.cumsum(hz(m) * (1 + vib - 0.012 * np.exp(-t / 0.025))) / SR
    s = np.sin(ph) + 0.30 * np.sin(2 * ph) + 0.10 * np.sin(3 * ph) + 0.03 * np.sin(4 * ph)
    breath = sosfilt(butter(2, [hz(m) * 0.9, min(hz(m) * 3, 12000)], 'band', fs=SR, output='sos'), rng.standard_normal(n))
    return (s + breath * (0.05 + 0.25 * np.exp(-t / 0.04))) * env(n, 0.045, 0.1)

def vibes(m, dur):
    n = int(1.8 * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2*np.pi*f*t) * np.exp(-t/0.7) + 0.22*np.sin(2*np.pi*4*f*t) * np.exp(-t/0.13)
    return s * (1 + 0.18 * np.sin(2*np.pi*4.6*t)) * env(n, 0.002, 0.3)

def piano(m, dur, v):                          # بيانو كهربائي بتعديل التردد
    n = int((dur * BEAT + 0.12) * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2*np.pi*f*t + 1.1 * v * np.exp(-t/0.35) * np.sin(2*np.pi*f*t)) + 0.09*np.sin(2*np.pi*f*7*t)*np.exp(-t/0.05)
    return s * np.exp(-t / 1.1) * env(n, 0.003, 0.1)

def guitar(m, dur, v):                         # وتر نايلون: كاربلس-سترونغ
    n = int((dur * BEAT + 0.1) * SR); p = SR / hz(m) - 0.5; k = int(p); frac = p - k
    x = np.zeros(n); burst = lfilter([0.3], [1, -0.7], rng.uniform(-1, 1, k)); x[:k] = burst - burst.mean()
    a = np.zeros(k + 3); a[0] = 1; g = 0.4975
    a[k] -= g * (1 - frac); a[k + 1] -= g; a[k + 2] -= g * frac
    return lfilter([1], a, x) * env(n, 0.002, 0.07) * v

def bass(m, dur):
    n = int(dur * BEAT * SR); t = np.arange(n) / SR; f = hz(m)
    s = np.sin(2*np.pi*f*t) + 0.38*np.sin(4*np.pi*f*t)*np.exp(-t/0.3) + 0.16*np.sin(6*np.pi*f*t)*np.exp(-t/0.12)
    return s * np.exp(-t / 1.4) * env(n, 0.008, 0.06)

def strings(m, dur):
    n = int((dur * BEAT + 0.5) * SR); t = np.arange(n) / SR; s = 0
    for det in (-0.004, 0.0005, 0.0046):
        ph = 2*np.pi*hz(m)*(1+det)*t + rng.uniform(0, 6)
        s = s + sum(np.sin(k*ph) / k**1.6 for k in range(1, 7))
    return s * env(n, 0.4, 0.5)

def shaker(v):
    n = int(0.07 * SR); t = np.arange(n) / SR
    return sosfilt(butter(2, 6000, 'high', fs=SR, output='sos'), rng.standard_normal(n)) * np.exp(-t/0.018) * env(n, 0.006, 0.01) * v

def rim():
    n = int(0.09 * SR); t = np.arange(n) / SR
    return (np.sin(2*np.pi*1720*t) * np.exp(-t/0.012) + 0.6*np.sin(2*np.pi*620*t) * np.exp(-t/0.02)) * env(n, 0.0005, 0.02)

F, G, C, A, D, Bb = 41, 43, 36, 45, 38, 46
# جذر، خامسة، أصوات الوتر
chords = [
    (F, C, [57, 60, 64, 67]), (F, C, [57, 62, 64, 67]), (G, D, [58, 62, 65, 69]), (C, G, [58, 62, 64, 69]),
    (A, 40, [55, 60, 64, 67]), (D, A, [54, 60, 63, 69]), (G, D, [58, 62, 65, 69]), (C, G, [58, 62, 64, 69]),
    (Bb, F, [57, 60, 62, 65]), (Bb, F, [55, 58, 61, 65]), (A, 40, [55, 60, 64, 67]), (D, A, [54, 60, 63, 69]),
    (G, D, [58, 62, 65, 69]), (C, G, [58, 62, 64, 69]), (F, C, [57, 60, 64, 67]), (C, G, [58, 62, 64, 69]),
]
# اللحن: (نغمة، موضع بالثُمن، طول بالثُمن)
melody = [
    [(72, 0, 3), (76, 3, 3), (74, 6, 2)], [(72, 0, 3), (69, 3, 4)], [(70, 0, 3), (74, 3, 3), (72, 6, 2)], [(69, 0, 3), (67, 3, 1), (64, 4, 3)],
    [(67, 0, 3), (72, 3, 3), (69, 6, 2)], [(66, 0, 3), (69, 3, 3), (75, 6, 2)], [(74, 0, 3), (70, 3, 3), (69, 6, 2)], [(67, 0, 3), (64, 3, 1), (62, 4, 3)],
    [(74, 0, 3), (77, 3, 3), (72, 6, 2)], [(73, 0, 3), (77, 3, 3), (79, 6, 2)], [(76, 0, 4), (72, 4, 2), (69, 6, 2)], [(75, 0, 3), (74, 3, 1), (72, 4, 2), (69, 6, 2)],
    [(70, 0, 3), (69, 3, 1), (70, 4, 2), (74, 6, 2)], [(76, 0, 3), (74, 3, 1), (69, 4, 3)], [(72, 0, 6), (67, 6, 2)], [(69, 0, 5)],
]
comp = [[0, 1.5, 3], [0.5, 2, 3.5]]            # ضربات الجيتار، مقياسين بالتناوب
clave = [[0, 1.5, 3], [1, 2.5]]
for b in range(BARS):
    root, fifth, voices = chords[b]; at = b * 4
    for beat, m, d in ((0, root, 1.4), (1.5, root, 0.45), (2, fifth, 1.4), (3.5, fifth, 0.45)): add('bass', at + beat, bass(m, d), 1 if beat in (0, 2) else 0.7)
    for hit in comp[b % 2]:
        for i, m in enumerate(voices): add('guitar', at + hit + i * 0.012, guitar(m, 0.75, 0.9 + 0.2 * rng.random()))
    for m in voices[1:]: add('piano', at + 0.02, piano(m + 12, 3.2, 0.5), 1); add('strings', at, strings(m, 4), 1)
    for s in range(16): add('shaker', at + s / 4 + (0.02 if s % 2 else 0), shaker([1, .35, .6, .4][s % 4]))
    for hit in clave[b % 2]: add('rim', at + hit, rim())
    for m, start, d in melody[b]:
        late = 0.02 + rng.normal(0, 0.008)
        add('flute', at + start / 2 + late, flute(m, d / 2))
        if b >= 8: add('vibes', at + start / 2, vibes(m, d / 2))

gains = {'bass': .26, 'guitar': .52, 'piano': .06, 'strings': .016, 'shaker': .16, 'rim': .28, 'flute': .16, 'vibes': .10}
rms = lambda x: float(np.sqrt(np.mean(x ** 2)))
dry = sum(tracks[k] * g for k, g in gains.items())
for k, g in gains.items(): print(f'{k:8s} {20*np.log10(rms(tracks[k]*g)+1e-9):6.1f} dB')
wetIn = sum(tracks[k] * gains[k] * w for k, w in {'flute': 1, 'vibes': 1, 'guitar': .5, 'rim': .8, 'strings': 1, 'piano': .7}.items())
t = np.arange(int(1.3 * SR)) / SR                # صدى دائري، حتى ذيله يكمل على بداية المقطع
ir = np.zeros(N); ir[:len(t)] = lfilter([.4], [1, -.6], rng.standard_normal(len(t))) * np.exp(-t / .28)
ir /= np.sqrt((ir ** 2).sum())
mix = dry + .22 * np.fft.irfft(np.fft.rfft(wetIn) * np.fft.rfft(ir), N)
mix = np.tanh(mix / np.abs(mix).max() * 1.5) * .8
out = np.concatenate([mix[-round(LEAD * SR):], mix, mix[:SR // 2]])   # هامش بالطرفين يغطي تأخير الضغط
enc = lameenc.Encoder(); enc.set_bit_rate(80); enc.set_in_sample_rate(SR); enc.set_channels(1); enc.set_quality(2)
data = enc.encode((out * 32767).astype('<i2').tobytes()) + enc.flush()
open(os.path.join(HERE, '../../assets/elevator-music.mp3'), 'wb').write(data)
print('loop seconds', N / SR, 'bytes', len(data), 'rms dB', 20 * np.log10(rms(mix)), 'seam', abs(mix[0] - mix[-1]))
