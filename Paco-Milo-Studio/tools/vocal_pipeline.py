"""Reusable vocal pipeline for every Paco & Milo episode. The master is never modified; everything works on copies.

  tools/venv/bin/python tools/vocal_pipeline.py audio/ep02/master/aprende_italiano.mp3 --out audio/ep02/analysis

Steps (each skipped when its output already exists; delete a file to redo it):
  1. decode the master to WAV (stereo 48 kHz, analysis copy)
  2. isolate the voice with UVR-MDX-NET-Voc_FT (audio-separator, in tools/sepvenv) -> <out>/stems/
  3. vocal envelope at --fps (default 30) from the stem, normalised, plus onset strength -> vocal_env.json
     This is what drives the mouths: ONLY the isolated voice, never the full mix, so instruments cannot
     open a mouth (episode 2 brief, section 6).
  4. voiced spans: env > threshold, gaps < 0.45 s merged, spans < 0.25 s dropped -> spans.json
  5. faster-whisper large-v3 on each span (padded), one Spanish and one Italian pass, word timestamps
     -> transcript_spans.json.  Short windows, not one whole-track pass: on episode 1 the whole-track
     pass missed twenty seconds of sung dialogue.
  6. beat grid of the full mix (tempo, beats, downbeat phase from low-end energy) -> beats.json
"""
import argparse, json, os, subprocess, sys, time
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('--out', required=True); ap.add_argument('--fps', type=int, default=30)
ap.add_argument('--model', default='large-v3'); ap.add_argument('--langs', default='es,it')
ap.add_argument('--env-threshold', type=float, default=0.12)
a = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.abspath(a.out); os.makedirs(OUT, exist_ok=True)
FF = os.path.join(HERE, 'bin', 'ffmpeg')
SEP = os.path.join(HERE, 'sepvenv', 'bin', 'audio-separator')
log = lambda *m: print(*m, flush=True)

# 1. analysis copy
wav48 = os.path.join(OUT, 'master_48k.wav')
if not os.path.exists(wav48):
    subprocess.run([FF, '-v', 'error', '-y', '-i', a.src, '-ac', '2', '-ar', '48000', '-c:a', 'pcm_s24le', wav48], check=True)
    log('decoded', wav48)

# 2. vocal stem
stems = os.path.join(OUT, 'stems'); os.makedirs(stems, exist_ok=True)
stem = os.path.join(stems, 'master_48k_(Vocals)_UVR-MDX-NET-Voc_FT.flac')
if not os.path.exists(stem):
    t0 = time.time()
    subprocess.run([SEP, wav48, '--model_filename', 'UVR-MDX-NET-Voc_FT.onnx', '--model_file_dir', os.path.join(HERE, 'models'),
                    '--output_dir', stems, '--output_format', 'FLAC'], check=True)
    log(f'stem separated in {time.time() - t0:.0f}s')

import soundfile as sf, librosa
y, sr = sf.read(stem, dtype='float32'); y = y.mean(axis=1) if y.ndim > 1 else y
dur = len(y) / sr

# 3. envelope + onset at fps (from the STEM only)
envp = os.path.join(OUT, 'vocal_env.json')
hop = int(round(sr / a.fps))
rms = librosa.feature.rms(y=y, frame_length=hop * 2, hop_length=hop, center=True)[0]
# normalise against a high percentile so one shout does not flatten the rest
ref = np.percentile(rms[rms > 0], 97) if (rms > 0).any() else 1.0
env = np.clip(rms / max(ref, 1e-9), 0, 1); env[env < 0.04] = 0.0
on = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
on = np.clip(on / max(np.percentile(on, 97), 1e-9), 0, 1)
n = int(np.ceil(dur * a.fps)) + 1
env = np.pad(env, (0, max(0, n - len(env))))[:n]; on = np.pad(on, (0, max(0, n - len(on))))[:n]
json.dump({'fps': a.fps, 'source': 'vocal stem (UVR-MDX-NET-Voc_FT), not the mix', 'env': [round(float(v), 3) for v in env],
           'onset': [round(float(v), 3) for v in on]}, open(envp, 'w'))
