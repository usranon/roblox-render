"""Align Burmese (or any non-English) phrases to audio by speech duration.

usage: python3 align_mm.py <audio> script.json [--tail 1.0]
script.json = [["N","...phrase 1..."],["C","...phrase 2..."], ...]
writes: vo.wav, mix.wav (padded to audio+tail, loudnorm), data.js (WORDS, CHUNKS, ENV, AUDIO_DUR)
"""
import json, re, subprocess, sys, wave
import numpy as np

audio, script = sys.argv[1], sys.argv[2]
tail = float(sys.argv[sys.argv.index('--tail') + 1]) if '--tail' in sys.argv else 1.0
run = lambda *a: subprocess.run(a, check=True)

run('ffmpeg', '-y', '-loglevel', 'error', '-i', audio, '-ac', '1', '-ar', '44100', 'vo.wav')
dur = float(subprocess.run(
    ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', 'vo.wav'],
    capture_output=True, text=True, check=True
).stdout.strip())
total = round(dur + tail, 2)

run('ffmpeg', '-y', '-loglevel', 'error', '-i', 'vo.wav',
    '-af', f'aformat=channel_layouts=stereo,apad=whole_dur={total},loudnorm=I=-15:TP=-1.5:LRA=11',
    '-ar', '44100', '-t', str(total), 'mix.wav')

# Loudness envelope per frame (30 fps)
wv = wave.open('vo.wav')
sr = wv.getframerate()
samples = np.frombuffer(wv.readframes(wv.getnframes()), dtype=np.int16).astype(float) / 32768.0
wv.close()

env = []
for f in range(int(total * 30) + 2):
    s = samples[int(f / 30 * sr):int((f + 1) / 30 * sr)]
    env.append(float(np.sqrt((s ** 2).mean())) if len(s) else 0.0)
env = np.array(env)
active = env[env > 0.01]
scale = float(np.percentile(active, 95)) if len(active) else 1.0
env = np.clip(env / max(1e-6, scale), 0, 1)

# Phrases from script.json (weighted by visible characters for Burmese pacing)
phrases = [[sp, txt.strip()] for sp, txt in json.load(open(script, encoding='utf-8')) if txt.strip()]
def weight(text):
    clean = re.sub(r'[\s\u200b\u200c\u200d.,?!။၊"\'“”‘’()\-]+', '', text)
    return max(2, len(clean))

weights = np.array([weight(t) for _, t in phrases], dtype=float)

# Find real speech gaps with silencedetect
sd = subprocess.run(
    ['ffmpeg', '-i', 'vo.wav', '-af', 'silencedetect=noise=-38dB:d=0.18', '-f', 'null', '-'],
    capture_output=True, text=True
).stderr
starts = [float(m) for m in re.findall(r'silence_start:\s*([\d.]+)', sd)]
ends = [float(m) for m in re.findall(r'silence_end:\s*([\d.]+)', sd)]

silences = []
for i, st in enumerate(starts):
    en = ends[i] if i < len(ends) else dur
    if en > st:
        silences.append((st, en))
speech_segs = []
pos = 0.0
for st, en in silences:
    if st > pos + 0.08:
        speech_segs.append((pos, st))
    pos = max(pos, en)
if dur > pos + 0.08:
    speech_segs.append((pos, dur))
if not speech_segs:
    speech_segs = [(0.0, dur)]

speech_durs = np.array([b - a for a, b in speech_segs], dtype=float)
total_speech = float(speech_durs.sum())
cum_speech = np.concatenate([[0.0], np.cumsum(speech_durs)])

def speech_pos_to_time(sp):
    sp = max(0.0, min(total_speech, sp))
    for i, (a, b) in enumerate(speech_segs):
        if sp <= cum_speech[i + 1] or i == len(speech_segs) - 1:
            return a + (sp - cum_speech[i])
    return dur

cum_w = np.concatenate([[0.0], np.cumsum(weights)]) / float(weights.sum())
W = []
for i, (sp, txt) in enumerate(phrases):
    t0 = speech_pos_to_time(cum_w[i] * total_speech)
    t1 = speech_pos_to_time(cum_w[i + 1] * total_speech)
    if i > 0:
        for _, se_end in silences:
            if abs(se_end - t0) < 0.35:
                t0 = se_end
                break
    W.append([round(t0, 2), round(max(t0 + 0.15, t1), 2), txt, sp])

for i in range(1, len(W)):
    if W[i][0] < W[i - 1][0] + 0.1:
        W[i][0] = round(W[i - 1][0] + 0.1, 2)
    if W[i][0] - 0.01 > W[i - 1][0]:
        W[i - 1][1] = round(min(W[i - 1][1], W[i][0] - 0.01), 2)

CHUNKS = [[w[0], w[1], [i]] for i, w in enumerate(W)]
open('data.js', 'w', encoding='utf-8').write(
    f'export const WORDS={json.dumps(W, ensure_ascii=False)};\n'
    f'export const CHUNKS={json.dumps(CHUNKS)};\n'
    f'export const ENV={json.dumps([round(float(x), 2) for x in env])};\n'
    f'export const AUDIO_DUR={dur:.2f};\n'
)
print(f'{len(W)} Burmese phrases, audio {dur:.2f}s, video {total}s -> data.js, mix.wav')
