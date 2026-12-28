# Adds sound effects (made with code) to the voice and writes mix.wav (Burmese phrase-indexed)
import json, re, subprocess, wave
import numpy as np

R = 44100
rng = np.random.default_rng(7)

def t(d): return np.arange(int(R * d)) / R
def noise(d): return rng.uniform(-1, 1, int(R * d))
def sweep(f0, f1, d): return np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, int(R * d))) / R)
def smooth(x, n): return np.convolve(x, np.ones(n) / n, 'same')

def whoosh(): d = 0.35; return smooth(noise(d), 12) * np.sin(np.pi * t(d) / d) ** 2 * 2
def boom(): x = t(0.8); return (sweep(110, 35, 0.8) + 0.5 * smooth(noise(0.8), 60)) * np.exp(-x * 5)
def knock():
    x = t(0.12); k = (np.sin(2 * np.pi * 170 * x) + 0.6 * smooth(noise(0.12), 8)) * np.exp(-x * 40)
    gap = np.zeros(int(R * 0.1)); return np.concatenate([k, gap, k, gap, k])
def pop(): return sweep(300, 1200, 0.09) * np.exp(-t(0.09) * 25)
def ding(): x = t(0.9); return (np.sin(2 * np.pi * 1320 * x) + 0.5 * np.sin(2 * np.pi * 1980 * x)) * np.exp(-x * 4) * 0.6
def bells():
    out = np.zeros(int(R * 1.2))
    for i in range(6):
        x = t(0.4); b = sum(np.sin(2 * np.pi * f * x) for f in (2100, 2650, 3400)) / 3 * np.exp(-x * 12)
        a = int(R * 0.14 * i); out[a:a + len(b)] += b
    return out
def whistle(): x = t(0.8); return np.sin(2 * np.pi * 2600 * x + 6 * np.sin(2 * np.pi * 28 * x)) * np.minimum(1, (0.8 - x) * 12) * 0.6
def bonk(): x = t(0.25); return (np.sin(2 * np.pi * 420 * x) + 0.5 * np.sin(2 * np.pi * 640 * x)) * np.exp(-x * 18)

src = open('data.js', encoding='utf-8').read()
words = json.loads(re.search(r'WORDS=(\[.*?\]);', src, re.S).group(1))

# (phrase index in script.json, delay in seconds, sound, volume)
PLAN = [
    (0, 0.1, bells, .28),
    (2, 0.1, boom, .45),
    (4, 0.0, boom, .48),
    (7, 0.0, bonk, .48),
    (8, 0.1, bells, .40),
    (11, 0.0, ding, .42),
    (12, 0.1, knock, .38),
    (28, 0.1, ding, .35),
    (34, 0.0, boom, .65),
    (37, 0.0, boom, .55),
    (39, 0.0, bonk, .60),
    (40, 0.0, whoosh, .50),
    (41, 0.1, pop, .35),
    (46, 0.0, whoosh, .45),
    (51, 0.0, knock, .58),
    (51, 0.55, boom, .48),
    (54, 0.1, pop, .35),
    (61, 0.0, boom, .72),
    (62, 0.1, whistle, .25),
    (66, 0.1, ding, .38),
    (68, 0.1, pop, .38),
    (69, 0.2, bells, .38),
]
CUES = []
for idx, delay, make, vol in PLAN:
    if idx < len(words):
        CUES.append((words[idx][0] + delay, make, vol))

seconds = float(re.search(r'AUDIO_DUR=([\d.]+)', src).group(1)) + 1.0
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'vo.wav', '-f', 's16le', '-ac', '1', '-ar', str(R), '-'], capture_output=True, check=True).stdout
voice = np.frombuffer(raw, np.int16) / 32768
n = max(int(R * seconds), len(voice))
mix = np.zeros(n)
mix[:len(voice)] += voice
for when, make, vol in CUES:
    s = make(); a = int(R * when); s = s[:max(0, n - a)]
    mix[a:a + len(s)] += s / max(1, np.abs(s).max()) * vol * 0.7
mix = np.clip(mix, -1, 1)
with wave.open('sfx_tmp.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'sfx_tmp.wav', '-af', 'aformat=channel_layouts=stereo,loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '44100', 'mix.wav'], check=True)
print('SFX ADDED:', len(CUES), 'sounds, audio is now', round(seconds, 2), 'seconds')