log('vocal_env.json written,', n, 'frames')

# 4. voiced spans
TH = a.env_threshold
v = env > TH
spans = []
i = 0
while i < n:
    if v[i]:
        j = i
        while j < n and v[j]: j += 1
        spans.append([i / a.fps, j / a.fps]); i = j
    else: i += 1
merged = []
for s0, s1 in spans:
    if merged and s0 - merged[-1][1] < 0.45: merged[-1][1] = s1
    else: merged.append([s0, s1])
merged = [[round(s0, 2), round(s1, 2)] for s0, s1 in merged if s1 - s0 >= 0.25]
json.dump({'threshold': TH, 'spans': merged}, open(os.path.join(OUT, 'spans.json'), 'w'))
log('voiced spans:', merged)

# 5. windowed transcription of each span, per language
from faster_whisper import WhisperModel
y16 = librosa.resample(y, orig_sr=sr, target_sr=16000)
m = WhisperModel(a.model, device='cpu', compute_type='int8', cpu_threads=4, download_root=os.path.join(HERE, 'models'))
out = {}
for lang in a.langs.split(','):
    res = []
    for s0, s1 in merged:
        A, B = max(0, s0 - 0.25), min(dur, s1 + 0.35)
        segs, info = m.transcribe(y16[int(A * 16000):int(B * 16000)], language=lang, word_timestamps=True, vad_filter=False,
                                  beam_size=5, temperature=0.0, condition_on_previous_text=False)
        for s in segs:
            res.append({'span': [s0, s1], 't0': round(A + s.start, 2), 't1': round(A + s.end, 2), 'text': s.text.strip(),
                        'lp': round(s.avg_logprob, 2), 'ns': round(s.no_speech_prob, 2),
                        'words': [{'w': w.word.strip(), 't0': round(A + w.start, 2), 't1': round(A + w.end, 2), 'p': round(w.probability, 2)}
                                  for w in (s.words or [])]})
    out[lang] = res
    log(f'== {lang} ==')
    for r in res:
        log(f"  {r['t0']:6.2f}-{r['t1']:6.2f} lp {r['lp']:5.2f} ns {r['ns']:.2f} | " +
            ' '.join(f"{w['w']}@{w['t0']:.2f}({w['p']:.2f})" for w in r['words']))
json.dump(out, open(os.path.join(OUT, 'transcript_spans.json'), 'w'), ensure_ascii=False, indent=1)

# 6. beat grid of the full mix
ym, srm = librosa.load(wav48, sr=22050, mono=True)
tempo, beats = librosa.beat.beat_track(y=ym, sr=srm, units='time', tightness=100)
bt = np.array(beats, dtype=float)
S = np.abs(librosa.stft(ym, n_fft=2048, hop_length=512))
freqs = librosa.fft_frequencies(sr=srm, n_fft=2048)
low = S[(freqs > 30) & (freqs < 150)].sum(0); low = low / (low.max() + 1e-9)
lt = librosa.frames_to_time(np.arange(len(low)), sr=srm, hop_length=512)
lowAt = np.interp(bt, lt, low) if len(bt) else np.array([])
phase = int(np.argmax([lowAt[k::4].mean() if len(lowAt[k::4]) else 0 for k in range(4)])) if len(bt) >= 8 else 0
# music start: first sustained low-end rise
ms = next((float(lt[i]) for i in range(len(low)) if low[i] > .35 and low[i:i + 20].mean() > .3), 0.0)
json.dump({'duration': round(dur, 3), 'tempo': float(np.atleast_1d(tempo)[0]), 'beats': [round(float(b), 3) for b in bt],
           'downbeat_phase': phase, 'downbeats': [round(float(b), 3) for b in bt[phase::4]], 'music_start_lowend': round(ms, 2)},
          open(os.path.join(OUT, 'beats.json'), 'w'), indent=1)
log(f'beats: {float(np.atleast_1d(tempo)[0]):.1f} BPM, {len(bt)} beats, phase {phase}, music low-end from {ms:.2f}s')
log('pipeline done')
