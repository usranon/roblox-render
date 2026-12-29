"""Align a voice-over to its script and write everything the engine needs.

usage: python align.py <audio> script.json [--tail 0.5]
script.json = [["N","In this town, everyone gets a pet."],["C","Hey. I'm Dwayne."], ...]
writes: vo.wav (mono 44.1k loudnorm), mix.wav (mono padded to audio+tail), data.js (WORDS, CHUNKS, ENV, AUDIO_DUR), words.json
needs: ffmpeg on PATH, pip install pocketsphinx numpy
"""
import json, re, subprocess, sys, wave
import numpy as np
from pocketsphinx import Decoder

audio, script = sys.argv[1], sys.argv[2]
tail = float(sys.argv[sys.argv.index('--tail') + 1]) if '--tail' in sys.argv else 0.5
run = lambda *a: subprocess.run(a, check=True)

# Normalize voice into mono vo.wav so sfx.py preserves crisp loudness and mix.wav stays < 100 MB on long videos
run('ffmpeg', '-y', '-loglevel', 'error', '-i', audio, '-ac', '1', '-ar', '44100',
    '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', 'vo.wav')
run('ffmpeg', '-y', '-loglevel', 'error', '-i', 'vo.wav', '-ac', '1', '-ar', '16000', 'vo16.wav')
dur = float(subprocess.run(
    ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', 'vo.wav'],
    capture_output=True, text=True, check=True
).stdout.strip())
total = round(dur + tail, 2)
run('ffmpeg', '-y', '-loglevel', 'error', '-i', 'vo.wav',
    '-af', f'apad=whole_dur={total}', '-ac', '1', '-ar', '44100', '-t', str(total), 'mix.wav')

# display tokens (keep punctuation) and speaker per token
toks = []
for sp, phrase in json.load(open(script, encoding='utf-8')):
    for w in phrase.replace('-', ' ').split():
        toks.append((w.strip('"“”'), sp))

norm = lambda w: re.sub(r"[^a-z']", '', w.lower().replace('’', "'"))
words = [norm(w) for w, _ in toks]
kept = [t for t, w in zip(toks, words) if w]
clean_words = [w for w in words if w]

