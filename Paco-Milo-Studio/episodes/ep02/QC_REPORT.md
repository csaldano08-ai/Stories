# Episodio 02 — Aprende Italiano · Report dei controlli (brief §11)

Master: `audio/ep02/master/aprende_italiano.mp3` (61,056 s, 48 kHz, tag "Aprende Italiano" / "FrameAcademy",
SHA-256 `cb60657c276f…`). **Mai modificato**: nessuna nuova voce, nessun TTS, nessun effetto aggiunto; nel MP4 è
solo codificato AAC 320 kb/s, loudness identico al master (verifica al punto 10).

| # | Controllo richiesto | Esito |
|---|---|---|
| 1 | Analisi dell'intera canzone | ✅ `tools/vocal_pipeline.py`: voce isolata (UVR-MDX-NET-Voc_FT), inviluppo vocale a 30 fps, span cantati, trascrizione es+it a finestre, griglia dei beat misurata (103,4 BPM con deriva ±12 %, beat drop a 17,415 s) |
| 2 | Timeline vocale effettiva | ✅ `lyrics_timeline.json`: 20 battute, 90 parole con tempi misurati sulla voce isolata; il copione corrisponde quasi parola per parola. Differenze flaggate `uncertain`: «¡Pues escucha!» (16,3 s, entrambe le passate lo sentono male), «fragola» (cantata quasi "frangola"; grafica e karaoke mostrano l'italiano corretto), «Vorrei» (sentito "borré"), «Non **ci** pensare» (sentito "ti"; vale il copione) |
| 3 | Personaggio corretto per ogni battuta | ✅ il topo grigio (maglia gialla) canta le domande spagnole, il gatto arancione (giacca verde) le risposte italiane — struttura domanda/risposta del copione. ⚠ Il brief §2 inverte i NOMI rispetto alla serie: il cast visivo e i ruoli sono esattamente quelli chiesti; internamente restano i nomi dell'episodio 1 (Paco = topo, Milo = gatto), confermati dall'utente. Nessun nome appare a schermo |
| 4 | Anteprima completa a bassa risoluzione | ✅ 540×960 integrale (`renders/ep02_draft/`), più fogli di controllo: un fotogramma per ciascuna delle 90 parole, finale 47–61 s, contact sheet ogni 2 s |
| 5 | Lip-sync battuta per battuta | ✅ due livelli. **Numerico** (`tools/qa_lipsync_ep02.mjs`, 60 campioni/s su ogni battuta): il cantante apre la bocca su ogni parola, l'altro ha l'override nullo per tutta la battuta, zero sovrapposizioni di voci — 20/20 battute OK. **Struttura**: le bocche sono mosse SOLO dall'inviluppo della voce isolata (gli strumenti non possono aprirle); visemi distinti A/E/I/O/U, M-B-P, F-V, L, S, C-G, R, chiusura naturale; nelle note lunghe resta il visema della vocale. Corretto il difetto dell'ep01: la faccia "canto" ora ha bocca chiusa a chiave, e il cambio di cantante cade esattamente a metà del silenzio tra le due parole (`engine/act.js`) |
| 6 | Coreografia sul beat | ✅ il groove segue la lista dei beat misurati (non una griglia fissa: il brano deriva), pattern diverso a ogni battuta musicale, mai loop; partenza visiva sul beat 17,415 s (la camera arretra sul colpo). Chi ascolta resta attivo (sguardi, orecchie, nod) senza cantare |
| 7 | Prese degli oggetti e collisioni | ✅ ogni cibo vola dalla bancarella/carretto e atterra ESATTAMENTE nel palmo sinistro del gatto (conversione world→local al frame: nessun disallineamento possibile); il supporto tiene bicchiere e bottiglia verticali. Fix QC: ingresso di Paco reindirizzato davanti alla bancarella (il percorso originale la attraversava); bottiglia riposizionata sopra il karaoke; gesto della sete reinquadrato; cameras del finale rialzate (la card riepilogo copriva le teste) |
| 8 | Correttezza delle parole italiane | ✅ pane, latte, un bicchiere di latte, mela, acqua, fragola (non "frangola"), gelato, al cioccolato, «Vorrei un gelato, per favore», «Non ci pensare» — controllate a mano su card, karaoke e SRT |
| 9 | Correzione errori | ✅ due giri: pose di presa (gli oggetti finivano sul muso), occlusione del muso di Paco (il gatto ora "bara" di un quarto verso camera quando mostra un cibo), margini lip-sync tra cantanti, più i 4 fix del punto 7 |
| 10 | Export finale | ✅ `renders/ep02_full/paco_milo_ep02.mp4`: 1080×1920, 30 fps, 1832 fotogrammi, 61,013 s; H.264 10,1 Mb/s + AAC 48 kHz 303 kb/s. QA tecnico misurato (`tools/qa_video.sh`): zero fotogrammi neri; loudness **−15,8 LUFS = master −15,8 LUFS** (picco −0,7 vs −0,6 dBFS); foglio di contatto 0–46 s + fotogrammi del finale 47–61 s controllati a vista (dissolvenza regolare) |

## Consegna

- `renders/ep02_full/paco_milo_ep02.mp4` — video finale (audio originale, non committato: i render MP4 sono git-ignored)
- `episodes/ep02/lyrics_timeline.json` — timeline vocale a livello di parola
- `subtitles/ep02_es-it.srt` (+ `.ass` con karaoke) — sincronizzati alle parole effettivamente cantate, niente nomi dei personaggi
- progetto sorgente modificabile: questo repository (`episodes/ep02/` + `assets/` + `engine/`)

## Sistemi riutilizzabili per i prossimi episodi

- `tools/vocal_pipeline.py --out audio/epNN/analysis` — dal master a stem/inviluppo/trascrizione/beat
- `engine/act.js` — recitazione e lip-sync condivisi (un solo cantante per parola; `ctx.btAt` per beat misurati)
- `tools/qa_lipsync_ep02.mjs` — modello del controllo numerico per battuta (cambia solo l'app/l'episodio)
- `tools/make_subs.py --lyrics episodes/epNN/...` e `tools/qa_video.sh <file> <dur> <master>` — già parametrici

## Revisione richiesta dal regista

- **Card riepilogo finale rimossa** (47,2–59,6 s): il film chiude ora sui due personaggi in piazza e dissolve al nero (57,4–59,6 s). Ri-renderizzato solo quell'intervallo e innestato nel render finale; frame prima di 47,2 s e audio invariati. Il titolo iniziale resta.
