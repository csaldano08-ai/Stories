# Episodio 03 — La Ropa · Report dei controlli (brief §18)

Master: `audio/ep03/master/la_ropa.mp3` (62,59 s, 48 kHz, "La Ropa (Solo Due Voci Maschili)" / FrameAcademy,
SHA-256 `3a26945382b0…`). **Mai modificato**: niente nuove voci, niente TTS, niente effetti; nel MP4 è solo codificato
AAC 320 kb/s. La musica finisce a **59,935 s** (poi 2,6 s di silenzio digitale): il video dura **60,0 s** e chiude
sull'ultimo suono, come chiede il brief ("concludi immediatamente dopo l'ultima battuta musicale").

## Timeline vocale verificata (prima dell'animazione)

| Passo | Come | Esito |
|---|---|---|
| Voce isolata | `tools/vocal_pipeline.py` (UVR-MDX-NET-Voc_FT) | stem pulito, inviluppo a 30 fps |
| Testo | Whisper large-v3 a finestre, passata es + it | il copione corrisponde **parola per parola** al brano |
| Tempi | **allineamento forzato** `tools/forced_align.py` (MMS, wav2vec2 CTC) sul solo stem | Whisper anticipava fino a 0,6 s nel rap: i tempi usati sono quelli allineati, confidenza 0,8–1,0 sulla quasi totalità delle parole |
| Cantanti | embedding del parlante ECAPA (speechbrain) battuta per battuta | rap: le 8 domande escono da una voce, le 8 risposte dall'altra |
| Beat drop | energia sub-150 Hz della base isolata + griglia dei beat | **9,195 s** (primo battere pieno con cassa e basso; preparato da un colpo a 8,61 s) |

