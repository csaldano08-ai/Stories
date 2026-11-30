# HANDOFF 2 — Il personaggio Matteo (concept F) e gli episodi "15 giorni per rimediare"

> Da incollare in una nuova chat, insieme ai video di reference. Racconta passo per passo come è stato costruito Matteo,
> come è stata fatta la trilogia dell'Episodio 1 (con la voce di Adam) e come proseguire con l'Episodio 2.

## 0. Dove sta tutto (repository `csaldano08-ai/Stories`, branch `claude/compassionate-allen-ifg3v5`)

| Cosa | Percorso (in `INTERACTIVE_SITCOM_STUDIO/`) |
|---|---|
| Identità di Matteo come dati | `shared/animation/matteo.js` |
| Scheletro, IK, limiti | `shared/animation/rig.js` |
| Volto, 10 espressioni, visemi | `shared/animation/face.js` |
| Timeline, camminata, pose | `shared/animation/timeline.js` |
| Concept F (il modello scelto) | `character_lab/concept_F_hybrid_toon/concept.js` |
| Gli altri 5 concept | `character_lab/concept_A…E/` |
| Stanza (notte / giorno / sera) | `shared/environments/bedroom.js` |
| Episodio 1 (3 parti) | `episodes/ep01/` (src/main.js, common.js, part1–3.js, overlay.js, phone.js, voice/, audio/, build.sh) |
| Video consegnati | `delivery/episodes/EP01_parte1.mp4`, `EP01_parte2.mp4`, `EP01_parte3.mp4` + `delivery/episodes/qa/` |
| Schede, test, galleria | `delivery/character_sheets/`, `expression_sheets/`, `animation_tests/`, `gallery/` (`sh gallery/serve.sh`, solo localhost) |
| Report | `reports/CHARACTER_DESIGN_LAB_REPORT.md`, `reports/EP01_TRILOGY_REPORT.md`, `delivery/CREDITS.md` |
| Libreria di render | Lemo-Opuscar in `$LIB`, ambiente `. LEMO_CINEMATIC_LAB/tools/env.sh` |

## 1. Le tue indicazioni (da rispettare)

- Matteo deve essere **volutamente brutto**: tanti brufoli, occhiali spessi che ingrandiscono gli occhi, capelli
  spettinati e unti, suda, puzza, **nerd, grasso, gamer** (tipo LoL/Valorant) — ma **senza loghi** dei giochi e **senza
  stereotipi etnici**. Riferimenti gaming generici ("GG", "1v9", una stella).
- Si parte dai concept, poi scegli tu: hai scelto **F** (con B come confronto nel playground).
- Negli episodi **Matteo non parla**: un **narratore italiano** racconta cosa gli succede. Voce del narratore: **Adam**.
- Sofia appare **solo in chat** (non è ancora definitiva). Niente pubblicazione: la galleria gira solo in locale.

## 2. Passo per passo: come è nato il personaggio

1. **Identità come dati** (`matteo.js`): 22 anni; `build.weight .85` (0 magro … 1 grasso: cambia solo la stazza, mai la
   lunghezza delle ossa), `slouch .7`; pelle `#f0bf98` con **14 brufoli**, barba incolta .35, lucido .55, occhiaie .7;
   capelli **'mess'** `#5a3a24` unti .7; occhiali **'thick'** con lenti a fondo di bottiglia, **ingrandimento 1.28** e un
   pezzo di **nastro adesivo**; felpa con emblema **GG**, 3 macchie, troppo stretta sulla pancia; joggers; cuffie
   **al collo**; lattina di energy drink. I **moduli votabili** (`MODULES`): capelli mess/short/side/buzz, occhiali
   thick/thin/none, maglia hoodie/tee/shirt, cuffie neck/head/off, peso .45–1, brufoli 0–20, postura 0–1.
2. **Uno scheletro per tutti** (`rig.js`): bacino, due segmenti di colonna, collo, testa; IK analitico a due ossa per
   braccia e gambe; **lunghezze costanti** (un arto non si allunga mai), limiti articolari, ogni blocco registrato.
   Misure (1 unità = 10 cm): anca 8,55, coscia 4,05, tibia 3,75, colonna 3,3, collo 1,0, spalla ±2,25, braccio 3,0,
   avambraccio 2,75, mano 1,35, testa 2,85 sopra il collo. Limiti: gomito .05–2.55, ginocchio .02–2.6, testa ±1.2 di yaw.
