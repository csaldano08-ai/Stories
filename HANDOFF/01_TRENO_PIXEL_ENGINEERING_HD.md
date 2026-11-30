# HANDOFF 1 — Video del treno "Come funziona una locomotiva a vapore?" (PIXEL ENGINEERING HD)

> Da incollare in una nuova chat insieme al video di reference. Contiene tutto quello che è stato deciso, misurato e
> corretto per arrivare alla versione v2 consegnata, così il video si può rifare (o fare un nuovo episodio) da zero.

## 0. Dove sta tutto (repository `csaldano08-ai/Stories`, branch `claude/compassionate-allen-ifg3v5`)

| Cosa | Percorso |
|---|---|
| Video consegnato (v2) | `PIXEL_ENGINEERING_STUDIO/delivery/EP001_STEAM_LOCOMOTIVE/EP001_come_funziona_una_locomotiva_a_vapore.mp4` |
| Codice del motore | `PIXEL_ENGINEERING_STUDIO/engine/` (pixel.js, cutaway.js, kinematics.js, particles.js, puffs.js, flames.js, materials.js, locomotive.js, world.js) |
| Film (timeline, camera, etichette, audio) | `PIXEL_ENGINEERING_STUDIO/episodes/ep001_steam/` (src/film.js, src/labels.js, audio/loco_audio.py, audio/master.sh) |
| Strumenti render + QA | `PIXEL_ENGINEERING_STUDIO/tools/` |
| Report | `delivery/EP001_STEAM_LOCOMOTIVE/TECHNICAL_REPORT.md`, `QA_REPORT.md`, `ENGINEERING_SOURCES.md`, `LICENSES.md`, `storyboard/STORYBOARD.md` |
| Skill riutilizzabile | `.claude/skills/pixel-engineering-hd/SKILL.md` (motore + strumenti + episodio d'esempio) |
| Libreria di render | Lemo-Opuscar in `$LIB` (`/root/lemo-opuscar`), ambiente con `. LEMO_CINEMATIC_LAB/tools/env.sh` |

Se la nuova chat ha il repository: leggere prima la skill e i due report, poi ripartire da `episodes/ep001_steam`.
Se non ce l'ha: questo documento basta per ricostruire il metodo.

## 1. Il brief (vincoli da rispettare sempre)

- Verticale **1080×1920, 60 fps, 35–45 s** (fatto: 42 s). **Nessun narratore**; musica strumentale + effetti sincronizzati
  alla meccanica; **pochissime etichette in italiano**.
- Stile "PIXEL ENGINEERING HD": **modello 3D vero** con componenti separati, **sezioni animate vere** (piani di taglio con
  tappi pieni tratteggiati), **cinematica matematicamente corretta**, particelle, storyboard in 7 scene.
- Audio **−14 LUFS integrati, true peak ≤ −1 dBTP**, stem separati. Niente rumore bianco/fruscio/ronzio/clipping. Niente
  whoosh su ogni movimento di camera.
- Le particelle **non devono attraversare le pareti**.
- Tutto **fatto in codice**: niente generatori video, niente fotorealismo, niente stile Disney, niente pixel enormi, niente
  texture sfocate, niente plastica generica, niente scene vuote, niente presentazioni statiche. **Non** un filtro pixel
  sopra un video 3D: l'immagine nasce a bassa risoluzione.
- Niente CTA, niente logo finale. Non pubblicare automaticamente. Non inventare risultati dei controlli. Verificare le
  licenze prima di usi commerciali. Non riprodurre le demo ufficiali della libreria.
- Consegna: MP4, modello, sorgenti, animazioni, shader, texture, stem, storyboard, contact sheet, report tecnico, fonti
  ingegneristiche, QA report; skill `pixel-engineering-hd` se la qualità è buona.

## 2. Come è stata usata la reference (il reel che hai mandato)

Reel di un altro creator ("How a Steam Locomotive Actually Works", registrazione schermo di 9,7 s). **Si copia lo stile e
la qualità, non le inquadrature, il titolo, il nome del canale o il logo**: il film resta nostro e segue il brief.

Procedura usata (ripeterla con qualunque reference):
1. `ffprobe` (durata, risoluzione, fps) e **contact sheet a 1 e 4 fotogrammi al secondo** per capire struttura e movimenti
   di camera.
2. **Ritagli ingranditi a piena risoluzione** (crop + scale `flags=neighbor`) su locomotiva, cielo/fumo, fuoco.
3. **Misura del pixel**: FFT di una riga del cielo con dithering → periodo 8 px = pixel artistico di **4 px** su 1080
   di larghezza → risoluzione interna **270×480**, la stessa che avevamo. Conclusione importante: il "look" non veniva da
   pixel più grandi ma da **bordi netti, palette, dithering del cielo, fumo a sbuffi, fiamme a macchie, contorni pieni**.
4. Confronto 1:1 tra un nostro fotogramma ingrandito e quello della reference: i nostri bordi erano **impastati**
   (media dei campioni + doppia compressione) → è questo che si vedeva come "aliasing".

Cosa ha la reference (e quindi la v2):
- Locomotiva **blu notte** con fasce lavanda, **ruote e traversa rosse**, cilindri azzurri, porta della camera a fumo con
  maniglioni bianchi e targhetta rossa, fanali gialli; carrozze rosse dietro.
- **Cielo al tramonto a bande** (viola in alto → magenta → rosa → pesca all'orizzonte) con **dithering ordinato** tra le
  bande; **nuvole pixel** crema/lavanda con **contorno scuro di 1 pixel**; montagne viola, colline verdi, linea elettrica.
- **Fumo**: scia continua di **sbuffi bianchi** che fa un arco all'indietro sopra il treno.
- **Fuoco**: fiamme a **grandi macchie piene** in 5 toni, braci gialle a quadratini, camicia d'acqua blu, flusso d'aria
  ciano tratteggiato che entra da sotto la griglia.
- Struttura: tre quarti frontale basso → sbuffi in primo piano → carrellata sulla fiancata → sezione del focolare.

## 3. Ricetta tecnica (parametri esatti della v2)

### 3.1 Pipeline pixel (`engine/pixel.js`)
1. Render 3D in un target interno **art × 3 = 810×1440** con depth + stencil.
2. **Downsample "pick"**: dei 3×3 campioni, il pixel artistico prende **un solo campione reale**, quello più vicino al
   colore medio della cella → bordi netti, nessun colore intermedio, stabile nel tempo come una media.
3. A 270×480: **contorno di 1 px pieno** (`inkK: 1`, colore `#1c1530`) dove la profondità salta
   (`edgeRel .035`, `edgeAbs .03`). Nessun dithering globale (sulle rampe cel fa righe): il dithering c'è solo nel cielo.
4. **Upscale nearest ×4** → 1080×1920 (scala intera **pari**: ×3 sbava nei blocchi H.264).
5. Etichette e titolo disegnati **dopo**, a piena risoluzione (testo nitido sopra la pixel art).
6. Particelle **fuori dal buffer di profondità** (`depthWrite: false`, `renderOrder 900`, ancora con depth test), altrimenti
   il contorno pieno le trasforma in puntini neri.

### 3.2 Codifica (era metà del problema "aliasing")
- Chunk di render **quasi senza perdite**: `RENDER_CRF=4`.
- `mux.sh` solo per l'audio normalizzato; **una sola** codifica video finale: `tools/final_encode.sh` → x264 `-preset slow
  -tune animation -crf 10`, yuv420p → **13 Mbit/s, 71 MB** per 42 s (sotto i 100 MB di GitHub).

### 3.3 Palette (`engine/materials.js` + shader)
- Struttura: body `#3a3d63`, bodyD `#2b2d4a`, fasce `#8f98cc`, camera a fumo `#2a2b42`, telaio `#262638`, tetto `#25263a`,
  traversa `#d93a2e`. Movimento: ruote `#d6452f`, cerchioni `#b9bccb`, bielle `#e6e8f0`, testa a croce `#f2c94c`, pistone
  `#f0b040`, valvola `#3ad0b0`, cilindri `#8fb0dc`. Energia: fuoco `#ff8a2a`, acqua `#3f8fd8`, vapore `#eef4fb`,
  focolare `#a8603c`, rame `#c47a3a`. Mondo: erba `#4e8b3a`/`#2f5d2a`, terra rosa `#c99a86`, massicciata `#8a6e6a`,
  traversine `#5a3a2e`, rotaie `#b5b0c0`. Contorno `#1c1530`.
- Cielo (6 bande): `#f4a77a #ea8b80 #d3708e #ab5990 #7d4b91 #56407f`, Bayer 4×4 su `floor(gl_FragCoord/ss)`.
- Nuvole: `#f6dcc6 / #d6a9c4 / #9f86bd`. Fumo: `#ffffff / #f0e9f6 / #c6b6dc`. Fiamme: `#7c1a16 #c8361c #ee6f1d #f8b632 #fff0a6`.
  Carrozze `#b5383c`, finestrini/fanali `#f2d14a`, aria `#7fe6ff`. Nebbia `#c98aa4` (70–560 m).
- Shading: toon a **3 gradini** (105/190/255), materiali opachi.

### 3.4 Modello (`engine/locomotive.js`) — originale con le proporzioni FS 740
- 2-8-0, ruote accoppiate Ø 1,37 m (R 0,685), passo 1,567 m; cilindri 540×700 mm (manovella 0,35 m); biella 2,60 m
  (stimata) sul **3° asse**; lati sfasati di **90°**; distribuzione **Walschaerts** completa; 4 scarichi per giro.
- Interni veri sempre presenti: focolare (sezione a U chiusa), griglia e carbone, piastre tubiere, **30 tubi + 10 tubi
  grandi** (simmetrici), acqua con un foro per ogni tubo, camicia d'acqua attorno al focolare, regolatore nel duomo,
  tubo secco, collettore, tubi del vapore esterni **fino al cassetto**, scappamento, camino.
- **Ogni parte sezionabile deve essere un solido chiuso e con avvolgimento coerente** (`tools/qa_meshes.mjs`): fori di
  un'estrusione con orientamento opposto al contorno; una sezione a U = un unico contorno chiuso.
- v2: due carrozze rosse, maniglioni, targhetta, fanali; nessun numero o livrea FS.

### 3.5 Cinematica e tempo (`engine/kinematics.js`, `src/film.js`)
- **Una sola variabile**: tempo della storia τ(t) → X = v·τ → θ = X/R (rotolamento senza strisciamento) → ogni biella,
  valvola, particella ed evento sonoro. v = 2πR/0,8 s = 5,38 m/s (un giro ruota ogni 0,8 s = 75 BPM).
- **Slow motion 0,25×** da 23,4 a 27,6 s (rampe 0,5 s) applicato a τ, quindi rallenta tutto insieme.
- Offset del cassetto sullo stelo **calcolato** dalla corsa risolta (centrato nella camera della valvola).

### 3.6 Sezioni (`engine/cutaway.js`)
- Piano di taglio + **tappi stencil** (facce dietro +1, davanti −1, depth test spento) con tratteggio a 45° in
  coordinate mondo. **Ogni tappo è centrato sulla sua parte** (il treno viaggia per 207 m: un tappo centrato
  sull'origine smette di coprirlo).
- Piano principale a **z = −0,04 m**: taglia una colonna di tubi piccoli **e** i tubi grandi centrali.
  Piano cilindro: asse del cilindro destro (z = 1,06) per le scene 5–6, con volumi di gas davanti/dietro il pistone che
  cambiano colore con l'ammissione.

### 3.7 Particelle, fumo, fiamme
- Particelle **senza stato** (hash del tempo), percorsi **a segmenti dritti** dentro i condotti (le spline sforano):
  gas (focolare → tubi → camera a fumo → camino), vapore (duomo → tubo secco → collettore → tubi esterni → cassetto),
  scarico, braci (solo colori chiari, 40%), bolle (scoppiano sotto il tubo sopra), aria primaria sotto la griglia,
  vapore/scarico nel cilindro.
- **Fumo** (`engine/puffs.js`): uno sbuffo per colpo di scarico (5 al secondo), 3 sfere cel a 3 toni, sale, cresce e
  resta indietro; vita 4,6 s.
- **Fiamme** (`engine/flames.js`): 3 lastre dentro il focolare dietro il piano di taglio, rumore che sale, posterizzato
  in 5 toni; quella davanti più bassa.

### 3.8 Scene, camera, etichette
| Scena | Tempo | Contenuto |
|---|---|---|
| S1 apertura | 0–5 s | Tre quarti frontale basso, camera a ~19 m davanti e 9,8 m di lato che arretra; scia di sbuffi; titolo "Come funziona / una locomotiva / a vapore?" (0,5–4,6 s) con ombra e contorno scuri |
| S2 si apre | 5–9 s | Il piano di taglio scorre 5,6–7,8 s; carrellata verso il fianco |
| S3 fuoco | 9–15 s | FOCOLARE · CARBONE SULLA GRIGLIA; fiamme, braci, aria ciano |
| S4 acqua e vapore | 15–22 s | TUBI DI FUMO · ACQUA · VAPORE; bolle |
| S5 pistoni | 22–30 s | REGOLATORE · TUBO DEL VAPORE · CILINDRO · PISTONE · BIELLA MOTRICE; sezione del cilindro, slow motion |
| S6 tutto insieme | 30–37 s | Campo largo a 27 m; catena COMBUSTIONE → CALORE → VAPORE → PISTONE → RUOTE sul ritmo; le sezioni si chiudono |
| S7 finale | 37–42 s | La camera sale e lascia andare il treno; nessuna CTA, nessun logo |
- Etichette stile svizzero: cartellino bianco, quadratino colore, linea di 2 px verso un ancoraggio 3D riproiettato,
  apertura a scorrimento; **massimo 3 alla volta**. Font Barlow Condensed / Inter (OFL).
- Camera continua (nessun salto: la v2 aveva uno scatto di 1 fotogramma a 37 s, trovato dal controllo e corretto).

### 3.9 Audio (`audio/loco_audio.py`, `audio/master.sh`)
- Tutto sintetizzato in Python dagli eventi esportati dalla pagina: musica originale a 75 BPM (pad, basso pulse,
  arpeggio sui sedicesimi = scarichi, tema al triangolo, mallet VCSL CC0), foley (192 scarichi, 48 colpi di biella, 93
  giunti di rotaia), sfx (apertura sezioni, fuoco, bolle, vapore), ambiente solo in esterni.
- Stem con **passa-alto 20 Hz** (le onde pulse non sono a media zero → DC). Master: limitatore look-ahead 4× sovracampionato
  (~3 dB sui transienti) poi loudnorm a due passate → **−14,0 LUFS, −2,0 dBTP**.

## 4. Comandi (dal repository)
```bash
. LEMO_CINEMATIC_LAB/tools/env.sh
cd PIXEL_ENGINEERING_STUDIO && ln -sfn "$LIB/node_modules" node_modules
# anteprima di fotogrammi
cd "$LIB" && node core/render/still.mjs <abs>/episodes/ep001_steam 3 12 26.4 --size 540x960 --q "aw=270"
# audio
cd "$LIB" && PYTHONPATH=$LIB $LEMO_PY <abs>/episodes/ep001_steam/audio/loco_audio.py && sh <abs>/episodes/ep001_steam/audio/master.sh
# render 60 fps a chunk riprendibili (lanciarlo in background, max 2 h per job)
RENDER_CRF=4 CID=final2 Q="aw=270&ss=3" EP=episodes/ep001_steam FRAMES=2520 FPS=60 WORKERS=2 CHUNK=240 sh tools/render_chunks.sh
# mux audio + codifica unica
cd "$LIB" && sh core/render/mux.sh <video.mp4> <mix_master.wav> <muxed.mp4> 60 0
sh tools/final_encode.sh <video.mp4> <muxed.mp4> <out.mp4> 10
```

## 5. Controlli da rifare ogni volta (numeri della v2)
- `qa_kinematics.mjs`: lunghezze bielle ≤ 2·10⁻¹⁰ m, giochi pistone ≥ 47 mm, valvola ≥ 55 mm, 192/192 scarichi.
- `qa_meshes.mjs`: 61 parti chiuse, 0 bordi aperti, 0 avvolgimenti incoerenti.
- `qa_particles.mjs 0.05`: 2.395.019 posizioni, **0 fuori**.
- `qa_audio.py`: −14,0 LUFS, −2,0 dBTP, 0 campioni saturati, DC ~0, scarichi sincronizzati p95 1,4 ms.
- ffmpeg blackdetect/freezedetect: niente; stabilità (YDIF): 0 salti di un fotogramma.
- Contact sheet a 1 fps e ritagli ingranditi ×2 dei bordi: guardarli davvero.

## 6. Errori già fatti (non rifarli)
1. Media dei campioni + doppia compressione = bordi impastati ("aliasing") → pick + codifica unica.
2. Contorno pieno + particelle nel depth buffer = puntini neri.
3. Rampe di colore del gas che finiscono nel grigio scuro = macchie scure nel fuoco e nei tubi.
4. Titolo bianco sopra fumo bianco → ombra e contorno scuri.
5. Tappi di sezione centrati sull'origine → spariscono quando il treno si allontana.
6. Fori dell'acqua con lo stesso verso del contorno → colore che "trapela" dalla camera a fumo chiusa.
7. Spline Catmull-Rom nei tubi → gas nell'acqua.
8. Cassetto della valvola "a occhio" → 27 cm fuori centro.
9. Commento `//` a metà riga che si mangia la graffa → pagina rotta; usare `/* */` e `node --check`.
10. Bersaglio della camera discontinuo tra due scene → scatto di un fotogramma.

## 7. Prompt pronto per la nuova chat
> Rifai (o fai un nuovo episodio di) PIXEL ENGINEERING HD seguendo questo documento. Allego il video di reference:
> analizzalo come al §2 (contact sheet, ritagli, misura del pixel), adatta palette e look, ma non copiare inquadrature,
> titolo o logo del creator. Rispetta tutti i vincoli del §1, usa la ricetta del §3 e chiudi con tutti i controlli del
> §5, riportando solo numeri misurati. Consegna nella stessa struttura di `delivery/EP001_STEAM_LOCOMOTIVE/`.
