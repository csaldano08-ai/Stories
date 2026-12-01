# REPORT TEMPI — CRIME TRACE 3D V3 (benchmark reali)

Macchina: **container cloud, 4 vCPU, 15 GB RAM, nessuna GPU**. Renderer three.js: three.js r170 · headless Chromium · SwiftShader (CPU, no GPU). Tutti i numeri sotto sono misurati in questa sessione; nessuno è stimato. GPU locali (AMD integrata, GPU dedicata) **non sono disponibili qui e non sono state testate**: vedi §5 per il comando che le misura sulla tua macchina.

## 1. Tempo per fotogramma (scena benchmark identica, 3 frame pesanti × 3 ripetizioni, prima scartata)

Frame pesanti: 6,6 s (porta aperta, due ambienti in vista), 10,0 s (presa alla scrivania), 13,8 s (TRACE FREEZE con maschera). Tempo misurato fino al readback di 1 pixel (il frame è davvero finito).

| Stile | Formato | Set-up pagina | ms/frame medio | Tri scena | Mesh (draw call) | Tri personaggio | RAM browser | Heap JS |
|---|---|---|---|---|---|---|---|---|
| A RETRO CRIME 3D | 720x1280 | 894 ms | **25,7** | 8906 | 432 | 2464 | 639 MB | 23,4 MB |
| B SILENT FIGURES | 720x1280 | 3028 ms | **1090,3** | 15078 | 431 | 8652 | 843 MB | 13,6 MB |
| C CRIME GRAPHIC NOVEL | 720x1280 | 1894 ms | **539,8** | 17930 | 432 | 5752 | 775 MB | 12,1 MB |
| D ANIMATED CRIME ARCHIVES | 720x1280 | 1100 ms | **289,3** | 6480 | 446 | 30 (15 carte) | 678 MB | 15,4 MB |
| E CRIME TRACE 3D | 720x1280 | 1923 ms | **525,3** | 17930 | 432 | 5752 | 818 MB | 26,3 MB |
| A RETRO CRIME 3D | 1080x1920 | 979 ms | **49,1** | 8906 | 432 | 2464 | 735 MB | 23,4 MB |
| B SILENT FIGURES | 1080x1920 | 4141 ms | **2365,6** | 15078 | 431 | 8652 | 1120 MB | 15,4 MB |
| C CRIME GRAPHIC NOVEL | 1080x1920 | 2553 ms | **1000,1** | 17930 | 432 | 5752 | 1037 MB | 10,7 MB |
| D ANIMATED CRIME ARCHIVES | 1080x1920 | 1722 ms | **637,6** | 6480 | 446 | 30 (15 carte) | 928 MB | 15,4 MB |
| E CRIME TRACE 3D | 1080x1920 | 3058 ms | **1115,4** | 17930 | 432 | 5752 | 1035 MB | 12,8 MB |

VRAM: **non misurabile** (SwiftShader rende su CPU: la "memoria video" è RAM del processo GPU di Chromium, inclusa nella colonna RAM).

## 2. Render completi della clip da 15 s (450 frame, 30 fps, 2 worker, encoder identico)

Tempo wall-clock dall'avvio all'MP4 scritto: comprende apertura pagine, set-up, render, encode. I render 1920×1080 servono solo alla misura (formato dei documentari lunghi; inquadrature pensate per 9:16) e sono stati fatti prima di due correzioni che non cambiano il carico: fine dell'orbita TRACE FREEZE a 214° invece di 228° e ordine di aggiornamento delle carte di D. Le clip consegnate (720×1280) contengono le correzioni.

| Stile | Formato | Tempo totale | s/frame (wall) | File (CRF 12) |
|---|---|---|---|---|
| A RETRO CRIME 3D | 1920x1080 | 56,5 s | **0,126** | 60,5 MB |
| B SILENT FIGURES | 1920x1080 | 1033,5 s | **2,297** | 132,5 MB |
| C CRIME GRAPHIC NOVEL | 1920x1080 | 450,5 s | **1,001** | 27,3 MB |
| D ANIMATED CRIME ARCHIVES | 1920x1080 | 277,8 s | **0,617** | 185,5 MB |
| E CRIME TRACE 3D | 1920x1080 | 496,4 s | **1,103** | 182,9 MB |
| A RETRO CRIME 3D | 720x1280 | 28,2 s | **0,063** | 34,2 MB |
| B SILENT FIGURES | 720x1280 | 450,4 s | **1,001** | 65,3 MB |
| C CRIME GRAPHIC NOVEL | 720x1280 | 221,7 s | **0,493** | 15,8 MB |
| D ANIMATED CRIME ARCHIVES | 720x1280 | 128,6 s | **0,286** | 86,3 MB |
| E CRIME TRACE 3D | 720x1280 | 230,8 s | **0,513** | 86,0 MB |