3. **Un solo set di controlli del volto** (`face.js`): sopracciglia (alza, inclina, schiaccia), palpebre superiore e
   inferiore, sguardo e pupille, bocca (apri, sorriso, larga, tonda, asimmetrica, denti, lingua) + **visemi italiani**
   (A E I O U MBP FV S), guance (gonfie, rossore), effetti (sudore, linee di puzza, cuori, shock, "?", vena).
   **10 espressioni**: neutro, felice, innamorato, imbarazzato, preoccupato, arrabbiato, sorpreso, confuso, terrorizzato,
   determinato.
4. **Sei concept sullo stesso scheletro**, ognuno con scheda, foglio espressioni e vista live in galleria:
   A low-poly, B Memphis 3D, C sitcom 2.5D, D isometrico, E marionetta comic, **F Hybrid 3D Toon**.
5. **Concept F, scelto**: three.js, cel shading a **3 gradini**, **contorno a guscio invertito** spessore costante
   (corpo 4,2, oggetti 3,0), materiali opachi. Testa "a fagiolo" con doppio mento, naso a patata, occhi con **palpebre
   vere** e sguardo, sopracciglia a tubo, bocca con **7 morph target**, morph di mascella e guance, capelli a ciocche,
   mani con 3 dita + pollice, felpa e cuffie intercambiabili. Palette F: pelle `#f2bf98`, capelli `#4a3020`, **felpa
   teal `#3d9c95`** (ombra `#2f7c76`), pantaloni `#3b4766`, scarpe `#efe9dc`, accento `#e4613f`, inchiostro `#2a1e2c`.
6. **Playground B vs F** (15 s ciascuno, stessa scena): legge il telefono → notifica "Arrivo nella tua città tra 15
   giorni!" → si alza (sedia che rotola) → si gira in due passi a piedi bloccati → disperazione. Hai scelto **F**.

Correzioni fatte sul personaggio (non ripeterle): geometria Lathe con avvolgimento rovesciato (arti scuri); testa che
affondava nel petto (alzati collo e anca); capelli a punte (ciocche appiattite); contorni troppo sottili (4,2 px);
macchia di capelli sulla guancia (angolo corretto); frangia che attraversava gli occhiali (ciocche indietro, frangia
spenta); presa del telefono (palmo "back" + direzione).

## 3. Episodio 1 "15 giorni per rimediare" — la trilogia (concept F, voce Adam)

### 3.1 Storia (Matteo muto, narratore)
| Parte | Durata | Cosa succede | Battute del narratore |
|---|---|---|---|
| 1 · IL MESSAGGIO (notte) | 47,5 s | Gioca di notte, una patatina, perde; chat con Sofia e la **foto del 2019** (Matteo magro, stesso rig: peso −0,15, niente brufoli, niente occhiali, capelli corti, felpa bianca); notifica "Arrivo nella tua città tra 15 giorni!"; panico muto. Chiude "CONTINUA NELLA PARTE 2 →". | P1_01 "Questo è Matteo. Ventidue anni, campione del mondo di stare seduto." · P1_02 "Dorme poco, si lava ancora meno, e perde a qualsiasi gioco online da tre anni." · P1_03 "Ma da un mese, nella sua vita, c'è Sofia." · P1_04 "Si scrivono ogni sera. E Sofia gli chiede sempre la stessa cosa: una foto." · P1_05 "Il problema? Le foto che Matteo le manda sono di quattro anni fa." · P1_06 "Diciamo che, da allora, sono cambiate un paio di cose." · P1_07 "Poi, stasera, arriva questo messaggio." · P1_08 "Quindici giorni. Quindici giorni per diventare il ragazzo delle foto." |
| 2 · LO SPECCHIO (mattina) | 34,9 s | Giorno 1: specchio vero (riflesso reale), pancia in dentro e fuori, annusa l'ascella (braccio sinistro), prova a toccarsi le punte dei piedi e arriva alle ginocchia, si butta sulla sedia, mangia una patatina; Sofia: "Stasera videochiamata? :)". | P2_01 "Giorno uno. Matteo decide di guardare in faccia la realtà." · P2_02 "Prova a tirare in dentro la pancia." · P2_03 "La realtà, però, non collabora." · P2_04 "Controllo olfattivo: la felpa è al quarto giorno consecutivo." · P2_05 "Prova a toccarsi la punta dei piedi. Ci arriva. Alle ginocchia. Quasi." · P2_06 "Il piano, quindi, c'è. Manca solo tutto il resto." · P2_07 "E poi, Sofia scrive di nuovo." |
| 3 · LA DECISIONE (sera) | 31,8 s | Cammina avanti e indietro (piedi bloccati), fotocamera frontale; le opzioni A/B/C compaiono una alla volta; **scheda di voto** "COSA DEVE FARE MATTEO?". | P3_01 "Videochiamata. Stasera. Con la telecamera accesa." · P3_02 "Matteo ha tre possibilità, e non gliene piace nessuna." · P3_03 "Uno: accettare, e farsi vedere così com'è." · P3_04 "Due: inventare una scusa. La webcam, guarda caso, si è rotta." · P3_05 "Tre: dirle la verità sulle foto." · P3_06 "Questa volta non decide lui. Decidete voi." |

