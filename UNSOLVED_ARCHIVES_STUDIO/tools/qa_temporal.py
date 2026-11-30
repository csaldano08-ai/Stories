"""qa_temporal.py — temporal stability of the delivered picture (measured, nothing assumed).
For every pair of consecutive frames (downscaled to 135×240 grey): mean absolute difference (MAD, 0–255).
A 'pop' is a frame whose MAD is > 4× the median of its ±15-frame neighbourhood and > 6 levels — a sudden jump the
motion around it does not explain (a camera teleport, a flashing object, a shot that changes without a transition).
Planned cuts (passed as times) are listed separately. Also: flicker index = share of frames whose mean brightness
reverses direction twice in a row by > 1.5 levels (strobing).
Usage: python qa_temporal.py <video.mp4> <out.json> [planned cut times, comma-separated]"""
import sys, json, subprocess, numpy as np
src, out = sys.argv[1:3]; cuts = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 and sys.argv[3] else []
pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate", "-of", "json", src], capture_output=True, text=True).stdout)
n_, d_ = pr["streams"][0]["r_frame_rate"].split('/'); fps = int(n_) / int(d_)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vf", "scale=135:240,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, 240, 135).astype(np.float32)
mad = np.abs(np.diff(F, axis=0)).mean(axis=(1, 2)); mean = F.mean(axis=(1, 2))
pops = []
for i in range(len(mad)):
    nb = np.concatenate([mad[max(0, i - 15):i], mad[i + 1:i + 16]]); med = float(np.median(nb)) if len(nb) else 0
    if mad[i] > 6 and mad[i] > 4 * max(med, .5): pops.append({"t": round((i + 1) / fps, 3), "mad": round(float(mad[i]), 2), "neighbour_median": round(med, 2), "planned_cut": any(abs((i + 1) / fps - c) < 2 / fps for c in cuts)})
dm = np.diff(mean); flick = int(np.sum((np.abs(dm[1:]) > 1.5) & (np.abs(dm[:-1]) > 1.5) & (np.sign(dm[1:]) != np.sign(dm[:-1]))))
R = {"frames": int(len(F)), "fps": fps, "mad_median": round(float(np.median(mad)), 3), "mad_p99": round(float(np.percentile(mad, 99)), 3),
     "pops_unplanned": [p for p in pops if not p["planned_cut"]], "pops_at_planned_cuts": [p for p in pops if p["planned_cut"]],
     "brightness_reversals_gt_1.5": flick, "flicker_share": round(flick / max(1, len(dm) - 1), 4)}
json.dump(R, open(out, "w"), indent=1); print(json.dumps({k: (v if not isinstance(v, list) else len(v)) for k, v in R.items()}))
