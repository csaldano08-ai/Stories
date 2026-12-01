"""make_reports.py — builds the TIMINGS report and the COST PROJECTION from the measurement files only (no number typed
by hand). Inputs: delivery/qa/bench_threejs_swiftshader.json (per-frame), out/render_times.tsv (whole-clip wall time),
out/blender/blender_bench.json (Blender 5.3), the Mary Celeste final-render chunk logs (approved pipeline, measured),
delivery/qa/temporal_*.json (flicker). Writes delivery/REPORT_TEMPI.md, delivery/PROIEZIONE_COSTI.md, delivery/qa/timings.json.
usage: python3 tools/make_reports.py   (from crime_trace/)"""
import json, csv, glob, re, os, statistics as st

CT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(CT, "delivery")
EP = os.path.join(CT, "..", "episodes", "ep001_mary_celeste")
bench = json.load(open(os.path.join(D, "qa", "bench_threejs_swiftshader.json")))
# raw measurements are copied into delivery/qa/ (versioned); out/ holds the heavy renders and is not versioned
Q = os.path.join(D, "qa")
for src, dst in ((os.path.join(CT, "out", "render_times.tsv"), "render_times.tsv"), (os.path.join(CT, "out", "blender", "blender_bench.json"), "blender_bench.json")):
    if os.path.exists(src): open(os.path.join(Q, dst), "w").write(open(src).read())
rows = list(csv.DictReader(open(os.path.join(Q, "render_times.tsv")), delimiter="\t"))
blender = json.load(open(os.path.join(Q, "blender_bench.json")))
NAMES = {"A": "RETRO CRIME 3D", "B": "SILENT FIGURES", "C": "CRIME GRAPHIC NOVEL", "D": "ANIMATED CRIME ARCHIVES", "E": "CRIME TRACE 3D"}

# --- approved pipeline (Mary Celeste EP001), final render: last time of each 300-frame chunk, 2 workers, 1080x1920 30 fps
last = {}
for f in sorted(glob.glob(os.path.join(EP, "render_final*.log"))):
    for l in open(f):
        m = re.match(r"chunk (\d+):(\d+) (\d+) s", l)
        if m: a, b, s = map(int, m.groups()); last[a] = (b - a, s)
if last:   # the logs exist only on the machine that rendered EP001 (gitignored): keep the per-chunk numbers in the repo
    json.dump({str(a): {"frames": n, "wall_s": s} for a, (n, s) in sorted(last.items())}, open(os.path.join(Q, "ep001_chunks.json"), "w"), indent=1)
else:
    last = {int(a): (v["frames"], v["wall_s"]) for a, v in json.load(open(os.path.join(Q, "ep001_chunks.json"))).items()}
mc_frames = sum(v[0] for v in last.values()); mc_s = sum(v[1] for v in last.values()); R_OTHER = mc_s / mc_frames
mc_min = min(s / n for n, s in last.values()); mc_max = max(s / n for n, s in last.values())

# --- whole-clip throughput per style and size (wall s/frame incl. page set-up + encode, 2 workers)
clip = {}
for r in rows:
    k = (r["style"], r["size"]); clip[k] = {"wall_s": float(r["wall_s"]), "frames": int(r["frames"]), "bytes": int(r["file_bytes"]), "s_per_frame": float(r["wall_s"]) / int(r["frames"])}
H = "1920x1080"; styles = [s for s in "ABCDE" if (s, H) in clip]

T = {"approved_pipeline_s_per_frame": round(R_OTHER, 3), "approved_pipeline_chunks": len(last), "approved_pipeline_frames": mc_frames,
     "clips": {f"{k[0]}@{k[1]}": v for k, v in clip.items()}, "blender": blender}
json.dump(T, open(os.path.join(D, "qa", "timings.json"), "w"), indent=1)

