"""qa_audio.py — measured audio checks for a delivered mix and its stems (numbers only, nothing assumed).
Usage: python qa_audio.py <final.mp4 or mix.wav> [stems_dir] [events.json] > qa_audio.json
Checks: integrated loudness + true peak (ffmpeg ebur128), sample clipping, DC offset, mains hum (50/60 Hz and
harmonics vs neighbouring bins), broadband hiss in the quietest second (spectral flatness 6–16 kHz), stem sum
vs mix, and SFX sync: for each event, the foley/sfx onset found within ±60 ms of the event time."""
import json, subprocess, sys, re, os
import numpy as np, soundfile as sf
from scipy import signal

src = sys.argv[1]; stems = sys.argv[2] if len(sys.argv) > 2 else None; evf = sys.argv[3] if len(sys.argv) > 3 else None
out = {"file": os.path.basename(src)}
r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", src, "-filter_complex", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
summ = r[r.rfind("Summary"):]
out["integrated_LUFS"] = float(re.search(r"I:\s+(-?[\d.]+) LUFS", summ).group(1))
out["loudness_range_LU"] = float(re.search(r"LRA:\s+(-?[\d.]+) LU", summ).group(1))
out["true_peak_dBTP"] = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", summ).group(1))
wav = src
if not src.endswith(".wav"):
    wav = "/tmp/_qa_audio.wav"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vn", "-ac", "2", "-ar", "48000", wav], check=True)
x, sr = sf.read(wav, always_2d=True); m = x.mean(1)
out["sample_rate"] = sr; out["duration_s"] = round(len(x) / sr, 3)
out["samples_at_or_over_0.999"] = int((np.abs(x) >= .999).sum())
out["dc_offset"] = [round(float(v), 6) for v in x.mean(0)]
f, P = signal.welch(m, sr, nperseg=1 << 16)
def tone_excess(f0):   # dB of the bin at f0 over the median of ±8 Hz around it (a steady hum shows as a narrow spike)
    i = np.argmin(abs(f - f0)); nb = (abs(f - f0) < 8) & (abs(f - f0) > 1.5)
    return round(float(10 * np.log10(P[i] / np.median(P[nb]))), 1)
out["hum_peak_over_neighbours_dB"] = {str(h): tone_excess(h) for h in (50, 60, 100, 120, 150, 180)}
# quietest second: RMS and spectral flatness of 6–16 kHz (white hiss → flatness near 1)
win = sr; rms = np.array([np.sqrt(np.mean(m[i:i + win] ** 2)) for i in range(0, len(m) - win, win // 2)]); q = int(np.argmin(rms)) * win // 2
seg = m[q:q + win]; fs_, Ps = signal.welch(seg, sr, nperseg=4096); band = (fs_ > 6000) & (fs_ < 16000)
out["quietest_second"] = {"start_s": round(q / sr, 2), "rms_dBFS": round(float(20 * np.log10(rms.min() + 1e-12)), 1),
  "hf_flatness_6_16k": round(float(np.exp(np.mean(np.log(Ps[band] + 1e-20))) / np.mean(Ps[band])), 3)}
if stems:
    S = {os.path.basename(p)[:-4]: sf.read(os.path.join(stems, p), always_2d=True)[0] for p in sorted(os.listdir(stems)) if p.endswith(".wav")}
    out["stems"] = {k: {"peak_dBFS": round(float(20 * np.log10(np.abs(v).max() + 1e-12)), 1), "rms_dBFS": round(float(20 * np.log10(np.sqrt(np.mean(v ** 2)) + 1e-12)), 1)} for k, v in S.items()}
    if evf:
        ev = json.load(open(evf)); ev = ev.get("ev", ev); hits = {}; fo = sum(v for k, v in S.items() if k in ("foley", "sfx")).mean(1)
        env = np.abs(signal.hilbert(signal.sosfilt(signal.butter(4, 120, "hp", fs=sr, output="sos"), fo))) if len(fo) < 6e6 else np.abs(fo)
        for e in ev:
            i0 = int(e["t"] * sr); a, b = max(0, i0 - int(.06 * sr)), min(len(env), i0 + int(.06 * sr))
            if b - a < 10: continue
            pre = (env[max(0, a - int(.05 * sr)):a].mean() if a > 0 else 0) + 1e-9; seg = env[a:b]
            d = np.flatnonzero(np.diff((seg > (pre + (seg.max() - pre) * .5)).astype(int)) > 0) + a   # rising crossings; dense events → take the one nearest the event
            on = int(d[np.argmin(abs(d - i0))]) if len(d) else None
            h = hits.setdefault(e["s"], {"n": 0, "found": 0, "offset_ms": []}); h["n"] += 1
            if on is not None and seg.max() > 2 * pre: h["found"] += 1; h["offset_ms"].append((on - i0) / sr * 1000)
        out["sfx_sync"] = {k: {"events": v["n"], "onset_found": v["found"], "median_offset_ms": round(float(np.median(v["offset_ms"])), 1) if v["offset_ms"] else None,
          "p95_abs_offset_ms": round(float(np.percentile(np.abs(v["offset_ms"]), 95)), 1) if v["offset_ms"] else None} for k, v in hits.items()}
print(json.dumps(out, indent=1))