Demo transizioni e reel animazioni (stile E):

| Demo | Formato | Frame | Tempo totale | s/frame |
|---|---|---|---|---|
| evidence_E | 720x1280 | 240 | 126,8 s | 0,528 |
| archive_E | 720x1280 | 270 | 49,3 s | 0,183 |
| anim_reel_E | 720x1280 | 1248 | 182,1 s | 0,146 |
| evidence_C | 720x1280 | 240 | 123,0 s | 0,512 |
| archive_C | 720x1280 | 270 | 45,0 s | 0,167 |
| anim_reel_C | 720x1280 | 1338 | 198,1 s | 0,148 |

## 3. Blender 5.3 (modulo bpy) sulla stessa scena (esportata in GLB al secondo 10, 720×1280)

| Motore | Esito | Import | Render 1 frame | Picco RAM | Note |
|---|---|---|---|---|---|
| Cycles | ok | 1,00 s | **29,64 s** | 825 MB | CPU, 32 campioni + denoise |
| Eevee | ok | 0,55 s | **28,32 s** | 1414 MB | OpenGL software Mesa llvmpipe (nessuna GPU) |
| Workbench | ok | 0,55 s | **3,03 s** | 596 MB | OpenGL software Mesa llvmpipe |

Stesso frame, stesso formato, three.js stile E: **0,53 s**. Cycles CPU è ~56× più lento, Eevee (senza GPU) ~54× più lento. Il GLB porta geometria, scheletro e atlas ma **non** gli shader di stile (bande toon, contorni, post-processing): i fotogrammi Blender mostrano il costo del motore, non il look CRIME TRACE. Nella prima esecuzione Eevee terminava il processo (SIGABRT: mancava libEGL); dopo l'installazione di Mesa (llvmpipe) gira su OpenGL software.

## 4. Pipeline approvata (Mary Celeste EP001) — riferimento misurato

Render finale EP001 (1080×1920, 30 fps, 2 worker): 11 blocchi da 300 frame, 3079 frame in 1,58 h → **1,84 s/frame** (blocchi tra 1,28 e 2,58 s/frame: oceano e navi i più pesanti). Fonte: `episodes/ep001_mary_celeste/render_final*.log`, copiati per blocco in `qa/ep001_chunks.json`.

## 5. Hardware non disponibile qui (non testato)

- GPU integrata AMD, GPU dedicata, VRAM: **non accessibili** da questo container. Nessun numero è dichiarato.
- Per misurarli sulla tua macchina (stessa scena, stesso script; `LEMO_ANGLE=d3d11` su Windows, `gl` o `vulkan` su Linux, `metal` su macOS). Il JSON registra il nome reale della GPU usata (`webglRenderer`):

```bash
cd ~/lemo-opuscar && LIB=$PWD LEMO_ANGLE=d3d11 node <repo>/UNSOLVED_ARCHIVES_STUDIO/crime_trace/tools/bench_frames.mjs <repo>/UNSOLVED_ARCHIVES_STUDIO/crime_trace/lab bench_gpu.json 1920x1080 A,B,C,D,E
```

## 6. Stabilità temporale delle clip (flicker / salti), `tools/qa_temporal.py`

| File | Frame | Differenza mediana tra frame | p99 | Salti non pianificati | Inversioni di luminosità (flicker) |
|---|---|---|---|---|---|
| CLIP_A | 450 | 5,13 | 14,71 | 0 | 0 (0,00 %) |
| CLIP_B | 450 | 3,88 | 11,10 | 0 | 0 (0,00 %) |
| CLIP_C | 450 | 5,27 | 13,96 | 0 | 0 (0,00 %) |
| CLIP_C_v2 | 450 | 4,83 | 13,97 | 0 | 0 (0,00 %) |
| CLIP_D | 450 | 5,00 | 13,62 | 0 | 0 (0,00 %) |
| CLIP_E | 450 | 3,85 | 8,55 | 0 | 0 (0,00 %) |
| DEMO_anim_reel_C | 1248 | 0,89 | 5,04 | 0 | 0 (0,00 %) |
| DEMO_anim_reel_E | 1248 | 0,53 | 5,45 | 0 | 0 (0,00 %) |
| DEMO_archive_C | 270 | 1,04 | 11,29 | 0 | 0 (0,00 %) |
| DEMO_archive_E | 270 | 0,85 | 9,04 | 0 | 0 (0,00 %) |
| DEMO_evidence_C | 240 | 1,73 | 10,05 | 0 | 0 (0,00 %) |
| DEMO_evidence_E | 240 | 1,61 | 8,89 | 0 | 0 (0,00 %) |