def fm(x, d=1): return f"{x:.{d}f}".replace(".", ",")
L = []; A = L.append
A("# REPORT TEMPI — CRIME TRACE 3D V3 (benchmark reali)\n")
A(f"Macchina: **container cloud, {bench['cpu']}, 15 GB RAM, nessuna GPU**. Renderer three.js: {bench['renderer']}. "
  "Tutti i numeri sotto sono misurati in questa sessione; nessuno è stimato. GPU locali (AMD integrata, GPU dedicata) "
  "**non sono disponibili qui e non sono state testate**: vedi §5 per il comando che le misura sulla tua macchina.\n")
A("## 1. Tempo per fotogramma (scena benchmark identica, 3 frame pesanti × 3 ripetizioni, prima scartata)\n")
A("Frame pesanti: 6,6 s (porta aperta, due ambienti in vista), 10,0 s (presa alla scrivania), 13,8 s (TRACE FREEZE con maschera). "
  "Tempo misurato fino al readback di 1 pixel (il frame è davvero finito).\n")
A("| Stile | Formato | Set-up pagina | ms/frame medio | Tri scena | Mesh (draw call) | Tri personaggio | RAM browser | Heap JS |")
A("|---|---|---|---|---|---|---|---|---|")
for r in bench["runs"]:
    A(f"| {r['style']} {NAMES[r['style']]} | {r['size']} | {r['openMs']} ms | **{fm(r['msMeanHeavy'])}** | {r['sceneTris']} | {r['sceneMeshes']} | {'30 (15 carte)' if r['style'] == 'D' else r['charTris']} | {r['browserRssMB']} MB | {fm(r['jsHeapMB'])} MB |")
A("\nVRAM: **non misurabile** (SwiftShader rende su CPU: la \"memoria video\" è RAM del processo GPU di Chromium, inclusa nella colonna RAM).\n")
A("## 2. Render completi della clip da 15 s (450 frame, 30 fps, 2 worker, encoder identico)\n")
A("Tempo wall-clock dall'avvio all'MP4 scritto: comprende apertura pagine, set-up, render, encode. I render 1920×1080 servono solo alla misura "
  "(formato dei documentari lunghi; inquadrature pensate per 9:16) e sono stati fatti prima di due correzioni che non cambiano il carico: fine dell'orbita "
  "TRACE FREEZE a 214° invece di 228° e ordine di aggiornamento delle carte di D. Le clip consegnate (720×1280) contengono le correzioni.\n")
A("| Stile | Formato | Tempo totale | s/frame (wall) | File (CRF 12) |")
A("|---|---|---|---|---|")
for k, v in sorted(clip.items(), key=lambda kv: (kv[0][1], kv[0][0])):
    if k[0] in NAMES: A(f"| {k[0]} {NAMES[k[0]]} | {k[1]} | {fm(v['wall_s'])} s | **{fm(v['s_per_frame'], 3)}** | {fm(v['bytes'] / 1e6)} MB |")
demo = [(k, v) for k, v in clip.items() if k[0].startswith("demo_")]
if demo:
    A("\nDemo transizioni e reel animazioni (stile E):\n")
    A("| Demo | Formato | Frame | Tempo totale | s/frame |"); A("|---|---|---|---|---|")
    for k, v in demo: A(f"| {k[0][5:]} | {k[1]} | {v['frames']} | {fm(v['wall_s'])} s | {fm(v['s_per_frame'], 3)} |")
A("\n## 3. Blender 5.3 (modulo bpy) sulla stessa scena (esportata in GLB al secondo 10, 720×1280)\n")
A("| Motore | Esito | Import | Render 1 frame | Picco RAM | Note |"); A("|---|---|---|---|---|---|")
note = {"CYCLES": "CPU, 32 campioni + denoise", "EEVEE": "OpenGL software Mesa llvmpipe (nessuna GPU)", "WORKBENCH": "OpenGL software Mesa llvmpipe"}
for k, r in blender["runs"].items():
    A(f"| {k.title()} | {'ok' if r.get('ok') else 'ERRORE: ' + r.get('error', '')} | {fm(r.get('import_s', 0), 2)} s | **{fm(r.get('render_s', 0), 2)} s** | {fm(r.get('peak_rss_MB', 0), 0)} MB | {note.get(k, '')} |")