### Segnalazioni (non inventate, non coperte)
- **«¡Claro, escucha!» (7,3 s)**: entrambe le trascrizioni la sentono male («Gracias, mucho» / «Grazie, ucce»); confidenza di allineamento 0,33. Il tempo è certo (inviluppo), la parola è quella del copione.
- **«¡Ah, ah!» (43,2 s)**: risata cantata, due brevi colpi di voce (43,18 e 43,54 s), senza contenuto lessicale riconoscibile; «È meglio non saperlo» è chiarissimo.
- **Chi parla nell'intro**: sulle 4 frasi parlate (circa 1 s ciascuna) gli embedding non bastano a decidere (margini 0,01–0,03). Ho usato l'assegnazione del copione, coerente con il resto (la voce che fa tutte le domande del rap fa anche le domande dell'intro). Nota: i metadati del file attribuiscono le prime due battute al contrario; l'audio non permette di confermare né l'una né l'altra versione.
- **Nomi**: il brief chiama "Paco" il gatto e "Milo" il topo (come nell'ep02); visivamente e nei ruoli è esattamente quanto chiesto. Nessun nome appare a schermo.

## Controlli del brief §18

| Controllo | Esito |
|---|---|
| Tutte le battute | ✅ 20 battute, 117 parole con tempi allineati (`lyrics_timeline.json`) |
| Lip-sync individuale | ✅ controllo numerico `tools/qa_lipsync.mjs` (60 campioni/s): **20/20** — chi canta apre la bocca su ogni parola, l'altro ha la bocca chiusa per tutta la battuta, zero sovrapposizioni di voci. Bocche mosse solo dall'inviluppo della voce isolata (mai dal beat) |
| Sincronizzazione musicale | ✅ groove sulla lista dei beat misurati; nuovi pattern rap (step-touch con spostamento del peso, spalle + testa a tempo) con pool diversi per i due (gatto rilassato, ampiezza 0,8; topo più vivace); camminate con un passo per beat; drop a 9,195 s con dolly-out dal basso |
| Leggibilità sottotitoli | ✅ nuovo sistema `engine/kinetic.js`; posizione decisa da un solutore che evita volti, mani e oggetti **in tutte le inquadrature che una scritta attraversa**; ogni scritta esce al primo taglio dopo la sua battuta |
| Animazioni rap | ✅ (vedi sotto, bozza integrale) |
| Collisioni | ✅ prese con IK vero sul rig originale (`solveArm` in `engine/act.js`): la mano arriva esattamente sulla gruccia, sui lacci, sul cappello, sui risvolti; cappello e occhiali calzati su misure prese dai modelli (`tools/probe.mjs`), cappello davanti all'attacco delle orecchie del topo; percorsi ricalcolati per non attraversare personaggi, rastrelliera, tavolo, specchio |
| Continuità | ✅ ogni fotogramma è funzione pura del tempo; gli oggetti passano tra appoggio → mano → testa con fusioni di 0,12–0,3 s, mai a scatto |

## Revisioni del regista applicate
- **Testa del topo −10 %** (`assets/characters/models/paco.js`, `s` 1,06 → 0,95): ora in proporzione con quella del gatto e comoda nei primi piani. È una modifica al modello della serie: un eventuale nuovo render degli episodi 1–2 la userà.
- **Sottotitoli rifatti**: niente pillole, riquadri, fumetti o barre; kinetic typography con Barlow Condensed ExtraBold (righe) e Montserrat Black (parole protagoniste).

## Anteprima completa e correzioni (prima del render finale)
Bozza integrale 540×960 (`renders/ep03_draft/`): 60,000 s, zero fotogrammi neri, loudness **−14,2 LUFS = master −14,2 LUFS**.
Rivista a 2 fotogrammi/s (120 fotogrammi) più fogli mirati. Difetti trovati e corretti:

| Momento | Difetto | Correzione |
|---|---|---|
| 9,2 s (drop) | il dolly-out partiva da un torso senza testa | parte dal volto del gatto e si apre in campo largo dal basso |
| 12,3 / 16,8 / 30,5 s | la parola protagonista copriva un volto | volti come zona vietata (peso 20); il solutore controlla **ogni inquadratura** attraversata da una scritta; se non c'è spazio la parola si riduce (100→82→68→56 %); ogni scritta esce al primo taglio dopo la battuta |
| 16,8 / 21 / 26 s | riga cantata sovrapposta alla parola grande | parola + riga impaginate come un unico blocco (spagnolo piccolo sopra, italiano grande, riga cantata sotto) |
| 26 s | «GIACCA» copriva la giacca | il busto del gatto è un ostacolo per quella scritta |
| 27,7–29 s | il topo cantava di spalle mentre prendeva il cappello | prende il cappello, si gira e lo indossa guardando in camera |
| 29,5–31,8 s | specchio poco leggibile | ripresa alta sopra la spalla del topo: riflesso reale del topo col cappello nello specchio, il gatto canta accanto alla cornice |
| 31,9–34 s | chi canta (il topo) ripreso di spalle | camera dal lato opposto |
| 26 s, 51 s | lampioni davanti ai personaggi | lampioni spostati ai margini della strada |
| prime prove | sneakers lette come dischetti; occhiali del topo troppo alti | sneakers ridisegnate e mostrate di profilo; occhiali abbassati sugli occhi |

Lip-sync numerico ripetuto dopo le correzioni: **20/20**.

## Sistemi riutilizzabili creati con questo episodio
- `engine/kinetic.js` — **sistema tipografico** dei prossimi episodi (righe parola per parola, parola protagonista con 6 stili di entrata, impulso sulle ripetizioni, accenti, solutore di posizione con safe area social)
- `engine/carry.js` — oggetti che passano tra appoggio, mano e testa senza scatti
- `engine/act.js` — IK del braccio (`solveArm`), pattern rap step-touch e spalle, camminata a tempo, rotazioni "verso X" con svolta più breve
- `tools/forced_align.py` — tempi parola per parola dal copione verificato
- `tools/qa_lipsync.mjs` (`EP=epNN`) e `tools/probe.mjs` — controlli numerici e misure sui modelli
- `tools/patch_render.sh` (`EP=ep02|ep03…`) — ri-render di soli intervalli

## Export finale
`renders/ep03_full/paco_milo_ep03.mp4` — 1080×1920, 30 fps, 1800 fotogrammi, **60,000 s**; H.264 CRF 14 (13,5 Mb/s) + AAC 48 kHz 320 kb/s.
QA tecnico (`tools/qa_video.sh`): zero fotogrammi neri; loudness **−14,2 LUFS = master −14,2 LUFS** (picco −0,3 = −0,3 dBFS).
Rivisto a 1 fotogramma/s: le correzioni della bozza sono tutte presenti.

## Consegna
- `renders/ep03_full/paco_milo_ep03.mp4` — video finale (non committato: i render MP4 sono git-ignored)
- `episodes/ep03/lyrics_timeline.json` — timeline vocale verificata, parola per parola
- `subtitles/ep03_es-it.srt` + `.ass` — sottotitoli per le piattaforme (le scritte animate sono già nel video)
- progetto sorgente: `episodes/ep03/` + `assets/` + `engine/` + `tools/`
