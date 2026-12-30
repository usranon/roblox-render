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
        stdout=subprocess.PIPE, check=True,
    )
    return np.frombuffer(p.stdout, dtype=np.int16).astype(np.float32) / 32768.0

def env_exp(n, decay):
    return np.exp(-np.linspace(0, decay, n, endpoint=False))

def noise(sec):
    return rng.standard_normal(int(SR * sec)).astype(np.float32)

def lp(x, alpha=0.12):
    out = np.zeros_like(x); s = 0.0
    for i in range(len(x)):
        s += alpha * (x[i] - s); out[i] = s
    return out

def sfx_click():
    sec = 0.12; n = int(SR * sec); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1350 * t) * env_exp(n, 38) * 0.55 + noise(sec) * env_exp(n, 42) * 0.4).astype(np.float32)

def sfx_pop():
    sec = 0.28; n = int(SR * sec); t = np.arange(n) / SR
    f = 220 + 620 * np.exp(-t * 18)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 14) * 0.75 + np.sin(2 * np.pi * 920 * t) * env_exp(n, 16) * 0.25).astype(np.float32)

def sfx_breeze():
    sec = 1.6; n = int(SR * sec); w = np.sin(np.pi * np.linspace(0, 1, n)) ** 1.1
    return (lp(noise(sec), 0.06) * w * 0.65).astype(np.float32)

def sfx_bark():
    sec = 0.42; n = int(SR * sec); y = np.zeros(n, dtype=np.float32)
    for off in (0.0, 0.21):
        m = int(SR * 0.14); t = np.arange(m) / SR; f = 540 - 180 * t
        b = (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 + np.sin(4 * np.pi * np.cumsum(f) / SR) * 0.3) * env_exp(m, 14)
        i = int(off * SR); y[i:i + m] += b
    return y

def sfx_tap():
    sec = 0.16; n = int(SR * sec); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 780 * t) * env_exp(n, 28) * 0.65 + noise(sec) * env_exp(n, 45) * 0.3).astype(np.float32)

def sfx_knock():
    sec = 0.65; n = int(SR * sec); y = np.zeros(n, dtype=np.float32)
    for off in (0.0, 0.20, 0.40):
        m = int(SR * 0.12); t = np.arange(m) / SR
        k = np.sin(2 * np.pi * (190 * np.exp(-t * 14) + 90) * t) * env_exp(m, 24)
        k += lp(noise(0.12), 0.3) * env_exp(m, 30) * 0.45
        i = int(off * SR); y[i:i + m] += k
    return y

def sfx_chime():
    sec = 1.1; n = int(SR * sec); t = np.arange(n) / SR
    return ((np.sin(2 * np.pi * 523.25 * t) * 0.45 + np.sin(2 * np.pi * 659.25 * t) * 0.35 + np.sin(2 * np.pi * 783.99 * t) * 0.30) * env_exp(n, 3.6)).astype(np.float32)

def sfx_snap():
    sec = 0.14; n = int(SR * sec); t = np.arange(n) / SR
    return (noise(sec) * env_exp(n, 22) * 0.7 + np.sin(2 * np.pi * 1200 * t) * env_exp(n, 35) * 0.5).astype(np.float32)

def sfx_crash():
    sec = 0.85; n = int(SR * sec); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * (95 * np.exp(-t * 4) + 38) * t) * env_exp(n, 5.5) * 0.85 + lp(noise(sec), 0.22) * env_exp(n, 4.2) * 0.9).astype(np.float32)

def sfx_rumble():
    sec = 1.25; n = int(SR * sec)
    return (lp(noise(sec), 0.06) * env_exp(n, 2.8) * 1.4).astype(np.float32)

def sfx_boing():
    sec = 0.35; n = int(SR * sec); t = np.arange(n) / SR; f = 420 - 180 * t + 65 * np.sin(2 * np.pi * 22 * t)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 8)).astype(np.float32)

def sfx_whoosh():
    sec = 0.45; n = int(SR * sec); w = np.sin(np.pi * np.linspace(0, 1, n)) ** 1.6
    return (lp(noise(sec), 0.16) * w * 1.2).astype(np.float32)

def sfx_clang():
    sec = 0.65; n = int(SR * sec); t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * 310 * t) * 0.5 + np.sin(2 * np.pi * 645 * t) * 0.4 + np.sin(2 * np.pi * 1180 * t) * 0.25) * env_exp(n, 6.5)
    return (y + noise(sec) * env_exp(n, 26) * 0.4).astype(np.float32)

def sfx_hiss():
    sec = 0.9; n = int(SR * sec); w = np.sin(np.pi * np.linspace(0, 1, n)) ** 0.8
    return (noise(sec) * w * 0.35).astype(np.float32)

def sfx_thud():
    sec = 0.45; n = int(SR * sec); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * (120 * np.exp(-t * 7) + 42) * t) * env_exp(n, 7.5)).astype(np.float32)

def sfx_thunder():
    sec = 1.8; n = int(SR * sec)
    return (lp(noise(sec), 0.09) * env_exp(n, 2.1) * 1.25 + noise(sec) * env_exp(n, 16) * 0.8).astype(np.float32)

def sfx_zap():
    sec = 0.32; n = int(SR * sec); t = np.arange(n) / SR; f = 1900 * np.exp(-t * 8) + 200
    return ((np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 + noise(sec) * 0.5) * env_exp(n, 10)).astype(np.float32)