Opzioni del voto: **A** Accetta la videochiamata · **B** "La webcam è rotta" · **C** Dice la verità a Sofia.

### 3.2 Come è costruito ogni episodio
1. **Battute** in `voice/lines.json` (id, NARRATORE, testo, 2 take).
2. **Voce Adam**: riferimento di 10 s letto dalla voce sintetica Kokoro **`am_adam`**
   (`shared/audio/voice_refs/kref_narratore_am_adam.wav`) → **Chatterbox Multilingual v3, italiano**
   (`temperature .7, exaggeration .55, cfg_weight .45`) con `GEO_HISTORY_STUDIO/tools/audio/cbx_tts.py` (trascrizione
   Whisper + somiglianza di voce per ogni take). **Leggere a mano tutte le trascrizioni**: il "fail" automatico spesso
   è solo un numero in cifre, ma la scelta automatica può prendere una take sbagliata (in EP01: "il vagazzo", "sia
   rotta" → corrette a mano). Poi `voice/prep.sh` (pulizia, durate in `dur.json`). Non è la voce di una persona reale.
3. **Timeline** (`src/partN.js` + `common.js`): le battute si piazzano sulle **durate reali** (`placeLines`), poi pose
   (chiavi con easing), passi a **piedi bloccati nel mondo**, mani con **punti di passaggio attorno alla spalla** (l'IK
   non deve bloccarsi), sguardo, battiti di ciglia, espressioni. Camere per inquadrature verticali strette.
4. **Stanza** (`bedroom.js`): scrivania, monitor, sedia gaming che rotola, letto sfatto, armadio, poster, finestra;
   luci **notte / giorno / sera**. Oggetti: telefono con chat (`phone.js`: base / messaggi / selfie / spento), patatine,
   sacchetto **sul letto** (dove sta fermo, non per aria).
5. **Grafica** (`overlay.js`): titolo e "Giorno 1 · mattina/sera", badge GIORNO 1, notifica stile svizzero, cornice della
   foto "estate 2019 / 4 ANNI FA", schede A/B/C (y 1010 + i·140), **sottotitoli** a y 1560, schede finali.
6. **Audio** (`audio/ep_audio.py`): cue musicali per ogni momento (night_groove, photo_sting, back_to_reality, panic,
   sad_trombone, morning, boing, stink_sting, dread, evening_tension, vote, stop), foley dagli eventi della timeline
   (passi, sedia, scricchiolio, sniff, crunch…), narratore; mix → **−14 LUFS, true peak ≤ −1 dBTP**.
7. **Controllo rig** prima del render: `node tools/qa_episode.mjs episodes/ep01 1,2,3` (ogni fotogramma; EP01: solo 4
   scarti sotto 1,2 cm).
8. **Render** a chunk riprendibili (30 fps, SS 1.5, 2 worker, chunk da 90): `CID=pNx Q="part=N" EP=episodes/ep01
   FRAMES=<dur·30> SS=1.5 WORKERS=2 CHUNK=90 sh tools/render_chunks.sh`; mux con `$LIB/core/render/mux.sh … 30 0`.
   Tutta la catena è in `episodes/ep01/build.sh`.
9. **Controlli sul file** (`tools/qa_video.py`): loudness/true peak, fotogrammi neri, fermi immagine, **narrazione
   riascoltata** (Whisper small italiano) contro il copione, contact sheet 1 fps — e guardarlo davvero.

Risultati EP01 (voce Adam): −14,1 LUFS in tutte e tre le parti; nessun nero; fermi solo sulle schede finali; narrazione
riascoltata 0,949 / 0,957 / **1,000** (differenze solo numeri in cifre ed elisioni).

### 3.3 Errori già fatti negli episodi (non ripeterli)
- Camera troppo stretta nel verticale; **telefono davanti alla faccia**; lattina sul percorso della mano; camera dello
  specchio dietro il monitor; annusata vista da dietro (→ braccio sinistro); IK bloccato (→ punti di passaggio).
- **Sacchetto di patatine che fluttuava** accanto alla scrivania (nella parte 2 proprio davanti al bacino) → sul letto.
- Take del narratore con parola sbagliata scelta in automatico → leggere sempre le trascrizioni.
- Parentesi non chiuse dopo una sostituzione → errore di sintassi nella pagina: controllare con `node --check`.

### 3.4 Crediti obbligatori se pubblichi
Pianoforte "Salamander Grand Piano V3" di Alexander Holm (CC BY 3.0) e batteria "MuldjordKit" di Lars Muldjord (CC BY
4.0): le righe esatte sono in `delivery/CREDITS.md`. Il resto è CC0, OFL o codice nostro.

## 4. Episodio 2 — come proseguire

1. **Il voto**: si parte dall'opzione scelta dal pubblico (A, B o C). La storia riprende la sera stessa della
   videochiamata (Giorno 1 sera) e porta verso i giorni successivi (il contatore "GIORNO N" esiste già).
2. **Cosa cambia nel personaggio**: solo tramite i **moduli** di `matteo.js` (es. capelli 'short', occhiali 'thin',
   peso più basso col passare dei giorni, meno brufoli). Il rig non si tocca mai: si cambiano i dati.
3. **Struttura consigliata**: di nuovo 3 parti da 30–50 s, narratore Adam, Matteo muto, sottotitoli, chiusura con
   "CONTINUA" e ultima parte con un nuovo voto.
4. **Procedura**: copia `episodes/ep01` in `episodes/ep02`, riscrivi `voice/lines.json` e `src/part1–3.js`, poi segui il
   §3.2 dal punto 2 (voce) al 9 (controlli). Sofia resta in chat finché non decidi il suo design.

## 5. Come usare un video di reference nella nuova chat
1. Contact sheet a 1 e 4 fps + ritagli ingranditi a piena risoluzione (con `flags=neighbor`).
2. Annotare: palette (campionare i colori), spessore dei contorni, tipo di ombreggiatura, ritmo dei tagli, movimenti di
   camera, posizione dei sottotitoli, grafiche, tono della voce.
3. Applicare **lo stile**, non copiare inquadrature, personaggi, testi, nomi o loghi di un altro creator.
4. Confrontare un nostro fotogramma ingrandito con uno della reference prima del render completo.

## 6. Prompt pronto per la nuova chat
> Continuiamo la serie "15 giorni per rimediare" con Matteo (concept F) seguendo questo documento. Allego il video di
> reference: analizzalo come al §5 e adatta lo stile senza copiarlo. Matteo non parla, narra Adam in italiano. Fai
> l'Episodio 2 partendo dall'opzione vincente [A/B/C], cambia il personaggio solo tramite i moduli di `matteo.js`,
> rispetta le indicazioni del §1 e chiudi con tutti i controlli del §3.2, riportando solo numeri misurati. Non pubblicare.