e720 = next((r["msMeanHeavy"] for r in bench["runs"] if r["style"] == "E" and r["size"] == "720x1280"), None)
if e720:
    A(f"\nStesso frame, stesso formato, three.js stile E: **{fm(e720 / 1000, 2)} s**. Cycles CPU è ~{round(blender['runs']['CYCLES']['render_s'] / (e720 / 1000))}× più lento, "
      f"Eevee (senza GPU) ~{round(blender['runs']['EEVEE']['render_s'] / (e720 / 1000))}× più lento. Il GLB porta geometria, scheletro e atlas ma **non** gli shader di stile "
      "(bande toon, contorni, post-processing): i fotogrammi Blender mostrano il costo del motore, non il look CRIME TRACE. "
      "Nella prima esecuzione Eevee terminava il processo (SIGABRT: mancava libEGL); dopo l'installazione di Mesa (llvmpipe) gira su OpenGL software.\n")
A("## 4. Pipeline approvata (Mary Celeste EP001) — riferimento misurato\n")
A(f"Render finale EP001 (1080×1920, 30 fps, 2 worker): {len(last)} blocchi da 300 frame, {mc_frames} frame in {fm(mc_s / 3600, 2)} h → "
  f"**{fm(R_OTHER, 2)} s/frame** (blocchi tra {fm(mc_min, 2)} e {fm(mc_max, 2)} s/frame: oceano e navi i più pesanti). Fonte: `episodes/ep001_mary_celeste/render_final*.log`, copiati per blocco in `qa/ep001_chunks.json`.\n")
A("## 5. Hardware non disponibile qui (non testato)\n")
A("- GPU integrata AMD, GPU dedicata, VRAM: **non accessibili** da questo container. Nessun numero è dichiarato.\n"
  "- Per misurarli sulla tua macchina (stessa scena, stesso script; `LEMO_ANGLE=d3d11` su Windows, `gl` o `vulkan` su Linux, `metal` su macOS). Il JSON registra il nome reale della GPU usata (`webglRenderer`):\n\n"
  "```bash\ncd ~/lemo-opuscar && LIB=$PWD LEMO_ANGLE=d3d11 node <repo>/UNSOLVED_ARCHIVES_STUDIO/crime_trace/tools/bench_frames.mjs <repo>/UNSOLVED_ARCHIVES_STUDIO/crime_trace/lab bench_gpu.json 1920x1080 A,B,C,D,E\n```\n")
temporal = sorted(glob.glob(os.path.join(D, "qa", "temporal_*.json")))
if temporal:
    A("## 6. Stabilità temporale delle clip (flicker / salti), `tools/qa_temporal.py`\n")
    A("| File | Frame | Differenza mediana tra frame | p99 | Salti non pianificati | Inversioni di luminosità (flicker) |"); A("|---|---|---|---|---|---|")
    for f in temporal:
        t = json.load(open(f)); A(f"| {os.path.basename(f)[9:-5]} | {t['frames']} | {fm(t['mad_median'], 2)} | {fm(t['mad_p99'], 2)} | {len(t['pops_unplanned'])} | {t['brightness_reversals_gt_1.5']} ({fm(t['flicker_share'] * 100, 2)} %) |")
open(os.path.join(D, "REPORT_TEMPI.md"), "w").write("\n".join(L) + "\n")