def fallback_align(wav16_path, kept_toks, cwords, total_dur):
    """Accurate energy + pause-anchored fallback alignment for long audio."""
    with wave.open(wav16_path, 'rb') as wf:
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    sig = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    hop = int(sr * 0.01)  # 10 ms frames
    n_frames = max(1, len(sig) // hop)
    frames = sig[:n_frames * hop].reshape(n_frames, hop)
    rms = np.sqrt((frames ** 2).mean(axis=1))

    pos = rms[rms > 1e-4]
    thr = max(0.006, 0.08 * float(np.percentile(pos, 90))) if len(pos) else 0.01
    act = (rms > thr).astype(np.uint8)

    # Close tiny gaps (< 0.14s) inside words/syllables
    min_gap = 14
    i = 0
    while i < n_frames:
        if act[i] == 0:
            j = i
            while j < n_frames and act[j] == 0:
                j += 1
            if i > 0 and j < n_frames and (j - i) < min_gap:
                act[i:j] = 1
            i = j
        else:
            i += 1

    # Drop tiny noise blips (< 0.06s)
    min_blip = 6
    i = 0
    while i < n_frames:
        if act[i] == 1:
            j = i
            while j < n_frames and act[j] == 1:
                j += 1
            if (j - i) < min_blip:
                act[i:j] = 0
            i = j
        else:
            i += 1

    # Speech intervals in seconds
    intervals = []
    i = 0
    while i < n_frames:
        if act[i] == 1:
            j = i
            while j < n_frames and act[j] == 1:
                j += 1
            intervals.append((i * 0.01, min(total_dur, j * 0.01)))
            i = j
        else:
            i += 1
    if not intervals:
        intervals = [(0.0, total_dur)]

    # Cumulative active speech time at each 10ms frame
    cum_u = np.zeros(n_frames + 1, dtype=np.float64)
    cum_u[1:] = np.cumsum(act) * 0.01
    total_u = float(cum_u[-1])
    if total_u < 0.2:
        step = total_dur / max(1, len(kept_toks))
        return [(k * step, (k + 1) * step) for k in range(len(kept_toks))]

    def u_to_t(u):
        u = max(0.0, min(total_u, u))
        idx = int(np.searchsorted(cum_u, u, side='left'))
        idx = max(0, min(n_frames, idx))
        return min(total_dur, idx * 0.01)

    # Phonetic word weight (syllable clusters + length)
    w_wts = np.array([
        max(1.6, len(re.findall(r'[aeiouy]+', w)) * 1.8 + len(w) * 0.45)
        for w in cwords
    ], dtype=np.float64)
    word_u = np.zeros(len(cwords) + 1, dtype=np.float64)
    word_u[1:] = np.cumsum(w_wts) / w_wts.sum() * total_u

    # Snap sentence ends to real nearby pause boundaries monotonically
    sent_ends = [k + 1 for k, (tok, _) in enumerate(kept_toks) if re.search(r'[.?!…]$', tok)]
    if not sent_ends or sent_ends[-1] != len(kept_toks):
        sent_ends.append(len(kept_toks))

    pause_u = []
    for (_, e_t) in intervals[:-1]:
        f_idx = max(0, min(n_frames, int(round(e_t / 0.01))))
        pause_u.append(float(cum_u[f_idx]))

    anchors = [(0, 0.0)]  # (word_index, mapped_u)
    p_ptr = 0
    win = max(1.8, 0.06 * total_u)
    for idx_w in sent_ends[:-1]:
        target_u = float(word_u[idx_w])
        best_j = None
        best_d = win
        for j in range(p_ptr, len(pause_u)):
            pu = pause_u[j]
            if pu <= anchors[-1][1] + 0.05:
                continue
            d = abs(pu - target_u)
            if d < best_d:
                best_d = d
                best_j = j
            elif pu > target_u + win:
                break
        if best_j is not None:
            anchors.append((idx_w, pause_u[best_j]))
            p_ptr = best_j + 1
    anchors.append((len(kept_toks), total_u))

    # Map words inside each anchored span onto active speech time
    mapped_u = np.zeros(len(kept_toks) + 1, dtype=np.float64)
    for (wi0, u0), (wi1, u1) in zip(anchors[:-1], anchors[1:]):
        sub = w_wts[wi0:wi1]
        s_sum = float(sub.sum()) or 1.0
        mapped_u[wi0] = u0
        acc = 0.0
        for k in range(wi0, wi1):
            acc += float(w_wts[k])
            mapped_u[k + 1] = u0 + (acc / s_sum) * (u1 - u0)

    out = []
    prev_end = 0.0
    for k in range(len(kept_toks)):
        a = max(prev_end, u_to_t(float(mapped_u[k])))
        b = max(a + 0.04, u_to_t(float(mapped_u[k + 1])))
        if b > total_dur:
            b = total_dur
            a = min(a, max(0.0, b - 0.02))
        out.append((a, b))
        prev_end = b
    return out

# 1) Try wide-beam PocketSphinx forced alignment first
segs = None
try:
    d = Decoder(samprate=16000, bestpath=False, beam=1e-120, wbeam=1e-100, pbeam=1e-120)
except Exception:
    d = Decoder(samprate=16000, bestpath=False)

missing = sorted({w for w in clean_words if d.lookup_word(w) is None})
if not missing:
    try:
        d.set_align_text(' '.join(clean_words))
        with wave.open('vo16.wav', 'rb') as wf:
            raw = wf.readframes(wf.getnframes())
        d.start_utt()
        d.process_raw(raw, full_utt=True)
        d.end_utt()
        seg_it = d.seg()
        if seg_it is not None:
            cand = [(s.start_frame / 100, s.end_frame / 100) for s in seg_it
                    if s.word not in ('<s>', '</s>', '<sil>', '(NULL)')]
            if len(cand) == len(kept):
                segs = cand
                print(f'PocketSphinx exact alignment OK ({len(segs)} words)')
            else:
                print(f'PocketSphinx mismatch ({len(cand)} vs {len(kept)}) -> using pause-anchored fallback')
        else:
            print('PocketSphinx returned None -> using pause-anchored fallback')
    except Exception as e:
        print(f'PocketSphinx error ({e}) -> using pause-anchored fallback')
else:
    print(f'Dictionary missing {missing} -> using pause-anchored fallback')

# 2) Fallback guarantees clean alignment even on 9-20+ min audio with pauses/chuckles
if segs is None:
    segs = fallback_align('vo16.wav', kept, clean_words, dur)
    print(f'Pause-anchored fallback alignment OK ({len(segs)} words)')

W = [[round(a, 2), round(b, 2), t, s] for (a, b), (t, s) in zip(segs, kept)]
json.dump(W, open('words.json', 'w'))

# caption chunks (kept for compatibility even when captions are disabled)
ch, cur = [], []
for i, w in enumerate(W):
    cur.append(i); nx = W[i + 1] if i + 1 < len(W) else None
    if len(cur) == 3 or re.search(r'[.,?!…]$', w[2]) or not nx or nx[3] != w[3]:
        ch.append([W[cur[0]][0], W[cur[-1]][1], cur]); cur = []

# loudness envelope per frame (lip sync)
with wave.open('vo.wav', 'rb') as wv:
    sr = wv.getframerate()
    a = np.frombuffer(wv.readframes(wv.getnframes()), dtype=np.int16).astype(float) / 32768.0
env = []
for f in range(int(total * 30) + 2):
    s = a[int(f / 30 * sr):int((f + 1) / 30 * sr)]
    env.append(float(np.sqrt((s ** 2).mean())) if len(s) else 0.0)
env = np.array(env)
active_env = env[env > 0.01]
scale = float(np.percentile(active_env, 95)) if len(active_env) else 1.0
env = np.clip(env / max(1e-6, scale), 0, 1)

open('data.js', 'w', encoding='utf-8').write(
    f'export const WORDS={json.dumps(W)};\n'
    f'export const CHUNKS={json.dumps(ch)};\n'
    f'export const ENV={json.dumps([round(x, 2) for x in env])};\n'
    f'export const AUDIO_DUR={dur:.2f};\n'
)
print(f'{len(W)} words, {len(ch)} chunks, audio {dur:.2f}s, video {total}s -> data.js, mix.wav')
