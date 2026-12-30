import ast
import json
import os
import re
import subprocess
import wave
import numpy as np

SR = 44100
TAIL = 1.0
rng = np.random.default_rng(7)

def load_data(path="data.js"):
    txt = open(path, encoding="utf-8").read()
    dm = re.search(r"AUDIO_DUR\s*=\s*([\d.]+)", txt)
    audio_dur = float(dm.group(1)) if dm else 0.0
    wm = re.search(r"WORDS\s*=\s*(\[.*?\])\s*;", txt, re.S)
    words = []
    if wm:
        raw = wm.group(1)
        try:
            words = json.loads(raw)
        except Exception:
            words = ast.literal_eval(raw)
    return words, audio_dur

def load_audio_mono(path):
    p = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
        stdout=subprocess.PIPE,
        check=True,
    )
    return np.frombuffer(p.stdout, dtype=np.int16).astype(np.float32) / 32768.0

def env_exp(n, decay):
    return np.exp(-np.linspace(0, decay, n, endpoint=False))

def noise(sec):
    return rng.standard_normal(int(SR * sec)).astype(np.float32)

def lp(x, alpha=0.12):
    out = np.zeros_like(x)
    s = 0.0
    for i in range(len(x)):
        s += alpha * (x[i] - s)
        out[i] = s
    return out

def sfx_click():
    sec = 0.12
    n = int(SR * sec)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1350 * t) * env_exp(n, 38) * 0.55 + noise(sec) * env_exp(n, 42) * 0.4).astype(np.float32)

def sfx_pop():
    sec = 0.28
    n = int(SR * sec)
    t = np.arange(n) / SR
    f = 220 + 620 * np.exp(-t * 18)
    spring = np.sin(2 * np.pi * 920 * t) * env_exp(n, 16) * 0.25
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 14) * 0.75 + spring).astype(np.float32)

def sfx_breeze():
    sec = 1.6
    n = int(SR * sec)
    t = np.linspace(0, 1, n)
    w = np.sin(np.pi * t) ** 1.1
    return (lp(noise(sec), 0.06) * w * 0.65).astype(np.float32)

def sfx_bark():
    sec = 0.42
    n = int(SR * sec)
    y = np.zeros(n, dtype=np.float32)
    for off in (0.0, 0.21):
        m = int(SR * 0.14)
        t = np.arange(m) / SR
        f = 540 - 180 * t
        b = (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 + np.sin(4 * np.pi * np.cumsum(f) / SR) * 0.3) * env_exp(m, 14)
        i = int(off * SR)
        y[i:i + m] += b
    return y

def sfx_tap():
    sec = 0.16
    n = int(SR * sec)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 780 * t) * env_exp(n, 28) * 0.65 + noise(sec) * env_exp(n, 45) * 0.3).astype(np.float32)

def sfx_knock():
    sec = 0.65
    n = int(SR * sec)
    y = np.zeros(n, dtype=np.float32)
    for off in (0.0, 0.20, 0.40):
        m = int(SR * 0.12)
        t = np.arange(m) / SR
        k = np.sin(2 * np.pi * (190 * np.exp(-t * 14) + 90) * t) * env_exp(m, 24)
        k += lp(noise(0.12), 0.3) * env_exp(m, 30) * 0.45
        i = int(off * SR)
        y[i:i + m] += k
    return y

def sfx_chime():
    sec = 1.1
    n = int(SR * sec)
    t = np.arange(n) / SR
    y = (
        np.sin(2 * np.pi * 523.25 * t) * 0.45
        + np.sin(2 * np.pi * 659.25 * t) * 0.35
        + np.sin(2 * np.pi * 783.99 * t) * 0.30
    ) * env_exp(n, 3.6)
    return y.astype(np.float32)

CUES = [
    ("toaster", 0, -0.05, sfx_click, 0.18),
    ("printing", 0, 0.0, sfx_pop, 0.22),
    ("shivering", 0, -0.1, sfx_breeze, 0.22),
    ("puppy", 0, 0.0, sfx_bark, 0.20),
    ("pops", 0, 0.0, sfx_pop, 0.22),
    ("tap", 0, 0.0, sfx_tap, 0.20),
    ("knocks", 0, 0.0, sfx_knock, 0.28),
    ("smile", 0, 0.0, sfx_chime, 0.18),
]

def clean_word(w):
    return re.sub(r"[^a-z]", "", str(w).lower())

def main():
    words, audio_dur = load_data("data.js")
    vo_path = "vo.wav" if os.path.exists("vo.wav") else "voice.wav"
    vo = load_audio_mono(vo_path)
    total_dur = max(audio_dur + TAIL, len(vo) / SR + TAIL)
    total_n = int(round(total_dur * SR))

    mix = np.zeros(total_n, dtype=np.float32)
    mix[: min(len(vo), total_n)] += vo[: min(len(vo), total_n)]

    hits = {}
    for item in words:
        if len(item) >= 3:
            key = clean_word(item[2])
            if key:
                hits.setdefault(key, []).append(float(item[0]))

    placed = 0
    for word, nth, delay, fn, vol in CUES:
        times = hits.get(word, [])
        if nth >= len(times):
            print(f"[skip] {word}[{nth}] not found")
            continue
        t = max(0.0, times[nth] + delay)
        i0 = int(round(t * SR))
        if i0 >= total_n:
            continue
        clip = fn() * float(vol)
        i1 = min(total_n, i0 + len(clip))
        mix[i0:i1] += clip[: i1 - i0]
        placed += 1
        print(f"[ok] {word}[{nth}] @ {t:.2f}s vol={vol}")

    peak = float(np.max(np.abs(mix))) if len(mix) else 0.0
    if peak > 0.98:
        mix *= 0.98 / peak
    pcm = np.clip(mix * 32767.0, -32768, 32767).astype(np.int16)

    with wave.open("mix.wav", "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Wrote mix.wav ({total_dur:.2f}s, {placed}/{len(CUES)} SFX placed)")

if __name__ == "__main__":
    main()