# --- COST PROJECTION ----------------------------------------------------------------------------------------------
FPS, SHARE3D, RERENDER, VOICE_RTF, VOICE_TAKES, NARR = 30, .35, 1.3, 4.48, 1.5, .85
P = []; A = P.append
A("# PROIEZIONE COSTI — documentari da 5, 10, 15 minuti (solo tempo macchina, da misure reali)\n")
A("**Cosa è misurato:** s/frame dei 5 stili a 1920×1080 (clip completa, 2 worker, questo container), s/frame della pipeline "
  f"approvata Mary Celeste ({fm(R_OTHER, 2)} s/frame, 1080×1920). **Cosa è ipotesi (dichiarata):** quota di minuti con ricostruzioni 3D "
  f"e personaggi = {int(SHARE3D * 100)} %; il resto (mappe, dossier, titoli, oceano) costa come EP001; rifacimenti dopo revisione = "
  f"+{int((RERENDER - 1) * 100)} %; voce Chatterbox Multilingual V3 (italiano) RTF {fm(VOICE_RTF, 2)} misurato su questo container (`LEMO_CINEMATIC_LAB/research/audio_techniques/CHATTERBOX_NOTES.md`), "
  f"{fm(VOICE_TAKES, 1)} take per battuta, narrazione sull'{int(NARR * 100)} % della durata; 30 fps. "
  "**Non incluso:** tempo di scrittura, ricerca, modellazione e QA dell'agente (non benchmarkato).\n")
A(f"Formula: ore = minuti × 60 × {FPS} × ({SHARE3D} × s/frame_3D + {1 - SHARE3D:.2f} × {R_OTHER:.2f}) × {RERENDER} / 3600 + voce.\n")
A("| Stile 3D | s/frame 3D (1920×1080, misurato) | 5 min | 10 min | 15 min | di cui solo parti 3D (10 min) |"); A("|---|---|---|---|---|---|")
proj = {}
for s in styles:
    r3 = clip[(s, H)]["s_per_frame"]; out = []
    for m in (5, 10, 15):
        fr = m * 60 * FPS; rend = fr * (SHARE3D * r3 + (1 - SHARE3D) * R_OTHER) * RERENDER / 3600; voice = m * NARR * VOICE_RTF * VOICE_TAKES / 60; out.append(rend + voice)
    only3d = 10 * 60 * FPS * SHARE3D * r3 * RERENDER / 3600; proj[s] = out
    A(f"| {s} {NAMES[s]} | {fm(r3, 3)} | {fm(out[0])} h | {fm(out[1])} h | {fm(out[2])} h | {fm(only3d, 2)} h |")
base_other = 60 * FPS * (1 - SHARE3D) * R_OTHER * RERENDER / 3600
A(f"\nIl grosso del costo **non** sono i personaggi 3D: la parte non-3D della pipeline approvata da sola vale {fm(base_other, 2)} h per minuto di film. "
  "Con 4 vCPU e nessuna GPU, **un budget di 5 ore di macchina non basta per 8–15 minuti a 1080p 30 fps** con la pipeline attuale, con nessuno dei cinque stili.\n")
for s in styles:
    per_min = proj[s][1] / 10; A(f"- Stile {s}: con 5 h si coprono ≈ **{fm(5 / per_min, 1)} min** di film finito.")
A("\n## Leve per rientrare (da misurare prima di prometterle)\n")
A("1. **24 fps invece di 30**: −20 % di frame (aritmetica, non un'ipotesi).\n"
  "2. **Cache dei piani statici** (dossier, mappe, cartelli fermi): un piano fermo di 4 s costa 1 frame invece di 120. Il risparmio dipende dal montaggio: da misurare sul primo episodio lungo.\n"
  "3. **Geometria statica fusa** (oggi 432 mesh = 432 draw call nella scena benchmark): riduce il costo CPU per frame; non ancora implementato né misurato.\n"
  "4. **GPU locale**: three.js su GPU è normalmente molto più veloce di SwiftShader, ma qui **non è stato misurato**: usa il comando in REPORT_TEMPI §5 sulla tua macchina e poi rifacciamo questa tabella con i tuoi numeri.\n"
  "5. **Più core cloud**: i worker scalano con le vCPU, ma oltre 4 vCPU non è stato misurato.\n")
open(os.path.join(D, "PROIEZIONE_COSTI.md"), "w").write("\n".join(P) + "\n")
print("ok", R_OTHER, styles)
