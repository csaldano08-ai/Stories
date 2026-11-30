"""qa_video.py — measured checks on a delivered episode part (nothing assumed):
loudness / true peak (ffmpeg ebur128), black frames (blackdetect), frozen picture (freezedetect, > 1.5 s),
the narration transcribed back with faster-whisper (Italian, `small`) and compared word-by-word with the script lines,
frame count / fps / duration, and a contact sheet (one frame per second).
Usage: python qa_video.py <part.mp4> <lines.json> <PREFIX e.g. P2_> <out_dir>"""
import sys, os, re, json, subprocess, difflib, unicodedata
src, linesf, prefix, out = sys.argv[1:5]; os.makedirs(out, exist_ok=True)
name = os.path.splitext(os.path.basename(src))[0]; R = {"file": os.path.basename(src)}
run = lambda a: subprocess.run(a, capture_output=True, text=True)
pr = json.loads(run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate,nb_frames:format=duration", "-of", "json", src]).stdout)
v = [s for s in pr["streams"] if s["codec_type"] == "video"][0]
R.update(width=v["width"], height=v["height"], fps=v["r_frame_rate"], frames=int(v.get("nb_frames", 0)), duration_s=round(float(pr["format"]["duration"]), 3))
e = run(["ffmpeg", "-hide_banner", "-nostats", "-i", src, "-filter_complex", "ebur128=peak=true", "-f", "null", "-"]).stderr; e = e[e.rfind("Summary"):]
R["integrated_LUFS"] = float(re.search(r"I:\s+(-?[\d.]+) LUFS", e).group(1)); R["true_peak_dBTP"] = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", e).group(1))
d = run(["ffmpeg", "-hide_banner", "-nostats", "-i", src, "-vf", "blackdetect=d=0.1:pix_th=0.06,freezedetect=n=0.001:d=1.5", "-an", "-f", "null", "-"]).stderr
R["black_segments"] = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", d)
R["frozen_segments"] = [(a, b) for a, b in zip(re.findall(r"freeze_start: ([\d.]+)", d), re.findall(r"freeze_end: ([\d.]+)", d))]
fs = re.findall(r"freeze_start: ([\d.]+)", d); R["frozen_open_at_end"] = len(fs) > len(R["frozen_segments"])
# narration back-transcription
from faster_whisper import WhisperModel
wav = os.path.join(out, name + "_16k.wav"); run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ac", "1", "-ar", "16000", wav])
segs, _ = WhisperModel("small", device="cpu", compute_type="int8").transcribe(wav, language="it", beam_size=5, vad_filter=True)
segs = list(segs); os.remove(wav)
heard = " ".join(s.text.strip() for s in segs)
open(os.path.join(out, name + "_whisper.txt"), "w").write("\n".join(f"{s.start:6.2f}-{s.end:6.2f} {s.text.strip()}" for s in segs) + "\n")
norm = lambda t: [w for w in re.sub(r"[^a-z0-9àèéìòù ]", " ", unicodedata.normalize("NFC", t.lower()).replace("’", "'").replace("'", " ")).split() if w]
script = " ".join(l.get("sub", l["text"]) for l in json.load(open(linesf)) if l["id"].startswith(prefix))   # compare with the subtitle text (numbers in digits, as Whisper writes them)
a, b = norm(script), norm(heard); sm = difflib.SequenceMatcher(None, a, b)
R["narration"] = {"script_words": len(a), "heard_words": len(b), "word_match_ratio": round(sm.ratio(), 3),
  "differences": [{"script": " ".join(a[i1:i2]), "heard": " ".join(b[j1:j2])} for op, i1, i2, j1, j2 in sm.get_opcodes() if op != "equal"]}
# contact sheet: one frame per second, 6 per row, 180 px wide
cs = os.path.join(out, name + "_contact.jpg")
run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vf", "fps=1,scale=180:-2,tile=6x%d:padding=4:color=black" % ((int(R['duration_s']) + 6) // 6), "-frames:v", "1", cs])
R["contact_sheet"] = os.path.basename(cs)
print(json.dumps(R, indent=1, ensure_ascii=False))
