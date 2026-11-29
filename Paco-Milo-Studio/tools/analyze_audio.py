"""Analyse the master soundtrack without touching it.

Writes audio/analysis/:
  transcript_<lang>.json   faster-whisper segments + word timestamps, one pass per language hint (es, it, auto)
  beats.json               tempo, beat times, downbeat guess, onset strength peaks
  voices.json              per-segment pitch statistics (median f0, spread, voiced ratio) for the speaker split
Run: tools/venv/bin/python tools/analyze_audio.py audio/master/<file>.mp3 [--model large-v3]
"""
import argparse, json, os, subprocess, sys, time
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('--model', default='large-v3'); ap.add_argument('--langs', default='es,it,auto')
a = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'audio', 'analysis'); os.makedirs(OUT, exist_ok=True)
FF = os.path.join(HERE, 'bin', 'ffmpeg')

wav16 = os.path.join(OUT, 'master_16k_mono.wav')
wav48 = os.path.join(OUT, 'master_48k.wav')
subprocess.run([FF, '-v', 'error', '-y', '-i', a.src, '-ac', '1', '-ar', '16000', wav16], check=True)
subprocess.run([FF, '-v', 'error', '-y', '-i', a.src, '-ac', '2', '-ar', '48000', '-c:a', 'pcm_s24le', wav48], check=True)

import librosa
y, sr = librosa.load(wav48, sr=22050, mono=True)
dur = len(y) / sr

# —— rhythm ——
tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units='time', tightness=100)
oenv = librosa.onset.onset_strength(y=y, sr=sr)
onsets = librosa.onset.onset_detect(onset_envelope=oenv, sr=sr, units='time', backtrack=False)
rms = librosa.feature.rms(y=y, hop_length=512)[0]
rt = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=512)
# music start: first sustained rise of low-frequency (kick/bass) energy
S = np.abs(librosa.stft(y, n_fft=2048, hop_length=512))
freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
low = S[(freqs > 30) & (freqs < 150)].sum(0); low = low / (low.max() + 1e-9)
lt = librosa.frames_to_time(np.arange(len(low)), sr=sr, hop_length=512)
# downbeat guess: the beat phase (0..3) with the most low-end energy
bt = np.array(beats, dtype=float)
lowAt = np.interp(bt, lt, low) if len(bt) else np.array([])
phase = int(np.argmax([lowAt[k::4].mean() if len(lowAt[k::4]) else 0 for k in range(4)])) if len(bt) >= 8 else 0
json.dump({
    'duration': dur, 'tempo': float(np.atleast_1d(tempo)[0]), 'beats': [round(float(b), 3) for b in bt],
    'downbeat_phase': phase, 'downbeats': [round(float(b), 3) for b in bt[phase::4]],
    'onsets': [round(float(o), 3) for o in onsets],
    'rms_db': {'t': [round(float(t), 2) for t in rt[::4]], 'db': [round(float(20 * np.log10(v + 1e-9)), 1) for v in rms[::4]]},
    'low_energy': {'t': [round(float(t), 2) for t in lt[::4]], 'v': [round(float(v), 3) for v in low[::4]]},
}, open(os.path.join(OUT, 'beats.json'), 'w'), indent=1)
print(f'beats: tempo {float(np.atleast_1d(tempo)[0]):.1f} BPM, {len(bt)} beats, {len(onsets)} onsets, dur {dur:.2f}s', flush=True)

# —— transcription ——
from faster_whisper import WhisperModel
t0 = time.time()
model = WhisperModel(a.model, device='cpu', compute_type='int8', cpu_threads=4)
print(f'model {a.model} loaded in {time.time() - t0:.0f}s', flush=True)
import soundfile as sf
pcm16, _ = sf.read(wav16, dtype='float32')   # pass samples: this PyAV build rejects faster-whisper's open() flags
trans = {}
for lang in a.langs.split(','):
    t0 = time.time()
    segs, info = model.transcribe(pcm16, language=None if lang == 'auto' else lang, word_timestamps=True, vad_filter=False,
                                  beam_size=5, temperature=0.0, condition_on_previous_text=False)
    out = []
    for s in segs:
        out.append({'t0': round(s.start, 3), 't1': round(s.end, 3), 'text': s.text.strip(), 'avg_logprob': round(s.avg_logprob, 3),
                    'no_speech': round(s.no_speech_prob, 3),
                    'words': [{'w': w.word.strip(), 't0': round(w.start, 3), 't1': round(w.end, 3), 'p': round(w.probability, 3)} for w in (s.words or [])]})
    trans[lang] = out
    json.dump({'lang_hint': lang, 'detected': info.language, 'detected_p': round(info.language_probability, 3), 'segments': out},
              open(os.path.join(OUT, f'transcript_{lang}.json'), 'w'), indent=1, ensure_ascii=False)
    print(f'[{lang}] detected {info.language} ({info.language_probability:.2f}) in {time.time() - t0:.0f}s', flush=True)
    for s in out: print(f"  {s['t0']:6.2f}-{s['t1']:6.2f}  p={s['avg_logprob']:.2f}  {s['text']}", flush=True)

# —— voices: pitch statistics per segment of the auto pass (two singers → two f0 clusters) ——
f0, vflag, vprob = librosa.pyin(y, fmin=70, fmax=900, sr=sr, frame_length=2048, hop_length=256)
ft = librosa.times_like(f0, sr=sr, hop_length=256)
ref = trans.get('auto') or next(iter(trans.values()))
vo = []
for s in ref:
    for w in s['words']:
        m = (ft >= w['t0']) & (ft <= w['t1']) & vflag
        f = f0[m]
        vo.append({'t0': w['t0'], 't1': w['t1'], 'w': w['w'], 'f0_med': round(float(np.nanmedian(f)), 1) if len(f) else None,
                   'f0_iqr': round(float(np.nanpercentile(f, 75) - np.nanpercentile(f, 25)), 1) if len(f) > 3 else None,
                   'voiced': round(float(m.sum() / max(1, ((ft >= w['t0']) & (ft <= w['t1'])).sum())), 2)})
json.dump({'note': 'f0 of the full mix: music can bias it; use as a hint, verify by ear', 'words': vo},
          open(os.path.join(OUT, 'voices.json'), 'w'), indent=1, ensure_ascii=False)
print('done', flush=True)