def sfx_boom():
    sec = 1.4; n = int(SR * sec); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * (68 * np.exp(-t * 2.5) + 28) * t) * env_exp(n, 3.0) + lp(noise(sec), 0.07) * env_exp(n, 2.6) * 1.1).astype(np.float32)

def sfx_boom_big():
    sec = 1.8; n = int(SR * sec); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * (90 * np.exp(-t * 3.0) + 26) * t) * env_exp(n, 2.8) + lp(noise(sec), 0.14) * env_exp(n, 2.3) * 1.25).astype(np.float32)

def sfx_siren():
    sec = 1.6; n = int(SR * sec); t = np.arange(n) / SR; f = 620 + 210 * np.sin(2 * np.pi * 1.6 * t)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * np.linspace(0, 1, n)) * 0.45).astype(np.float32)

def sfx_ricochet():
    sec = 0.28; n = int(SR * sec); t = np.arange(n) / SR; f = 2200 * np.exp(-t * 5) + 480
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 10)).astype(np.float32)

def sfx_glass():
    sec = 0.65; n = int(SR * sec); t = np.arange(n) / SR; y = noise(sec) * env_exp(n, 12) * 0.6
    for fr in (2100, 2950, 3820, 4600):
        d = rng.uniform(0.0, 0.08); m = t >= d; y[m] += np.sin(2 * np.pi * fr * (t[m] - d)) * np.exp(-(t[m] - d) * 18) * 0.22
    return y.astype(np.float32)

def sfx_crack():
    sec = 0.55; n = int(SR * sec); y = np.zeros(n, dtype=np.float32)
    for pos in (0.0, 0.09, 0.22):
        i = int(pos * SR); m = min(int(0.12 * SR), n - i); y[i:i + m] += noise(m / SR) * env_exp(m, 18) * rng.uniform(0.5, 1.0)
    return (lp(y, 0.28) * 1.1).astype(np.float32)

def sfx_rush():
    sec = 1.6; n = int(SR * sec); w = np.sin(np.pi * np.linspace(0, 1, n)) ** 0.7
    return (lp(noise(sec), 0.11) * w * 1.05).astype(np.float32)

def sfx_ding():
    sec = 0.75; n = int(SR * sec); t = np.arange(n) / SR
    return ((np.sin(2 * np.pi * 880 * t) + 0.4 * np.sin(2 * np.pi * 1320 * t)) * env_exp(n, 5.5) * 0.6).astype(np.float32)

FX = {
    "click": sfx_click, "pop": sfx_pop, "breeze": sfx_breeze, "bark": sfx_bark,
    "tap": sfx_tap, "knock": sfx_knock, "chime": sfx_chime, "snap": sfx_snap,
    "crash": sfx_crash, "rumble": sfx_rumble, "boing": sfx_boing, "whoosh": sfx_whoosh,
    "clang": sfx_clang, "hiss": sfx_hiss, "thud": sfx_thud, "thunder": sfx_thunder,
    "zap": sfx_zap, "boom": sfx_boom, "boom_big": sfx_boom_big, "siren": sfx_siren,
    "ricochet": sfx_ricochet, "glass": sfx_glass, "crack": sfx_crack, "rush": sfx_rush,
    "ding": sfx_ding,
}

def clean_word(w):
    return re.sub(r"[^a-z]", "", str(w).lower())

def main():
    words, audio_dur = load_data("data.js")
    vo_path = "vo.wav" if os.path.exists("vo.wav") else ("voice.mp3" if os.path.exists("voice.mp3") else "voice.wav")
    vo = load_audio_mono(vo_path)
    total_dur = max(audio_dur + TAIL, len(vo) / SR + TAIL)
    total_n = int(round(total_dur * SR))

    mix = np.zeros(total_n, dtype=np.float32)
    mix[: min(len(vo), total_n)] += vo[: min(len(vo), total_n)]

    cues = []
    if os.path.exists("story.json"):
        cues = json.load(open("story.json", encoding="utf-8")).get("cues", [])

    hits = {}
    for item in words:
        if len(item) >= 3:
            key = clean_word(item[2])
            if key:
                hits.setdefault(key, []).append(float(item[0]))

    placed = 0
    for c in cues:
        fn = FX.get(c.get("sfx", ""))
        if not fn:
            print(f"[skip] unknown sfx: {c.get('sfx')}")
            continue
        delay = float(c.get("delay", 0.0))
        vol = float(c.get("vol", 0.22))
        t = None
        if "idx" in c:
            idx = int(c["idx"])
            if 0 <= idx < len(words):
                t = float(words[idx][0]) + delay
        else:
            w = clean_word(c.get("word", ""))
            nth = int(c.get("nth", 0))
            times = hits.get(w, [])
            if nth < len(times):
                t = times[nth] + delay
        if t is None:
            print(f"[skip] cue not found: {c}")
            continue
        t = max(0.0, t)
        i0 = int(round(t * SR))
        if i0 >= total_n:
            continue
        clip = fn() * vol
        i1 = min(total_n, i0 + len(clip))
        mix[i0:i1] += clip[: i1 - i0]
        placed += 1
        print(f"[ok] {c.get('sfx')} @ {t:.2f}s vol={vol}")

    peak = float(np.max(np.abs(mix))) if len(mix) else 0.0
    if peak > 0.98:
        mix *= 0.98 / peak
    pcm = np.clip(mix * 32767.0, -32768, 32767).astype(np.int16)

    with wave.open("mix.wav", "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes(pcm.tobytes())
    print(f"Wrote mix.wav ({total_dur:.2f}s, {placed}/{len(cues)} SFX placed)")

if __name__ == "__main__":
    main()
