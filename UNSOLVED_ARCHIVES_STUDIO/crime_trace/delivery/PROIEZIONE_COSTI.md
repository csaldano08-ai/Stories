# PROIEZIONE COSTI — documentari da 5, 10, 15 minuti (solo tempo macchina, da misure reali)

**Cosa è misurato:** s/frame dei 5 stili a 1920×1080 (clip completa, 2 worker, questo container), s/frame della pipeline approvata Mary Celeste (1,84 s/frame, 1080×1920). **Cosa è ipotesi (dichiarata):** quota di minuti con ricostruzioni 3D e personaggi = 35 %; il resto (mappe, dossier, titoli, oceano) costa come EP001; rifacimenti dopo revisione = +30 %; voce Chatterbox Multilingual V3 (italiano) RTF 4,48 misurato su questo container (`LEMO_CINEMATIC_LAB/research/audio_techniques/CHATTERBOX_NOTES.md`), 1,5 take per battuta, narrazione sull'85 % della durata; 30 fps. **Non incluso:** tempo di scrittura, ricerca, modellazione e QA dell'agente (non benchmarkato).

Formula: ore = minuti × 60 × 30 × (0.35 × s/frame_3D + 0.65 × 1.84) × 1.3 / 3600 + voce.

| Stile 3D | s/frame 3D (1920×1080, misurato) | 5 min | 10 min | 15 min | di cui solo parti 3D (10 min) |
|---|---|---|---|---|---|
| A RETRO CRIME 3D | 0,126 | 4,5 h | 9,0 h | 13,5 h | 0,29 h |
| B SILENT FIGURES | 2,297 | 7,0 h | 14,0 h | 20,9 h | 5,22 h |
| C CRIME GRAPHIC NOVEL | 1,001 | 5,5 h | 11,0 h | 16,5 h | 2,28 h |
| D ANIMATED CRIME ARCHIVES | 0,617 | 5,1 h | 10,1 h | 15,2 h | 1,40 h |
| E CRIME TRACE 3D | 1,103 | 5,6 h | 11,2 h | 16,9 h | 2,51 h |

Il grosso del costo **non** sono i personaggi 3D: la parte non-3D della pipeline approvata da sola vale 0,78 h per minuto di film. Con 4 vCPU e nessuna GPU, **un budget di 5 ore di macchina non basta per 8–15 minuti a 1080p 30 fps** con la pipeline attuale, con nessuno dei cinque stili.

- Stile A: con 5 h si coprono ≈ **5,5 min** di film finito.
- Stile B: con 5 h si coprono ≈ **3,6 min** di film finito.
- Stile C: con 5 h si coprono ≈ **4,5 min** di film finito.
- Stile D: con 5 h si coprono ≈ **4,9 min** di film finito.
- Stile E: con 5 h si coprono ≈ **4,4 min** di film finito.

## Leve per rientrare (da misurare prima di prometterle)

1. **24 fps invece di 30**: −20 % di frame (aritmetica, non un'ipotesi).
2. **Cache dei piani statici** (dossier, mappe, cartelli fermi): un piano fermo di 4 s costa 1 frame invece di 120. Il risparmio dipende dal montaggio: da misurare sul primo episodio lungo.
3. **Geometria statica fusa** (oggi 432 mesh = 432 draw call nella scena benchmark): riduce il costo CPU per frame; non ancora implementato né misurato.
4. **GPU locale**: three.js su GPU è normalmente molto più veloce di SwiftShader, ma qui **non è stato misurato**: usa il comando in REPORT_TEMPI §5 sulla tua macchina e poi rifacciamo questa tabella con i tuoi numeri.
5. **Più core cloud**: i worker scalano con le vCPU, ma oltre 4 vCPU non è stato misurato.

