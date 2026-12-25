"""ضحكات البنات: تسجيلين حقيقيين CC0 من فري‌ساوند، نقصهن أربع مقاطع بملف واحد. الأوقات تنكتب داخل laughs.json. يحتاج ffmpeg"""
import json, os, subprocess, sys, tempfile
import numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__))); R = 32000; OUT = '../../assets/school/'
SRC = {'342838': 'https://cdn.freesound.org/previews/342/342838_1313542-hq.mp3', '164243': 'https://cdn.freesound.org/previews/164/164243_1358383-hq.mp3'}
CUTS = [('342838', 3.3, 6.6), ('342838', 5.6, 8.6), ('342838', 12.4, 15.9), ('164243', 0, 4.2)]
def read(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(sys.argv[1], n + '.mp3') if len(sys.argv) > 1 else SRC[n], '-af', 'highpass=f=190', '-ac', '1', '-ar', str(R), '-f', 's16le', '-'], stdout=subprocess.PIPE, check=True).stdout, '<i2') / 32768
raw = {n: read(n) for n in SRC}; parts, at, t = [], [], .1; parts.append(np.zeros(int(.1 * R)))
for n, a, b in CUTS:
    x = raw[n][int(a * R):int(b * R)].copy(); f = int(.12 * R); x[:f] *= np.linspace(0, 1, f); x[-3 * f:] *= np.linspace(1, 0, 3 * f) ** 2
    x *= .11 / np.sqrt(np.sort(x ** 2)[-len(x) // 3:].mean()); x = np.tanh(x * 1.2) / 1.2; at.append([round(t, 3), round(len(x) / R, 3)]); parts += [x, np.zeros(int(.3 * R))]; t += len(x) / R + .3
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '64k', OUT + 'laughs.mp3'], input=(np.clip(np.concatenate(parts), -1, 1) * 32767).astype('<i2').tobytes(), check=True)
json.dump(at, open(OUT + 'laughs.json', 'w')); print(at, os.path.getsize(OUT + 'laughs.mp3') // 1024, 'KB')
