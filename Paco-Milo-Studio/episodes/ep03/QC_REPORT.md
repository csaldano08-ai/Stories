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
