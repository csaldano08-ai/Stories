# Episodio 04 — Freestyle italiano ("Piano, piano") · Report QA

Master: `audio/ep04/master/piano_piano.mp3` ("Piano, Piano (Spanish to Italian Freestyle)" / FrameAcademy, 62,23 s,
SHA-256 `fca8a4f34656…`). **Mai modificato**: niente nuove voci, niente TTS, niente effetti, niente risate aggiunte; nel MP4
è solo codificato AAC 320 kb/s. La musica suona fino a 60,66 s (poi silenzio digitale).

## 1. Verifica dell'audio prima dell'animazione (brief §4)

| Condizione | Verifica | Esito |
|---|---|---|
| Esattamente due voci maschili | embedding del parlante ECAPA battuta per battuta | ✅ nel rap le 8 domande sono una voce (somiglianza reciproca 0,61–0,75), le 8 risposte l'altra |
| Zero voci femminili | classificatore wav2vec2 maschio/femmina **con controllo di altezza** | ✅ 19/20 battute "maschio" a 1,00. «¡Ya soy un rapero italiano!» esce "femmina" 0,99 solo perché è cantata più acuta (260 Hz): abbassata di 2 semitoni torna "maschio", e domande sicuramente maschili alzate di 2 semitoni diventano "femmina". Il classificatore reagisce all'altezza, non alla voce: **non è una voce femminile**, ma la sua identità è meno netta (somiglianza 0,44 con le altre domande) → assegnata al topo come da copione e segnalata |
| Zero cori, terzi cantanti, voci di accompagnamento, pubblico, applausi | voce isolata fuori dalle parole allineate | ✅ nessuna energia vocale fuori dalle parole (l'unico tratto, 45,27–45,50 s, è la coda tenuta di "piano"); nessuna voce dopo 45,7 s |

Conclusione: la traccia rispetta le condizioni, **nessun blocco del rendering**. Le incertezze sono segnalate sotto.

## 2. Timeline vocale (brief §5)
Testo verificato con due trascrizioni (es + it) sulla voce isolata; tempi per parola con l'allineamento forzato
(`tools/forced_align.py`). Il copione corrisponde al brano, con queste segnalazioni:
- **«¡Sí!»** (5,52 s): assente in entrambe le trascrizioni ma presente nell'audio (allineamento 1,00) → mantenuto
- **«¿Y cómo se dice ritmo?»** (32,3 s): entrambe le trascrizioni sentono «el ritmo»; l'allineatore non trova un suono per «el» (0,00) e gli altri tempi non cambiano senza → copione
- **«Cuffie, cuffie, per ascoltare»**: sentito «me l'ascoltare» → copione
- **«no es un teléfono»**: la passata italiana sente «non è un telefono» (suoni quasi identici) → copione
- **«¡Ah, ah!»** (43,1 s): risata cantata, due colpi di voce, senza parole riconoscibili
- **«è»** in «la parola è la stessa»: l'allineatore le dà 10 ms (elisione cantata "parola-è") → portata a 80 ms prendendo tempo dalle vicine, perché la bocca possa formarla
- Il drop vero è a **8,459 s** (colpo di cassa e basso subito dopo «¡Escucha bien!»): il pad viene premuto lì

## 3. Lip-sync (brief §12)
`EP=ep04 tools/qa_lipsync.mjs`, 60 campioni/s: **20/20 battute** — chi canta apre la bocca su ogni parola, l'altro resta
chiuso per tutta la battuta, zero sovrapposizioni. Bocche mosse solo dalla voce isolata + visemi delle parole allineate.

## 4. Fluidità delle animazioni (brief §9–11, §17)
Test comparativo prima del render completo: `renders/ep04_compare/confronto_animazioni_ep04.mp4` (stessa scena, livello
ep03 a sinistra, nuovo a destra). Il primo test **non è stato approvato**: le misure mostravano il polso che partiva insieme
alla spalla e i piedi che scivolavano. Corretto con il trascinamento ritardato del polso, i passi nelle rotazioni sul posto
e l'IK delle gambe (foot locking). Misure finali su tutto l'episodio (`tools/qa_motion.mjs`):

| | prima (gatto / topo) | dopo (gatto / topo) |
|---|---|---|
| Pose congelate | 4,4 % / 11,4 % | **1,4 % / 5,3 %** |
| Polso nei gesti | quasi fermo (mano a blocco) | **segue la spalla di +67 ms** |
| Piede d'appoggio che scivola da fermi (p99) | 58 / 73 cm/s | **5,5 / 18 cm/s** |

Dettagli tecnici: `episodes/ep04/CHANGELOG_ANIMAZIONE.md`.

## 5. Contatti con gli strumenti (brief §13)
IK sulla punta del dito per tasti e pad, IK della presa per microfono, chitarra (manico), cuffie, telefono. Un'unica
programmazione dei colpi guida il dito **e** lo strumento: il tasto si abbassa e il pad si accende nello stesso fotogramma del
contatto (pad del drop a 8,459 s; tastiera e pad sui battiti misurati). Le cuffie sono misurate sulla testa del topo: coppe
sull'equatore della testa, archetto inclinato in avanti davanti all'attacco delle orecchie (nessuna compenetrazione).

## 6. Tipografia (brief §14)
Sistema `engine/kinetic.js` (ep03) con le aggiunte di questo episodio: scambio **MICROFONO → ¿TELÉFONO?**, impulso a tempo
per **RITMO**, accenti sui battiti per RITMO e RIMA, sillabe TAS·TIE·RA. Colori del brief. Massimo due righe; posizione
scelta evitando volti, mani e strumenti in tutte le inquadrature attraversate.

## 7. Anti-aliasing (brief §16)
Test in movimento a 1×, 1,5×, 2× (`renders/ep04_aa/`, ritagli in `episodes/ep04/qa/`): il multisampling già presente tiene i
bordi stabili a tutti i livelli; il 2× toglie la scalettatura delle linee sottili (baffi) e aumenta la nitidezza senza
sfocare. **Render finale con supersampling 2× (2160×3840 → 1080×1920).**

## 8. Anteprima completa e correzioni
Bozza integrale 540×960 (`renders/ep04_draft/`): 60,700 s, zero fotogrammi neri, loudness −16,5 LUFS (master −16,4: la
differenza di 0,1 dB è la codifica AAC). Rivista a 2 fotogrammi/s, più fogli mirati durante la messa in scena. Corretti:
rotazioni verso la camera con segno invertito (il topo cantava di spalle), microfono che obbligava il topo a voltarsi,
riprese da dietro la scrivania troppo vicine o dentro il monitor, il gatto che passava dietro il topo andando alla chitarra,
il telefono nascosto, la testa troppo reclinata in due pose, una camera dentro il muro, il gatto di spalle su «¡Escucha bien!».

Seconda revisione, a render finale avviato (controllo dei primi fotogrammi a 1080×1920 + nuovo passaggio sulla bozza):
- **«¡Sí! ¿Por dónde empezamos?»** (5,3–7,45 s): il topo, con la testa girata verso il gatto, si vedeva di profilo e il
  microfono sembrava piantato nella gola → camera spostata a 40° dalla linea tra i due (era 62°): volto di tre quarti,
  bocca visibile, microfono sotto il mento
- **«Chitarra, chitarra, suona la chitarra»** (21,4–23,15 s): l'inquadratura dal basso sulla posa rock del topo nascondeva
  il gatto, che stava cantando, dietro la sua testa → inquadratura su entrambi: il gatto canta con la chitarra accanto al topo
- **«¿Y cómo se dice batería?»** (27,7–29,3 s): il topo cantava di spalle, guardando la drum machine mentre andava alla
  batteria → si gira verso la camera mentre cammina, poi verso il gatto
I blocchi del render già calcolati con le vecchie inquadrature sono stati rifatti.

## 9. Finale (brief §8 e §17)
Dopo l'ultima battuta (45,5 s) la musica della traccia continua fino a 60,66 s: per non tagliare l'audio fornito, la versione
principale segue la musica, con i due che ballano al centro dello studio e la camera che si alza mentre il brano sfuma.
Consegnata anche una **versione corta** (`*_corto.mp4`, 47,62 s) che chiude sul primo battere dopo l'ultima battuta, con
la colonna sonora semplicemente interrotta lì (nessuna dissolvenza, nessun rimissaggio).

## 10. Export finale (brief §18)
Render a 2160×3840 ridotto a 1080×1920 (supersampling 2×), in 10 blocchi da 183 fotogrammi uniti senza ricodifica.

| | versione principale | versione corta |
|---|---|---|
| File | `paco_milo_ep04.mp4` | `paco_milo_ep04_corto.mp4` |
| Video | H.264 1080×1920, 30 fps, 13,6 Mb/s, **1821 fotogrammi** | H.264 1080×1920, 30 fps, 13,1 Mb/s |
| Durata | 60,698 s | 47,620 s |
| Audio | AAC 48 kHz 311 kb/s: −16,5 LUFS, picco −1,1 dBFS (master −16,4 / −1,1) | −16,5 LUFS, picco −1,4 dBFS (master sullo stesso tratto −16,4 / −1,3) |
| Fotogrammi neri | nessuno | nessuno |

Giunzioni tra i blocchi: la variazione tra fotogrammi è nella norma su 7 giunzioni su 9; le due più alte (6,1 s e 48,8 s)
sono gesti rapidi delle mani. Verifica: lo stesso fotogramma ricalcolato da zero coincide con quello del video
(differenza media 0,2 su 255, rumore di compressione), quindi il render non dipende dal punto di partenza del blocco.
Controllo visivo a 1080×1920 delle tre inquadrature corrette (5,3–7,45 s, 21,4–23,15 s, 27,7–29,3 s): ok.

## Consegna
- `renders/ep04_full/paco_milo_ep04.mp4` (60,7 s) e `paco_milo_ep04_corto.mp4` (47,62 s) — non committati (render git-ignored)
- `episodes/ep04/lyrics_timeline.json` — timeline vocale
- `subtitles/ep04_es-it.srt` + `.ass`
- `renders/ep04_compare/confronto_animazioni_ep04.mp4` — confronto animazioni prima/dopo
- `episodes/ep04/CHANGELOG_ANIMAZIONE.md` — migliorie e misure
- progetto sorgente: `episodes/ep04/`, `assets/environments/studio.js`, `assets/props/music.js`, `engine/`, `tools/`
